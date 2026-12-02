import { GATES, THRESHOLDS } from './methodology.js';

const pct = (x) => Math.round(x * 100);
export function reason(b, v, country) {
  const c = country.name;
  if (v.verdict === 'unavailable') return `${b.name} doesn't take new retail clients in ${c}.`;
  if (v.verdict === 'unrated' && v.reason === 'entity') return `We couldn't confirm which company would hold your money in ${c}. Until we can, we won't guess.`;
  if (v.verdict === 'unrated') return `We haven't checked enough to call it. Here's what we do know: you'd sign with ${v.entity.legal_name}, ${v.regulator.tier === 3 ? `which holds only an offshore licence` : v.regulator.tier ? `licensed by ${v.regulator.name}` : 'which has no licence'}${v.gates.length ? '' : ', and we found no regulator warning against it'}.`;
  const lic = v.regulator.tier === 3 ? `That's an offshore licence, so your protection is thin.` : '';
  if (v.verdict === 'rotten' && v.byGate) {
    const g = v.gates[0];
    if (g.id === 'G3') return `${v.resolution.confidence === 'low' ? 'As far as we can tell, the' : 'The'} company you'd sign with${v.resolution.confidence === 'low' ? ' is' : ','} ${v.entity.legal_name}${v.resolution.confidence === 'low' ? ', which' : ','} has no brokerage licence anywhere. If something goes wrong, there's nobody to complain to.`;
    if (g.id === 'G2') return `The regulator in ${c} has put ${b.name} on its public warning list. Where you live, that settles it.`;
    if (g.id === 'G1') return `A regulator has warned that this company is a fraud or a clone. Walk away.`;
    if (g.id === 'G4') return `The licence it claims doesn't match the public register.`;
    return `There's a client-money event on record: ${GATES.find((x) => x.id === g.id).plain.toLowerCase()}.`;
  }
  const fails = v.checks.filter((k) => k.counted && k.scored === 'fail').sort((x, y) => y.points - x.points);
  if (v.verdict === 'rotten') return `It passes only ${v.freshness}% of what we could check, and we need ${THRESHOLDS.fresh}%. ${lic || (fails[0] ? `Biggest miss: ${fails[0].text.toLowerCase()}.` : '')}`;
  return v.regulator.tier === 3 ? `It does most things right, but you'd sign with ${v.entity.legal_name}, which holds only an offshore licence. Good service, thin protection.` : `You'd sign with ${v.entity.legal_name}, licensed by ${v.regulator.name}, and it does most things right.`;
}

export function licence(v, country) {
  const r = v.regulator;
  if (!r || r.tier === 0) return 'No brokerage licence';
  if (r.tier === 3) return 'Offshore licence';
  return r.country === country.code ? `Licensed in ${country.name}` : `Licensed by ${r.name}`;
}

// Four words for a list row: the single most useful thing we know.
export function brief(b, v, country) {
  if (v.verdict === 'unavailable') return "Doesn't take clients here";
  if (v.verdict === 'unrated' && v.reason === 'entity') return "Can't confirm who'd hold your money";
  if (v.verdict === 'rotten' && v.byGate) {
    const g = v.gates[0].id;
    return g === 'G2' ? 'On the regulator\'s warning list' : g === 'G3' ? 'No brokerage licence' : g === 'G1' ? 'Fraud or clone warning' : g === 'G4' ? "Licence doesn't match the register" : 'Client-money event on record';
  }
  if (v.verdict === 'rotten') return 'Fails too many checks';
  return licence(v, country);
}

export function facts(b, v, country) {
  const get = (id) => v.checks.find((k) => k.id === id);
  const s1 = get('S1'), s7 = get('S7'), m1 = get('M1'), c1 = get('C1');
  const tri = (k) => (k.status === 'pass' ? true : k.status === 'fail' ? false : null);
  const warned = v.gates.some((g) => g.id === 'G1' || g.id === 'G2');
  return [
    { ok: tri(s1), q: 'Is anyone serious watching them?', a: s1.status === 'pass' ? `Yes. ${v.regulator.name} licenses the company you'd sign with.` : v.regulator.tier === 3 ? `Only an offshore regulator: ${v.regulator.name}. If there's a dispute, you'd be arguing it far from ${country.name}.` : `No. The company you'd sign with has no brokerage licence.` },
    { ok: warned ? false : tri(s7), q: 'Has a regulator warned about it?', a: warned ? `Yes. ${v.gates.find((g) => g.id === 'G1' || g.id === 'G2').detail}` : s7.status === 'fail' ? `Not in ${country.name}, but elsewhere: ${s7.value}.` : `None that we found${country.home_list ? `, and it isn't on the ${country.name} regulator's warning list` : ''}.` },
    { ok: tri(m1), q: 'Can I pay in and out the local way?', a: m1.status === 'pass' ? `Yes: ${m1.value}.` : m1.status === 'fail' ? 'No local bank, mobile money or e-wallet option found.' : "We haven't confirmed this yet." },
    { ok: tri(c1), q: 'Is it cheap to trade?', a: c1.status === 'unknown' ? "We haven't confirmed its typical cost yet." : `${c1.status === 'pass' ? 'Yes' : 'No'}. EURUSD costs about ${c1.value.replace(' pips on', ' pips on the').replace(/^1 pips/, '1 pip')}. Our line is 1.2.` },
  ];
}
