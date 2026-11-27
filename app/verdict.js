// Savings math, honest deal-quality grading, and price-position formatting.

export const VERDICT_META = {
  'all-time-low': {
    label: 'All-Time Low',
    short: 'ALL-TIME LOW',
    rank: 4,
    tone: 'low',
    summary: 'Matches or beats the lowest tracked retail price on record.',
  },
  strong: {
    label: 'Strong Deal',
    short: 'STRONG DEAL',
    rank: 3,
    tone: 'strong',
    summary: 'Genuine markdown well below normal street price.',
  },
  routine: {
    label: 'Routine Sale',
    short: 'ROUTINE SALE',
    rank: 2,
    tone: 'routine',
    summary: 'Recurring promo price; fair if needed now, not urgent.',
  },
  inflated: {
    label: 'Weak / Inflated',
    short: 'WEAK / SKIP',
    rank: 1,
    tone: 'inflated',
    summary: 'Minimal real cut or high list anchor; skip unless urgent.',
  },
};

export function computeSavings(deal) {
  const saved = Math.max(0, Number((deal.usualPrice - deal.salePrice).toFixed(2)));
  const pct = deal.usualPrice > 0
    ? Math.round(((deal.usualPrice - deal.salePrice) / deal.usualPrice) * 100)
    : 0;
  const vsStreet = deal.streetPrice > 0
    ? Math.round(((deal.streetPrice - deal.salePrice) / deal.streetPrice) * 100)
    : pct;
  return { saved, pct, vsStreet };
}

export function verdictInfo(verdictKey) {
  return VERDICT_META[verdictKey] || VERDICT_META.routine;
}

export function pricePositionPct(deal) {
  const low = Math.min(deal.lowPrice, deal.salePrice);
  const high = Math.max(deal.usualPrice, deal.streetPrice, deal.salePrice);
  if (high <= low) return 0;
  return Math.max(0, Math.min(100, Math.round(((deal.salePrice - low) / (high - low)) * 100)));
}

export function streetMarkerPct(deal) {
  const low = Math.min(deal.lowPrice, deal.salePrice);
  const high = Math.max(deal.usualPrice, deal.streetPrice, deal.salePrice);
  if (high <= low) return 50;
  return Math.max(4, Math.min(96, Math.round(((deal.streetPrice - low) / (high - low)) * 100)));
}

export function formatUsd(amount) {
  const isWhole = Math.abs(amount - Math.round(amount)) < 0.005;
  return '$' + amount.toLocaleString('en-US', {
    minimumFractionDigits: isWhole ? 0 : 2,
    maximumFractionDigits: isWhole ? 0 : 2,
  });
}

export function formatCheckedShort(iso) {
  const d = new Date(iso);
  const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  const hh = String(d.getUTCHours()).padStart(2, '0');
  const mm = String(d.getUTCMinutes()).padStart(2, '0');
  return `${months[d.getUTCMonth()]} ${d.getUTCDate()}, ${hh}:${mm} UTC`;
}

export function formatCheckedFull(iso) {
  const d = new Date(iso);
  const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  const hh = String(d.getUTCHours()).padStart(2, '0');
  const mm = String(d.getUTCMinutes()).padStart(2, '0');
  return `${months[d.getUTCMonth()]} ${d.getUTCDate()}, ${d.getUTCFullYear()} at ${hh}:${mm} UTC`;
}
