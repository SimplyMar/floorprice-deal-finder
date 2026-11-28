// Pure HTML renderers for Floorprice header, controls, cross-store strip, and deal cards.

import { computeDealScore, computeSavings, formatCheckedShort, formatUsd, pricePositionPct, streetMarkerPct, verdictInfo } from './verdict.js';

const RETAILER_BADGES = {
  Amazon: ['AMZ', '#1f2937'],
  'Best Buy': ['BBY', '#0046be'],
  Walmart: ['WMT', '#0053a6'],
  Target: ['TGT', '#b91c1c'],
  Steam: ['STM', '#1b2838'],
  Newegg: ['NEW', '#c2410c'],
  'B&H Photo': ['B&H', '#3f3f46'],
  'Bambu Lab': ['BBL', '#047857'],
  Eufy: ['EUF', '#0369a1'],
  'Acer Store': ['ACR', '#15803d'],
};

export function escapeHtml(raw) {
  return String(raw ?? '').replace(/[&<>"']/g, (ch) => `&#${ch.charCodeAt(0)};`);
}

function logoSvg() {
  return '<svg class="fp-mark" width="24" height="24" viewBox="0 0 26 26" aria-hidden="true"><rect x="1" y="1" width="24" height="24" rx="5" fill="#121619"/><path d="M6 17.5L11 12.5L14.5 15.5L20 8.5" stroke="#10B981" stroke-width="2.4" fill="none" stroke-linecap="round" stroke-linejoin="round"/><path d="M16 8.5H20V12.5" stroke="#10B981" stroke-width="2.2" fill="none" stroke-linecap="round" stroke-linejoin="round"/><line x1="6" y1="20.5" x2="20" y2="20.5" stroke="#F7F5EF" stroke-width="1.5" stroke-opacity="0.5"/></svg>';
}

function storeChip(store) {
  const pair = RETAILER_BADGES[store] || [store.slice(0, 3).toUpperCase(), '#334155'];
  return `<span class="fp-store"><span class="fp-store-code" style="background:${pair[1]}">${escapeHtml(pair[0])}</span>${escapeHtml(store)}</span>`;
}

export function renderMasthead(meta, stats, route, savedTotal, compareTotal) {
  const tabs = [
    { href: '#/', text: 'All Deals', count: stats.total, on: route.name === 'board' },
    { href: '#/compare', text: 'Store Compare', count: compareTotal, on: route.name === 'compare' },
    { href: '#/saved', text: 'Watchlist', count: savedTotal, on: route.name === 'saved' },
  ];
  const navHtml = tabs.map((t) => `<a class="fp-tab${t.on ? ' is-on' : ''}" href="${t.href}">${escapeHtml(t.text)} <span class="fp-tab-num">${t.count}</span></a>`).join('');
  return `<header class="fp-head"><div class="fp-head-row"><a class="fp-brand" href="#/">${logoSvg()}<span class="fp-brand-text"><strong class="fp-title">FLOORPRICE</strong><span class="fp-subtitle">Black Friday &amp; Cyber Weekend Verified Price Ledger</span></span></a><nav class="fp-nav" aria-label="Primary">${navHtml}</nav></div><div class="fp-kpi-bar" aria-label="Audit summary"><div class="fp-kpi"><b>${stats.total}</b><span>Verified Deals</span></div><div class="fp-kpi"><b>${stats.stores}</b><span>Stores</span></div><div class="fp-kpi is-low"><b>${stats.allTimeLows}</b><span>All-Time Lows</span></div><div class="fp-kpi is-strong"><b>${stats.strongDeals}</b><span>Strong Drops</span></div><div class="fp-kpi is-bad"><b>${stats.flaggedWeak}</b><span>Weak / Flagged</span></div><div class="fp-kpi-time"><i class="fp-dot" aria-hidden="true"></i><span>Live audit <b>${escapeHtml(formatCheckedShort(meta.lastAuditUtc))}</b> · Direct merchant links</span></div></div></header>`;
}

export function renderCompareStrip(groups) {
  if (!groups.length) return '';
  const cards = groups.slice(0, 4).map((grp) => {
    const win = grp.offers[0];
    const alt = grp.offers[1];
    const note = grp.spread > 0 ? `Save ${formatUsd(grp.spread)} at ${escapeHtml(win.store)}` : `Matched at ${formatUsd(win.salePrice)}`;
    return `<a class="fp-cmp-card" href="#/deal/${encodeURIComponent(win.id)}"><div class="fp-cmp-name">${escapeHtml(grp.label)}</div><div class="fp-cmp-row"><b class="fp-cmp-win">${escapeHtml(win.store)} ${formatUsd(win.salePrice)}</b><span class="fp-cmp-alt">vs ${escapeHtml(alt.store)} ${formatUsd(alt.salePrice)}</span></div><div class="fp-cmp-note">${note}</div></a>`;
  }).join('');
  return `<section class="fp-cmp-strip" aria-label="Same-product cross-store price comparison"><div class="fp-cmp-head"><div><b>Cross-Store Checks</b> <span>Same product audited across competing retailers</span></div><a class="fp-cmp-all" href="#/compare">Compare all ${groups.length} pairs &rarr;</a></div><div class="fp-cmp-grid">${cards}</div></section>`;
}

export function renderControls(filters, facets, shown, total) {
  const chips = [];
  if (filters.query.trim()) chips.push(['query', `Search: "${filters.query.trim()}"`]);
  if (filters.category !== 'all') chips.push(['category', filters.category]);
  if (filters.store !== 'all') chips.push(['store', `Store: ${filters.store}`]);
  if (filters.minDiscount > 0) chips.push(['minDiscount', `${filters.minDiscount}%+ off`]);
  if (filters.verdict !== 'all') chips.push(['verdict', verdictInfo(filters.verdict).label]);
  if (filters.maxPrice > 0) chips.push(['maxPrice', `Under $${filters.maxPrice}`]);

  const pills = [`<button type="button" class="fp-pill${filters.category === 'all' ? ' is-on' : ''}" data-cat="all">All (${total})</button>`]
    .concat(facets.categories.map(([cat, n]) => `<button type="button" class="fp-pill${filters.category === cat ? ' is-on' : ''}" data-cat="${escapeHtml(cat)}">${escapeHtml(cat)} <span>${n}</span></button>`))
    .join('');

  const storeOpts = facets.stores.map(([st, n]) => `<option value="${escapeHtml(st)}"${filters.store === st ? ' selected' : ''}>${escapeHtml(st)} (${n})</option>`).join('');
  const discOpts = [0, 20, 30, 40, 50].map((v) => `<option value="${v}"${filters.minDiscount === v ? ' selected' : ''}>${v === 0 ? 'Any %' : `${v}%+`}</option>`).join('');
  const vOpts = [
    ['all', 'All verdicts'],
    ['all-time-low', `All-Time Low (${facets.verdicts.get('all-time-low') || 0})`],
    ['strong', `Strong Deal (${facets.verdicts.get('strong') || 0})`],
    ['routine', `Routine Sale (${facets.verdicts.get('routine') || 0})`],
    ['inflated', `Weak / Skip (${facets.verdicts.get('inflated') || 0})`],
  ].map(([val, lbl]) => `<option value="${val}"${filters.verdict === val ? ' selected' : ''}>${escapeHtml(lbl)}</option>`).join('');
  const sOpts = [
    ['verdict', 'Best Verdict'],
    ['score', 'Deal Score (0-100)'],
    ['discount', 'Biggest % Off'],
    ['savings', 'Most $ Saved'],
    ['price-asc', 'Lowest Price'],
    ['checked', 'Newest Check'],
  ].map(([val, lbl]) => `<option value="${val}"${filters.sort === val ? ' selected' : ''}>${lbl}</option>`).join('');

  const chipHtml = chips.map(([k, lbl]) => `<button type="button" class="fp-chip" data-clear="${escapeHtml(k)}">${escapeHtml(lbl)} &times;</button>`).join('') + (chips.length ? '<button type="button" class="fp-chip fp-chip-rst" data-clear="all">Reset</button>' : '');

  return `<section class="fp-controls" aria-label="Search and filter deals"><div class="fp-ctrl-row"><label class="fp-search"><span class="sr-only">Search deals</span><input id="search-input" type="search" value="${escapeHtml(filters.query)}" placeholder="Search product, brand, store, or verdict (e.g. OLED, Beats, Steam)…" autocomplete="off"></label><div class="fp-selects"><label class="fp-sel"><span>Store</span><select id="store-select"><option value="all">All (${facets.stores.length})</option>${storeOpts}</select></label><label class="fp-sel"><span>Min %</span><select id="discount-select">${discOpts}</select></label><label class="fp-sel"><span>Verdict</span><select id="verdict-select">${vOpts}</select></label><label class="fp-sel"><span>Sort</span><select id="sort-select">${sOpts}</select></label></div></div><div class="fp-pills" role="group" aria-label="Filter by category">${pills}</div><div class="fp-res-bar"><div>Showing <b>${shown}</b> of <b>${total}</b> checked deals</div><div class="fp-chips">${chipHtml}</div></div></section>`;
}

export function renderPriceBar(item) {
  const pos = pricePositionPct(item);
  const street = streetMarkerPct(item);
  const v = verdictInfo(item.verdict);
  return `<div class="fp-gauge" title="Sale price vs tracked low and usual list"><div class="fp-gauge-track"><span class="fp-gauge-street" style="left:${street}%" title="Typical street ${formatUsd(item.streetPrice)}"></span><span class="fp-gauge-dot is-${v.tone}" style="left:${pos}%"></span></div><div class="fp-gauge-lbls"><span>Low ${formatUsd(item.lowPrice)}</span><span>Street ${formatUsd(item.streetPrice)}</span><span>List ${formatUsd(item.usualPrice)}</span></div></div>`;
}

export function renderDealCard(item, saved, peerMeta) {
  const { saved: amt, pct } = computeSavings(item);
  const score = computeDealScore(item);
  const v = verdictInfo(item.verdict);

  let peerChip = '';
  if (peerMeta && peerMeta.count > 1) {
    if (peerMeta.bestId === item.id && peerMeta.spread > 0) peerChip = ` <span class="fp-peer is-best">Lowest of ${peerMeta.count} stores (-${formatUsd(peerMeta.spread)})</span>`;
    else if (peerMeta.spread === 0) peerChip = ` <span class="fp-peer">Matched across ${peerMeta.count} stores</span>`;
    else peerChip = ` <span class="fp-peer">Compare ${peerMeta.count} stores</span>`;
  }

  return `<article class="fp-card border-${v.tone}"><div class="fp-card-top">${storeChip(item.store)}<div class="fp-badges"><span class="fp-score">${score}/100</span><span class="fp-verdict is-${v.tone}">${escapeHtml(v.badge)}</span></div></div><h2 class="fp-card-title"><a href="#/deal/${encodeURIComponent(item.id)}">${escapeHtml(item.title)}</a></h2><div class="fp-card-cat">${escapeHtml(item.category)}${item.condition ? ` · <span class="fp-cond">${escapeHtml(item.condition)}</span>` : ''}</div><div class="fp-price-row"><b class="fp-sale">${formatUsd(item.salePrice)}</b><span class="fp-usual"><s>${formatUsd(item.usualPrice)}</s></span><span class="fp-pct is-${v.tone}">-${pct}%</span><span class="fp-save">Save ${formatUsd(amt)}</span></div>${renderPriceBar(item)}<p class="fp-audit"><b>Audit:</b> ${escapeHtml(item.verdictNote)}${peerChip}</p><div class="fp-prov">${escapeHtml(formatCheckedShort(item.checkedAt))} · ${escapeHtml(item.sourceName)}</div><div class="fp-actions"><a class="fp-btn-shop" href="${escapeHtml(item.url)}" target="_blank" rel="noopener noreferrer">Shop ${escapeHtml(item.store)} &nearr;</a><a class="fp-btn-audit" href="#/deal/${encodeURIComponent(item.id)}">Audit${peerMeta && peerMeta.count > 1 ? ` (${peerMeta.count})` : ''}</a><button type="button" class="fp-btn-save${saved ? ' is-saved' : ''}" data-save="${escapeHtml(item.id)}" aria-pressed="${saved ? 'true' : 'false'}">${saved ? 'Saved' : 'Save'}</button></div></article>`;
}

export function renderEmptyState(savedView) {
  return `<div class="fp-empty"><h2>${savedView ? 'Your watchlist is empty' : 'No verified deals match those filters'}</h2><p>${savedView ? 'Click Save on any deal card to track it while comparing stores.' : 'Try lowering the minimum discount or clearing one of the active filters.'}</p><a class="fp-btn-shop" href="#/" data-clear="all">${savedView ? 'Browse all deals' : 'Reset filters'}</a></div>`;
}

export function renderFooter(meta) {
  return `<footer class="fp-footer"><div><b>Floorprice</b> · Verified Black Friday &amp; Cyber Weekend 2026 Ledger · ${escapeHtml(meta.auditScope)}</div><div>Last live audit: ${escapeHtml(formatCheckedShort(meta.lastAuditUtc))} · Every store link opens the merchant directly.</div></footer>`;
}
