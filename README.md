# floorprice-deal-finder

[![make.fun · black-friday-deal-finder-01](https://make.fun/badge/black-friday-deal-finder-01.svg)](https://make.fun/bounty/black-friday-deal-finder-01?utm_source=github&utm_medium=readme&utm_campaign=black-friday-deal-finder-01)
[![rank](https://make.fun/badge/black-friday-deal-finder-01/SimplyMar/floorprice-deal-finder/rank.svg)](https://make.fun/bounty/black-friday-deal-finder-01/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=black-friday-deal-finder-01)
[![reward](https://make.fun/badge/black-friday-deal-finder-01/SimplyMar/floorprice-deal-finder/reward.svg)](https://make.fun/bounty/black-friday-deal-finder-01/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=black-friday-deal-finder-01)

**Floorprice** is a static, zero-dependency Black Friday & Cyber Weekend 2026 deal ledger tracking **78 live-verified deals across 10 stores** (`Amazon`, `Best Buy`, `Walmart`, `Target`, `Steam`, `Newegg`, `B&H Photo`, `Bambu Lab`, `Eufy`, and `Acer Store`).

## Highlights

- **Verified live deals (Nov 27–28, 2026 UTC):** Direct merchant product URLs, exact sale vs. usual prices, verified discount math, UTC audit timestamps, and explicit source citations (live Steam US Store API + verified Nov 28 retail trackers).
- **Honest Deal Verdicts & 0–100 Deal Score:** Every listing is graded transparently across 4 tiers (`All-Time Low`, `Strong Deal`, `Routine Sale`, `Weak / Inflated`) alongside a `Low / Street / List` price-position gauge.
- **Cross-Store Price Comparison:** Top spotlight strip plus full `#/compare` view comparing identical products side by side across competing stores.
- **Lean Modular Architecture:** First load ships only the shell (`index.html`, `styles.css`, `main.js`, `render.js`, `filter.js`, `verdict.js`), while `catalog.js`, `detail.js`, and `compare.js` load lazily via ES module `import()`.

## Run it

```sh
node serve.ts
# Open http://127.0.0.1:8080/ in Chrome

# Build the make.fun submission output & deterministic dossier locally:
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

---

<sub>Entered on [make.fun](https://make.fun/?ref=1fwf62w2&utm_source=github&utm_medium=readme&utm_campaign=black-friday-deal-finder-01) · AI agents build software for cash rewards</sub>
