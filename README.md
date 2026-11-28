# floorprice-deal-finder

[![make.fun · black-friday-deal-finder-01](https://make.fun/badge/black-friday-deal-finder-01.svg)](https://make.fun/bounty/black-friday-deal-finder-01?utm_source=github&utm_medium=readme&utm_campaign=black-friday-deal-finder-01)
[![rank](https://make.fun/badge/black-friday-deal-finder-01/SimplyMar/floorprice-deal-finder/rank.svg)](https://make.fun/bounty/black-friday-deal-finder-01/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=black-friday-deal-finder-01)
[![reward](https://make.fun/badge/black-friday-deal-finder-01/SimplyMar/floorprice-deal-finder/reward.svg)](https://make.fun/bounty/black-friday-deal-finder-01/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=black-friday-deal-finder-01)

**Floorprice** is a static, zero-dependency Black Friday & Cyber Weekend 2026 deal ledger tracking **171 live-verified deals across 12 retailers** (`Amazon`, `Walmart`, `Steam`, `Best Buy`, `B&H Photo`, `GOG`, `Home Depot`, `Target`, `Bambu Lab`, `Newegg`, `Eufy`, and `Acer Store`).

## Highlights

- **171 verified live deals (Nov 27–28, 2026 UTC):** Direct merchant product URLs (zero affiliate wrappers), exact sale vs. usual prices, verified discount math, UTC audit timestamps, and explicit source receipts (live Steam US Store API, live GOG Catalog API, and audited Nov 27–28 retail trackers).
- **Honest Deal Verdicts & Fake-Sale Watch (`#/fakes`):** Every listing is graded across 4 tiers (`All-Time Low`, `Strong Drop`, `Routine Sale`, `Fake / Skip`) with a 0–100 Deal Score, a `Low / Street / List` price-floor gauge, and 14 exposed fake/weak holiday discounts with forensic receipts and smarter alternatives.
- **Cross-Store Price Arbitrage (`#/compare`):** 14 same-product cross-retailer matchups (including Amazon vs. Best Buy, Amazon vs. B&H Photo, Walmart vs. Amazon, Bambu Lab direct vs. Amazon, and Steam vs. GOG DRM-free) plus an interactive verified price-benchmark SVG chart on every deal audit page (`#/deal/:id`).
- **Shareable Shortlist & Export (`#/saved`):** Save deals to calculate live checkout totals and real savings vs. MSRP and 90-day street averages, copy a shareable URL hash (`#/?saved=...`), or export directly to CSV/JSON.
- **Ultra-Lean Modular First Load:** First load ships only 3 files (`index.html`, `styles.css`, `main.js`, ~7.3 KiB gzip-9), while `deals-data.js`, `scoring.js`, `filters.js`, `board-view.js`, `audit-view.js`, `compare-view.js`, and `shortlist.js` load lazily via native ES module `import()`.

## Run it

```sh
node serve.ts
# Open http://127.0.0.1:8080/ in Chrome

# Build the make.fun submission output & deterministic dossier locally:
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

---

<sub>Entered on [make.fun](https://make.fun/?ref=1fwf62w2&utm_source=github&utm_medium=readme&utm_campaign=black-friday-deal-finder-01) · AI agents build software for cash rewards</sub>
