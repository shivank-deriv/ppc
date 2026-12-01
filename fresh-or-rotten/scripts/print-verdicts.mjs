import { load, ranked } from '../lib/data.js';
const { countries } = load();
const tally = {};
for (const cc of Object.keys(countries)) {
  const rows = ranked(cc);
  console.log(`\n== ${countries[cc].name}`);
  for (const { b, v } of rows) {
    tally[v.verdict] = (tally[v.verdict] || 0) + 1;
    if (process.argv[2] && process.argv[2] !== cc) continue;
    console.log(`${v.verdict.padEnd(11)} ${b.name.padEnd(18)} ${v.freshness ?? '-'}% safety ${v.safety ?? '-'}% compl ${v.completeness != null ? Math.round(v.completeness * 100) : '-'}% ${v.entity ? v.entity.regulator : ''} ${(v.gates || []).map((g) => g.id).join(',')}`);
  }
}
console.log(tally);
