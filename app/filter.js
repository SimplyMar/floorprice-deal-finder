// Search, multi-facet filtering, deal scoring sort, and cross-store comparison grouping.

import { computeDealScore, computeSavings, verdictInfo } from './verdict.js';

export function collectFacets(deals) {
  const categories = new Map();
  const stores = new Map();
  const verdicts = new Map();

  for (const deal of deals) {
    categories.set(deal.category, (categories.get(deal.category) || 0) + 1);
    stores.set(deal.store, (stores.get(deal.store) || 0) + 1);
    verdicts.set(deal.verdict, (verdicts.get(deal.verdict) || 0) + 1);
  }

  return {
    categories: [...categories.entries()].sort((a, b) => b[1] - a[1]),
    stores: [...stores.entries()].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0])),
    verdicts,
  };
}

export function filterDeals(deals, state) {
  const q = state.query.trim().toLowerCase();
  const terms = q ? q.split(/\s+/).filter(Boolean) : [];

  return deals.filter((deal) => {
    const { pct } = computeSavings(deal);
    if (state.category !== 'all' && deal.category !== state.category) return false;
    if (state.store !== 'all' && deal.store !== state.store) return false;
    if (state.verdict !== 'all' && deal.verdict !== state.verdict) return false;
    if (state.minDiscount > 0 && pct < state.minDiscount) return false;
    if (state.maxPrice > 0 && deal.salePrice > state.maxPrice) return false;
    if (state.savedOnly && !state.savedIds.has(deal.id)) return false;

    if (terms.length > 0) {
      const hay = `${deal.title} ${deal.brand} ${deal.store} ${deal.category} ${deal.verdictNote} ${deal.condition || ''} ${deal.sourceName}`.toLowerCase();
      for (const t of terms) {
        if (!hay.includes(t)) return false;
      }
    }
    return true;
  });
}

export function sortDeals(deals, sortBy) {
  const list = [...deals];
  list.sort((a, b) => {
    const sa = computeSavings(a);
    const sb = computeSavings(b);
    const va = verdictInfo(a.verdict).rank;
    const vb = verdictInfo(b.verdict).rank;

    switch (sortBy) {
      case 'score':
        return computeDealScore(b) - computeDealScore(a) || sb.pct - sa.pct;
      case 'discount':
        return sb.pct - sa.pct || sb.saved - sa.saved;
      case 'savings':
        return sb.saved - sa.saved || sb.pct - sa.pct;
      case 'price-asc':
        return a.salePrice - b.salePrice || sb.pct - sa.pct;
      case 'price-desc':
        return b.salePrice - a.salePrice;
      case 'checked':
        return new Date(b.checkedAt).getTime() - new Date(a.checkedAt).getTime() || computeDealScore(b) - computeDealScore(a);
      case 'verdict':
      default: {
        const ra = a.featuredRank || 999;
        const rb = b.featuredRank || 999;
        if (ra !== rb) return ra - rb;
        return (
          vb - va ||
          computeDealScore(b) - computeDealScore(a) ||
          sb.pct - sa.pct
        );
      }
    }
  });
  return list;
}

export function summarizeBoard(deals) {
  let allTimeLows = 0;
  let strongDeals = 0;
  let flaggedWeak = 0;
  const storeSet = new Set();

  for (const deal of deals) {
    storeSet.add(deal.store);
    if (deal.verdict === 'all-time-low') allTimeLows += 1;
    else if (deal.verdict === 'strong') strongDeals += 1;
    else if (deal.verdict === 'inflated') flaggedWeak += 1;
  }

  return {
    total: deals.length,
    stores: storeSet.size,
    allTimeLows,
    strongDeals,
    flaggedWeak,
  };
}

export function groupCrossStoreDeals(deals) {
  const groups = new Map();
  for (const deal of deals) {
    if (!deal.compareGroup) continue;
    if (!groups.has(deal.compareGroup)) {
      groups.set(deal.compareGroup, {
        key: deal.compareGroup,
        label: deal.compareLabel || deal.title,
        category: deal.category,
        offers: [],
      });
    }
    groups.get(deal.compareGroup).offers.push(deal);
  }

  const result = [];
  for (const group of groups.values()) {
    if (group.offers.length < 2) continue;
    group.offers.sort((a, b) => a.salePrice - b.salePrice || computeSavings(b).pct - computeSavings(a).pct);
    const lowestPrice = group.offers[0].salePrice;
    const highestPrice = group.offers[group.offers.length - 1].salePrice;
    result.push({
      ...group,
      lowestPrice,
      spread: Number((highestPrice - lowestPrice).toFixed(2)),
    });
  }
  result.sort((a, b) => b.spread - a.spread || a.lowestPrice - b.lowestPrice);
  return result;
}

export function findCrossStorePeers(deals, targetDeal) {
  if (!targetDeal.compareGroup) return [];
  return deals
    .filter((d) => d.compareGroup === targetDeal.compareGroup)
    .sort((a, b) => a.salePrice - b.salePrice);
}
