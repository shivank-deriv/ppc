// The voice of the site: what we like, what we don't, how sure we are, and how to check us.
// Every line is tied to a check result or a recorded fact. No line may claim more than the data does.

const PLACE = { GB: 'UK', AU: 'Australian', US: 'US', CA: 'Canadian', SG: 'Singapore', HK: 'Hong Kong', JP: 'Japanese', DE: 'German', CH: 'Swiss', IE: 'Irish', CY: 'Cyprus', PL: 'Polish', AE: 'UAE', ZA: 'South African', KE: 'Kenyan' };

export function confidence(b, v, country) {
  if (!v.checks) return null;
  const low = v.resolution.confidence !== 'high';
  if (v.verdict === 'rotten' && v.byGate) {
    const g = v.gates[0];
    if (g.id === 'G2' && /lists "/.test(g.detail)) return { level: 'confirmed', label: 'Confirmed', why: `We read this on the ${country.name} regulator's own published list. It names the brand, so it holds whichever company you'd sign with.` };
    if (g.id === 'G2' || g.id === 'G1' || g.id === 'G5') return { level: 'research', label: 'Our research', why: `This comes from a published report of the regulator's action, linked below. We have not read it on the regulator's own site, so follow the link and judge the source.` };
    if (low) return { level: 'guess', label: 'Our best guess', why: `This verdict depends entirely on which company signs you up, and ${b.name} doesn't say that plainly for ${country.name}. We reasoned our way to ${v.entity.legal_name}. If we're wrong about that, the verdict is wrong too.` };
    return { level: 'confirmed', label: 'Confirmed', why: `${b.name}'s own documents name ${v.entity.legal_name} for ${country.name}, and that company's licence status is a matter of record.` };
  }
  if (low) return { level: 'guess', label: 'Our best guess', why: `${b.name} runs several companies and doesn't say plainly which one serves ${country.name}. Everything on this page assumes it's ${v.entity.legal_name}. Check that before you rely on us.` };
  return { level: 'research', label: 'Our research', why: `The company is confirmed. Fees and terms come from our reading of public pages on ${fmt(v.dataDate)}; brokers change them without notice.` };
}
const MO = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const fmt = (d) => { const [y, m, dd] = d.split('-'); return `${+dd} ${MO[m - 1]} ${y}`; };

// The oldest trick: advertise the strong licence, sign the client with the weak company.
export function bait(b, v, country) {
  if (!v.checks || v.regulator.tier === 1 || v.regulator.tier === 2) return null;
  const strong = b.entities.filter((e) => e.id !== v.entity.id && ['FCA', 'ASIC', 'CYSEC', 'CFTC_NFA', 'MAS', 'FINMA', 'BAFIN', 'CBI', 'KNF', 'DFSA', 'SFC_HK', 'FSA_JP', 'CIRO'].includes(e.regulator));
  if (!strong.length) return null;
  const names = [...new Set(strong.map((e) => e.regulator.split('_')[0]))].slice(0, 3);
  const many = names.length > 1;
  return `The ${b.name} group holds ${many ? 'licences from ' : 'a licence from '}${names.join(', ').replace(/, ([^,]*)$/, ' and $1')}. ${many ? 'Those belong' : 'That belongs'} to other companies in the group. ${many ? 'They do' : 'It does'} not cover the company you'd sign with in ${country.name}. When a broker shows you a row of regulator logos, ask which one is on your contract.`;
}

const L = (text, k) => ({ text, id: k.id, source: k.source });
export function takes(b, v, country) {
  if (!v.checks) return { likes: [], dislikes: [], unknown: [] };
  const c = Object.fromEntries(v.checks.map((k) => [k.id, k]));
  const likes = [], dislikes = [], unknown = [];
  const P = (id) => c[id].status === 'pass', F = (id) => c[id].status === 'fail';
  const o = v.offer, r = v.regulator;

  if (P('S1')) likes.push(L(r.country === country.code ? `It's licensed in ${country.name}. If something goes wrong, there's a regulator at home you can go to. This is what it should look like.` : `A real regulator, ${r.name}, supervises the company you'd sign with.`, c.S1));
  else if (r.tier === 3) dislikes.push(L(`The licence is offshore (${r.name}). It is a licence, but nobody there is going to chase your money for you from ${country.name}.`, c.S1));
  else dislikes.push(L(`No licence. A company registration is a piece of paper anyone can buy; it is not supervision.`, c.S1));

  if (P('S3')) likes.push(L(`There's a safety net if the firm fails: ${c.S3.value}.${/voluntary|not statutory/i.test(c.S3.value) ? " It's a voluntary scheme, so weaker than a legal one, but better than nothing." : ''}`, c.S3));
  else if (F('S3')) dislikes.push(L(`No compensation scheme. If the firm goes under, you queue with everyone else it owes.`, c.S3));
  if (P('S5')) likes.push(L(`You can't lose more than you put in.`, c.S5)); else if (F('S5')) dislikes.push(L(`Your balance can go below zero. You could end up owing them money.`, c.S5));
  if (F('S7')) dislikes.push(L(`A regulator has acted against the group in the last three years: ${c.S7.value}.`, c.S7));
  if (F('S6')) dislikes.push(L(`It has been around for less than five years. Not a crime, but there's no track record to judge.`, c.S6));
  if (P('S8')) likes.push(L(`The parent's books are open to inspection (${c.S8.value}). There's somewhere to look if you doubt them.`, c.S8));
  if (F('S9')) dislikes.push(L(`It runs a deposit bonus tied to trading volume. That's not a gift. It's a hook that makes withdrawing your own money harder.`, c.S9));
  else if (P('S9')) likes.push(L(`No bonus tricks that lock your withdrawals.`, c.S9));

  if (P('C1')) likes.push(L(`It's cheap to trade: about ${o.eurusd_allin_pips} ${o.eurusd_allin_pips === 1 ? 'pip' : 'pips'} on EURUSD.`, c.C1)); else if (F('C1')) dislikes.push(L(`It's expensive: about ${o.eurusd_allin_pips} pips on EURUSD. We draw the line at 1.2.`, c.C1));
  if (F('C3')) dislikes.push(L(`It charges you to take your own money out.`, c.C3)); else if (P('C3')) likes.push(L(`No fee to withdraw.`, c.C3));
  if (F('C6')) dislikes.push(L(`It charges you to deposit.`, c.C6));
  if (F('C7')) dislikes.push(L(`It charges an inactivity fee inside the first year. That's a tax on changing your mind.`, c.C7));
  if (P('M1')) likes.push(L(`You can pay in and out the local way: ${c.M1.value}.`, c.M1)); else if (F('M1')) dislikes.push(L(`No local way to pay. Expect card fees and a currency conversion each way.`, c.M1));
  if (P('M3')) likes.push(L(`It says it processes withdrawals within a day. That's its claim; test it with a small amount.`, c.M3)); else if (F('M3')) dislikes.push(L(`By its own account, withdrawals can take ${c.M3.value.replace('Stated: ', '')}.`, c.M3));
  if (P('O1')) likes.push(L(o.min_deposit_usd ? `You can start with USD ${o.min_deposit_usd}, so a small test deposit is possible.` : `There's no minimum deposit, so you can test it with a small amount first.`, c.O1)); else if (F('O1')) dislikes.push(L(`You need USD ${o.min_deposit_usd} to start. That's a lot to risk on a first test.`, c.O1));
  if (F('P2')) dislikes.push(L(`Its app is poorly rated: ${c.P2.value}.`, c.P2));

  for (const k of v.checks) if (k.category === 'safety' && k.status === 'unknown') unknown.push(k);
  return { likes, dislikes, unknown };
}

// When we're guessing, hand the reader the test.
export function selfCheck(b, v, country) {
  if (!v.checks || v.resolution.confidence === 'high') return null;
  const others = b.entities.filter((e) => e.id !== v.entity.id).slice(0, 4);
  return { site: b.domains?.[0], entity: v.entity.legal_name, others };
}

// Where a check's evidence came from, in three honest grades.
const FIELD = { C1: 'eurusd_allin_pips', C3: 'withdrawal_fee', C4: 'swap_free', C6: 'deposit_fee', C7: 'inactivity_fee_first_12m', M1: 'local_methods', M3: 'withdrawal_processing_hours', M4: 'local_currency_account', M5: 'min_withdrawal_usd', O1: 'min_deposit_usd', P3: 'demo_free', P5: 'execution_policy_published', S9: 'deposit_bonus_lockin', S4: 'segregation', S5: 'negative_balance_protection', S3: 'compensation' };
export function basis(b, v, k) {
  if (k.status === 'unknown') return null;
  const fs = b.offer?.field_sources || {}, f = FIELD[k.id];
  if (f) {
    const hit = [`offer.by_country.${v.country}.${f}`, `offer.by_entity.${v.entity.id}.${f}`, `entities.${v.entity.id}.${f}`, `offer.default.${f}`].map((p) => fs[p]).find(Boolean);
    if (hit) return { grade: 'quoted', label: "Quoted from the broker's own page", quote: hit.quote, url: hit.url };
  }
  if (k.id === 'P2') return { grade: 'quoted', label: 'Read from the app stores' };
  if (k.id === 'S7' && /lists "/.test(k.value)) return { grade: 'quoted', label: "Read from the regulator's own list" };
  if (k.id === 'S1' || k.id === 'S6' || k.id === 'P1' || k.id === 'P4' || k.id === 'O4') return { grade: 'research', label: 'Our research' };
  return { grade: 'research', label: 'Our research, not yet re-read at the source' };
}
