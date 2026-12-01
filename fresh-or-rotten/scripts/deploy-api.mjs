// Deploys this directory through the Vercel REST API (for environments where the CLI cannot log in).
// Auth is expected to be supplied by the network layer or VERCEL_TOKEN. Usage: node scripts/deploy-api.mjs [production]
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';

const TEAM = process.env.VERCEL_TEAM_ID || '';
const target = process.argv[2] === 'production' ? 'production' : undefined;
const q = TEAM ? `?teamId=${TEAM}` : '';
const headers = process.env.VERCEL_TOKEN ? { Authorization: `Bearer ${process.env.VERCEL_TOKEN}` } : {};
const SKIP = new Set(['node_modules', '.next', '.vercel', '.git']);

const files = [];
(function walk(dir) {
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    if (SKIP.has(e.name) || e.name.startsWith('.env')) continue;
    const p = path.join(dir, e.name);
    if (e.isDirectory()) walk(p); else files.push(p);
  }
})('.');

const manifest = [];
for (const f of files) {
  const buf = fs.readFileSync(f);
  const sha = crypto.createHash('sha1').update(buf).digest('hex');
  const r = await fetch(`https://api.vercel.com/v2/files${q}`, { method: 'POST', headers: { ...headers, 'Content-Type': 'application/octet-stream', 'x-vercel-digest': sha }, body: buf });
  if (!r.ok) { console.error('upload failed', f, r.status, (await r.text()).slice(0, 300)); process.exit(1); }
  manifest.push({ file: f.split(path.sep).join('/'), sha, size: buf.length });
}
console.log('uploaded', manifest.length, 'files');

const body = { name: 'fresh-or-rotten', files: manifest, projectSettings: { framework: 'nextjs' }, ...(target ? { target } : {}) };
const r = await fetch(`https://api.vercel.com/v13/deployments${q}${q ? '&' : '?'}skipAutoDetectionConfirmation=1`, { method: 'POST', headers: { ...headers, 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
const j = await r.json();
if (!r.ok) { console.error('deploy failed', r.status, JSON.stringify(j).slice(0, 600)); process.exit(1); }
console.log('id', j.id, 'url', 'https://' + j.url, 'state', j.readyState);

for (let i = 0; i < 90; i++) {
  await new Promise((s) => setTimeout(s, 5000));
  const d = await (await fetch(`https://api.vercel.com/v13/deployments/${j.id}${q}`, { headers })).json();
  if (['READY', 'ERROR', 'CANCELED'].includes(d.readyState)) { console.log('final', d.readyState, 'https://' + d.url, (d.alias || []).join(' '), d.errorMessage || ''); process.exit(d.readyState === 'READY' ? 0 : 1); }
}
console.log('still building');
