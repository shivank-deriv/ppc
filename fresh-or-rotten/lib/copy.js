import { GATES, THRESHOLDS } from './methodology.js';

const pct = (x) => Math.round(x * 100);
export function reason(b, v, country) {
  const c = country.name;
  if (v.verdict === 'unavailable') return `${b.name} doesn't take new retail clients in ${c}.`;
  if (v.verdict === 'unrated' && v.reason === 'entity') return `We couldn't confirm which company would hold your money in ${c}. Until we can, we won't guess.`;
  if (v.verdict === 'unrated') return `We could verify only ${pct(v.completeness)}% of the score, and we need ${pct(THRESHOLDS.completeness)}% before we call it. So far it passes ${v.freshness}% of what we could check.`;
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
  return `It passes ${v.freshness}% of what we could check. You'd sign with ${v.entity.legal_name}, licensed by ${v.regulator.name}. ${lic}`.trim();
}

export function facts(b, v, country) {
  const get = (id) => v.checks.find((k) => k.id === id);
  const s1 = get('S1'), m1 = get('M1'), c1 = get('C1');
  const tri = (k) => (k.status === 'pass' ? true : k.status === 'fail' ? false : null);
  return [
    { ok: tri(s1), q: 'Is anyone serious watching them?', a: s1.status === 'pass' ? `Yes. ${v.regulator.name} licenses ${v.entity.legal_name}, the company you'd sign with.` : v.regulator.tier === 3 ? `Only an offshore regulator. You'd sign with ${v.entity.legal_name}, licensed by ${v.regulator.name}, not by a regulator in ${country.name}.` : `No. ${v.entity.legal_name} has no brokerage licence.` },
    { ok: tri(m1), q: 'Can I pay in and out the local way?', a: m1.status === 'pass' ? `Yes: ${m1.value}.` : m1.status === 'fail' ? 'No local bank, mobile money or e-wallet option found.' : "We haven't confirmed its local payment methods yet." },
    { ok: tri(c1), q: 'Is it cheap to trade?', a: c1.status === 'unknown' ? "We haven't confirmed its typical EURUSD cost yet." : `${c1.value}. Our line is 1.2 pips.` },
  ];
}
