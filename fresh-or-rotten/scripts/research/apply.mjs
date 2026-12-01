// Step 4. Accept or reject what the extractors found. A value is written only if
//   (a) its quote appears word for word in the page we saved from that URL,
//   (b) that page names the legal entity the value is about, and
//   (c) the value has the right type.
// Everything else is rejected and logged. Usage: node scripts/research/apply.mjs [brokerId ...]
import fs from 'node:fs';
import path from 'node:path';
import { R, CACHE, FIELDS, B, norm, loadLedger, saveLedger, readJSON, writeJSON, brokerFile } from './lib.mjs';

const TODAY = new Date().toISOString().slice(0, 10);
const ledger = loadLedger();
const dir = path.join(R, 'findings');
const ids = process.argv.slice(2).length ? process.argv.slice(2) : fs.readdirSync(dir).filter((f) => f.endsWith('.json') && !f.endsWith('.applied.json')).map((f) => f.slice(0, -5));
const typeOk = (t, v) => (t === 'array' ? Array.isArray(v) && v.every((x) => typeof x === 'string') : t === 'number' ? typeof v === 'number' && Number.isFinite(v) && v >= 0 : typeof v === t);
let acc = 0, rej = 0;
for (const id of ids) {
  const f = readJSON(path.join(dir, id + '.json')); if (!f) continue;
  const b = readJSON(brokerFile(id)); const L = B(ledger, id);
  const tally = {}; for (const x of Object.values(b.serves)) if (x.entity) tally[x.entity] = (tally[x.entity] || 0) + 1;
  const mainEntity = Object.entries(tally).sort((x, y) => y[1] - x[1])[0]?.[0];
  const reject = (x, why) => { rej++; const st = (L.fields[x.path] ||= { attempts: 0 }); st.state = 'unresolved'; st.attempts++; st.last = TODAY; st.reason = why; console.log('  REJECT', id, x.path, '-', why); };
  for (const x of f.findings || []) {
    const parts = x.path.split('.'); const field = parts[parts.length - 1]; const spec = FIELDS[field];
    if (!spec) { reject(x, 'unknown field'); continue; }
    if (!typeOk(spec[0], x.value)) { reject(x, `value is not ${spec[0]}`); continue; }
    const pg = L.pages[x.url];
    if (!pg || pg.state !== 'ok') { reject(x, 'url is not a page we fetched'); continue; }
    const text = norm(fs.readFileSync(path.join(CACHE, id, pg.file), 'utf8'));
    if (!x.quote || norm(x.quote).length < 12 || !text.includes(norm(x.quote))) { reject(x, 'quote not found on the page'); continue; }
    const about = parts[0] === 'entities' ? parts[1] : parts[1] === 'by_entity' ? parts[2] : parts[1] === 'by_country' ? b.serves[parts[2]]?.entity : mainEntity;
    if (!about || !(pg.entities || []).includes(about)) { reject(x, `page does not name the entity it is about (${about || 'none'})`); continue; }
    // write
    if (parts[0] === 'entities') { const e = b.entities.find((z) => z.id === parts[1]); if (field === 'compensation') e.compensation = { value: x.value, detail: x.detail || '', source: x.url }; else e[field] = x.value; }
    else { let o = b; for (const k of parts.slice(0, -1)) o = (o[k] ||= {}); o[field] = x.value; }
    (b.offer.field_sources ||= {})[x.path] = { url: x.url, quote: x.quote, observed: TODAY };
    L.fields[x.path] = { state: 'filled', attempts: (L.fields[x.path]?.attempts || 0) + 1, last: TODAY, url: x.url };
    if (!pg.yielded.includes(field)) pg.yielded.push(field);
    try { for (const t of new URL(x.url).pathname.toLowerCase().split(/[^a-z]+/)) if (t.length > 3) ledger.tokens[t] = (ledger.tokens[t] || 0) + 1; } catch {}
    acc++;
  }
  for (const u of f.unresolved || []) { const st = (L.fields[u.path] ||= { attempts: 0 }); if (st.state !== 'filled') { st.state = 'unresolved'; st.attempts++; st.last = TODAY; st.reason = u.reason; } }
  for (const h of f.fetch_next || []) if (h && /^https:\/\//.test(h.url || '')) { (L.hints ||= []); if (!L.hints.some((z) => z.url === h.url)) L.hints.push({ url: h.url, topic: h.topic || 'payments', why: String(h.why || '').slice(0, 160), from: TODAY }); }
  b.observed = TODAY; writeJSON(brokerFile(id), b);
  fs.renameSync(path.join(dir, id + '.json'), path.join(dir, `${id}.${TODAY}.r${ledger.runs.length + 1}.applied.json`));
}
saveLedger(ledger);
console.log(`accepted ${acc}, rejected ${rej}`);
