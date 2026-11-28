// Hash router, interactive filter state, watchlist storage, and lazy module loader.

import { collectFacets, filterDeals, groupCrossStoreDeals, sortDeals, summarizeBoard } from './filter.js';
import { renderCompareStrip, renderControls, renderDealCard, renderEmptyState, renderFooter, renderMasthead } from './render.js';

const appRoot = document.getElementById('app');

const filters = {
  query: '',
  category: 'all',
  store: 'all',
  minDiscount: 0,
  verdict: 'all',
  maxPrice: 0,
  sort: 'verdict',
  savedOnly: false,
  savedIds: readSaved(),
};

let catalogMod = null;
let detailMod = null;
let compareMod = null;
let prevHash = null;

function readSaved() {
  try {
    const val = localStorage.getItem('floorprice_saved_v2');
    return new Set(val ? JSON.parse(val) : []);
  } catch {
    return new Set();
  }
}

function writeSaved() {
  try {
    localStorage.setItem('floorprice_saved_v2', JSON.stringify([...filters.savedIds]));
  } catch {
    // Ignore storage denial in restricted frames.
  }
}

function currentRoute() {
  const hash = location.hash || '#/';
  const [path, qs = ''] = hash.split('?');
  const params = new URLSearchParams(qs);
  const match = path.match(/^#\/deal\/([^/?]+)/);
  if (match) return { name: 'deal', id: decodeURIComponent(match[1]), params };
  if (path === '#/compare') return { name: 'compare', params };
  if (path === '#/saved') return { name: 'saved', params };
  return { name: 'board', params };
}

function clearFilters() {
  filters.query = '';
  filters.category = 'all';
  filters.store = 'all';
  filters.minDiscount = 0;
  filters.verdict = 'all';
  filters.maxPrice = 0;
  filters.sort = 'verdict';
}

function syncRouteParams(params) {
  clearFilters();
  if (!params || [...params.keys()].length === 0) return;
  if (params.has('q')) filters.query = params.get('q') || '';
  if (params.has('cat')) filters.category = params.get('cat') || 'all';
  if (params.has('store')) filters.store = params.get('store') || 'all';
  if (params.has('min')) filters.minDiscount = Number(params.get('min')) || 0;
  if (params.has('verdict')) filters.verdict = params.get('verdict') || 'all';
  if (params.has('sort')) filters.sort = params.get('sort') || 'verdict';
}

async function getCatalog() {
  if (!catalogMod) catalogMod = await import('./catalog.js');
  return catalogMod;
}

async function getDetailMod() {
  if (!detailMod) detailMod = await import('./detail.js');
  return detailMod;
}

async function getCompareMod() {
  if (!compareMod) compareMod = await import('./compare.js');
  return compareMod;
}

function mapPeerMeta(groups) {
  const map = new Map();
  for (const g of groups) map.set(g.key, { count: g.offers.length, bestId: g.offers[0].id, spread: g.spread });
  return map;
}

function bindEvents(route) {
  const searchEl = document.getElementById('search-input');
  if (searchEl) {
    searchEl.addEventListener('input', (ev) => {
      filters.query = ev.target.value;
      updateView(false);
      const nextEl = document.getElementById('search-input');
      if (nextEl) {
        nextEl.focus();
        nextEl.setSelectionRange(nextEl.value.length, nextEl.value.length);
      }
    });
  }

  const hookSelect = (elId, prop, numeric = false) => {
    const el = document.getElementById(elId);
    if (!el) return;
    el.addEventListener('change', (ev) => {
      filters[prop] = numeric ? Number(ev.target.value) : ev.target.value;
      updateView(false);
    });
  };
  hookSelect('store-select', 'store');
  hookSelect('discount-select', 'minDiscount', true);
  hookSelect('verdict-select', 'verdict');
  hookSelect('sort-select', 'sort');

  appRoot.querySelectorAll('[data-cat]').forEach((el) => {
    el.addEventListener('click', () => {
      filters.category = el.getAttribute('data-cat') || 'all';
      updateView(false);
    });
  });

  appRoot.querySelectorAll('[data-clear]').forEach((el) => {
    el.addEventListener('click', (ev) => {
      const key = el.getAttribute('data-clear');
      if (route.name !== 'saved') ev.preventDefault();
      if (key === 'all') clearFilters();
      else if (key === 'query') filters.query = '';
      else if (key === 'category') filters.category = 'all';
      else if (key === 'store') filters.store = 'all';
      else if (key === 'minDiscount') filters.minDiscount = 0;
      else if (key === 'verdict') filters.verdict = 'all';
      else if (key === 'maxPrice') filters.maxPrice = 0;
      updateView(false);
    });
  });

  appRoot.querySelectorAll('[data-save]').forEach((el) => {
    el.addEventListener('click', () => {
      const id = el.getAttribute('data-save');
      if (!id) return;
      if (filters.savedIds.has(id)) filters.savedIds.delete(id);
      else filters.savedIds.add(id);
      writeSaved();
      updateView(false);
    });
  });
}

async function updateView(scrollReset = true) {
  window.__shotReady = false;
  const { META, DEALS } = await getCatalog();
  const route = currentRoute();
  const hash = location.hash || '#/';
  if (hash !== prevHash) {
    syncRouteParams(route.params);
    prevHash = hash;
  }
  filters.savedOnly = route.name === 'saved';

  const stats = summarizeBoard(DEALS);
  const facets = collectFacets(DEALS);
  const groups = groupCrossStoreDeals(DEALS);
  const peerMap = mapPeerMeta(groups);
  let content = '';

  if (route.name === 'deal') {
    const deal = DEALS.find((x) => x.id === route.id);
    if (deal) {
      const { renderDealDetail } = await getDetailMod();
      document.title = `${deal.title} — Floorprice`;
      content = renderDealDetail(deal, DEALS, filters.savedIds.has(deal.id));
    } else {
      document.title = 'Deal Not Found — Floorprice';
      content = renderEmptyState(false);
    }
  } else if (route.name === 'compare') {
    const { renderComparePage } = await getCompareMod();
    document.title = 'Cross-Store Comparison — Floorprice';
    content = renderComparePage(groups);
  } else {
    document.title = route.name === 'saved' ? 'Watchlist — Floorprice' : 'Floorprice — Black Friday & Cyber Weekend 2026 Deal Ledger';
    const items = sortDeals(filterDeals(DEALS, filters), filters.sort);
    const filteredActive = filters.query.trim() !== '' || filters.category !== 'all' || filters.store !== 'all' || filters.minDiscount > 0 || filters.verdict !== 'all';
    const cardsHtml = items.length > 0
      ? `<section class="fp-grid" aria-label="Verified deals">${items.map((d) => renderDealCard(d, filters.savedIds.has(d.id), peerMap.get(d.compareGroup) || null)).join('')}</section>`
      : renderEmptyState(route.name === 'saved');
    const stripHtml = route.name === 'board' && !filteredActive ? renderCompareStrip(groups) : '';
    const topBar = route.name === 'board' ? renderControls(filters, facets, items.length, DEALS.length) : '<section class="fp-saved-head"><h1>Saved Watchlist</h1><p>Bookmarked deals for Black Friday &amp; Cyber Weekend checkout.</p></section>';
    content = `${topBar}${stripHtml}${cardsHtml}`;
  }

  appRoot.innerHTML = `${renderMasthead(META, stats, route, filters.savedIds.size, groups.length)}<main class="fp-main">${content}</main>${renderFooter(META)}`;
  bindEvents(route);
  if (scrollReset) window.scrollTo(0, 0);
  window.__shotReady = true;
}

window.addEventListener('hashchange', () => updateView(true));
updateView(true);
