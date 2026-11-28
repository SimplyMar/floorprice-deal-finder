// Main deal board UI: obsidian masthead, arbitrage & fake-sale radar, filter bar, and deal cards.

import { computeDealScore, computeSavings, escapeHtml, formatCheckedShort, formatUsd, pricePositionPct, streetMarkerPct, verdictInfo } from './scoring.js';

const RETAILER_BADGES = {
  Amazon: ['AMZ', 'amz'],
  'Best Buy': ['BBY', 'bby'],
  Walmart: ['WMT', 'wmt'],
  Target: ['TGT', 'tgt'],
  'B&H Photo': ['B&H', 'bh'],
  Steam: ['STM', 'stm'],
  GOG: ['GOG', 'gog'],
  'Home Depot': ['HD', 'hd'],
  Newegg: ['NEG', 'neg'],
  'Acer Store': ['ACR', 'acr'],
  Eufy: ['EFY', 'efy'],
  'Bambu Lab': ['BBL', 'bbl'],
};

export function storeChip(storeName) {
  const [abbr, cls] = RETAILER_BADGES[storeName] || [storeName.slice(0, 3).toUpperCase(), 'def'];
  return `<span class="fp-store-wrap"><span class="fp-monogram m-${cls}">${escapeHtml(abbr)}</span><span class="fp-store">${escapeHtml(storeName)}</span></span>`;
}

export function renderMasthead(summary, routeName, compareCount, savedCount, meta) {
  const tabClass = (target) => (routeName === target ? ' is-active' : '');
  return `<header class="fp-mast">
    <div class="fp-mast-top">
      <a class="fp-brand" href="#/">
        <span class="fp-logo" aria-hidden="true"><svg viewBox="0 0 24 24" width="18" height="18"><path d="M4 17l5.5-5.5 4 3.5L20 7.5" fill="none" stroke="#10B981" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/><circle cx="20" cy="7.5" r="2.2" fill="#F59E0B"/></svg></span>
        <span><b>FLOORPRICE</b><small>Black Friday &amp; Cyber Weekend 2026 Verified Price Ledger</small></span>
      </a>
      <nav class="fp-nav" aria-label="Primary">
        <a class="fp-tab${tabClass('board')}" href="#/"><span><b class="m-lg">All </b>Deals</span><em>${summary.total}</em></a>
        <a class="fp-tab${tabClass('compare')}" href="#/compare"><span><b class="m-lg">Store </b>Arbitrage</span><em>${compareCount}</em></a>
        <a class="fp-tab is-warn${tabClass('fakes')}" href="#/fakes"><span>Fake<b class="m-lg">-Sale</b> Watch</span><em>${summary.flagged}</em></a>
        <a class="fp-tab${tabClass('saved')}" href="#/saved"><span>Shortlist</span><em>${savedCount}</em></a>
      </nav>
    </div>
    <div class="fp-kpis">
      <div class="fp-kpi-pills">
        <span><b>${summary.total}</b> Verified Deals</span>
        <span><b>${summary.stores}</b> Retailers</span>
        <span class="k-low"><b>${summary.lows}</b> All-Time Lows</span>
        <span class="k-str"><b>${summary.strong}</b> Strong Drops</span>
        <span class="k-warn"><b>${summary.flagged}</b> Fake / Weak Flagged</span>
      </div>
      <div class="fp-kpi-meta"><span class="fp-dot"></span>Audited ${escapeHtml(formatCheckedShort(meta.lastAuditUtc))} · Direct merchant links</div>
    </div>
  </header>`;
}

export function renderIntelStrip(matchups, flaggedDeals) {
  const arbCards = matchups.slice(0, 3).map((grp) => {
    const cheapest = grp.offers[0];
    const priciest = grp.offers[grp.offers.length - 1];
    const spreadNote = grp.spread > 0
      ? `<em class="arb-win">Save ${formatUsd(grp.spread)} at ${escapeHtml(cheapest.store)}</em>`
      : `<em class="arb-tie">Matched across ${grp.offers.length} stores</em>`;
    return `<a class="fp-intel-item" href="#/deal/${encodeURIComponent(cheapest.id)}">
      <b>${escapeHtml(grp.label)}</b>
      <span>${escapeHtml(cheapest.store)} <strong>${formatUsd(cheapest.salePrice)}</strong> vs ${escapeHtml(priciest.store)} ${formatUsd(priciest.salePrice)}</span>
      ${spreadNote}
    </a>`;
  }).join('');

  const trapCards = flaggedDeals.slice(0, 2).map((deal) => {
    const { pct } = computeSavings(deal);
    const shortTitle = deal.title.replace(/\s*\([^)]*\)/g, '').replace('USB 3.2 ', '');
    return `<a class="fp-intel-item is-fake" href="#/deal/${encodeURIComponent(deal.id)}">
      <b>${escapeHtml(shortTitle)}</b>
      <span>${escapeHtml(deal.store)} <strong>${formatUsd(deal.salePrice)}</strong> <s>${formatUsd(deal.usualPrice)}</s> (-${pct}%)</span>
      <em class="arb-warn">Flagged: ${escapeHtml(deal.condition)}</em>
    </a>`;
  }).join('');

  return `<section class="fp-intel" aria-label="Cross-store arbitrage and fake-sale radar">
    <div class="fp-intel-col fp-intel-arb">
      <div class="fp-intel-head">
        <span><b>Cross-Store Arbitrage</b> · Same product verified across competing retailers</span>
        <a href="#/compare">All ${matchups.length} matchups &rarr;</a>
      </div>
      <div class="fp-intel-row cols-3">${arbCards}</div>
    </div>
    <div class="fp-intel-col fp-intel-fake">
      <div class="fp-intel-head">
        <span><b>Fake-Sale Radar</b> · Weak / inflated traps</span>
        <a href="#/fakes">All ${flaggedDeals.length} receipts &rarr;</a>
      </div>
      <div class="fp-intel-row cols-2">${trapCards}</div>
    </div>
  </section>`;
}

export function renderControls(state, facets, shownCount, totalCount) {
  const storeOptions = [`<option value="all">All (${facets.stores.length})</option>`]
    .concat(facets.stores.map((s) => `<option value="${escapeHtml(s.name)}"${state.store === s.name ? ' selected' : ''}>${escapeHtml(s.name)} (${s.count})</option>`))
    .join('');

  const discountOptions = [0, 20, 35, 50, 70]
    .map((pct) => `<option value="${pct}"${state.minDiscount === pct ? ' selected' : ''}>${pct === 0 ? 'Any %' : `${pct}%+ off`}</option>`)
    .join('');

  const ceilingOptions = [0, 50, 150, 500, 1000]
    .map((cap) => `<option value="${cap}"${state.maxPrice === cap ? ' selected' : ''}>${cap === 0 ? 'Any $' : `Under $${cap}`}</option>`)
    .join('');

  const verdictOptions = [
    ['all', 'All verdicts'],
    ['all-time-low', 'All-Time Low'],
    ['strong', 'Strong Drop'],
    ['routine', 'Routine Sale'],
    ['inflated', 'Fake / Skip'],
  ].map(([val, text]) => `<option value="${val}"${state.verdict === val ? ' selected' : ''}>${text}</option>`).join('');

  const sortOptions = [
    ['verdict', 'Best Verdict'],
    ['discount-desc', 'Deepest % Off'],
    ['savings-desc', 'Most $ Saved'],
    ['price-asc', 'Lowest Price'],
    ['price-desc', 'Highest Price'],
    ['store-asc', 'Store A–Z'],
  ].map(([val, text]) => `<option value="${val}"${state.sort === val ? ' selected' : ''}>${text}</option>`).join('');

  const categoryTabs = [`<button type="button" class="fp-cat${state.category === 'all' ? ' is-on' : ''}" data-cat="all">All (${totalCount})</button>`]
    .concat(facets.categories.map((cat) => `<button type="button" class="fp-cat${state.category === cat.name ? ' is-on' : ''}" data-cat="${escapeHtml(cat.name)}">${escapeHtml(cat.name)} <b>${cat.count}</b></button>`))
    .join('');

  const activeChips = [];
  if (state.query) activeChips.push(`<button type="button" class="fp-chip" data-clear="query">Search: "${escapeHtml(state.query)}" &times;</button>`);
  if (state.category !== 'all') activeChips.push(`<button type="button" class="fp-chip" data-clear="category">${escapeHtml(state.category)} &times;</button>`);
  if (state.store !== 'all') activeChips.push(`<button type="button" class="fp-chip" data-clear="store">${escapeHtml(state.store)} &times;</button>`);
  if (state.minDiscount > 0) activeChips.push(`<button type="button" class="fp-chip" data-clear="minDiscount">${state.minDiscount}%+ off &times;</button>`);
  if (state.maxPrice > 0) activeChips.push(`<button type="button" class="fp-chip" data-clear="maxPrice">Under $${state.maxPrice} &times;</button>`);
  if (state.verdict !== 'all') activeChips.push(`<button type="button" class="fp-chip" data-clear="verdict">${escapeHtml(verdictInfo(state.verdict).label)} &times;</button>`);
  if (activeChips.length) activeChips.push('<button type="button" class="fp-chip is-reset" data-clear="all">Reset</button>');

  return `<section class="fp-bar" aria-label="Search and filter deals">
    <div class="fp-bar-row">
      <div class="fp-search">
        <input id="search-input" type="search" value="${escapeHtml(state.query)}" placeholder="Search product, brand, or store…">
      </div>
      <label class="fp-sel"><span>Store</span><select id="store-select">${storeOptions}</select></label>
      <label class="fp-sel"><span>Min %</span><select id="discount-select">${discountOptions}</select></label>
      <label class="fp-sel"><span>Price</span><select id="price-select">${ceilingOptions}</select></label>
      <label class="fp-sel"><span>Verdict</span><select id="verdict-select">${verdictOptions}</select></label>
      <label class="fp-sel"><span>Sort</span><select id="sort-select">${sortOptions}</select></label>
    </div>
    <div class="fp-cats" role="tablist">${categoryTabs}</div>
    <div class="fp-status">
      <div>Showing <b>${shownCount}</b> of <b>${totalCount}</b> verified deals</div>
      <div class="fp-chips">${activeChips.join('')}</div>
    </div>
  </section>`;
}

export function renderPriceBar(deal) {
  const dotLeft = pricePositionPct(deal);
  const streetLeft = streetMarkerPct(deal);
  const v = verdictInfo(deal.verdict);
  return `<div class="fp-gauge">
    <div class="fp-gauge-track">
      <span class="fp-gauge-street" style="left:${streetLeft}%" title="90d Street ${formatUsd(deal.streetPrice)}"></span>
      <span class="fp-gauge-dot is-${v.tone}" style="left:${dotLeft}%"></span>
    </div>
    <div class="fp-gauge-lbls">
      <span>Low ${formatUsd(deal.lowPrice)}</span>
      <span>Street ${formatUsd(deal.streetPrice)}</span>
      <span>List ${formatUsd(deal.usualPrice)}</span>
    </div>
  </div>`;
}

export function renderDealCard(deal, isSaved, peerInfo) {
  const { saved: savedUsd, pct } = computeSavings(deal);
  const dealScore = computeDealScore(deal);
  const v = verdictInfo(deal.verdict);

  let peerBadge = '';
  if (peerInfo && peerInfo.count > 1) {
    if (peerInfo.bestId === deal.id && peerInfo.spread > 0) peerBadge = ` <span class="fp-peer is-best">Lowest of ${peerInfo.count} (-${formatUsd(peerInfo.spread)})</span>`;
    else if (peerInfo.spread === 0) peerBadge = ` <span class="fp-peer">Matched at ${peerInfo.count} stores</span>`;
    else peerBadge = ` <span class="fp-peer">Compare ${peerInfo.count} stores</span>`;
  }

  return `<article class="fp-card border-${v.tone}">
    <div class="fp-card-top">
      ${storeChip(deal.store)}
      <div class="fp-badges">
        <span class="fp-score">${dealScore}/100</span>
        <span class="fp-verdict is-${v.tone}">${escapeHtml(v.badge)}</span>
      </div>
    </div>
    <h2 class="fp-card-title"><a href="#/deal/${encodeURIComponent(deal.id)}">${escapeHtml(deal.title)}</a></h2>
    <div class="fp-card-cat">${escapeHtml(deal.category)} · <span class="fp-cond">${escapeHtml(deal.condition)}</span></div>
    <div class="fp-price-row">
      <b class="fp-sale">${formatUsd(deal.salePrice)}</b>
      <span class="fp-usual"><s>${formatUsd(deal.usualPrice)}</s></span>
      <span class="fp-pct is-${v.tone}">-${pct}%</span>
      <span class="fp-save">Save ${formatUsd(savedUsd)}</span>
    </div>
    ${renderPriceBar(deal)}
    <p class="fp-audit"><b>Audit:</b> ${escapeHtml(deal.verdictNote)}${peerBadge}</p>
    <div class="fp-prov">${escapeHtml(formatCheckedShort(deal.checkedAt))} · ${escapeHtml(deal.sourceName)}</div>
    <div class="fp-actions">
      <a class="fp-btn-shop" href="${escapeHtml(deal.url)}" target="_blank" rel="noopener noreferrer">Shop ${escapeHtml(deal.store)} &nearr;</a>
      <a class="fp-btn-audit" href="#/deal/${encodeURIComponent(deal.id)}">Audit${peerInfo && peerInfo.count > 1 ? ` (${peerInfo.count})` : ''}</a>
      <button type="button" class="fp-btn-save${isSaved ? ' is-saved' : ''}" data-save="${escapeHtml(deal.id)}" aria-pressed="${isSaved ? 'true' : 'false'}">${isSaved ? 'Saved' : 'Save'}</button>
    </div>
  </article>`;
}

export function renderEmptyState() {
  return `<section class="fp-empty">
    <h2>No verified deals match those filters</h2>
    <p>Try lowering the minimum discount or clearing one of the active filters.</p>
    <button type="button" class="fp-btn-shop" data-clear="all">Reset filters</button>
  </section>`;
}

export function renderFooter(meta) {
  return `<footer class="fp-footer">
    <div><b>Floorprice</b> · Verified Black Friday &amp; Cyber Weekend 2026 Ledger · ${escapeHtml(meta.auditScope)}</div>
    <div>Last live audit: ${escapeHtml(formatCheckedShort(meta.lastAuditUtc))} · Every store link opens the merchant directly.</div>
  </footer>`;
}
