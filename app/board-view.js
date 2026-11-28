// Main deal board UI: obsidian masthead, arbitrage/fake-sale radar, filters, and cards.

import { computeDealScore, computeSavings, escapeHtml, formatCheckedShort, formatUsd, pricePositionPct, streetMarkerPct, verdictInfo } from './scoring.js';

const STORE_TAG = {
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

export function storeChip(store) {
  const [code, cls] = STORE_TAG[store] || [store.slice(0, 3).toUpperCase(), 'def'];
  return `<span class="fp-store-wrap"><span class="fp-monogram m-${cls}">${escapeHtml(code)}</span><span class="fp-store">${escapeHtml(store)}</span></span>`;
}

export function renderMasthead(summary, routeName, compareCount, savedCount, meta) {
  const active = (n) => (routeName === n ? ' is-active' : '');
  return `<header class="fp-mast">
    <div class="fp-mast-top">
      <a class="fp-brand" href="#/">
        <span class="fp-logo" aria-hidden="true"><svg viewBox="0 0 24 24" width="18" height="18"><path d="M4 17l5.5-5.5 4 3.5L20 7.5" fill="none" stroke="#10B981" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/><circle cx="20" cy="7.5" r="2.2" fill="#F59E0B"/></svg></span>
        <span><b>FLOORPRICE</b><small>Black Friday &amp; Cyber Weekend 2026 Verified Price Ledger</small></span>
      </a>
      <nav class="fp-nav" aria-label="Primary">
        <a class="fp-tab${active('board')}" href="#/"><span><b class="m-lg">All </b>Deals</span><em>${summary.total}</em></a>
        <a class="fp-tab${active('compare')}" href="#/compare"><span><b class="m-lg">Store </b>Arbitrage</span><em>${compareCount}</em></a>
        <a class="fp-tab is-warn${active('fakes')}" href="#/fakes"><span>Fake<b class="m-lg">-Sale</b> Watch</span><em>${summary.flagged}</em></a>
        <a class="fp-tab${active('saved')}" href="#/saved"><span>Shortlist</span><em>${savedCount}</em></a>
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

export function renderIntelStrip(groups, flaggedDeals) {
  const arbCards = groups.slice(0, 3).map((g) => {
    const low = g.offers[0];
    const high = g.offers[g.offers.length - 1];
    const tag = g.spread > 0
      ? `<em class="arb-win">Save ${formatUsd(g.spread)} at ${escapeHtml(low.store)}</em>`
      : `<em class="arb-tie">Matched across ${g.offers.length} stores</em>`;
    return `<a class="fp-intel-item" href="#/deal/${encodeURIComponent(low.id)}">
      <b>${escapeHtml(g.label)}</b>
      <span>${escapeHtml(low.store)} <strong>${formatUsd(low.salePrice)}</strong> vs ${escapeHtml(high.store)} ${formatUsd(high.salePrice)}</span>
      ${tag}
    </a>`;
  }).join('');

  const fakeCards = flaggedDeals.slice(0, 2).map((d) => {
    const { pct } = computeSavings(d);
    return `<a class="fp-intel-item is-fake" href="#/deal/${encodeURIComponent(d.id)}">
      <b>${escapeHtml(d.title.replace(/\s*\([^)]*\)/g, '').replace('USB 3.2 ', ''))}</b>
      <span>${escapeHtml(d.store)} <strong>${formatUsd(d.salePrice)}</strong> <s>${formatUsd(d.usualPrice)}</s> (-${pct}%)</span>
      <em class="arb-warn">Flagged: ${escapeHtml(d.condition)}</em>
    </a>`;
  }).join('');

  return `<section class="fp-intel" aria-label="Cross-store arbitrage and fake-sale radar">
    <div class="fp-intel-col fp-intel-arb">
      <div class="fp-intel-head">
        <span><b>Cross-Store Arbitrage</b> · Same product verified across competing retailers</span>
        <a href="#/compare">All ${groups.length} matchups &rarr;</a>
      </div>
      <div class="fp-intel-row cols-3">${arbCards}</div>
    </div>
    <div class="fp-intel-col fp-intel-fake">
      <div class="fp-intel-head">
        <span><b>Fake-Sale Radar</b> · Weak / inflated traps</span>
        <a href="#/fakes">All ${flaggedDeals.length} receipts &rarr;</a>
      </div>
      <div class="fp-intel-row cols-2">${fakeCards}</div>
    </div>
  </section>`;
}

export function renderControls(state, facets, shown, total) {
  const storeOpts = ['<option value="all">All (' + facets.stores.length + ')</option>']
    .concat(facets.stores.map((s) => `<option value="${escapeHtml(s.name)}"${state.store === s.name ? ' selected' : ''}>${escapeHtml(s.name)} (${s.count})</option>`))
    .join('');

  const minOpts = [0, 20, 35, 50, 70].map((v) =>
    `<option value="${v}"${state.minDiscount === v ? ' selected' : ''}>${v === 0 ? 'Any %' : v + '%+ off'}</option>`
  ).join('');

  const maxOpts = [0, 50, 150, 500, 1000].map((v) =>
    `<option value="${v}"${state.maxPrice === v ? ' selected' : ''}>${v === 0 ? 'Any $' : 'Under $' + v}</option>`
  ).join('');

  const vOpts = [
    ['all', 'All verdicts'],
    ['all-time-low', 'All-Time Low'],
    ['strong', 'Strong Drop'],
    ['routine', 'Routine Sale'],
    ['inflated', 'Fake / Skip'],
  ].map(([k, l]) => `<option value="${k}"${state.verdict === k ? ' selected' : ''}>${l}</option>`).join('');

  const sOpts = [
    ['verdict', 'Best Verdict'],
    ['discount-desc', 'Deepest % Off'],
    ['savings-desc', 'Most $ Saved'],
    ['price-asc', 'Lowest Price'],
    ['price-desc', 'Highest Price'],
    ['store-asc', 'Store A–Z'],
  ].map(([k, l]) => `<option value="${k}"${state.sort === k ? ' selected' : ''}>${l}</option>`).join('');

  const catPills = [`<button type="button" class="fp-cat${state.category === 'all' ? ' is-on' : ''}" data-cat="all">All (${total})</button>`]
    .concat(facets.categories.map((c) =>
      `<button type="button" class="fp-cat${state.category === c.name ? ' is-on' : ''}" data-cat="${escapeHtml(c.name)}">${escapeHtml(c.name)} <b>${c.count}</b></button>`
    )).join('');

  const chips = [];
  if (state.query) chips.push(`<button type="button" class="fp-chip" data-clear="query">Search: "${escapeHtml(state.query)}" &times;</button>`);
  if (state.category !== 'all') chips.push(`<button type="button" class="fp-chip" data-clear="category">${escapeHtml(state.category)} &times;</button>`);
  if (state.store !== 'all') chips.push(`<button type="button" class="fp-chip" data-clear="store">${escapeHtml(state.store)} &times;</button>`);
  if (state.minDiscount > 0) chips.push(`<button type="button" class="fp-chip" data-clear="minDiscount">${state.minDiscount}%+ off &times;</button>`);
  if (state.maxPrice > 0) chips.push(`<button type="button" class="fp-chip" data-clear="maxPrice">Under $${state.maxPrice} &times;</button>`);
  if (state.verdict !== 'all') chips.push(`<button type="button" class="fp-chip" data-clear="verdict">${escapeHtml(verdictInfo(state.verdict).label)} &times;</button>`);
  if (chips.length) chips.push('<button type="button" class="fp-chip is-reset" data-clear="all">Reset</button>');

  return `<section class="fp-bar" aria-label="Search and filter deals">
    <div class="fp-bar-row">
      <div class="fp-search">
        <input id="search-input" type="search" value="${escapeHtml(state.query)}" placeholder="Search product, brand, or store…">
      </div>
      <label class="fp-sel"><span>Store</span><select id="store-select">${storeOpts}</select></label>
      <label class="fp-sel"><span>Min %</span><select id="discount-select">${minOpts}</select></label>
      <label class="fp-sel"><span>Price</span><select id="price-select">${maxOpts}</select></label>
      <label class="fp-sel"><span>Verdict</span><select id="verdict-select">${vOpts}</select></label>
      <label class="fp-sel"><span>Sort</span><select id="sort-select">${sOpts}</select></label>
    </div>
    <div class="fp-cats" role="tablist">${catPills}</div>
    <div class="fp-status">
      <div>Showing <b>${shown}</b> of <b>${total}</b> verified deals</div>
      <div class="fp-chips">${chips.join('')}</div>
    </div>
  </section>`;
}

export function renderPriceBar(item) {
  const pos = pricePositionPct(item);
  const st = streetMarkerPct(item);
  const v = verdictInfo(item.verdict);
  return `<div class="fp-gauge">
    <div class="fp-gauge-track">
      <span class="fp-gauge-street" style="left:${st}%" title="90d Street ${formatUsd(item.streetPrice)}"></span>
      <span class="fp-gauge-dot is-${v.tone}" style="left:${pos}%"></span>
    </div>
    <div class="fp-gauge-lbls">
      <span>Low ${formatUsd(item.lowPrice)}</span>
      <span>Street ${formatUsd(item.streetPrice)}</span>
      <span>List ${formatUsd(item.usualPrice)}</span>
    </div>
  </div>`;
}

export function renderDealCard(item, saved, peerMeta) {
  const { saved: amt, pct } = computeSavings(item);
  const score = computeDealScore(item);
  const v = verdictInfo(item.verdict);
  let peerTag = '';
  if (peerMeta && peerMeta.count > 1) {
    if (peerMeta.bestId === item.id && peerMeta.spread > 0) peerTag = ` <span class="fp-peer is-best">Lowest of ${peerMeta.count} (-${formatUsd(peerMeta.spread)})</span>`;
    else if (peerMeta.spread === 0) peerTag = ` <span class="fp-peer">Matched at ${peerMeta.count} stores</span>`;
    else peerTag = ` <span class="fp-peer">Compare ${peerMeta.count} stores</span>`;
  }
  return `<article class="fp-card border-${v.tone}">
    <div class="fp-card-top">
      ${storeChip(item.store)}
      <div class="fp-badges">
        <span class="fp-score">${score}/100</span>
        <span class="fp-verdict is-${v.tone}">${escapeHtml(v.badge)}</span>
      </div>
    </div>
    <h2 class="fp-card-title"><a href="#/deal/${encodeURIComponent(item.id)}">${escapeHtml(item.title)}</a></h2>
    <div class="fp-card-cat">${escapeHtml(item.category)} · <span class="fp-cond">${escapeHtml(item.condition)}</span></div>
    <div class="fp-price-row">
      <b class="fp-sale">${formatUsd(item.salePrice)}</b>
      <span class="fp-usual"><s>${formatUsd(item.usualPrice)}</s></span>
      <span class="fp-pct is-${v.tone}">-${pct}%</span>
      <span class="fp-save">Save ${formatUsd(amt)}</span>
    </div>
    ${renderPriceBar(item)}
    <p class="fp-audit"><b>Audit:</b> ${escapeHtml(item.verdictNote)}${peerTag}</p>
    <div class="fp-prov">${escapeHtml(formatCheckedShort(item.checkedAt))} · ${escapeHtml(item.sourceName)}</div>
    <div class="fp-actions">
      <a class="fp-btn-shop" href="${escapeHtml(item.url)}" target="_blank" rel="noopener noreferrer">Shop ${escapeHtml(item.store)} &nearr;</a>
      <a class="fp-btn-audit" href="#/deal/${encodeURIComponent(item.id)}">Audit${peerMeta && peerMeta.count > 1 ? ` (${peerMeta.count})` : ''}</a>
      <button type="button" class="fp-btn-save${saved ? ' is-saved' : ''}" data-save="${escapeHtml(item.id)}" aria-pressed="${saved ? 'true' : 'false'}">${saved ? 'Saved' : 'Save'}</button>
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
