import { load } from '../lib/data.js';
const d = load(); const [id, cc] = process.argv.slice(2); const v = d.V[cc][id];
console.log(v.verdict, v.freshness, v.safety, v.completeness, v.entity?.legal_name, v.resolution?.confidence, v.resolution?.note);
for (const k of v.checks) console.log(k.id, String(k.points).padStart(2), k.status.padEnd(7), k.value, k.source || '');
