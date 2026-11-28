// Search filtering, facet aggregation, scoring sort, and cross-store comparison grouping.

import { computeDealScore, computeSavings, verdictInfo } from './verdict.js';

export function collectFacets(list) {
  const catCounts = new Map();
  const storeCounts = new Map();
  const verdictCounts = new Map();
  for (const item of list) {
    catCounts.set(item.category, (catCounts.get(item.category) || 0) + 1);
    storeCounts.set(item.store, (storeCounts.get(item.store) || 0) + 1);
    verdictCounts.set(item.verdict, (verdictCounts.get(item.verdict) || 0) + 1);
  }
  return {
    categories: [...catCounts.entries()].sort((x, y) => y[1] - x[1]),
    stores: [...storeCounts.entries()].sort((x, y) => y[1] - x[1] || x[0].localeCompare(y[0])),
    verdicts: verdictCounts,
  };
}

export function filterDeals(list, filters) {
  const tokens = filters.query.trim().toLowerCase().split(/\s+/).filter(Boolean);
  return list.filter((item) => {
    const { pct } = computeSavings(item);
    if (filters.category !== 'all' && item.category !== filters.category) return false;
    if (filters.store !== 'all' && item.store !== filters.store) return false;
    if (filters.verdict !== 'all' && item.verdict !== filters.verdict) return false;
    if (filters.minDiscount > 0 && pct < filters.minDiscount) return false;
    if (filters.maxPrice > 0 && item.salePrice > filters.maxPrice) return false;
    if (filters.savedOnly && !filters.savedIds.has(item.id)) return false;
    if (tokens.length > 0) {
      const text = `${item.title} ${item.brand} ${item.store} ${item.category} ${item.verdictNote} ${item.condition} ${item.sourceName}`.toLowerCase();
      for (const tok of tokens) {
        if (!text.includes(tok)) return false;
      }
    }
    return true;
  });
}

export function sortDeals(list, mode) {
  const copy = [...list];
  copy.sort((x, y) => {
    const sx = computeSavings(x);
    const sy = computeSavings(y);
    const wx = verdictInfo(x.verdict).weight;
    const wy = verdictInfo(y.verdict).weight;
    if (mode === 'score') return computeDealScore(y) - computeDealScore(x) || sy.pct - sx.pct;
    if (mode === 'discount') return sy.pct - sx.pct || sy.saved - sx.saved;
    if (mode === 'savings') return sy.saved - sx.saved || sy.pct - sx.pct;
    if (mode === 'price-asc') return x.salePrice - y.salePrice || sy.pct - sx.pct;
    if (mode === 'price-desc') return y.salePrice - x.salePrice;
    if (mode === 'checked') return Date.parse(y.checkedAt) - Date.parse(x.checkedAt) || computeDealScore(y) - computeDealScore(x);
    const rx = x.featuredRank || 999;
    const ry = y.featuredRank || 999;
    if (rx !== ry) return rx - ry;
    return wy - wx || computeDealScore(y) - computeDealScore(x) || sy.pct - sx.pct;
  });
  return copy;
}

export function summarizeBoard(list) {
  let allTimeLows = 0;
  let strongDeals = 0;
  let flaggedWeak = 0;
  const stores = new Set();
  for (const item of list) {
    stores.add(item.store);
    if (item.verdict === 'all-time-low') allTimeLows += 1;
    else if (item.verdict === 'strong') strongDeals += 1;
    else if (item.verdict === 'inflated') flaggedWeak += 1;
  }
  return { total: list.length, stores: stores.size, allTimeLows, strongDeals, flaggedWeak };
}

export function groupCrossStoreDeals(list) {
  const byKey = new Map();
  for (const item of list) {
    if (!item.compareGroup) continue;
    if (!byKey.has(item.compareGroup)) {
      byKey.set(item.compareGroup, { key: item.compareGroup, label: item.compareLabel || item.title, category: item.category, offers: [] });
    }
    byKey.get(item.compareGroup).offers.push(item);
  }
  const out = [];
  for (const grp of byKey.values()) {
    if (grp.offers.length < 2) continue;
    grp.offers.sort((x, y) => x.salePrice - y.salePrice || computeSavings(y).pct - computeSavings(x).pct);
    const minPrice = grp.offers[0].salePrice;
    const maxPrice = grp.offers[grp.offers.length - 1].salePrice;
    out.push({ ...grp, lowestPrice: minPrice, spread: Number((maxPrice - minPrice).toFixed(2)) });
  }
  out.sort((x, y) => y.spread - x.spread || x.lowestPrice - y.lowestPrice);
  return out;
}

export function findCrossStorePeers(list, target) {
  if (!target.compareGroup) return [];
  return list.filter((x) => x.compareGroup === target.compareGroup).sort((x, y) => x.salePrice - y.salePrice);
}
