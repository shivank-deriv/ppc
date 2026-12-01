import fs from 'node:fs';
import path from 'node:path';
import { verdict } from './engine.js';
import { VERSION, DATA_DATE } from './methodology.js';
import { brief } from './copy.js';

const dir = path.join(process.cwd(), 'data');
const read = (f) => JSON.parse(fs.readFileSync(path.join(dir, f), 'utf8'));

let cache;
export function load() {
  if (cache) return cache;
  const regulators = read('regulators.json');
  const countries = read('countries.json');
  const excluded = read('excluded.json');
  const homeWarnings = read('home-warnings.json');
  const appRatings = read('app-ratings.json');
  const brokers = fs.readdirSync(path.join(dir, 'brokers')).filter((f) => f.endsWith('.json')).map((f) => read('brokers/' + f)).sort((a, b) => a.name.localeCompare(b.name));
  const ctx = { regulators, countries, homeWarnings: homeWarnings.entries, appRatings, version: VERSION, today: DATA_DATE };
  const V = {};
  for (const cc of Object.keys(countries)) { countries[cc].code = cc; V[cc] = {}; for (const b of brokers) V[cc][b.id] = verdict(b, cc, ctx); }
  cache = { regulators, countries, excluded, homeWarnings, brokers, V, bySlug: Object.fromEntries(Object.entries(countries).map(([k, c]) => [c.slug, k])) };
  return cache;
}

export const ORDER = { certified: 0, fresh: 1, rotten: 2, unrated: 3, unavailable: 4 };
export function ranked(cc) {
  const { brokers, V } = load();
  return brokers.map((b) => ({ b, v: V[cc][b.id] })).sort((x, y) =>
    ORDER[x.v.verdict] - ORDER[y.v.verdict] || (y.v.freshness ?? -1) - (x.v.freshness ?? -1) || (y.v.safety ?? -1) - (x.v.safety ?? -1) || x.b.name.localeCompare(y.b.name));
}
// Small serialisable index for client components.
export function index() {
  const { countries, brokers, V } = load();
  const out = {};
  for (const cc of Object.keys(countries)) out[cc] = ranked(cc).map(({ b, v }) => ({ id: b.id, name: b.name, v: v.verdict, why: brief(b, v, countries[cc]), f: v.freshness ?? null, s: v.safety ?? null, min: v.offer?.min_deposit_usd ?? null, local: Array.isArray(v.offer?.local_methods) && v.offer.local_methods.length > 0, cost: v.offer?.eurusd_allin_pips ?? null }));
  return out;
}
