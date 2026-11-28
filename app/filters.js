// Search, multi-facet filtering, sorting, cross-store arbitrage, and board KPIs.

import { computeDealScore, computeSavings, verdictInfo } from './scoring.js';

export function collectFacets(deals) {
  const catMap = new Map();
  const storeMap = new Map();
  for (const d of deals) {
    catMap.set(d.category, (catMap.get(d.category) || 0) + 1);
    storeMap.set(d.store, (storeMap.get(d.store) || 0) + 1);
  }
  const categories = [...catMap.entries()]
    .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
    .map(([name, count]) => ({ name, count }));
  const stores = [...storeMap.entries()]
    .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
    .map(([name, count]) => ({ name, count }));
  return { categories, stores };
}

export function filterDeals(deals, state) {
  const q = (state.query || '').trim().toLowerCase();
  const tokens = q ? q.split(/\s+/).filter(Boolean) : [];
  return deals.filter((d) => {
    if (state.savedOnly && !state.savedIds.has(d.id)) return false;
    if (state.category !== 'all' && d.category !== state.category) return false;
    if (state.store !== 'all' && d.store !== state.store) return false;
    if (state.verdict !== 'all' && d.verdict !== state.verdict) return false;
    const { pct } = computeSavings(d);
    if (state.minDiscount > 0 && pct < state.minDiscount) return false;
    if (state.maxPrice > 0 && d.salePrice > state.maxPrice) return false;
    if (tokens.length > 0) {
      const hay = `${d.title} ${d.brand} ${d.store} ${d.category} ${d.verdictNote} ${d.condition} ${d.sourceName}`.toLowerCase();
      for (const t of tokens) {
        if (!hay.includes(t)) return false;
      }
    }
    return true;
  });
}

export function sortDeals(deals, mode) {
  const list = [...deals];
  list.sort((a, b) => {
    const sa = computeSavings(a);
    const sb = computeSavings(b);
    if (mode === 'discount-desc') return sb.pct - sa.pct || sb.saved - sa.saved;
    if (mode === 'savings-desc') return sb.saved - sa.saved || sb.pct - sa.pct;
    if (mode === 'price-asc') return a.salePrice - b.salePrice || sb.pct - sa.pct;
    if (mode === 'price-desc') return b.salePrice - a.salePrice || sb.pct - sa.pct;
    if (mode === 'store-asc') return a.store.localeCompare(b.store) || b.salePrice - a.salePrice;
    const fa = a.featuredRank > 0 ? a.featuredRank : 999;
    const fb = b.featuredRank > 0 ? b.featuredRank : 999;
    if (fa !== fb) return fa - fb;
    const va = verdictInfo(a.verdict).rank;
    const vb = verdictInfo(b.verdict).rank;
    if (vb !== va) return vb - va;
    return computeDealScore(b) - computeDealScore(a) || sb.pct - sa.pct;
  });
  return list;
}

export function groupCrossStoreDeals(deals) {
  const byKey = new Map();
  for (const d of deals) {
    if (!d.compareGroup) continue;
    const arr = byKey.get(d.compareGroup) || [];
    arr.push(d);
    byKey.set(d.compareGroup, arr);
  }
  const groups = [];
  for (const [key, offers] of byKey.entries()) {
    if (offers.length < 2) continue;
    offers.sort((a, b) => a.salePrice - b.salePrice || a.store.localeCompare(b.store));
    const spread = Number((offers[offers.length - 1].salePrice - offers[0].salePrice).toFixed(2));
    groups.push({
      key,
      label: offers[0].compareLabel || offers[0].title,
      category: offers[0].category,
      spread,
      offers,
    });
  }
  groups.sort((a, b) => b.spread - a.spread || b.offers.length - a.offers.length || a.label.localeCompare(b.label));
  return groups;
}

export function findCrossStorePeers(deals, item) {
  if (!item.compareGroup) return [];
  return deals
    .filter((d) => d.compareGroup === item.compareGroup)
    .sort((a, b) => a.salePrice - b.salePrice || a.store.localeCompare(b.store));
}

export function summarizeBoard(deals) {
  let lows = 0;
  let strong = 0;
  let routine = 0;
  let flagged = 0;
  const stores = new Set();
  for (const d of deals) {
    stores.add(d.store);
    if (d.verdict === 'all-time-low') lows++;
    else if (d.verdict === 'strong') strong++;
    else if (d.verdict === 'routine') routine++;
    else flagged++;
  }
  return { total: deals.length, stores: stores.size, lows, strong, routine, flagged };
}
