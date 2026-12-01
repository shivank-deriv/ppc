# BrokerFresh

A broker comparison site that gives every broker one verdict: **Fresh**, **Rotten** or **Not tested recently**. It then tells each visitor whether a broker is Fresh *for them*. This is Phase 1 of the spec: one country (UK), with First-timer and Long-term profiles.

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
  - Not tested recently if the last test is more than 365 days old.
  - Rotten on any trigger, any safety-gate failure, or a Test Score under 60%.
  - Otherwise Fresh.
- **Fit verdict per profile**: category weights from `profiles`, with trader-only tests ignored. A broker is also Rotten for a profile if it fails one of that profile's required tests or sells leveraged products.

With real data, replace the `fails` counts with an explicit list of failed test IDs per broker. The engine's `computeFailures` is the only function that changes.

## Design (v2)

Four rules: one question, one answer, one number, one button.

- **Home is the product.** Three questions sit beside a live answer card. The answer shows one broker, its yearly fee in pounds, one button, and two alternatives framed as trade-offs ("Want a phone line that a person answers?"). Below that are a broker search and every broker we tested, grouped Fresh, Rotten and Not tested recently.
- **Two verdicts.** Fresh or Rotten (plus "Not tested recently"). Top Pick, Fit score and the two named scores are gone from the interface. Proof reads as a sentence: "Passed 91 of 100 tests · 83% of customers recommend it".
- **Pounds before percentages.** Every broker shows what it would cost you a year, for your answers.
- **Broker page:** verdict, name, one line, cost, button. A Rotten broker says "Don't open an account". A Fresh broker that doesn't fit you says "Not the one for you". Next come "should you move?", good and not so good, and folded-away details.
- **Ranking:** test results weighted for your profile. Brokers within 5 points of the top score count as equally good, and the cheapest for your amounts goes first. Commission is never an input.

Spec rules the code enforces: Rotten brokers have no sign-up button; every button says whether we're paid; verdicts expire after 12 months; when tests and customers disagree by 25 points or more, the broker page says so; if moving would save under £50 a year, it says to stay. The spec's Top Pick verdict was removed in v2.

## Copy (v3)

The words follow the same rule as the layout: show what happened, not the rule it broke.

- **The hero is the story:** "We gave 13 brokers our money. Then we tried to get it back." Both counts come from the data.
- **Each Fresh broker has a receipt**, one line of what happened when we tested it (`copy.<id>.receipt` in `data.js`). Each Rotten broker has its own one-line story (`copy.<id>.rotten`) in place of the generic rule text.
- **The answer card shows the cost of the wrong pick:** how much more the average broker we tested would take over 10 years, for your answers.
- **Disclosure is said plainly:** "Yes, some brokers pay us. Here's the catch: they can't buy a verdict."

## Pages

| Hash | Page |
| --- | --- |
| `#home` | Questions, live answer, broker search, every broker |
| `#check` | Home, scrolled to the broker search |
| `#broker-<id>` | Verdict and details for one broker |
| `#compare-<id>-<id>[-<id>]` | Nine rows that matter |
| `#rotten` | Scam warnings and Rotten brokers |
| `#methodology`, `#money`, `#corrections` | Trust pages |

Old v1 links (`#match`, `#result`, `#best-*`, `#calculator`) open the home page.

## Not built yet (Phase 2+)

- "Rate my broker" as a standalone tool, and the scam-check lookup
- Score history charts
- The Switcher, Active trader and Expat profiles
- Review submission with proof-of-account upload
- More countries
