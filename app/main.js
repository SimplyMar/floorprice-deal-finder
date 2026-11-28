// Hash router, interactive filter & shortlist state, and lazy module loader.

const root = document.getElementById('app');
const STORE_KEY = 'floorprice_saved_v3';

const state = {
  query: '',
  category: 'all',
  store: 'all',
  minDiscount: 0,
  maxPrice: 0,
  verdict: 'all',
  sort: 'verdict',
  savedOnly: false,
  savedIds: loadSaved(),
  copied: false,
};

let mods = {};
let lastHash = null;

function esc(s) {
  return String(s ?? '').replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;');
}

function loadSaved() {
  try {
    const raw = localStorage.getItem(STORE_KEY);
    return new Set(raw ? JSON.parse(raw) : []);
  } catch {
    return new Set();
  }
}

function persistSaved() {
  try {
    localStorage.setItem(STORE_KEY, JSON.stringify([...state.savedIds]));
  } catch {}
}

function parseRoute() {
  const h = location.hash || '#/';
  const [path, qs = ''] = h.split('?');
  const params = new URLSearchParams(qs);
  const m = path.match(/^#\/deal\/([^/?]+)/);
  if (m) return { name: 'deal', id: decodeURIComponent(m[1]), params };
  if (path === '#/compare') return { name: 'compare', params };
  if (path === '#/fakes') return { name: 'fakes', params };
  if (path === '#/saved') return { name: 'saved', params };
  return { name: 'board', params };
}

function resetFilters() {
  state.query = '';
  state.category = 'all';
  state.store = 'all';
  state.minDiscount = 0;
  state.maxPrice = 0;
  state.verdict = 'all';
  state.sort = 'verdict';
}

function applyParams(params) {
  resetFilters();
  if (!params || [...params.keys()].length === 0) return;
  if (params.has('q')) state.query = params.get('q') || '';
  if (params.has('cat')) state.category = params.get('cat') || 'all';
  if (params.has('store')) state.store = params.get('store') || 'all';
  if (params.has('min')) state.minDiscount = Number(params.get('min')) || 0;
  if (params.has('max')) state.maxPrice = Number(params.get('max')) || 0;
  if (params.has('verdict')) state.verdict = params.get('verdict') || 'all';
  if (params.has('sort')) state.sort = params.get('sort') || 'verdict';
  if (params.has('saved')) {
    const ids = (params.get('saved') || '').split(',').map((s) => s.trim()).filter(Boolean);
    if (ids.length) {
      state.savedIds = new Set(ids);
      persistSaved();
    }
  }
}

async function ensureCore() {
  if (!mods.data) {
    const [data, scoring, filters, board, shortlist] = await Promise.all([
      import('./deals-data.js'),
      import('./scoring.js'),
      import('./filters.js'),
      import('./board-view.js'),
      import('./shortlist.js'),
    ]);
    mods = { data, scoring, filters, board, shortlist };
  }
  return mods;
}

function peerMap(groups) {
  const map = new Map();
  for (const g of groups) map.set(g.key, { count: g.offers.length, bestId: g.offers[0].id, spread: g.spread });
  return map;
}

function wireEvents(deals) {
  const input = document.getElementById('search-input');
  if (input) {
    input.addEventListener('input', (e) => {
      state.query = e.target.value;
      renderApp(false).then(() => {
        const next = document.getElementById('search-input');
        if (next) {
          next.focus();
          next.setSelectionRange(next.value.length, next.value.length);
        }
      });
    });
  }
  const hook = (id, key, num = false) => {
    const el = document.getElementById(id);
    if (!el) return;
    el.addEventListener('change', (e) => {
      state[key] = num ? Number(e.target.value) : e.target.value;
      renderApp(false);
    });
  };
  hook('store-select', 'store');
  hook('discount-select', 'minDiscount', true);
  hook('price-select', 'maxPrice', true);
  hook('verdict-select', 'verdict');
  hook('sort-select', 'sort');

  root.querySelectorAll('[data-cat]').forEach((el) => {
    el.addEventListener('click', () => {
      state.category = el.getAttribute('data-cat') || 'all';
      renderApp(false);
    });
  });

  root.querySelectorAll('[data-clear]').forEach((el) => {
    el.addEventListener('click', () => {
      const k = el.getAttribute('data-clear');
      if (k === 'all') resetFilters();
      else if (k === 'query') state.query = '';
      else if (k === 'category') state.category = 'all';
      else if (k === 'store') state.store = 'all';
      else if (k === 'minDiscount') state.minDiscount = 0;
      else if (k === 'maxPrice') state.maxPrice = 0;
      else if (k === 'verdict') state.verdict = 'all';
      renderApp(false);
    });
  });

  root.querySelectorAll('[data-save]').forEach((el) => {
    el.addEventListener('click', () => {
      const id = el.getAttribute('data-save');
      if (!id) return;
      if (state.savedIds.has(id)) state.savedIds.delete(id);
      else state.savedIds.add(id);
      state.copied = false;
      persistSaved();
      renderApp(false);
    });
  });

  root.querySelectorAll('[data-copy-share]').forEach((el) => {
    el.addEventListener('click', () => {
      const url = mods.shortlist.buildShareUrl(state.savedIds);
      if (navigator.clipboard?.writeText) navigator.clipboard.writeText(url).catch(() => {});
      state.copied = true;
      renderApp(false);
    });
  });

  root.querySelectorAll('[data-export]').forEach((el) => {
    el.addEventListener('click', () => {
      mods.shortlist.triggerExport(deals, state.savedIds, el.getAttribute('data-export'));
    });
  });
}

async function renderApp(fromHash = true) {
  const m = await ensureCore();
  const { DEALS, AUDIT_META } = m.data;
  const route = parseRoute();
  const hash = location.hash || '#/';
  if (fromHash && hash !== lastHash) {
    applyParams(route.params);
    lastHash = hash;
  }

  const summary = m.filters.summarizeBoard(DEALS);
  const groups = m.filters.groupCrossStoreDeals(DEALS);
  const facets = m.filters.collectFacets(DEALS);
  const flagged = DEALS
    .filter((d) => d.verdict === 'inflated')
    .sort((a, b) => m.scoring.computeSavings(a).pct - m.scoring.computeSavings(b).pct);
  const pMap = peerMap(groups);

  let body = '';
  if (route.name === 'deal') {
    if (!mods.audit) mods.audit = await import('./audit-view.js');
    const hit = DEALS.find((d) => d.id === route.id);
    body = hit
      ? mods.audit.renderDealDetail(hit, DEALS, state.savedIds.has(hit.id))
      : `<section class="fp-empty"><h2>Deal not found</h2><p>ID "${esc(route.id)}" is not in this audit.</p><a class="fp-btn-shop" href="#/">Back to all deals</a></section>`;
  } else if (route.name === 'compare') {
    if (!mods.compare) mods.compare = await import('./compare-view.js');
    body = mods.compare.renderComparePage(groups);
  } else if (route.name === 'fakes') {
    if (!mods.compare) mods.compare = await import('./compare-view.js');
    body = mods.compare.renderFakeWatchPage(DEALS);
  } else if (route.name === 'saved') {
    body = m.shortlist.renderShortlistPage(DEALS, state.savedIds, state.copied);
  } else {
    state.savedOnly = false;
    const filtered = m.filters.sortDeals(m.filters.filterDeals(DEALS, state), state.sort);
    const hasFilter = Boolean(state.query || state.category !== 'all' || state.store !== 'all' || state.minDiscount > 0 || state.maxPrice > 0 || state.verdict !== 'all');
    const intel = !hasFilter ? m.board.renderIntelStrip(groups, flagged) : '';
    const shortBar = m.shortlist.renderShortlistBanner(DEALS, state.savedIds, state.copied);
    const grid = filtered.length
      ? `<section class="fp-grid">${filtered.map((d) => m.board.renderDealCard(d, state.savedIds.has(d.id), d.compareGroup ? pMap.get(d.compareGroup) : null)).join('')}</section>`
      : m.board.renderEmptyState();
    body = m.board.renderControls(state, facets, filtered.length, DEALS.length) + shortBar + intel + grid;
  }

  root.innerHTML = `<div class="fp-shell">${m.board.renderMasthead(summary, route.name, groups.length, state.savedIds.size, AUDIT_META)}<main>${body}</main>${m.board.renderFooter(AUDIT_META)}</div>`;
  wireEvents(DEALS);
}

window.addEventListener('hashchange', () => renderApp(true));
renderApp(true);
