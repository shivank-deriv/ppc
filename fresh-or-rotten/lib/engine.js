// The verdict function from the methodology spec. Pure: takes plain data, returns a verdict record.
// It never reads commercial data; there is none in this repository's data directory.
import { CHECKS, GATES, THRESHOLDS, NOT_COLLECTED, DATA_DATE, TRACKING_START } from './methodology.js';

const TRADABLE = ['MT4', 'MT5', 'cTrader', 'TradingView'];
const BAD_TYPES = ['fine', 'sanction', 'warning_not_authorised', 'licence_revoked', 'client_funds_misuse'];

const monthsAgo = (iso, n) => { const d = new Date(iso + 'T00:00:00Z'); d.setUTCMonth(d.getUTCMonth() - n); return d.toISOString().slice(0, 10); };
const days = (a, b) => Math.round((new Date(b) - new Date(a)) / 864e5);
const P = (value, source) => ({ status: 'pass', value, source });
const F = (value, source) => ({ status: 'fail', value, source });
const U = (value) => ({ status: 'unknown', value });
const bool = (v, yes, no, missing, src) => (v === true ? P(yes, src) : v === false ? F(no, src) : U(missing));

export function resolveEntity(broker, cc) {
  const s = broker.serves?.[cc];
  if (!s || !s.entity) {
    if (s && s.confidence === 'high') return { state: 'unavailable', note: s.note || '' };
    return { state: 'unresolved', note: s?.note || '' };
  }
  const entity = broker.entities.find((e) => e.id === s.entity);
  if (!entity) return { state: 'unresolved', note: 'Entity record missing' };
  return { state: 'ok', entity, confidence: s.confidence === 'high' ? 'high' : 'low', evidence: s.evidence || null, note: s.note || '' };
}

export function mergedOffer(broker, entityId, cc) {
  const o = broker.offer || {};
  return { ...(o.default || {}), ...((o.by_entity || {})[entityId] || {}), ...((o.by_country || {})[cc] || {}) };
}

function gates(broker, entity, cc, ctx) {
  const { regulators, homeWarnings, today } = ctx;
  const reg = regulators[entity.regulator] || regulators.NONE;
  // Where we read the home regulator's own list, that list is the only G2 source: second-hand reports defer to it.
  const hasList = Array.isArray(homeWarnings[cc]);
  const locallyLicensed = reg.country === cc && reg.tier > 0;
  const fired = [];
  const sig = broker.signals || [];

  const g1 = sig.find((s) => s.type === 'warning_fraud_clone');
  if (g1) fired.push({ id: 'G1', detail: `${g1.regulator}: ${g1.summary}`, source: g1.url, date: g1.date });

  if (!locallyLicensed) {
    const list = (homeWarnings[cc] || []).find((w) => w.broker === broker.id);
    const s = !hasList && sig.find((x) => x.country === cc && ['warning_not_authorised', 'warning_fraud_clone', 'sanction'].includes(x.type));
    if (list) fired.push({ id: 'G2', detail: `${list.regulator} lists "${list.listed_as}" on its ${list.list}.`, source: list.url, date: list.date });
    else if (s) fired.push({ id: 'G2', detail: `${s.regulator}: ${s.summary}`, source: s.url, date: s.date });
  }

  if (reg.tier === 0) fired.push({ id: 'G3', detail: `${entity.legal_name} holds a company registration but no brokerage licence.`, source: entity.register_url, date: null });

  if (entity.licence_mismatch) fired.push({ id: 'G4', detail: entity.licence_mismatch, source: entity.register_url, date: null });

  const cut = monthsAgo(today, THRESHOLDS.revocationWindowMonths);
  const g5 = sig.find((s) => s.type === 'insolvency' || s.type === 'client_funds_misuse' || (s.type === 'licence_revoked' && s.date && s.date >= cut));
  if (g5) fired.push({ id: 'G5', detail: `${g5.regulator}: ${g5.summary}`, source: g5.url, date: g5.date });

  return fired;
}

function evaluate(id, broker, entity, offer, cc, ctx) {
  const { regulators, countries, appRatings, homeWarnings, today } = ctx;
  const reg = regulators[entity.regulator] || regulators.NONE;
  const src = broker.offer?.sources || {};
  if (NOT_COLLECTED[id]) return U(NOT_COLLECTED[id]);
  switch (id) {
    case 'S1':
      return reg.tier === 1 || reg.tier === 2
        ? P(`${reg.name} (tier ${reg.tier})`, entity.register_url)
        : F(reg.tier === 3 ? `${reg.name} is an offshore licence (tier 3)` : 'No brokerage licence', entity.register_url);
    case 'S2':
      if (reg.tier === 0) return F('No licence to check', null);
      if (entity.licence_no && entity.confidence === 'high') return P(`Licence ${entity.licence_no}, ${entity.legal_name}. Recorded from regulator or broker documents; direct register re-check pending`, entity.register_url);
      return U(entity.licence_no ? `Licence ${entity.licence_no} reported but not confirmed on the register` : 'Licence number not confirmed');
    case 'S3': {
      const c = entity.compensation || {};
      return bool(c.value, c.detail || 'Covered', c.detail || 'No compensation scheme covers this company', 'Not established', c.source);
    }
    case 'S4': return bool(entity.segregation, 'Stated in legal documents', 'Not stated', 'Not established', src.accounts);
    case 'S5': return bool(entity.negative_balance_protection, 'Applies', 'Does not apply', 'Not established', src.accounts);
    case 'S6': {
      if (!broker.founded) return U('Founding year not established');
      const age = Number(today.slice(0, 4)) - broker.founded;
      return age >= 5 ? P(`Operating since ${broker.founded}`) : F(`Operating since ${broker.founded}`);
    }
    case 'S7': {
      const cut = monthsAgo(today, THRESHOLDS.signalWindowMonths);
      const hits = (broker.signals || []).filter((s) => BAD_TYPES.includes(s.type) && s.date && s.date >= cut);
      for (const [c, list] of Object.entries(homeWarnings)) for (const w of list) if (w.broker === broker.id && w.date >= cut) hits.push({ regulator: w.regulator, summary: `lists "${w.listed_as}" on its ${w.list}`, url: w.url, date: w.date });
      if (hits.length) { const h = hits.sort((a, b) => b.date.localeCompare(a.date))[0]; return F(`${h.regulator}, ${h.date.slice(0, 7)}: ${h.summary}`, h.url); }
      return P('None found in regulator lists we ingest or in desk research');
    }
    case 'S8': {
      const p = broker.parent_status || {};
      if (['listed', 'bank', 'audited'].includes(p.value)) return P(p.detail || p.value, p.source);
      if (p.value === 'none') return F(p.detail || 'Privately held, no published audited accounts', p.source);
      return U('Not established');
    }
    case 'S9': return offer.deposit_bonus_lockin === false ? P('No volume-locked bonus found') : offer.deposit_bonus_lockin === true ? F('Runs a deposit bonus tied to trading volume', src.fees) : U('Bonus terms not established');
    case 'C1': return offer.eurusd_allin_pips == null ? U('Typical spread not established') : offer.eurusd_allin_pips <= 1.2 ? P(`${offer.eurusd_allin_pips} pips on ${offer.account_name || 'standard'} account`, src.fees) : F(`${offer.eurusd_allin_pips} pips on ${offer.account_name || 'standard'} account`, src.fees);
    case 'C3': return bool(offer.withdrawal_fee === null || offer.withdrawal_fee === undefined ? null : !offer.withdrawal_fee, 'No broker-side fee', 'Charges a withdrawal fee', 'Not established', src.fees);
    case 'C4': return offer.swap_free === true ? P('Swap-free account available', src.accounts) : U('Swap median not frozen yet and no swap-free account confirmed');
    case 'C6': return bool(offer.deposit_fee == null ? null : !offer.deposit_fee, 'No deposit fee', 'Charges a deposit fee', 'Not established', src.fees);
    case 'C7': return bool(offer.inactivity_fee_first_12m == null ? null : !offer.inactivity_fee_first_12m, 'None in the first 12 months', 'Charges an inactivity fee within 12 months', 'Not established', src.fees);
    case 'M1': return !Array.isArray(offer.local_methods) ? U('Local payment methods not established') : offer.local_methods.length ? P(offer.local_methods.join(', '), src.payments) : F('No local method found', src.payments);
    case 'M3': return offer.withdrawal_processing_hours == null ? U('Not established') : offer.withdrawal_processing_hours <= 24 ? P(`Stated: ${offer.withdrawal_processing_hours} hours or less`, src.payments || src.fees) : F(`Stated: up to ${offer.withdrawal_processing_hours} hours`, src.payments || src.fees);
    case 'M4':
      if (offer.local_currency_account === true) return P('Local-currency account available', src.accounts);
      if (offer.conversion_markup_pct != null) return offer.conversion_markup_pct <= 1 ? P(`Conversion markup ${offer.conversion_markup_pct}%`) : F(`Conversion markup ${offer.conversion_markup_pct}%`);
      return U(offer.local_currency_account === false ? 'No local-currency account; conversion markup not established' : 'Not established');
    case 'M5': return offer.min_withdrawal_usd == null ? U('Not established') : offer.min_withdrawal_usd <= 10 ? P(`Minimum USD ${offer.min_withdrawal_usd}`, src.payments || src.fees) : F(`Minimum USD ${offer.min_withdrawal_usd}`, src.payments || src.fees);
    case 'P1': { const pl = offer.platforms; if (!Array.isArray(pl)) return U('Not established'); const hit = pl.filter((x) => TRADABLE.includes(x)); return hit.length ? P(hit.join(', ')) : F(pl.join(', ') || 'None of the four'); }
    case 'P2': {
      const r = appRatings[broker.id];
      if (!r || !r.ios || !r.android) return U('Store ratings not collected for both stores');
      const ok = r.ios.rating >= 4 && r.android.rating >= 4 && r.ios.count >= 1000 && r.android.count >= 1000;
      const v = `App Store ${r.ios.rating.toFixed(1)} (${r.ios.count.toLocaleString('en')}), Google Play ${r.android.rating.toFixed(1)} (${r.android.count.toLocaleString('en')})`;
      return ok ? P(v, r.ios.url) : F(v, r.ios.url);
    }
    case 'P3': return bool(offer.demo_free, 'Free demo', 'No free demo', 'Not established');
    case 'P4': { const p = offer.products || {}; const v = [p.fx_majors, p.indices, p.gold]; return v.some((x) => x == null) ? U('Not established') : v.every(Boolean) ? P('FX majors, indices and gold') : F('Missing one of FX majors, indices, gold'); }
    case 'P5': return bool(offer.execution_policy_published, 'Published', 'Not published', 'Not established');
    case 'O1': return offer.min_deposit_usd == null ? U('Not established') : offer.min_deposit_usd <= 50 ? P(`USD ${offer.min_deposit_usd}`, src.accounts) : F(`USD ${offer.min_deposit_usd}`, src.accounts);
    case 'O3': return offer.digital_onboarding === false || offer.accepts_local_id === false ? F('Not fully digital with the local ID') : offer.digital_onboarding === true && offer.accepts_local_id === true ? P('Digital, local ID accepted') : U('Local ID acceptance not established');
    case 'O4': { const l = offer.support_languages; if (!Array.isArray(l)) return U('Not established'); const want = countries[cc].languages; const hit = l.filter((x) => want.includes(x)); return hit.length ? P(`Support in ${hit.join(', ')}`) : F(`No support in ${want.join(' or ')}`); }
    default: return U('Not evaluated');
  }
}

export function verdict(broker, cc, ctx) {
  const today = ctx.today || DATA_DATE;
  ctx = { ...ctx, today };
  const base = { broker: broker.id, country: cc, version: ctx.version, dataDate: today };
  const res = resolveEntity(broker, cc);
  if (res.state === 'unavailable') return { ...base, verdict: 'unavailable', note: res.note };
  if (res.state === 'unresolved') return { ...base, verdict: 'unrated', reason: 'entity', note: res.note };

  const { entity } = res;
  const reg = ctx.regulators[entity.regulator] || ctx.regulators.NONE;
  const offer = mergedOffer(broker, entity.id, cc);
  const fired = gates(broker, entity, cc, ctx);

  let passed = 0, evaluated = 0, safetyPassed = 0;
  const checks = CHECKS.map((c) => {
    const r = evaluate(c.id, broker, entity, offer, cc, ctx);
    let counted = true, scored = r.status;
    if (r.status === 'unknown') { if (c.category === 'safety') scored = 'fail'; else counted = false; }
    if (counted) { evaluated += c.points; if (scored === 'pass') { passed += c.points; if (c.category === 'safety') safetyPassed += c.points; } }
    return { ...c, ...r, counted, scored };
  });
  const completeness = evaluated / 100;
  const freshness = evaluated ? Math.round((100 * passed) / evaluated) : 0;
  const safety = Math.round((100 * safetyPassed) / 35);
  const ok = (id) => checks.find((c) => c.id === id).status === 'pass';
  const tracked = days(TRACKING_START, today);
  const common = { ...base, entity, regulator: reg, resolution: res, offer, checks, passed, evaluated, completeness, freshness, safety, gates: fired, daysTracked: tracked };

  if (fired.length) return { ...common, verdict: 'rotten', byGate: true };
  if (completeness < THRESHOLDS.completeness) return { ...common, verdict: 'unrated', reason: 'data' };
  if (freshness < THRESHOLDS.fresh) return { ...common, verdict: 'rotten', byGate: false };
  const certified = freshness >= THRESHOLDS.certified && safety >= THRESHOLDS.certifiedSafety && ok('S1') && ok('S2')
    && completeness >= THRESHOLDS.certifiedCompleteness && tracked >= THRESHOLDS.certifiedDaysTracked && res.confidence === 'high';
  // Hysteresis: a changed verdict is published after 14 days. A first rating has nothing to hold against.
  return { ...common, verdict: certified ? 'certified' : 'fresh' };
}

export { GATES };
