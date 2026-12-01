# Extractor brief

You fill gaps in broker data from pages that have ALREADY been fetched. You have no web access and
need none. Do not search the web. Do not use prior knowledge for values: a value with no quote from
a fetched page is worthless here, because `apply.mjs` throws it away.

For each broker id you are given:

1. Read its work order: the entry for that broker in `research/queue.json`. `fields` lists the open
   paths, most valuable first. `served` and `entities` say which countries and legal entities matter.
2. Read `research/cache/<id>/digest.md` (it only contains pages that name a serving entity). Each section is one fetched page: its topic, URL, which
   serving entities the page names, and the lines that matter. If a section is cut or you need
   context, read or grep the full text file named in that section.
3. Write `research/findings/<id>.json`:

```json
{
  "findings": [
    {"path": "offer.default.min_deposit_usd", "value": 10, "url": "<the section's URL, exactly>",
     "quote": "<a passage copied character for character from that page, 12+ characters>"}
  ],
  "unresolved": [
    {"path": "offer.default.withdrawal_processing_hours", "reason": "<short, specific: not on any fetched page | only the wrong entity's page states it | page gives a range per method, no single figure | ...>"}
  ],
  "fetch_next": [
    {"url": "https://... copied from a `.links.txt` file next to a fetched page, never a guessed address", "topic": "payments|fees|accounts|legal|bonus", "why": "what it should answer"}
  ]
}
```

Rules `apply.mjs` enforces, so follow them or the finding is rejected:

- The quote must appear word for word on the page at `url`. Copy it; do not paraphrase or join
  separate lines. Keep it short: the one sentence or table row that proves the value.
- The page must name the legal entity the value is about. A section headed
  "names entity: NONE of the serving entities" cannot support any finding. For
  `offer.by_country.<CC>.*` the page must name the entity serving that country; if only one entity's
  pages were fetched, put values that are specific to it under `offer.by_entity.<entityId>.<field>`
  or `entities.<entityId>.<field>` rather than `offer.default`.
- Types: numbers are plain numbers (USD amounts in USD; hours as hours, so "1 business day" is 24;
  pips as pips). Booleans are true/false. `local_methods` is an array of method names.
- Meanings: `withdrawal_fee`/`deposit_fee` true means the BROKER charges one. `eurusd_allin_pips` is
  the typical or average spread plus commission on the standard account, never a "from" or minimum
  figure. `inactivity_fee_first_12m` is true if a fee starts within 12 months of no activity.
  `deposit_bonus_lockin` is true if a deposit bonus's withdrawal depends on trading volume.
  `compensation` is true only if a compensation scheme or insurance is stated to cover this
  entity's retail clients; add a `"detail"` string. `local_methods` must be local to that country
  (local-currency bank transfer, mobile money, a local e-wallet), not cards or international wires.
- Every path in the work order must end up in exactly one of `findings` or `unresolved`. That is
  what "done" means. An honest `unresolved` with a precise reason is a good result; a guessed value
  is a bad one.

`fetch_next` is how this run teaches the next one: list up to 5 pages on the broker's own site that
would answer what stayed unresolved (the right entity's site, a payment table, a spec page). The
next crawl fetches them first.

Reply with one line per broker: findings count, unresolved count, fetch_next count.
