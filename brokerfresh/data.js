/*
  BrokerFresh — sample data.

  EVERY BROKER IN THIS FILE IS FICTIONAL. Names, fees, scores and reviews are
  illustrative only and describe no real firm. Replace this file with real test
  results before any public launch.

  Scores are never typed in here. Each broker lists how many tests it failed per
  category (plus specific failures and Rotten triggers); app.js derives the
  pass/fail result for each of the 100 tests, then the scores and verdicts.
*/
window.BF = {
  sample: true,

  country: {
    code: "UK",
    name: "United Kingdom",
    currency: "GBP",
    regulator: "FCA",
    regulatorLong: "Financial Conduct Authority",
    scheme: "FSCS",
    schemeLimit: 85000,
    taxAccount: "Stocks and Shares ISA"
  },

  categories: [
    { id: "costs",    name: "Costs",                       weightNote: "25 tests" },
    { id: "safety",   name: "Safety and regulation",       weightNote: "20 tests" },
    { id: "opening",  name: "Opening and funding",         weightNote: "10 tests" },
    { id: "withdraw", name: "Getting money out",           weightNote: "10 tests" },
    { id: "products", name: "Products and account types",  weightNote: "10 tests" },
    { id: "platform", name: "Platform and app",            weightNote: "10 tests" },
    { id: "support",  name: "Customer support",            weightNote: "10 tests" },
    { id: "honesty",  name: "Honesty",                     weightNote: "5 tests" }
  ],

  // gate: part of the safety gate. trader: only matters to active traders,
  // so it carries no weight in the First-timer and Long-term Fit scores.
  tests: [
    { id: "C01", cat: "costs", t: "Yearly cost of a £100/month index-fund plan at a £10,000 balance is in the cheapest half of the market" },
    { id: "C02", cat: "costs", t: "Platform or custody fee is 0.25% a year or less at a £10,000 balance" },
    { id: "C03", cat: "costs", t: "Platform fee is capped or flat for balances over £50,000" },
    { id: "C04", cat: "costs", t: "UK share and ETF trades cost £5 or less" },
    { id: "C05", cat: "costs", t: "Regular monthly purchases are free" },
    { id: "C06", cat: "costs", t: "Fund purchases cost £1.50 or less" },
    { id: "C07", cat: "costs", t: "US share trades cost £5 or less before currency conversion" },
    { id: "C08", cat: "costs", t: "Currency conversion fee is 0.5% or less" },
    { id: "C09", cat: "costs", t: "No inactivity fee" },
    { id: "C10", cat: "costs", t: "No fee to withdraw cash" },
    { id: "C11", cat: "costs", t: "No fee to transfer investments out" },
    { id: "C12", cat: "costs", t: "No fee to close the account" },
    { id: "C13", cat: "costs", t: "No charge for real-time UK share prices" },
    { id: "C14", cat: "costs", t: "Annual tax and cost statements are free" },
    { id: "C15", cat: "costs", t: "The ISA carries no extra wrapper fee" },
    { id: "C16", cat: "costs", t: "Dividend reinvestment costs £1 or less" },
    { id: "C17", cat: "costs", t: "Trades placed by phone cost £30 or less" },
    { id: "C18", cat: "costs", t: "Interest is paid on uninvested cash" },
    { id: "C19", cat: "costs", t: "Cash interest is at least half of Bank Rate" },
    { id: "C20", cat: "costs", t: "No fee to deposit by bank transfer or debit card" },
    { id: "C21", cat: "costs", t: "Fractional purchases cost the same as whole shares" },
    { id: "C22", cat: "costs", t: "Margin rate under 8% a year on £10,000", trader: true },
    { id: "C23", cat: "costs", t: "Options contracts cost £1 or less each", trader: true },
    { id: "C24", cat: "costs", t: "Yearly cost at a £50,000 balance is in the cheapest half of the market" },
    { id: "C25", cat: "costs", t: "No fee on the schedule rose in the last 12 months" },

    { id: "S01", cat: "safety", t: "Authorised by the FCA for this business", gate: true },
    { id: "S02", cat: "safety", t: "Client money and assets are held segregated from the firm's own", gate: true },
    { id: "S03", cat: "safety", t: "FSCS protection applies up to £85,000", gate: true },
    { id: "S04", cat: "safety", t: "No unresolved regulatory sanction in the last 24 months" },
    { id: "S05", cat: "safety", t: "Annual client-assets audit is confirmed" },
    { id: "S06", cat: "safety", t: "Company accounts are filed on time" },
    { id: "S07", cat: "safety", t: "The firm has traded for 5 years or more" },
    { id: "S08", cat: "safety", t: "Parent is listed, holds a bank licence, or publishes capital figures" },
    { id: "S09", cat: "safety", t: "Two-factor sign-in is on by default" },
    { id: "S10", cat: "safety", t: "Two-factor sign-in works with an app or key, not only SMS" },
    { id: "S11", cat: "safety", t: "Sign-in from a new device sends an alert" },
    { id: "S12", cat: "safety", t: "Withdrawals go only to a bank account in the customer's name" },
    { id: "S13", cat: "safety", t: "Securities lending is off by default, or the customer gets a share of the income" },
    { id: "S14", cat: "safety", t: "Client cash is spread across more than one bank" },
    { id: "S15", cat: "safety", t: "The nominee structure is explained in plain words" },
    { id: "S16", cat: "safety", t: "Leveraged products are opt-in, behind an appropriateness test" },
    { id: "S17", cat: "safety", t: "A risk warning is shown before any leveraged trade" },
    { id: "S18", cat: "safety", t: "Publishes what happens to client assets if the firm fails" },
    { id: "S19", cat: "safety", t: "Complaints can go to the Financial Ombudsman Service" },
    { id: "S20", cat: "safety", t: "No undisclosed data breach in the last 36 months" },

    { id: "O01", cat: "opening", t: "Application takes under 15 minutes" },
    { id: "O02", cat: "opening", t: "Identity verified within 1 business day" },
    { id: "O03", cat: "opening", t: "Account opened and funded within 3 business days" },
    { id: "O04", cat: "opening", t: "No paper forms needed" },
    { id: "O05", cat: "opening", t: "Minimum deposit is £100 or less" },
    { id: "O06", cat: "opening", t: "Joint accounts are available" },
    { id: "O07", cat: "opening", t: "A Junior ISA or children's account is available" },
    { id: "O08", cat: "opening", t: "Instant bank or debit-card deposits are available" },
    { id: "O09", cat: "opening", t: "A bank transfer shows in the account within 1 business day" },
    { id: "O10", cat: "opening", t: "No upsell or leverage prompt during sign-up" },

    { id: "W01", cat: "withdraw", t: "Test withdrawal arrived within 3 business days" },
    { id: "W02", cat: "withdraw", t: "Test withdrawal arrived within 10 business days" },
    { id: "W03", cat: "withdraw", t: "No undisclosed fee on our withdrawal" },
    { id: "W04", cat: "withdraw", t: "A withdrawal can be requested in under 5 taps" },
    { id: "W05", cat: "withdraw", t: "No call or retention pitch needed to withdraw" },
    { id: "W06", cat: "withdraw", t: "Transfers out to another broker are accepted" },
    { id: "W07", cat: "withdraw", t: "Our ISA transfer out completed within 30 days" },
    { id: "W08", cat: "withdraw", t: "The account can be closed online without phoning" },
    { id: "W09", cat: "withdraw", t: "A final statement arrived within 30 days of closing" },
    { id: "W10", cat: "withdraw", t: "Selling and withdrawing can be done in one flow" },

    { id: "P01", cat: "products", t: "Offers a Stocks and Shares ISA" },
    { id: "P02", cat: "products", t: "Offers a recurring monthly investment plan" },
    { id: "P03", cat: "products", t: "Offers a SIPP (personal pension)" },
    { id: "P04", cat: "products", t: "Global index funds or ETFs are available" },
    { id: "P05", cat: "products", t: "At least 3 global trackers costing 0.25% a year or less" },
    { id: "P06", cat: "products", t: "Fractional shares are available" },
    { id: "P07", cat: "products", t: "A Lifetime ISA is available" },
    { id: "P08", cat: "products", t: "US shares are available" },
    { id: "P09", cat: "products", t: "Bonds or gilts are available" },
    { id: "P10", cat: "products", t: "Investment trusts are available" },

    { id: "A01", cat: "platform", t: "First buy order placed in under 5 taps, with no leverage prompt" },
    { id: "A02", cat: "platform", t: "App rated 4.0 or higher in both app stores" },
    { id: "A03", cat: "platform", t: "Everything can be done on both web and app" },
    { id: "A04", cat: "platform", t: "The cost of each order is shown before confirming" },
    { id: "A05", cat: "platform", t: "Portfolio shows return after fees" },
    { id: "A06", cat: "platform", t: "A yearly cost summary is shown in pounds" },
    { id: "A07", cat: "platform", t: "No push notifications urging trades by default" },
    { id: "A08", cat: "platform", t: "No game-like features such as streaks or confetti" },
    { id: "A09", cat: "platform", t: "Level 2 market data is available", trader: true },
    { id: "A10", cat: "platform", t: "Stop-loss and limit orders are available", trader: true },

    { id: "U01", cat: "support", t: "A human answers live chat within 10 minutes during market hours" },
    { id: "U02", cat: "support", t: "Phone support is available" },
    { id: "U03", cat: "support", t: "Phone answered within 10 minutes" },
    { id: "U04", cat: "support", t: "Email answered within 1 business day" },
    { id: "U05", cat: "support", t: "The answer to our fee question was correct" },
    { id: "U06", cat: "support", t: "The answer to our tax question was correct, or correctly declined" },
    { id: "U07", cat: "support", t: "Support is available outside weekday office hours" },
    { id: "U08", cat: "support", t: "Our complaint was acknowledged within 3 business days" },
    { id: "U09", cat: "support", t: "The help centre explains ISA transfers step by step" },
    { id: "U10", cat: "support", t: "No upsell during a support contact" },

    { id: "H01", cat: "honesty", t: "Full fee schedule on one public page, with no login" },
    { id: "H02", cat: "honesty", t: "No fee was charged that is not on the public schedule" },
    { id: "H03", cat: "honesty", t: "Adverts show costs as clearly as offers" },
    { id: "H04", cat: "honesty", t: "No evidence of buying, faking or suppressing reviews" },
    { id: "H05", cat: "honesty", t: "Promotions end on the stated date with terms unchanged" }
  ],

  triggers: {
    notAuthorised: { n: 1, t: "Not authorised by the FCA, or by a regulator we treat as equivalent", tests: ["S01"] },
    notProtected:  { n: 2, t: "Client money is not segregated, or no compensation scheme applies", tests: ["S02", "S03"] },
    sanctioned:    { n: 3, t: "Sanctioned for client-money or mis-selling failures in the last 24 months, unresolved", tests: ["S04"] },
    withdrawal:    { n: 4, t: "Our test withdrawal was blocked, or took more than 10 business days", tests: ["W01", "W02"] },
    hiddenFee:     { n: 5, t: "We were charged a fee that is not on its public fee schedule", tests: ["H02"] },
    noTransferOut: { n: 6, t: "It refuses outbound account transfers", tests: ["W06", "W07"] },
    fakeReviews:   { n: 7, t: "It buys, fakes or suppresses customer reviews", tests: ["H04"] }
  },

  profiles: {
    "first-timer": {
      name: "First-timers",
      phrase: "first-time investors",
      ask: "Start investing for the first time",
      weights: { costs: 1, safety: 1.5, opening: 2, withdraw: 1, products: 1, platform: 2, support: 2, honesty: 1 },
      required: [{ test: "O05", reason: "Its minimum deposit is over £100" }],
      excludeLeveraged: true
    },
    "long-term": {
      name: "Long-term investors",
      phrase: "long-term investors",
      ask: "Invest a set amount every month for the long term",
      weights: { costs: 2, safety: 1.5, opening: 1, withdraw: 1, products: 1.5, platform: 0.5, support: 1, honesty: 1 },
      required: [{ test: "P02", reason: "It has no monthly investing plan" }],
      excludeLeveraged: true
    }
  },

  /*
    fees (all GBP unless noted):
      pct        yearly platform fee, % of holdings
      cap / min  yearly cap and minimum on that fee (null = none)
      flat       monthly account fee
      trade      UK share/ETF trade;  usTrade  US share trade;  fund  fund trade (null = same as trade)
      regular    cost per monthly-plan purchase (null = no monthly plan, so each is a normal trade)
      fx         currency conversion, %
      inactivity yearly charge if the account is left untouched
      withdraw   per cash withdrawal
      transferOut per holding moved out (null = refused)
  */
  brokers: [
    {
      id: "oakfield", name: "Oakfield Direct", entity: "Oakfield Direct Ltd", founded: 2009,
      paid: false, testedOn: "2026-10-28", leveraged: false,
      oneLiner: "The cheapest safe home for a monthly index-fund habit. Plain app, no frills, nothing to trip over.",
      fails: { costs: 2, safety: 1, opening: 1, withdraw: 0, products: 2, platform: 2, support: 1, honesty: 0 },
      mustFail: ["P06", "U07"],
      reviews: { verified: 2210, yes: 1834, unverified: 412 },
      fees: { pct: 0.15, cap: 60, min: 0, flat: 0, trade: 3, usTrade: 3, fund: 1.5, regular: 0, fx: 0.5, inactivity: 0, withdraw: 0, transferOut: 0 },
      feeTraps: [],
      forWho: ["Monthly investors building an ISA or pension over decades", "Anyone with £20,000 or more, where the £60 yearly cap starts saving real money"],
      notFor: ["People who want fractional US shares", "Anyone who needs weekend support"],
      transferIn: "Our ISA transfer in took 11 business days and Oakfield paid the £25 exit fee our old broker charged.",
      reply: null,
      reviewsList: [
        { rec: true, months: 41, d: "2026-10-02", t: "Set up the monthly plan once in 2023 and have not had to think about it since. Fees are what they say they are." },
        { rec: true, months: 19, d: "2026-08-14", t: "App looks dated but it does the job. Transfer from my old ISA was painless." },
        { rec: false, months: 7, d: "2026-07-21", t: "No fractional shares, so I can't buy the US stocks I wanted with small amounts." }
      ]
    },
    {
      id: "larchway", name: "Larchway Invest", entity: "Larchway Invest Ltd", founded: 2014,
      paid: true, commission: "standard", testedOn: "2026-10-14", leveraged: false,
      oneLiner: "Low fees, a clear app and a phone line that answers. The safest all-round default for most people starting out.",
      fails: { costs: 4, safety: 1, opening: 0, withdraw: 1, products: 2, platform: 1, support: 1, honesty: 1 },
      mustFail: ["C03", "C24", "H03"],
      reviews: { verified: 1240, yes: 1011, unverified: 380 },
      fees: { pct: 0.2, cap: null, min: 0, flat: 0, trade: 1.5, usTrade: 1.5, fund: 0, regular: 0, fx: 0.25, inactivity: 0, withdraw: 0, transferOut: 0 },
      feeTraps: ["The 0.20% platform fee has no cap. Above about £30,000 a capped broker becomes cheaper."],
      forWho: ["First-time investors who want a simple app and a phone number", "Small and medium balances, up to about £30,000"],
      notFor: ["Large balances, where the uncapped fee adds up", "Investment trust buyers: the range is thin"],
      transferIn: "Our ISA transfer in took 9 business days. No fee.",
      reply: "We're reviewing a cap on platform fees for larger accounts and expect to announce it in early 2027.",
      reviewsList: [
        { rec: true, months: 26, d: "2026-09-30", t: "First investing account I've ever had. The app explains what each fee is before you press buy." },
        { rec: true, months: 14, d: "2026-09-11", t: "Rang them about an ISA allowance question and a person picked up in four minutes." },
        { rec: false, months: 33, d: "2026-06-02", t: "Now that my pot has grown the percentage fee is costing me more than a flat-fee broker would." }
      ]
    },
    {
      id: "brightwater", name: "Brightwater Shares", entity: "Brightwater Shares plc", founded: 2001,
      paid: true, commission: "standard", testedOn: "2026-09-22", leveraged: false,
      oneLiner: "Friendly and very well supported, but you pay for the hand-holding. Fine for small pots, pricey as they grow.",
      fails: { costs: 12, safety: 1, opening: 1, withdraw: 3, products: 1, platform: 3, support: 0, honesty: 1 },
      mustFail: ["C02", "C03", "C08"],
      reviews: { verified: 820, yes: 640, unverified: 210 },
      fees: { pct: 0.35, cap: null, min: 0, flat: 0, trade: 5.95, usTrade: 5.95, fund: 0, regular: 0, fx: 0.75, inactivity: 0, withdraw: 0, transferOut: 0 },
      feeTraps: ["0.35% a year with no cap: £175 a year on £50,000.", "0.75% currency conversion on every US purchase and dividend."],
      forWho: ["Nervous first-timers who want to talk to a person", "Pots under £5,000, where the percentage fee is small"],
      notFor: ["Anyone investing over £20,000", "Regular US share buyers"],
      transferIn: "Our ISA transfer in took 14 business days. No fee.",
      reply: null,
      reviewsList: [
        { rec: true, months: 12, d: "2026-10-09", t: "Support is excellent. They walked me through the ISA transfer on the phone." },
        { rec: true, months: 60, d: "2026-08-19", t: "Been with them for five years. Never had a problem getting money out." },
        { rec: false, months: 48, d: "2026-05-27", t: "Worked out I pay nearly £200 a year in platform fees. Moving." }
      ]
    },
    {
      id: "tollgate", name: "Tollgate Markets", entity: "Tollgate Markets Ltd", founded: 2019,
      paid: true, commission: "higher", testedOn: "2026-11-03", leveraged: false,
      oneLiner: "Close to free to invest with, and close to impossible to reach when something goes wrong.",
      fails: { costs: 1, safety: 3, opening: 2, withdraw: 2, products: 3, platform: 2, support: 8, honesty: 1 },
      mustFail: ["U01", "U02", "U03", "U08", "P03"],
      reviews: { verified: 410, yes: 185, unverified: 960 },
      splitNote: "Testers rate Tollgate on price, where it is among the cheapest we have tested. Customers rate it on what happens when something goes wrong, and our own complaint took 9 business days to be acknowledged.",
      fees: { pct: 0, cap: null, min: 0, flat: 0, trade: 0, usTrade: 0, fund: 0, regular: 0, fx: 0.45, inactivity: 0, withdraw: 0, transferOut: 0 },
      feeTraps: [],
      forWho: ["Confident investors who will rarely need help", "Small monthly amounts, where zero dealing fees matter most"],
      notFor: ["Anyone who wants a phone number", "Pension savers: no SIPP"],
      transferIn: "Our ISA transfer in took 22 business days, with two chasing emails.",
      reply: "We've doubled our support team since this test and launched in-app chat with a 15-minute target.",
      reviewsList: [
        { rec: false, months: 9, d: "2026-10-30", t: "Great until my account got locked for a 'security review'. Took 3 weeks of emails to fix." },
        { rec: true, months: 15, d: "2026-10-12", t: "Zero fees. I've never needed support so I can't complain." },
        { rec: false, months: 6, d: "2026-09-03", t: "No phone number at all. Chat bot loops you round." }
      ]
    },
    {
      id: "nimbusvest", name: "Nimbusvest", entity: "Nimbusvest UK Ltd", founded: 2021,
      paid: true, commission: "standard", testedOn: "2026-11-18", leveraged: false,
      oneLiner: "A tidy app with a flat monthly fee. Recently fixed slow withdrawals and is Fresh again, just.",
      fails: { costs: 7, safety: 6, opening: 1, withdraw: 4, products: 4, platform: 1, support: 6, honesty: 3 },
      mustFail: ["S07", "P03", "C09"],
      reviews: { verified: 95, yes: 70, unverified: 540 },
      fees: { pct: 0, cap: null, min: 0, flat: 3, trade: 0, usTrade: 0, fund: 0, regular: 0, fx: 0.5, inactivity: 0, withdraw: 0, transferOut: 0 },
      feeTraps: ["£3 a month whether you invest or not: £36 a year, which is 7% of a £500 pot."],
      forWho: ["People who will invest £5,000 or more, where the flat fee is cheap", "App-first investors"],
      notFor: ["Tiny pots, where £36 a year is a large share", "Anyone who wants a long track record"],
      transferIn: "Our ISA transfer in took 18 business days.",
      reply: "We're proud to have turned the withdrawal process around and thank our customers for their patience.",
      reviewsList: [
        { rec: true, months: 4, d: "2026-11-20", t: "Withdrawals now land next day. Earlier this year it took a week." },
        { rec: false, months: 13, d: "2026-07-08", t: "Support took 6 days to reply to a simple question." }
      ]
    },
    {
      id: "hollowbrook", name: "Hollowbrook Stockbrokers", entity: "Hollowbrook & Co Ltd", founded: 1987,
      paid: false, testedOn: "2026-08-30", leveraged: false,
      oneLiner: "An old-school broker with real people on the phone. Expensive for small pots, very solid for large ones.",
      fails: { costs: 10, safety: 2, opening: 5, withdraw: 1, products: 1, platform: 7, support: 0, honesty: 3 },
      mustFail: ["O01", "O04", "O08", "A02", "C04"],
      reviews: { verified: 38, yes: 33, unverified: 61 },
      fees: { pct: 0.3, cap: null, min: 30, flat: 0, trade: 9.95, usTrade: 14.95, fund: 0, regular: 1.5, fx: 1.0, inactivity: 0, withdraw: 0, transferOut: 0 },
      feeTraps: ["£30 minimum yearly fee, which is 6% of a £500 pot.", "US trades cost £14.95 plus 1% conversion."],
      forWho: ["Investors who want a named contact and phone dealing", "Investment trust and bond buyers"],
      notFor: ["Small monthly amounts", "Anyone who wants a modern app"],
      transferIn: "Our ISA transfer in took 8 business days.",
      reply: null,
      reviewsList: [
        { rec: true, months: 120, d: "2026-07-14", t: "Ten years with them. You ring, a person answers, it gets done." }
      ]
    },
    {
      id: "kestrel", name: "Kestrel Trade", entity: "Kestrel Trade Europe Ltd", founded: 2016,
      paid: true, commission: "higher", testedOn: "2026-10-07", leveraged: true,
      oneLiner: "A capable trading platform with cheap US shares. Built for frequent traders, not for a monthly savings habit.",
      fails: { costs: 4, safety: 3, opening: 2, withdraw: 1, products: 4, platform: 1, support: 4, honesty: 2 },
      mustFail: ["P02", "P07", "A07", "S13"],
      reviews: { verified: 520, yes: 312, unverified: 1480 },
      fees: { pct: 0, cap: null, min: 0, flat: 0, trade: 3, usTrade: 0, fund: 3, regular: null, fx: 0.7, inactivity: 0, withdraw: 0, transferOut: 0 },
      feeTraps: ["CFD trading sits one tap away from your share account.", "No monthly plan: each monthly purchase is a manual £3 trade."],
      forWho: ["Experienced traders who know what they are buying", "Frequent US share traders"],
      notFor: ["First-time investors", "Monthly savers: no recurring plan"],
      transferIn: "Our ISA transfer in took 12 business days.",
      reply: null,
      reviewsList: [
        { rec: true, months: 30, d: "2026-09-25", t: "Best charts and order types I've used at this price." },
        { rec: false, months: 8, d: "2026-08-03", t: "The app kept nudging me towards CFDs. Not what I signed up for." }
      ]
    },
    {
      id: "ardwyn", name: "Ardwyn Shares", entity: "Ardwyn Shares Ltd", founded: 2012,
      paid: false, testedOn: "2026-11-05", leveraged: false,
      oneLiner: "Reasonable fees, but it refused to let us move our ISA out. That ends the conversation.",
      fails: { costs: 6, safety: 1, opening: 1, withdraw: 4, products: 2, platform: 2, support: 3, honesty: 2 },
      triggers: [{ type: "noTransferOut", d: "2026-11-05", evidence: "Our ISA transfer request to another provider was rejected twice. Ardwyn told us transfers out are 'not currently supported' and offered to sell the holdings to cash instead, which would lose the tax-free status of anything above this year's allowance." }],
      reviews: { verified: 150, yes: 90, unverified: 120 },
      fees: { pct: 0.2, cap: 120, min: 0, flat: 0, trade: 6.95, usTrade: 6.95, fund: 1.5, regular: 1.5, fx: 0.75, inactivity: 0, withdraw: 0, transferOut: null },
      feeTraps: ["Transfers out are refused. Leaving means selling everything to cash."],
      forWho: [],
      notFor: ["Anyone. Wait until transfers out are restored."],
      transferIn: "Transfers in work. Transfers out do not.",
      reply: "Transfers out are paused while we migrate custody providers and will resume in Q1 2027.",
      reviewsList: [
        { rec: false, months: 30, d: "2026-11-09", t: "Tried to move to a cheaper provider and was told I'd have to sell. Absolutely not." }
      ]
    },
    {
      id: "zenvoro", name: "Zenvoro", entity: "Zenvoro Investments Ltd", founded: 2020,
      paid: false, formerlyPaid: true, testedOn: "2026-10-22", leveraged: false,
      oneLiner: "Zero-commission headline, but our withdrawal took 14 business days and three chasers.",
      fails: { costs: 4, safety: 3, opening: 1, withdraw: 6, products: 4, platform: 3, support: 6, honesty: 3 },
      triggers: [{ type: "withdrawal", d: "2026-10-22", evidence: "We requested a £2,000 withdrawal on 23 Sep 2026. It arrived on 13 Oct 2026, 14 business days later, after three support contacts. Zenvoro's site promises 1 to 2 days." }],
      reviews: { verified: 260, yes: 70, unverified: 2100 },
      fees: { pct: 0, cap: null, min: 0, flat: 0, trade: 0, usTrade: 0, fund: 0, regular: 0, fx: 0.99, inactivity: 60, withdraw: 0, transferOut: 0 },
      feeTraps: ["£5 a month inactivity fee after 12 months without a trade.", "0.99% on every currency conversion."],
      forWho: [],
      notFor: ["Anyone who may need their money back quickly"],
      transferIn: "Our ISA transfer in took 26 business days.",
      reply: "Withdrawal delays in September were caused by a banking-partner migration, now complete.",
      reviewsList: [
        { rec: false, months: 11, d: "2026-10-18", t: "Two weeks to get my own money. Support kept saying 'escalated'." },
        { rec: false, months: 5, d: "2026-09-29", t: "Zero commission, but the FX fee eats it." }
      ]
    },
    {
      id: "saltmarsh", name: "Saltmarsh Invest", entity: "Saltmarsh Investment Services Ltd", founded: 1998,
      paid: false, testedOn: "2026-09-09", leveraged: false,
      oneLiner: "Safe, but expensive on almost every line of the fee schedule. There is no reason to pay this much.",
      fails: { costs: 21, safety: 2, opening: 5, withdraw: 3, products: 1, platform: 6, support: 3, honesty: 3 },
      mustFail: ["C11"],
      reviews: { verified: 300, yes: 150, unverified: 90 },
      fees: { pct: 0.45, cap: null, min: 0, flat: 0, trade: 11.95, usTrade: 11.95, fund: 11.95, regular: 4.95, fx: 1.0, inactivity: 0, withdraw: 0, transferOut: 25 },
      feeTraps: ["£25 per holding to transfer out: £250 to leave with 10 funds.", "£4.95 for each monthly plan purchase."],
      forWho: [],
      notFor: ["Anyone who compares prices"],
      transferIn: "Our ISA transfer in took 10 business days.",
      reply: null,
      reviewsList: [
        { rec: false, months: 96, d: "2026-08-11", t: "Only stayed because of the £25 a fund exit charge. Finally paid it and left." }
      ]
    },
    {
      id: "glimmertrade", name: "Glimmertrade", entity: "Glimmer Trading Ltd", founded: 2018,
      paid: false, testedOn: "2026-09-16", leveraged: false,
      oneLiner: "Charged us a monthly 'data fee' that appears nowhere on its fee page.",
      fails: { costs: 16, safety: 4, opening: 4, withdraw: 4, products: 5, platform: 6, support: 6, honesty: 4 },
      triggers: [{ type: "hiddenFee", d: "2026-09-16", evidence: "From the third month our account was charged £4.99 a month labelled 'market data'. This fee is not on Glimmertrade's public fee schedule (checked 16 Sep 2026). It appears only in the terms PDF, page 31." }],
      reviews: { verified: 180, yes: 60, unverified: 300 },
      fees: { pct: 0.3, cap: null, min: 0, flat: 4.99, trade: 4.95, usTrade: 4.95, fund: 4.95, regular: 1.0, fx: 1.5, inactivity: 0, withdraw: 0, transferOut: 0 },
      feeTraps: ["£4.99 a month 'market data' fee, not on the fee page.", "1.5% currency conversion."],
      forWho: [],
      notFor: ["Anyone"],
      transferIn: "Our ISA transfer in took 16 business days.",
      reply: "The market data fee is disclosed in our full terms and conditions.",
      reviewsList: [
        { rec: false, months: 10, d: "2026-09-01", t: "Noticed a £4.99 charge every month on my statement. Nobody told me about it." }
      ]
    },
    {
      id: "quintavo", name: "Quintavo Markets", entity: "Quintavo Global Ltd (offshore)", founded: 2022,
      paid: false, testedOn: "2026-10-01", leveraged: true,
      oneLiner: "Licensed only offshore and not authorised in the UK. Your money has no FSCS protection here.",
      fails: { costs: 17, safety: 14, opening: 4, withdraw: 5, products: 6, platform: 5, support: 6, honesty: 3 },
      triggers: [
        { type: "notAuthorised", d: "2026-10-01", evidence: "Quintavo Global Ltd does not appear on the FCA register. It holds a licence from an offshore regulator only. It markets to UK residents through social media adverts." },
        { type: "notProtected", d: "2026-10-01", evidence: "No investor compensation scheme covers UK clients. Client money is held by the offshore entity." }
      ],
      reviews: { verified: 0, yes: 0, unverified: 3400 },
      fees: { pct: 0, cap: null, min: 0, flat: 0, trade: 0, usTrade: 0, fund: null, regular: null, fx: 2.0, inactivity: 120, withdraw: 25, transferOut: null },
      feeTraps: ["£25 per withdrawal.", "£10 a month inactivity fee.", "2% currency conversion."],
      forWho: [],
      notFor: ["Anyone resident in the UK"],
      transferIn: "Not tested. We do not move money into firms that fail the safety gate.",
      reply: null,
      reviewsList: []
    },
    {
      id: "rookery", name: "Rookery Invest", entity: "Rookery Invest Ltd", founded: 2010,
      paid: true, commission: "standard", testedOn: "2025-08-20", leveraged: false,
      oneLiner: "Our last test is more than 12 months old, so we show no verdict until we retest.",
      fails: { costs: 6, safety: 1, opening: 2, withdraw: 1, products: 2, platform: 3, support: 2, honesty: 1 },
      reviews: { verified: 340, yes: 250, unverified: 200 },
      fees: { pct: 0.3, cap: null, min: 0, flat: 0, trade: 7.5, usTrade: 7.5, fund: 0, regular: 0, fx: 1.0, inactivity: 0, withdraw: 0, transferOut: 0 },
      feeTraps: [],
      forWho: [],
      notFor: [],
      transferIn: "Last tested August 2025.",
      reply: null,
      reviewsList: [
        { rec: true, months: 50, d: "2026-03-10", t: "Solid and unremarkable, which is what I want from a broker." }
      ]
    }
  ],

  // Verdict changes, newest first. Shown on the home page and broker pages.
  changes: [
    { d: "2026-11-18", id: "nimbusvest", from: "rotten", to: "fresh", why: "Retest passed 9 more tests. Withdrawals now arrive in 1 business day, and a phone line was added." },
    { d: "2026-11-05", id: "ardwyn", from: "fresh", to: "rotten", why: "Refused our ISA transfer out (trigger 6)." },
    { d: "2026-10-22", id: "zenvoro", from: "fresh", to: "rotten", why: "Test withdrawal took 14 business days (trigger 4). Affiliate deal ended the same day." },
    { d: "2026-08-20", id: "rookery", from: "fresh", to: "unrated", why: "Last full test passed its 12-month expiry. Retest booked for January 2027." }
  ],

  corrections: [
    { d: "2026-11-12", id: "tollgate", what: "We listed the currency conversion fee as 0.75%. It is 0.45%. Test C08 changed from fail to pass and the Test Score rose from 73% to 74%.", days: 1 },
    { d: "2026-10-30", id: "larchway", what: "Our transfer-in time said 19 business days. The correct figure from our evidence log is 9.", days: 2 },
    { d: "2026-09-25", id: "brightwater", what: "Junior ISA availability was marked as missing. Brightwater launched one in August 2026. Test O07 changed from fail to pass.", days: 2 }
  ],

  // Firms on the regulator's warning list (sample entries).
  flagged: [
    { name: "Larchway Investments Global", note: "Clone firm copying Larchway Invest's name and address.", d: "2026-11-21" },
    { name: "QuickYield Markets", note: "Unauthorised firm offering 'guaranteed' 2% a week returns.", d: "2026-11-02" },
    { name: "Aurex Capital Pro", note: "Unauthorised firm contacting people by WhatsApp.", d: "2026-10-15" },
    { name: "Oakfield Direct Wealth", note: "Clone firm using Oakfield Direct's registration number.", d: "2026-09-28" }
  ],

  money: {
    quarter: "Q3 2026 (Jul to Sep)",
    clicksToUnpaid: 23,
    unlinked: ["zenvoro"]
  }
};

/*
  Plain-language copy for the redesigned pages.
  good / bad: the three things a customer should know, each way.
  alt: the trade-off question shown when this broker is an alternative.
*/
window.BF.copy = {
  oakfield:    { alt: "Want the lowest cost as your pot grows?",
                 good: ["Costs £60 a year at most, however much you invest", "Monthly investing is free", "Moving an ISA in or out costs nothing"],
                 bad: ["No fractional shares", "No support at weekends", "The app looks dated"] },
  larchway:    { alt: "Want a phone line that a person answers?",
                 good: ["A person answered the phone in under 4 minutes", "Every fee is shown before you press buy", "Free monthly investing and fund trades"],
                 bad: ["The 0.20% fee has no cap, so large pots pay more", "Few investment trusts", "Adverts make it look cheaper than it is"] },
  brightwater: { alt: "Want someone to walk you through each step?",
                 good: ["The best support we tested", "Free fund trades and monthly investing", "Junior ISA available"],
                 bad: ["0.35% a year with no cap: £175 on £50,000", "0.75% to convert currency", "Slow to send money out"] },
  tollgate:    { alt: "Want to pay almost nothing in fees?",
                 good: ["No platform fee and no trading fees", "Low 0.45% currency conversion", "Fractional shares"],
                 bad: ["No phone line. Our complaint took 9 days to be acknowledged", "55% of verified customers would not recommend it", "No pension (SIPP)"] },
  nimbusvest:  { alt: "Prefer one flat monthly fee?",
                 good: ["£3 a month, whatever you invest", "Withdrawals now arrive next day", "A clean, simple app"],
                 bad: ["£36 a year is a lot on a small pot", "Only 5 years old", "Slow email support"] },
  hollowbrook: { alt: "Want a named person you can call?",
                 good: ["A real person on the phone, every time", "Strong on bonds and investment trusts", "Fast ISA transfers in"],
                 bad: ["£30 a year minimum fee", "£9.95 a trade", "No proper app"] },
  kestrel:     { alt: "",
                 good: ["Free US share trades", "Advanced charts and order types", "Fast transfers in"],
                 bad: ["Sells CFDs in the same app, one tap from your shares", "No monthly investing plan", "The app nudges you to trade"] },
  ardwyn:      { alt: "",
                 good: [],
                 bad: ["Refused to let us move our ISA out", "Leaving means selling everything to cash", "£6.95 a trade"] },
  zenvoro:     { alt: "",
                 good: [],
                 bad: ["Our withdrawal took 14 business days", "£5 a month if you don't trade for a year", "0.99% to convert currency"] },
  saltmarsh:   { alt: "",
                 good: [],
                 bad: ["0.45% a year, with no cap", "£25 per holding to leave", "£4.95 for every monthly purchase"] },
  glimmertrade:{ alt: "",
                 good: [],
                 bad: ["Charged us £4.99 a month that isn't on its fee page", "1.5% to convert currency", "Failed 49 of our 100 tests"] },
  quintavo:    { alt: "",
                 good: [],
                 bad: ["Not authorised in the UK", "No FSCS protection for your money", "£25 every time you withdraw"] },
  rookery:     { alt: "",
                 good: [],
                 bad: ["We haven't tested it in over a year"] }
};

/*
  What actually happened when we tested each broker, in one line.
  receipt: shown for Fresh brokers. rotten: replaces the rule text for Rotten ones.
*/
(function (c) {
  const add = (id, o) => Object.assign(c[id], o);
  add("oakfield",    { receipt: "We paid in £2,000, then asked for it back. It landed in 2 days. No fee. No phone call." });
  add("larchway",    { receipt: "We rang with a basic ISA question at 4pm on a Friday. A human picked up in 4 minutes." });
  add("brightwater", { receipt: "They walked us through an ISA transfer on the phone, step by step. Zero stress." });
  add("tollgate",    { receipt: "We paid £0 to trade. Then we made a complaint. Nine days of silence." });
  add("nimbusvest",  { receipt: "Earlier this year withdrawals took a week. We retested in November: next day." });
  add("hollowbrook", { receipt: "We phoned to buy a bond. A person placed the trade while we waited on the line." });
  add("kestrel",     { receipt: "The cheapest US trades we tested. Also the only app that pitched us CFDs twice in one week." });
  add("ardwyn",      { rotten: "Wouldn't let us move our ISA out. You can check in, but you can't leave." });
  add("zenvoro",     { rotten: "Took 14 business days and 3 chasers to give our £2,000 back." });
  add("saltmarsh",   { rotten: "Pricey on almost every fee. Then £25 per fund to leave." });
  add("glimmertrade",{ rotten: "Charged us £4.99 a month for a fee that isn't on its fee page." });
  add("quintavo",    { rotten: "Not licensed in the UK. If it goes under, your money goes with it." });
  add("rookery",     { rotten: "We haven't tested it in over a year, so we won't guess." });
})(window.BF.copy);
