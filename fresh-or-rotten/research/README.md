# Research loop

Fills the gaps in `data/brokers/*.json` from each broker's own website, with evidence, and gets
better each time it runs. State lives in `research/ledger.json`.

```bash
node scripts/research/gaps.mjs [broker ...]     # 1. what is missing, ranked by verdicts it unlocks -> research/queue.json
node scripts/research/crawl.mjs broker ...      # 2. fetch first-party pages -> research/cache/<id>/ (needs network access to those hosts)
#                                                 3. extraction: give agents research/EXTRACTOR.md and a list of broker ids
node scripts/research/apply.mjs                 # 4. verify quotes and entities, write accepted values, log rejections
node scripts/research/gaps.mjs && node scripts/research/report.mjs "note"   # 5. tally and research/LEARNINGS.md
```

Why it is built this way:

- **Search engines are not in the loop.** The first attempt gave five agents one shared search
  budget; it ran out before fees and payments were reached. The crawler reads broker sites directly.
- **Models extract, code verifies.** An extractor must quote the page. `apply.mjs` checks the quote
  is on the saved page and that the page names the legal entity the value is about. A brand's
  Australian site says nothing reliable about its Seychelles company.
- **Every work order ends.** Each open field becomes either an accepted value or an `unresolved`
  entry with a reason. After two failed attempts a field is parked for another source.
- **Each run teaches the next.** Pages that produced accepted values are fetched first next time;
  the words in their URLs raise the score of similar links on other brokers; pages that fail twice
  are dropped; the site variant that names the right entity is remembered per broker.

`research/cache/` is not committed. Everything else is.
