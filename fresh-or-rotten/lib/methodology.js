// Fresh or Rotten methodology v0.1. Every weight and threshold in the spec lives in this file.
export const VERSION = '0.1';
export const DATA_DATE = '2026-12-01';
export const TRACKING_START = '2026-12-01';

export const THRESHOLDS = {
  fresh: 60,
  certified: 75,
  certifiedSafety: 70,
  completeness: 0.8,
  certifiedCompleteness: 0.9,
  certifiedDaysTracked: 90,
  hysteresisDays: 14,
  signalWindowMonths: 36,
  revocationWindowMonths: 24,
};

export const CATEGORIES = {
  safety: { name: 'Safety', points: 35 },
  costs: { name: 'Costs', points: 25 },
  money: { name: 'Money in and out', points: 20 },
  platform: { name: 'Platform and products', points: 10 },
  onboarding: { name: 'Onboarding and support', points: 10 },
};

export const GATES = [
  { id: 'G1', name: 'Fraud or clone warning', plain: 'A regulator has warned that this company is a fraud or a clone', rule: 'Any regulator warning classed as fraud, clone or impersonation names the entity or its domain.' },
  { id: 'G2', name: 'Home-regulator warning', plain: 'The regulator in your own country has warned against it', rule: "The user's own national regulator has warned against, banned or blocked the broker." },
  { id: 'G3', name: 'No licence', plain: 'The company that would hold your money has no brokerage licence anywhere', rule: 'The serving entity holds no brokerage licence anywhere (tier 0).' },
  { id: 'G4', name: 'Licence mismatch', plain: 'The licence it claims does not match the public register', rule: 'The licence number claimed does not match the legal name or domain on the register.' },
  { id: 'G5', name: 'Client-money event', plain: 'Insolvency, a recently revoked licence, or misused client money', rule: 'Open insolvency, a licence revoked in the last 24 months, or an enforcement finding of misused client funds.' },
];

// [id, category, points, pass condition, collected in v0.1 data]
const C = [
  ['S1', 'safety', 10, 'The company that would hold your money is licensed by a tier 1 or tier 2 regulator'],
  ['S2', 'safety', 5, "Its licence is live on the regulator's register and matches name and domain"],
  ['S3', 'safety', 4, "A compensation scheme or equivalent insurance covers this company's retail clients"],
  ['S4', 'safety', 3, "Client money is kept separate, as stated in this company's legal documents"],
  ['S5', 'safety', 3, 'Your balance cannot go below zero with this company'],
  ['S6', 'safety', 3, 'The brand has operated for at least 5 years'],
  ['S7', 'safety', 3, 'No fine, sanction or foreign "not authorised" warning on the group in 36 months'],
  ['S8', 'safety', 2, 'The parent is listed, bank-owned or publishes audited accounts'],
  ['S9', 'safety', 2, 'No deposit bonus that locks withdrawals behind trading volume'],
  ['C1', 'costs', 7, 'EURUSD all-in cost on the standard local account is 1.2 pips or less'],
  ['C2', 'costs', 4, 'A $20,000 S&P 500 CFD held one week costs no more than the frozen quarterly median'],
  ['C3', 'costs', 4, 'No withdrawal fee on the main local payment method'],
  ['C4', 'costs', 3, 'EURUSD overnight swap is at or better than the frozen quarterly median, or a swap-free account exists'],
  ['C5', 'costs', 3, 'Sampled spreads are within 20% of published typical spreads'],
  ['C6', 'costs', 2, 'No deposit fee'],
  ['C7', 'costs', 2, 'No inactivity fee in the first 12 months'],
  ['M1', 'money', 6, 'At least one local method: local-currency bank transfer, mobile money or a local e-wallet'],
  ['M2', 'money', 5, 'Under 10% of recent public reviews mention withdrawal problems'],
  ['M3', 'money', 4, 'Stated withdrawal processing is one business day or less'],
  ['M4', 'money', 3, 'Local-currency account, or conversion markup of 1% or less'],
  ['M5', 'money', 2, 'Minimum withdrawal is $10 equivalent or less'],
  ['P1', 'platform', 3, 'Offers MT4, MT5, cTrader or TradingView'],
  ['P2', 'platform', 3, 'App rated 4.0 or higher on both stores with at least 1,000 ratings each'],
  ['P3', 'platform', 2, 'Free demo account with no deposit'],
  ['P4', 'platform', 1, 'Offers FX majors, major indices and gold'],
  ['P5', 'platform', 1, 'Publishes an order execution policy'],
  ['O1', 'onboarding', 3, 'Minimum deposit is $50 equivalent or less'],
  ['O2', 'onboarding', 3, 'Live chat answers a scripted probe within 5 minutes'],
  ['O3', 'onboarding', 2, 'Fully digital onboarding that accepts the local national ID'],
  ['O4', 'onboarding', 2, 'Support in a main local language'],
];
export const CHECKS = C.map(([id, category, points, text]) => ({ id, category, points, text }));

// Checks whose collectors are not running yet. They are reported as unknown for every broker.
export const NOT_COLLECTED = {
  C2: 'The quarterly median is frozen once the index-CFD price collector has run for a full quarter.',
  C5: 'Needs the weekly spread sampler, which is not live yet.',
  M2: 'Needs the public-review collector and a rule against review bombing.',
  O2: 'Needs the monthly scripted chat probe.',
};

export const TIERS = [
  { tier: 1, meaning: 'Strict conduct rules and a compensation scheme' },
  { tier: 2, meaning: 'Real supervision, weaker protection or enforcement' },
  { tier: 3, meaning: 'Offshore licence' },
  { tier: 0, meaning: 'Registration only or none' },
];
