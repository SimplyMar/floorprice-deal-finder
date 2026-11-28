// Pure HTML renderers for Floorprice deal board, top cross-store strip, and controls.

import {
  computeDealScore,
  computeSavings,
  formatCheckedShort,
  formatUsd,
  pricePositionPct,
  streetMarkerPct,
  verdictInfo,
} from './verdict.js';

const STORE_CODE = {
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

export function escapeHtml(value) {
  return String(value ?? '').replace(/[&<>"']/g, (ch) => `&#${ch.charCodeAt(0)};`);
}

function renderBrandMark() {
  return `<svg class="brand-mark" width="24" height="24" viewBox="0 0 26 26" aria-hidden="true">
    <rect x="1" y="1" width="24" height="24" rx="5" fill="#121619"/>
    <path d="M6 17.5L11 12.5L14.5 15.5L20 8.5" stroke="#10B981" stroke-width="2.4" fill="none" stroke-linecap="round" stroke-linejoin="round"/>
    <path d="M16 8.5H20V12.5" stroke="#10B981" stroke-width="2.2" fill="none" stroke-linecap="round" stroke-linejoin="round"/>
    <line x1="6" y1="20.5" x2="20" y2="20.5" stroke="#F7F5EF" stroke-width="1.5" stroke-opacity="0.5"/>
  </svg>`;
}

function renderStoreBadge(store) {
  const [code, color] = STORE_CODE[store] || [store.slice(0, 3).toUpperCase(), '#334155'];
  return `<span class="store-tag"><span class="store-dot" style="background:${color}">${escapeHtml(code)}</span>${escapeHtml(store)}</span>`;
}

export function renderMasthead(meta, summary, route, savedCount, compareCount) {
  const navItems = [
    { href: '#/', label: 'All Deals', badge: summary.total, active: route.name === 'board' },
    { href: '#/compare', label: 'Store Compare', badge: compareCount, active: route.name === 'compare' },
    { href: '#/saved', label: 'Watchlist', badge: savedCount, active: route.name === 'saved' },
  ];

  return `<header class="masthead">
    <div class="masthead-top">
      <a class="brand" href="#/">
        ${renderBrandMark()}
        <span class="brand-copy">
          <strong class="brand-name">FLOORPRICE</strong>
          <span class="brand-sub">Black Friday &amp; Cyber Weekend Verified Price Ledger</span>
        </span>
      </a>
      <nav class="main-nav" aria-label="Primary">
        ${navItems
          .map(
            (n) => `<a class="nav-link${n.active ? ' is-active' : ''}" href="${n.href}">${escapeHtml(n.label)} <span class="nav-count">${n.badge}</span></a>`,
          )
          .join('')}
      </nav>
    </div>
    <div class="ledger-strip" aria-label="Audit summary">
      <div class="kpi"><span class="kpi-val">${summary.total}</span><span class="kpi-lbl">Verified Deals</span></div>
      <div class="kpi"><span class="kpi-val">${summary.stores}</span><span class="kpi-lbl">Stores</span></div>
      <div class="kpi kpi-low"><span class="kpi-val">${summary.allTimeLows}</span><span class="kpi-lbl">All-Time Lows</span></div>
      <div class="kpi kpi-strong"><span class="kpi-val">${summary.strongDeals}</span><span class="kpi-lbl">Strong Drops</span></div>
      <div class="kpi kpi-warn"><span class="kpi-val">${summary.flaggedWeak}</span><span class="kpi-lbl">Weak / Flagged</span></div>
      <div class="kpi kpi-meta">
        <span class="kpi-dot" aria-hidden="true"></span>
        <span>Live audit <strong>${escapeHtml(formatCheckedShort(meta.lastAuditUtc))}</strong> · Direct merchant links</span>
      </div>
    </div>
  </header>`;
}

export function renderCompareStrip(groups) {
  if (!groups.length) return '';
  const topGroups = groups.slice(0, 4);
  return `<section class="compare-top" aria-label="Same-product cross-store price comparison">
    <div class="compare-top-head">
      <div class="compare-top-title">
        <strong>Cross-Store Checks</strong>
        <span>Same product audited across competing retailers</span>
      </div>
      <a class="compare-all-link" href="#/compare">Compare all ${groups.length} pairs &rarr;</a>
    </div>
    <div class="compare-top-grid">
      ${topGroups
        .map((g) => {
          const best = g.offers[0];
          const runner = g.offers[1];
          return `<a class="compare-mini-card" href="#/deal/${encodeURIComponent(best.id)}">
            <div class="cmc-name">${escapeHtml(g.label)}</div>
            <div class="cmc-prices">
              <span class="cmc-best"><strong>${escapeHtml(best.store)} ${formatUsd(best.salePrice)}</strong></span>
              <span class="cmc-vs">vs ${escapeHtml(runner.store)} ${formatUsd(runner.salePrice)}</span>
            </div>
            <div class="cmc-foot">${g.spread > 0 ? `Save ${formatUsd(g.spread)} at ${escapeHtml(best.store)}` : `Matched at ${formatUsd(best.salePrice)}`}</div>
          </a>`;
        })
        .join('')}
    </div>
  </section>`;
}

export function renderControls(state, facets, shownCount, totalCount) {
  const activeChips = [];
  if (state.query.trim()) activeChips.push({ key: 'query', label: `Search: "${state.query.trim()}"` });
  if (state.category !== 'all') activeChips.push({ key: 'category', label: state.category });
  if (state.store !== 'all') activeChips.push({ key: 'store', label: `Store: ${state.store}` });
  if (state.minDiscount > 0) activeChips.push({ key: 'minDiscount', label: `${state.minDiscount}%+ off` });
  if (state.verdict !== 'all') activeChips.push({ key: 'verdict', label: verdictInfo(state.verdict).label });
  if (state.maxPrice > 0) activeChips.push({ key: 'maxPrice', label: `Under $${state.maxPrice}` });

  const catPills = [
    `<button type="button" class="pill${state.category === 'all' ? ' is-active' : ''}" data-cat="all">All (${totalCount})</button>`,
    ...facets.categories.map(
      ([cat, count]) =>
        `<button type="button" class="pill${state.category === cat ? ' is-active' : ''}" data-cat="${escapeHtml(cat)}">${escapeHtml(cat)} <span>${count}</span></button>`,
    ),
  ].join('');

  return `<section class="controls" aria-label="Search and filter deals">
    <div class="controls-row">
      <label class="search-field">
        <span class="sr-only">Search deals</span>
        <input id="search-input" type="search" value="${escapeHtml(state.query)}" placeholder="Search product, brand, store, or verdict (e.g. OLED, Beats, Steam)…" autocomplete="off">
      </label>
      <div class="controls-selects">
        <label class="select-field">
          <span>Store</span>
          <select id="store-select">
            <option value="all">All (${facets.stores.length})</option>
            ${facets.stores
              .map(
                ([st, c]) =>
                  `<option value="${escapeHtml(st)}"${state.store === st ? ' selected' : ''}>${escapeHtml(st)} (${c})</option>`,
              )
              .join('')}
          </select>
        </label>
        <label class="select-field">
          <span>Min %</span>
          <select id="discount-select">
            <option value="0"${state.minDiscount === 0 ? ' selected' : ''}>Any %</option>
            <option value="20"${state.minDiscount === 20 ? ' selected' : ''}>20%+</option>
            <option value="30"${state.minDiscount === 30 ? ' selected' : ''}>30%+</option>
            <option value="40"${state.minDiscount === 40 ? ' selected' : ''}>40%+</option>
            <option value="50"${state.minDiscount === 50 ? ' selected' : ''}>50%+</option>
          </select>
        </label>
        <label class="select-field">
          <span>Verdict</span>
          <select id="verdict-select">
            <option value="all"${state.verdict === 'all' ? ' selected' : ''}>All verdicts</option>
            <option value="all-time-low"${state.verdict === 'all-time-low' ? ' selected' : ''}>All-Time Low (${facets.verdicts.get('all-time-low') || 0})</option>
            <option value="strong"${state.verdict === 'strong' ? ' selected' : ''}>Strong Deal (${facets.verdicts.get('strong') || 0})</option>
            <option value="routine"${state.verdict === 'routine' ? ' selected' : ''}>Routine Sale (${facets.verdicts.get('routine') || 0})</option>
            <option value="inflated"${state.verdict === 'inflated' ? ' selected' : ''}>Weak / Skip (${facets.verdicts.get('inflated') || 0})</option>
          </select>
        </label>
        <label class="select-field">
          <span>Sort</span>
          <select id="sort-select">
            <option value="verdict"${state.sort === 'verdict' ? ' selected' : ''}>Best Verdict</option>
            <option value="score"${state.sort === 'score' ? ' selected' : ''}>Deal Score (0-100)</option>
            <option value="discount"${state.sort === 'discount' ? ' selected' : ''}>Biggest % Off</option>
            <option value="savings"${state.sort === 'savings' ? ' selected' : ''}>Most $ Saved</option>
            <option value="price-asc"${state.sort === 'price-asc' ? ' selected' : ''}>Lowest Price</option>
            <option value="checked"${state.sort === 'checked' ? ' selected' : ''}>Newest Check</option>
          </select>
        </label>
      </div>
    </div>

    <div class="cat-strip" role="group" aria-label="Filter by category">${catPills}</div>

    <div class="results-bar">
      <div class="results-count">Showing <strong>${shownCount}</strong> of <strong>${totalCount}</strong> checked deals</div>
      <div class="active-chips">
        ${activeChips
          .map(
            (c) => `<button type="button" class="chip" data-clear="${escapeHtml(c.key)}">${escapeHtml(c.label)} &times;</button>`,
          )
          .join('')}
        ${activeChips.length > 0 ? '<button type="button" class="chip chip-reset" data-clear="all">Reset</button>' : ''}
      </div>
    </div>
  </section>`;
}

export function renderPriceBar(deal) {
  const pos = pricePositionPct(deal);
  const street = streetMarkerPct(deal);
  const v = verdictInfo(deal.verdict);
  return `<div class="gauge" title="Sale price vs tracked low and usual list">
    <div class="gauge-track">
      <span class="gauge-street" style="left:${street}%" title="Typical street ${formatUsd(deal.streetPrice)}"></span>
      <span class="gauge-dot tone-${v.tone}" style="left:${pos}%"></span>
    </div>
    <div class="gauge-labels">
      <span>Low ${formatUsd(deal.lowPrice)}</span>
      <span>Street ${formatUsd(deal.streetPrice)}</span>
      <span>List ${formatUsd(deal.usualPrice)}</span>
    </div>
  </div>`;
}

export function renderDealCard(deal, isSaved, peerSummary) {
  const { saved, pct } = computeSavings(deal);
  const score = computeDealScore(deal);
  const v = verdictInfo(deal.verdict);

  let peerTag = '';
  if (peerSummary && peerSummary.count > 1) {
    if (peerSummary.bestId === deal.id && peerSummary.spread > 0) {
      peerTag = `<span class="peer-badge is-best">Lowest of ${peerSummary.count} stores (-${formatUsd(peerSummary.spread)})</span>`;
    } else if (peerSummary.spread === 0) {
      peerTag = `<span class="peer-badge">Matched across ${peerSummary.count} stores</span>`;
    } else {
      peerTag = `<span class="peer-badge">Compare ${peerSummary.count} stores</span>`;
    }
  }

  return `<article class="deal-card tone-border-${v.tone}">
    <div class="card-top">
      ${renderStoreBadge(deal.store)}
      <div class="top-badges">
        <span class="score-pill" title="Floorprice value score">${score}/100</span>
        <span class="verdict-pill tone-${v.tone}">${escapeHtml(v.short)}</span>
      </div>
    </div>

    <h2 class="deal-title">
      <a href="#/deal/${encodeURIComponent(deal.id)}">${escapeHtml(deal.title)}</a>
    </h2>
    <div class="deal-cat">${escapeHtml(deal.category)}${deal.condition ? ` · <span class="cond-tag">${escapeHtml(deal.condition)}</span>` : ''}</div>

    <div class="price-row">
      <span class="sale-price">${formatUsd(deal.salePrice)}</span>
      <span class="usual-price"><s>${formatUsd(deal.usualPrice)}</s></span>
      <span class="pct-badge tone-${v.tone}">-${pct}%</span>
      <span class="save-note">Save ${formatUsd(saved)}</span>
    </div>

    ${renderPriceBar(deal)}

    <p class="verdict-evidence"><strong>Audit:</strong> ${escapeHtml(deal.verdictNote)}${peerTag ? ` ${peerTag}` : ''}</p>

    <div class="provenance">${escapeHtml(formatCheckedShort(deal.checkedAt))} · ${escapeHtml(deal.sourceName)}</div>

    <div class="card-actions">
      <a class="btn-shop" href="${escapeHtml(deal.url)}" target="_blank" rel="noopener noreferrer">Shop ${escapeHtml(deal.store)} &nearr;</a>
      <a class="btn-audit" href="#/deal/${encodeURIComponent(deal.id)}">Audit${peerSummary && peerSummary.count > 1 ? ` (${peerSummary.count})` : ''}</a>
      <button type="button" class="btn-save${isSaved ? ' is-saved' : ''}" data-save="${escapeHtml(deal.id)}" aria-pressed="${isSaved ? 'true' : 'false'}">${isSaved ? 'Saved' : 'Save'}</button>
    </div>
  </article>`;
}

export function renderEmptyState(isSavedView) {
  return `<div class="empty-state">
    <h2>${isSavedView ? 'Your watchlist is empty' : 'No verified deals match those filters'}</h2>
    <p>${isSavedView ? 'Click Save on any deal card to track it here while comparing stores.' : 'Try lowering the minimum discount or clearing one of the active filters.'}</p>
    <a class="btn-shop" href="#/" data-clear="all">${isSavedView ? 'Browse all deals' : 'Reset filters'}</a>
  </div>`;
}

export function renderFooter(meta) {
  return `<footer class="site-footer">
    <div><strong>Floorprice</strong> · Verified Black Friday &amp; Cyber Weekend 2026 Ledger · ${escapeHtml(meta.auditScope)}</div>
    <div>Last live audit: ${escapeHtml(formatCheckedShort(meta.lastAuditUtc))} · Every store link opens the merchant directly.</div>
  </footer>`;
}
