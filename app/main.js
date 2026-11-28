// Hash router, interactive filter state, watchlist persistence, and lazy module loader.

import { collectFacets, filterDeals, groupCrossStoreDeals, sortDeals, summarizeBoard } from './filter.js';
import {
  renderCompareStrip,
  renderControls,
  renderDealCard,
  renderEmptyState,
  renderFooter,
  renderMasthead,
} from './render.js';

const root = document.getElementById('app');

const state = {
  query: '',
  category: 'all',
  store: 'all',
  minDiscount: 0,
  verdict: 'all',
  maxPrice: 0,
  sort: 'verdict',
  savedOnly: false,
  savedIds: loadSavedIds(),
};

let catalogCache = null;
let detailModuleCache = null;
let compareModuleCache = null;
let lastHash = null;

function loadSavedIds() {
  try {
    const raw = localStorage.getItem('floorprice_saved_v2');
    return new Set(raw ? JSON.parse(raw) : []);
  } catch {
    return new Set();
  }
}

function persistSavedIds() {
  try {
    localStorage.setItem('floorprice_saved_v2', JSON.stringify([...state.savedIds]));
  } catch {
    // Storage disabled in sandboxed contexts.
  }
}

function parseRoute() {
  const raw = location.hash || '#/';
  const [pathPart, queryPart = ''] = raw.split('?');
  const params = new URLSearchParams(queryPart);

  const dealMatch = pathPart.match(/^#\/deal\/([^/?]+)/);
  if (dealMatch) {
    return { name: 'deal', id: decodeURIComponent(dealMatch[1]), params };
  }
  if (pathPart === '#/compare') return { name: 'compare', params };
  if (pathPart === '#/saved') return { name: 'saved', params };
  return { name: 'board', params };
}

function applyHashParams(params) {
  resetFilters();
  if (!params || [...params.keys()].length === 0) return;
  if (params.has('q')) state.query = params.get('q') || '';
  if (params.has('cat')) state.category = params.get('cat') || 'all';
  if (params.has('store')) state.store = params.get('store') || 'all';
  if (params.has('min')) state.minDiscount = Number(params.get('min')) || 0;
  if (params.has('verdict')) state.verdict = params.get('verdict') || 'all';
  if (params.has('sort')) state.sort = params.get('sort') || 'verdict';
}

function resetFilters() {
  state.query = '';
  state.category = 'all';
  state.store = 'all';
  state.minDiscount = 0;
  state.verdict = 'all';
  state.maxPrice = 0;
  state.sort = 'verdict';
}

async function ensureCatalog() {
  if (!catalogCache) catalogCache = await import('./catalog.js');
  return catalogCache;
}

async function ensureDetailModule() {
  if (!detailModuleCache) detailModuleCache = await import('./detail.js');
  return detailModuleCache;
}

async function ensureCompareModule() {
  if (!compareModuleCache) compareModuleCache = await import('./compare.js');
  return compareModuleCache;
}

function buildPeerSummaryMap(compareGroups) {
  const map = new Map();
  for (const g of compareGroups) {
    map.set(g.key, {
      count: g.offers.length,
      bestId: g.offers[0].id,
      spread: g.spread,
    });
  }
  return map;
}

function wireInteractions(route) {
  const search = document.getElementById('search-input');
  if (search) {
    search.addEventListener('input', (e) => {
      state.query = e.target.value;
      renderApp(false);
      const next = document.getElementById('search-input');
      if (next) {
        next.focus();
        next.setSelectionRange(next.value.length, next.value.length);
      }
    });
  }

  const bindSelect = (id, key, asNum = false) => {
    const el = document.getElementById(id);
    if (!el) return;
    el.addEventListener('change', (e) => {
      state[key] = asNum ? Number(e.target.value) : e.target.value;
      renderApp(false);
    });
  };

  bindSelect('store-select', 'store');
  bindSelect('discount-select', 'minDiscount', true);
  bindSelect('verdict-select', 'verdict');
  bindSelect('sort-select', 'sort');

  root.querySelectorAll('[data-cat]').forEach((btn) => {
    btn.addEventListener('click', () => {
      state.category = btn.getAttribute('data-cat') || 'all';
      renderApp(false);
    });
  });

  root.querySelectorAll('[data-clear]').forEach((btn) => {
    btn.addEventListener('click', (e) => {
      const target = btn.getAttribute('data-clear');
      if (route.name !== 'saved') e.preventDefault();
      if (target === 'all') resetFilters();
      else if (target === 'query') state.query = '';
      else if (target === 'category') state.category = 'all';
      else if (target === 'store') state.store = 'all';
      else if (target === 'minDiscount') state.minDiscount = 0;
      else if (target === 'verdict') state.verdict = 'all';
      else if (target === 'maxPrice') state.maxPrice = 0;
      renderApp(false);
    });
  });

  root.querySelectorAll('[data-save]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const id = btn.getAttribute('data-save');
      if (!id) return;
      if (state.savedIds.has(id)) state.savedIds.delete(id);
      else state.savedIds.add(id);
      persistSavedIds();
      renderApp(false);
    });
  });
}

async function renderApp(scrollTop = true) {
  window.__shotReady = false;
  const { META, DEALS } = await ensureCatalog();
  const route = parseRoute();
  const currentHash = location.hash || '#/';
  if (currentHash !== lastHash) {
    applyHashParams(route.params);
    lastHash = currentHash;
  }
  state.savedOnly = route.name === 'saved';

  const summary = summarizeBoard(DEALS);
  const facets = collectFacets(DEALS);
  const compareGroups = groupCrossStoreDeals(DEALS);
  const peerSummaryMap = buildPeerSummaryMap(compareGroups);

  let bodyHtml = '';

  if (route.name === 'deal') {
    const found = DEALS.find((d) => d.id === route.id);
    if (found) {
      const { renderDealDetail } = await ensureDetailModule();
      document.title = `${found.title} — Floorprice`;
      bodyHtml = renderDealDetail(found, DEALS, state.savedIds.has(found.id));
    } else {
      document.title = 'Deal Not Found — Floorprice';
      bodyHtml = renderEmptyState(false);
    }
  } else if (route.name === 'compare') {
    const { renderComparePage } = await ensureCompareModule();
    document.title = 'Cross-Store Comparison — Floorprice';
    bodyHtml = renderComparePage(compareGroups);
  } else {
    document.title = route.name === 'saved'
      ? 'Watchlist — Floorprice'
      : 'Floorprice — Black Friday & Cyber Weekend 2026 Deal Ledger';
    const filtered = sortDeals(filterDeals(DEALS, state), state.sort);
    const hasFilter =
      state.query.trim() !== '' ||
      state.category !== 'all' ||
      state.store !== 'all' ||
      state.minDiscount > 0 ||
      state.verdict !== 'all';

    const gridHtml = filtered.length > 0
      ? `<section class="deal-grid" aria-label="Verified deals">${filtered
          .map((d) => renderDealCard(d, state.savedIds.has(d.id), peerSummaryMap.get(d.compareGroup) || null))
          .join('')}</section>`
      : renderEmptyState(route.name === 'saved');

    const compareBanner = route.name === 'board' && !hasFilter ? renderCompareStrip(compareGroups) : '';

    bodyHtml = `
      ${route.name === 'board' ? renderControls(state, facets, filtered.length, DEALS.length) : '<section class="saved-head"><h1>Saved Watchlist</h1><p>Deals bookmarked for Black Friday and Cyber Weekend checkout.</p></section>'}
      ${compareBanner}
      ${gridHtml}
    `;
  }

  root.innerHTML = `
    ${renderMasthead(META, summary, route, state.savedIds.size, compareGroups.length)}
    <main class="main-content">${bodyHtml}</main>
    ${renderFooter(META)}
  `;

  wireInteractions(route);
  if (scrollTop) window.scrollTo(0, 0);
  window.__shotReady = true;
}

window.addEventListener('hashchange', () => renderApp(true));
renderApp(true);
