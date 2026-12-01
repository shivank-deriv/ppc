# BrokerFresh

A broker comparison site that gives every broker one verdict: **Top Pick**, **Fresh**, **Rotten** or **Not rated**. It then tells each visitor whether a broker is Fresh *for them*. This is Phase 1 of the spec: one country (UK), with First-timer and Long-term profiles.

> **Sample data.** Every broker in `data.js` is fictional. Scores, fees and reviews are illustrative and describe no real firm. Replace them with real test results before launch.

## Run it

It is a static site with no build step and no dependencies.

```bash
cd brokerfresh && python3 -m http.server 8000
```

Then open http://localhost:8000. Opening `index.html` directly from disk also works.

## Files

| File | What it holds |
| --- | --- |
| `index.html` | Page shell: header, sample-data banner, footer |
| `styles.css` | Design tokens (light and dark) and all styles |
| `data.js` | The 100 tests, Rotten triggers, profiles, brokers, fees, reviews, change log, corrections |
| `app.js` | Scoring engine, cost model, hash router and every page |

## How scores are made

Scores are never typed in. Each broker in `data.js` lists how many tests it failed per category, plus `mustFail` tests and Rotten `triggers` with evidence. `app.js` derives a pass or fail for each of the 100 tests, then works out:

- **Test Score**: the share of the 100 tests passed.
- **Investor Score**: verified "would recommend" answers divided by verified reviews. It is hidden below 50 reviews.
- **Verdict**:
  - Not rated if the last test is more than 365 days old.
  - Rotten on any trigger, any safety-gate failure, or a Test Score under 60%.
  - Top Pick at 80%+ on tests with 70%+ of at least 200 verified reviews.
  - Otherwise Fresh.
- **Fit verdict per profile**: category weights from `profiles`, with trader-only tests ignored. A broker is also Rotten for a profile if it fails one of that profile's required tests or sells leveraged products.

With real data, replace the `fails` counts with an explicit list of failed test IDs per broker. The engine's `computeFailures` is the only function that changes.

## Pages

| Hash | Page |
| --- | --- |
| `#home` | Hero, broker search, recent verdict changes, top 3 for long-term investors, verdict legend |
| `#match` | The 5-question match quiz |
| `#result` | Start-here pick, two alternatives, switching advice, after-opening checklist, "left out and why" |
| `#broker-<id>` | Verdict, both scores, Fit verdicts, yearly cost, Rotten evidence, fee traps, cost calculator, all 100 test results, reviews, broker reply, history |
| `#best-long-term`, `#best-first-timer` | Ranked lists, Fresh only, by score alone |
| `#compare-<id>-<id>[-<id>]` | Side by side, showing only the rows that differ by default |
| `#calculator` | Yearly and 10-year cost at every tested broker |
| `#rotten` | Rotten brokers with reasons, plus regulator warning-list firms |
| `#methodology`, `#money`, `#corrections` | Trust pages |

## Spec rules enforced in code

- Rotten brokers have no outbound button, only "See Fresh alternatives".
- Every outbound button sits next to a line saying whether we are paid.
- Commission plays no part in any ranking. `rankFor` sorts by Fit score only.
- Scores expire to Not rated after 12 months.
- When Test Score and Investor Score differ by 25 points or more, the broker page shows a split-verdict note.
- The quiz refuses non-UK residents rather than guess, and active traders are shown as "not covered yet".
- If switching would save less than £50 a year, the result says "Stay where you are".

## Not built yet (Phase 2+)

- "Rate my broker" as a standalone tool, and the scam-check lookup
- Score history charts
- The Switcher, Active trader and Expat profiles
- Review submission with proof-of-account upload
- More countries
