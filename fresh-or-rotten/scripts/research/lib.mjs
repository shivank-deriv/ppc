// Shared pieces of the research loop: gaps -> crawl -> extract (agents) -> apply -> report.
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';

export const ROOT = process.cwd();
export const R = path.join(ROOT, 'research');
export const CACHE = path.join(R, 'cache');
export const LEDGER = path.join(R, 'ledger.json');
export const readJSON = (f, d) => (fs.existsSync(f) ? JSON.parse(fs.readFileSync(f, 'utf8')) : d);
export const writeJSON = (f, v) => { fs.mkdirSync(path.dirname(f), { recursive: true }); fs.writeFileSync(f, JSON.stringify(v, null, 1) + '\n'); };
export const brokerFile = (id) => path.join(ROOT, 'data', 'brokers', id + '.json');
export const brokerIds = () => fs.readdirSync(path.join(ROOT, 'data', 'brokers')).filter((f) => f.endsWith('.json')).map((f) => f.slice(0, -5));
export const hash = (s) => crypto.createHash('sha1').update(s).digest('hex').slice(0, 12);
export const norm = (s) => String(s).toLowerCase().replace(/[‘’]/g, "'").replace(/[“”]/g, '"').replace(/\s+/g, ' ').trim();
export const loadLedger = () => readJSON(LEDGER, { runs: [], brokers: {}, tokens: {}, blockedHosts: {} });
export const saveLedger = (l) => writeJSON(LEDGER, l);
export const B = (l, id) => (l.brokers[id] ||= { pages: {}, fields: {} });

// Every field the loop may fill: type, the check it feeds, that check's points, and the page topics likely to hold it.
export const FIELDS = {
  min_deposit_usd: ['number', 'O1', 3, ['accounts', 'payments']],
  eurusd_allin_pips: ['number', 'C1', 7, ['fees', 'accounts']],
  swap_free: ['boolean', 'C4', 3, ['accounts', 'fees']],
  withdrawal_fee: ['boolean', 'C3', 4, ['payments', 'fees']],
  deposit_fee: ['boolean', 'C6', 2, ['payments', 'fees']],
  inactivity_fee_first_12m: ['boolean', 'C7', 2, ['fees', 'legal']],
  withdrawal_processing_hours: ['number', 'M3', 4, ['payments']],
  min_withdrawal_usd: ['number', 'M5', 2, ['payments']],
  execution_policy_published: ['boolean', 'P5', 1, ['legal']],
  deposit_bonus_lockin: ['boolean', 'S9', 2, ['bonus', 'legal']],
  demo_free: ['boolean', 'P3', 2, ['accounts']],
  digital_onboarding: ['boolean', 'O3', 2, ['accounts']],
  local_methods: ['array', 'M1', 6, ['payments']],
  local_currency_account: ['boolean', 'M4', 3, ['accounts', 'payments']],
  accepts_local_id: ['boolean', 'O3', 2, ['accounts']],
  conversion_markup_pct: ['number', 'M4', 3, ['fees', 'payments']],
  segregation: ['boolean', 'S4', 3, ['legal']],
  negative_balance_protection: ['boolean', 'S5', 3, ['legal', 'accounts']],
  compensation: ['boolean', 'S3', 4, ['legal']],
};
export const COUNTRY_FIELDS = ['local_methods', 'local_currency_account', 'accepts_local_id'];
export const ENTITY_FIELDS = ['segregation', 'negative_balance_protection', 'compensation'];
export const EXHAUSTED_AFTER = 2; // attempts with first-party pages before a field is parked for another source

export const TOPICS = {
  payments: /deposit|withdraw|funding|payment|transfer/i,
  fees: /fee|charges|cost|pricing|spread|commission|swap/i,
  accounts: /account-type|accounts|account|compare|islamic|swap-free|demo/i,
  legal: /legal|document|regulat|licen|protection|safety|security|policy|terms|why-/i,
  bonus: /bonus|promotion|promo/i,
};
