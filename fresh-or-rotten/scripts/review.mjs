import { load } from '../lib/data.js';
const d = load(); const byB = {};
for (const cc of Object.keys(d.countries)) for (const b of d.brokers) { const v = d.V[cc][b.id]; (byB[b.id] ||= []).push(`${cc}:${v.verdict === 'rotten' ? (v.byGate ? 'R[' + v.gates.map((g) => g.id).join('') + ']' : 'R' + v.freshness) : v.verdict === 'fresh' ? 'F' + v.freshness : v.verdict === 'unrated' ? 'u' + (v.completeness != null ? Math.round(v.completeness * 100) : '?') : 'n/a'}`); }
for (const [k, v] of Object.entries(byB)) console.log(k.padEnd(16), v.join(' '));
console.log('\nG1/G5 hits and non-list G2:');
const seen = new Set();
for (const cc of Object.keys(d.countries)) for (const b of d.brokers) { const v = d.V[cc][b.id]; for (const g of v.gates || []) { if (g.id === 'G3') continue; const key = b.id + g.id + g.detail; if (seen.has(key) || /lists "/.test(g.detail)) continue; seen.add(key); console.log(cc, b.id, g.id, g.detail.slice(0, 260), g.source); } }
