// Step 1. Which missing fields block verdicts? Writes research/queue.json, highest unlock value first.
// Usage: node scripts/research/gaps.mjs [brokerId ...]
import { load } from '../../lib/data.js';
import { FIELDS, COUNTRY_FIELDS, ENTITY_FIELDS, EXHAUSTED_AFTER, R, loadLedger, writeJSON, B } from './lib.mjs';
import path from 'node:path';

const only = process.argv.slice(2);
const d = load(); const ledger = loadLedger(); const queue = [];
for (const b of d.brokers) {
  if (only.length && !only.includes(b.id)) continue;
  const served = Object.keys(d.countries).filter((cc) => d.V[cc][b.id].entity);
  if (!served.length) continue;
  const orders = {}; const parked = [];
  const add = (p, f, n) => {
    const st = B(ledger, b.id).fields[p];
    if (st && st.state === 'unresolved' && st.attempts >= EXHAUSTED_AFTER) { parked.push(p); return; }
    // Learned in run 2: safety fields change the score but not completeness, and completeness is what blocks a verdict.
    const w = FIELDS[f][1].startsWith('S') ? 0.3 : 1;
    orders[p] = (orders[p] || 0) + FIELDS[f][2] * n * w;
  };
  const def = b.offer.default || {};
  for (const f of Object.keys(FIELDS)) {
    if (COUNTRY_FIELDS.includes(f) || ENTITY_FIELDS.includes(f) || f === 'conversion_markup_pct') continue;
    if (def[f] == null) add(`offer.default.${f}`, f, served.length);
  }
  for (const cc of served) {
    const o = d.V[cc][b.id].offer;
    for (const f of COUNTRY_FIELDS) if (o[f] == null) add(`offer.by_country.${cc}.${f}`, f, 1);
  }
  const ents = [...new Set(served.map((cc) => d.V[cc][b.id].entity.id))];
  for (const id of ents) {
    const e = b.entities.find((x) => x.id === id); const n = served.filter((cc) => d.V[cc][b.id].entity.id === id).length;
    if (e.segregation == null) add(`entities.${id}.segregation`, 'segregation', n);
    if (e.negative_balance_protection == null) add(`entities.${id}.negative_balance_protection`, 'negative_balance_protection', n);
    if ((e.compensation || {}).value == null) add(`entities.${id}.compensation`, 'compensation', n);
  }
  const fields = Object.entries(orders).sort((x, y) => y[1] - x[1]).map(([path_, value]) => ({ path: path_, type: FIELDS[path_.split('.').pop()][0], unlocks: Math.round(value * 10) / 10, movesCompleteness: !FIELDS[path_.split('.').pop()][1].startsWith('S') }));
  const unrated = served.filter((cc) => d.V[cc][b.id].verdict === 'unrated');
  const need = unrated.map((cc) => Math.max(0, Math.ceil(80 - d.V[cc][b.id].completeness * 100)));
  queue.push({ broker: b.id, name: b.name, domains: b.domains, served, entities: ents, unrated: unrated.length, pointsToVerdict: need.length ? Math.min(...need) : 0, value: fields.reduce((s, f) => s + f.unlocks, 0), fields, parked });
}
queue.sort((a, b) => (b.unrated > 0) - (a.unrated > 0) || a.pointsToVerdict - b.pointsToVerdict || b.value - a.value);
writeJSON(path.join(R, 'queue.json'), queue);
for (const q of queue) console.log(q.broker.padEnd(16), `unrated in ${String(q.unrated).padStart(2)}`, `needs ${String(q.pointsToVerdict).padStart(2)} pts`, `${q.fields.length} open`, q.parked.length ? `${q.parked.length} parked` : '');
