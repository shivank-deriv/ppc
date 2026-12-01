// Step 2. Read each broker's own site and keep the text. No search engine, no model.
// Usage: node scripts/research/crawl.mjs <brokerId ...>
// Learns across runs: pages that produced accepted findings are fetched first, link words that
// paid off on other brokers raise a link's score, and pages that failed twice are not retried.
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { CACHE, TOPICS, B, hash, loadLedger, saveLedger, readJSON, brokerFile } from './lib.mjs';
const { chromium } = createRequire(import.meta.url)('playwright');

const MAX_PAGES = 16, PER_TOPIC = 3, TODAY = new Date().toISOString().slice(0, 10);
const KEY = /image labels on this page|deposit|withdraw|fee|spread|minimum|inactiv|dormant|swap|islamic|bonus|processing|business day|hours|segregat|negative balance|compensation|execution policy|m-pesa|mpesa|bank transfer|pix|upi|spei|pse|e-wallet|local|pips|commission/i;
const FORCE = process.argv.includes('--force');
const ids = process.argv.slice(2).filter((a) => !a.startsWith('--'));
const ledger = loadLedger();
const site = (h) => h.replace(/^www\./, '');
// Exact legal-name match, so "X Markets Limited" does not match inside "X Markets Kenya Limited".
const canon = (t) => ' ' + t.toLowerCase().replace(/\blimited\b/g, 'ltd').replace(/\bproprietary\b/g, 'pty').replace(/[^a-z0-9 ]/g, ' ').replace(/\s+/g, ' ').trim() + ' ';
export const mentions = (text, e) => canon(text).includes(canon(e.legal_name));
const NOISE = /insight|blog|news|analysis|learn|education|academy|glossary|press|career|webinar|market-|markets\/|instrument|symbols?\//i;
const browser = await chromium.launch();

async function grab(ctx, url) {
  const p = await ctx.newPage();
  const blocked = new Set();
  p.on('requestfailed', (r) => { try { const u = new URL(r.url()); if (r.isNavigationRequest()) blocked.add(u.hostname); } catch {} });
  try {
    const r = await p.goto(url, { waitUntil: 'domcontentloaded', timeout: 30000 });
    await p.waitForLoadState('networkidle', { timeout: 8000 }).catch(() => {});
    // Open accordions and FAQs: the fee and payment answers usually sit inside them.
    await p.evaluate(() => { document.querySelectorAll('details').forEach((d) => (d.open = true)); [...document.querySelectorAll('[aria-expanded="false"]')].filter((el) => !el.closest('nav, header') && el.tagName !== 'A').slice(0, 60).forEach((el) => { try { el.click(); } catch {} }); }).catch(() => {});
    await p.waitForTimeout(1500);
    const title = await p.title();
    const status = r ? r.status() : 0;
    if (/just a moment|attention required|access denied|are you a robot/i.test(title) || status === 403 || status === 429) return { state: 'blocked', status, final: p.url() };
    if (status >= 400) return { state: 'error', status, final: p.url() };
    const text = await p.evaluate(() => { const alts = [...new Set([...document.images].map((i) => (i.alt || '').trim()).filter((a) => a.length > 2 && a.length < 60))]; return document.body.innerText + (alts.length ? '\n\nImage labels on this page: ' + alts.join(' | ') : ''); });
    const links = await p.$$eval('a[href]', (as) => as.map((a) => ({ href: a.href, text: (a.innerText || a.getAttribute('aria-label') || '').trim().slice(0, 80) })));
    const alts = await p.$$eval('link[rel="alternate"][hreflang]', (ls) => ls.map((l) => ({ href: l.href, text: l.hreflang })));
    return { state: 'ok', status, final: p.url(), title, text, links, alts };
  } catch (e) {
    return { state: 'error', status: 0, error: String(e.message).split('\n')[0].slice(0, 140), hosts: [...blocked] };
  } finally { await p.close(); }
}

for (const id of ids) {
  const b = readJSON(brokerFile(id)); const L = B(ledger, id);
  // Learned: a site that refused us on two runs will refuse a third. Skip unless forced (e.g. from another network).
  if (!FORCE && (L.homeFails || 0) >= 2) { console.log(id.padEnd(16), 'SKIPPED: site refused this network on', L.homeFails, 'runs; rerun with --force from another network'); continue; }
  const dir = path.join(CACHE, id); fs.mkdirSync(dir, { recursive: true });
  const own = new Set(b.domains.map(site));
  const serving = [...new Set(Object.values(b.serves).map((x) => x.entity).filter(Boolean))].map((eid) => b.entities.find((e) => e.id === eid)).filter(Boolean);
  const tally = {}; for (const x of Object.values(b.serves)) if (x.entity) tally[x.entity] = (tally[x.entity] || 0) + 1;
  serving.sort((x, y) => tally[y.id] - tally[x.id]);
  const ctx = await browser.newContext({ userAgent: 'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0 Safari/537.36', locale: 'en-US' });
  await ctx.route(/\.(png|jpe?g|gif|webp|svg|woff2?|ttf|mp4|webm)(\?|$)/, (r) => r.abort());
  const save = (url, topic, res) => {
    const prev = L.pages[url] || { fails: 0, yielded: [] };
    if (res.state !== 'ok' || res.text.length < 400) { L.pages[url] = { ...prev, topic, state: res.state === 'ok' ? 'thin' : res.state, status: res.status, error: res.error, fails: prev.fails + 1, at: TODAY }; return false; }
    const file = hash(url) + '.txt';
    fs.writeFileSync(path.join(dir, file), res.text);
    // Links seen on the page, so an extractor can name real addresses for the next crawl.
    fs.writeFileSync(path.join(dir, file.replace('.txt', '.links.txt')), [...new Map((res.links || []).filter((l) => /^https:/.test(l.href)).map((l) => [l.href.split('#')[0], l.text.replace(/\s+/g, ' ')])).entries()].map(([h, t]) => `${t} -> ${h}`).join('\n'));
    if (prev.bytes !== res.text.length) L.fresh = true; // new or changed evidence
    L.pages[url] = { ...prev, topic, state: 'ok', status: res.status, bytes: res.text.length, file, title: res.title, entities: serving.filter((e) => mentions(res.text, e)).map((e) => e.id), fails: 0, at: TODAY };
    return true;
  };
  // 1. Home page, for links.
  let home = null;
  for (const dom of b.domains) for (const u of [`https://www.${site(dom)}/`, `https://${site(dom)}/`]) {
    if (home) break;
    const res = await grab(ctx, u);
    if (res.state === 'ok') { home = res; save(res.final, 'home', res); try { const h = new URL(res.final).hostname; if (!own.has(site(h))) (ledger.blockedHosts[h] ||= { reason: 'redirect target', brokers: [] }).brokers.push(id); } catch {} }
    else { L.pages[u] = { ...(L.pages[u] || { yielded: [] }), topic: 'home', state: res.state, status: res.status, error: res.error, fails: ((L.pages[u] || {}).fails || 0) + 1, at: TODAY }; for (const h of res.hosts || []) (ledger.blockedHosts[h] ||= { reason: 'navigation failed', brokers: [] }).brokers.push(id); }
  }
  // 1b. A brand runs several sites. Find the variant that names the company actually serving these countries.
  L.entry ||= {};
  const main = serving[0];
  if (home && main && !mentions(home.text, main)) {
    let found = null;
    if (L.entry[main.id]) { const res = await grab(ctx, L.entry[main.id]); if (res.state === 'ok' && mentions(res.text, main)) found = res; }
    if (!found) {
      const pref = /(^|[-_/])(int|intl|global|row|en|af|africa|asia|latam|ke|ng|za|sc|mu|bs|vu|bz)([-_/]|$)/i;
      const alts = [...home.alts, ...home.links.filter((l) => { try { return new URL(l.href).pathname.split('/').filter(Boolean).length === 1; } catch { return false; } })]
        .filter((l) => { try { const h = site(new URL(l.href).hostname); return [...own].some((o) => h === o || h.endsWith('.' + o)); } catch { return false; } })
        .sort((x, y) => (pref.test(y.href + ' ' + y.text) ? 1 : 0) - (pref.test(x.href + ' ' + x.text) ? 1 : 0));
      const seen = new Set();
      for (const a of alts) { if (seen.size >= 8) break; if (seen.has(a.href)) continue; seen.add(a.href); const res = await grab(ctx, a.href); if (res.state === 'ok' && mentions(res.text, main)) { found = res; break; } }
    }
    if (found) { L.entry[main.id] = found.final; home = found; save(found.final, 'home', found); }
    else L.entryMissing = { entity: main.id, at: TODAY, note: `No site variant names ${main.legal_name}. Pages fetched describe another entity and will be rejected by apply.` };
  } else if (home && main) { L.entry[main.id] = home.final; delete L.entryMissing; }
  // 1c. A hinted entry page (topic 'home') is another way in: fetch it and follow its links too.
  for (const h of (L.hints || []).filter((z) => z.topic === 'home')) { const res = await grab(ctx, h.url); if (res.state === 'ok') { save(res.final, 'home', res); home = home ? { ...home, links: [...res.links, ...home.links] } : res; } }
  // 2. Candidates: pages that paid off before, then scored links.
  const cand = new Map();
  for (const [u, pg] of Object.entries(L.pages)) if (pg.yielded?.length && pg.topic !== 'home') cand.set(u, { topic: pg.topic, score: 100 + pg.yielded.length });
  for (const h of L.hints || []) if ((L.pages[h.url]?.fails || 0) < 2 && L.pages[h.url]?.at !== TODAY) cand.set(h.url, { topic: h.topic || 'payments', score: 90 });
  for (const l of home?.links || []) {
    let u; try { u = new URL(l.href); } catch { continue; }
    if (!/^https?:$/.test(u.protocol) || /\.(pdf|zip|apk|exe)$/i.test(u.pathname) || NOISE.test(u.pathname)) continue;
    const h = site(u.hostname); if (![...own].some((o) => h === o || h.endsWith('.' + o))) continue;
    u.hash = ''; const key = u.toString(); const hay = u.pathname + ' ' + l.text;
    if ((L.pages[key]?.fails || 0) >= 2) continue; // dead: failed twice
    for (const [topic, re] of Object.entries(TOPICS)) {
      if (!re.test(hay)) continue;
      let score = (re.test(u.pathname) ? 2 : 0) + (re.test(l.text) ? 1 : 0) - u.pathname.split('/').length * 0.1;
      for (const t of u.pathname.toLowerCase().split(/[^a-z]+/)) score += Math.min(3, (ledger.tokens[t] || 0) * 0.5); // learned link words
      const cur = cand.get(key); if (!cur || cur.score < score) cand.set(key, { topic, score });
    }
  }
  const picked = []; const per = {};
  for (const [u, c] of [...cand].sort((x, y) => y[1].score - x[1].score)) { if (picked.length >= MAX_PAGES) break; if ((per[c.topic] = (per[c.topic] || 0) + 1) > PER_TOPIC && c.score < 100) continue; picked.push([u, c.topic]); }
  let ok = 0;
  for (const [u, topic] of picked) { const res = await grab(ctx, u); if (save(u, topic, res)) ok++; }
  // 3. Digest: only the lines an extractor needs, each under its source URL.
  let digest = `# ${b.name} — first-party pages fetched ${TODAY}\n`;
  for (const [u, pg] of Object.entries(L.pages)) {
    if (pg.state !== 'ok' || pg.at !== TODAY || !(pg.entities || []).length) continue;
    const lines = fs.readFileSync(path.join(dir, pg.file), 'utf8').split('\n').map((s) => s.trim()).filter(Boolean);
    const keep = new Set(); lines.forEach((s, i) => { if (KEY.test(s) && s.length < 600) { keep.add(i); if (i) keep.add(i - 1); if (i + 1 < lines.length) keep.add(i + 1); } });
    let body = [...keep].sort((x, y) => x - y).map((i) => lines[i]).join('\n'); if (body.length > 7000) body = body.slice(0, 7000) + '\n[cut; full text in ' + pg.file + ']';
    if (body) digest += `\n## ${pg.topic} | ${u}\n(names entity: ${(pg.entities || []).join(', ') || 'NONE of the serving entities'})\n(full text: research/cache/${id}/${pg.file}; links on this page: research/cache/${id}/${pg.file.replace('.txt', '.links.txt')})\n${body}\n`;
  }
  fs.writeFileSync(path.join(dir, 'digest.md'), digest);
  // New evidence reopens parked fields: they were parked against the old pages, not these.
  if (L.fresh) { for (const f of Object.values(L.fields)) if (f.state === 'unresolved') f.attempts = Math.min(f.attempts, 1); delete L.fresh; }
  L.homeFails = home ? 0 : (L.homeFails || 0) + 1;
  L.lastCrawl = { at: TODAY, home: !!home, tried: picked.length, ok, digestBytes: digest.length };
  console.log(id.padEnd(16), home ? (L.entryMissing ? 'WRONG ENTITY SITE' : 'home ok') : 'HOME FAILED', `pages ${ok}/${picked.length}`, `digest ${digest.length}b`);
  await ctx.close(); saveLedger(ledger);
}
await browser.close();
