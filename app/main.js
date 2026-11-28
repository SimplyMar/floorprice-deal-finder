// Floorprice v3 client shell: hash routing, filter/shortlist state, and lazy ES module loading.

const mountNode = document.getElementById('app');
const WATCH_STORAGE_KEY = 'floorprice_shortlist_v3';

const uiState = {
  query: '',
  category: 'all',
  store: 'all',
  minDiscount: 0,
  maxPrice: 0,
  verdict: 'all',
  sort: 'verdict',
  savedOnly: false,
  savedIds: readSavedShortlist(),
  copied: false,
};

let lazyBundle = null;
let previousHash = null;

function sanitizeText(raw) {
  return String(raw ?? '')
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;');
}

function readSavedShortlist() {
  try {
    const stored = localStorage.getItem(WATCH_STORAGE_KEY);
    return new Set(stored ? JSON.parse(stored) : []);
  } catch {
    return new Set();
  }
}

function writeSavedShortlist() {
  try {
    localStorage.setItem(WATCH_STORAGE_KEY, JSON.stringify([...uiState.savedIds]));
  } catch {
    // Ignore storage denial in restricted browser frames.
  }
}

function decodeLocationHash() {
  const fullHash = location.hash || '#/';
  const [pathname, queryPart = ''] = fullHash.split('?');
  const qs = new URLSearchParams(queryPart);
  const dealHit = pathname.match(/^#\/deal\/([^/?]+)/);
  if (dealHit) return { name: 'deal', id: decodeURIComponent(dealHit[1]), qs };
  if (pathname === '#/compare') return { name: 'compare', qs };
  if (pathname === '#/fakes') return { name: 'fakes', qs };
  if (pathname === '#/saved') return { name: 'saved', qs };
  return { name: 'board', qs };
}

function resetAllFacets() {
  uiState.query = '';
  uiState.category = 'all';
  uiState.store = 'all';
  uiState.minDiscount = 0;
  uiState.maxPrice = 0;
  uiState.verdict = 'all';
  uiState.sort = 'verdict';
}

function hydrateStateFromQuery(qs) {
  resetAllFacets();
  if (!qs || [...qs.keys()].length === 0) return;
  if (qs.has('q')) uiState.query = qs.get('q') || '';
  if (qs.has('cat')) uiState.category = qs.get('cat') || 'all';
  if (qs.has('store')) uiState.store = qs.get('store') || 'all';
  if (qs.has('min')) uiState.minDiscount = Number(qs.get('min')) || 0;
  if (qs.has('max')) uiState.maxPrice = Number(qs.get('max')) || 0;
  if (qs.has('verdict')) uiState.verdict = qs.get('verdict') || 'all';
  if (qs.has('sort')) uiState.sort = qs.get('sort') || 'verdict';
  if (qs.has('saved')) {
    const picked = (qs.get('saved') || '')
      .split(',')
      .map((token) => token.trim())
      .filter(Boolean);
    if (picked.length > 0) {
      uiState.savedIds = new Set(picked);
      writeSavedShortlist();
    }
  }
}

async function loadCoreModules() {
  if (!lazyBundle) {
    const [data, scoring, filters, board, shortlist] = await Promise.all([
      import('./deals-data.js'),
      import('./scoring.js'),
      import('./filters.js'),
      import('./board-view.js'),
      import('./shortlist.js'),
    ]);
    lazyBundle = { data, scoring, filters, board, shortlist, audit: null, compare: null };
  }
  return lazyBundle;
}

function indexMatchupPeers(matchups) {
  const byKey = new Map();
  for (const grp of matchups) {
    byKey.set(grp.key, {
      count: grp.offers.length,
      bestId: grp.offers[0].id,
      spread: grp.spread,
    });
  }
  return byKey;
}

function attachDomListeners(allDeals) {
  const searchBox = document.getElementById('search-input');
  if (searchBox) {
    searchBox.addEventListener('input', (ev) => {
      uiState.query = ev.target.value;
      paintCurrentRoute(false).then(() => {
        const refocused = document.getElementById('search-input');
        if (refocused) {
          refocused.focus();
          refocused.setSelectionRange(refocused.value.length, refocused.value.length);
        }
      });
    });
  }

  const bindSelectControl = (domId, field, asNum = false) => {
    const node = document.getElementById(domId);
    if (!node) return;
    node.addEventListener('change', (ev) => {
      uiState[field] = asNum ? Number(ev.target.value) : ev.target.value;
      paintCurrentRoute(false);
    });
  };
  bindSelectControl('store-select', 'store');
  bindSelectControl('discount-select', 'minDiscount', true);
  bindSelectControl('price-select', 'maxPrice', true);
  bindSelectControl('verdict-select', 'verdict');
  bindSelectControl('sort-select', 'sort');

  mountNode.querySelectorAll('[data-cat]').forEach((btn) => {
    btn.addEventListener('click', () => {
      uiState.category = btn.getAttribute('data-cat') || 'all';
      paintCurrentRoute(false);
    });
  });

  mountNode.querySelectorAll('[data-clear]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const target = btn.getAttribute('data-clear');
      if (target === 'all') resetAllFacets();
      else if (target === 'query') uiState.query = '';
      else if (target === 'category') uiState.category = 'all';
      else if (target === 'store') uiState.store = 'all';
      else if (target === 'minDiscount') uiState.minDiscount = 0;
      else if (target === 'maxPrice') uiState.maxPrice = 0;
      else if (target === 'verdict') uiState.verdict = 'all';
      paintCurrentRoute(false);
    });
  });

  mountNode.querySelectorAll('[data-save]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const dealId = btn.getAttribute('data-save');
      if (!dealId) return;
      if (uiState.savedIds.has(dealId)) uiState.savedIds.delete(dealId);
      else uiState.savedIds.add(dealId);
      uiState.copied = false;
      writeSavedShortlist();
      paintCurrentRoute(false);
    });
  });

  mountNode.querySelectorAll('[data-copy-share]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const shareHref = lazyBundle.shortlist.buildShareUrl(uiState.savedIds);
      if (navigator.clipboard?.writeText) navigator.clipboard.writeText(shareHref).catch(() => {});
      uiState.copied = true;
      paintCurrentRoute(false);
    });
  });

  mountNode.querySelectorAll('[data-export]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const fmt = btn.getAttribute('data-export');
      lazyBundle.shortlist.triggerExport(allDeals, uiState.savedIds, fmt);
    });
  });
}

async function paintCurrentRoute(syncFromHash = true) {
  const mods = await loadCoreModules();
  const { DEALS, AUDIT_META } = mods.data;
  const route = decodeLocationHash();
  const rawHash = location.hash || '#/';
  if (syncFromHash && rawHash !== previousHash) {
    hydrateStateFromQuery(route.qs);
    previousHash = rawHash;
  }

  const boardStats = mods.filters.summarizeBoard(DEALS);
  const matchups = mods.filters.groupCrossStoreDeals(DEALS);
  const facets = mods.filters.collectFacets(DEALS);
  const fakeDeals = DEALS
    .filter((entry) => entry.verdict === 'inflated')
    .sort((a, b) => mods.scoring.computeSavings(a).pct - mods.scoring.computeSavings(b).pct);
  const peerIndex = indexMatchupPeers(matchups);

  let mainHtml = '';
  if (route.name === 'deal') {
    if (!mods.audit) mods.audit = await import('./audit-view.js');
    const selected = DEALS.find((entry) => entry.id === route.id);
    mainHtml = selected
      ? mods.audit.renderDealDetail(selected, DEALS, uiState.savedIds.has(selected.id))
      : `<section class="fp-empty"><h2>Deal not found</h2><p>Entry "${sanitizeText(route.id)}" was not found in this audit.</p><a class="fp-btn-shop" href="#/">Back to all deals</a></section>`;
  } else if (route.name === 'compare') {
    if (!mods.compare) mods.compare = await import('./compare-view.js');
    mainHtml = mods.compare.renderComparePage(matchups);
  } else if (route.name === 'fakes') {
    if (!mods.compare) mods.compare = await import('./compare-view.js');
    mainHtml = mods.compare.renderFakeWatchPage(DEALS);
  } else if (route.name === 'saved') {
    mainHtml = mods.shortlist.renderShortlistPage(DEALS, uiState.savedIds, uiState.copied);
  } else {
    uiState.savedOnly = false;
    const visibleDeals = mods.filters.sortDeals(mods.filters.filterDeals(DEALS, uiState), uiState.sort);
    const filteringActive = Boolean(
      uiState.query || uiState.category !== 'all' || uiState.store !== 'all' ||
      uiState.minDiscount > 0 || uiState.maxPrice > 0 || uiState.verdict !== 'all'
    );
    const radarStrip = !filteringActive ? mods.board.renderIntelStrip(matchups, fakeDeals) : '';
    const shortlistBar = mods.shortlist.renderShortlistBanner(DEALS, uiState.savedIds, uiState.copied);
    const cardsHtml = visibleDeals.length
      ? `<section class="fp-grid">${visibleDeals.map((entry) => mods.board.renderDealCard(entry, uiState.savedIds.has(entry.id), entry.compareGroup ? peerIndex.get(entry.compareGroup) : null)).join('')}</section>`
      : mods.board.renderEmptyState();
    mainHtml = mods.board.renderControls(uiState, facets, visibleDeals.length, DEALS.length) + shortlistBar + radarStrip + cardsHtml;
  }

  mountNode.innerHTML = `<div class="fp-shell">${mods.board.renderMasthead(boardStats, route.name, matchups.length, uiState.savedIds.size, AUDIT_META)}<main>${mainHtml}</main>${mods.board.renderFooter(AUDIT_META)}</div>`;
  attachDomListeners(DEALS);
}

window.addEventListener('hashchange', () => paintCurrentRoute(true));
paintCurrentRoute(true);
