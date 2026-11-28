// Honest deal grading, transparent 0-100 scoring, and price-position helpers.

export const VERDICT_TIERS = {
  'all-time-low': {
    label: 'All-Time Low',
    badge: 'ALL-TIME LOW',
    weight: 4,
    tone: 'low',
    detail: 'Matches or beats the lowest tracked retail price on record.',
  },
  strong: {
    label: 'Strong Deal',
    badge: 'STRONG DEAL',
    weight: 3,
    tone: 'strong',
    detail: 'Verified markdown meaningfully below typical street price.',
  },
  routine: {
    label: 'Routine Sale',
    badge: 'ROUTINE SALE',
    weight: 2,
    tone: 'routine',
    detail: 'Recurring promo price; fair if needed now, not urgent.',
  },
  inflated: {
    label: 'Weak / Inflated',
    badge: 'WEAK / SKIP',
    weight: 1,
    tone: 'inflated',
    detail: 'Small real cut off normal shelf price or padded list anchor.',
  },
};

const SHORT_MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

export function computeSavings(item) {
  const saved = Math.max(0, Number((item.usualPrice - item.salePrice).toFixed(2)));
  const pct = item.usualPrice > 0 ? Math.round(((item.usualPrice - item.salePrice) / item.usualPrice) * 100) : 0;
  const vsStreet = item.streetPrice > 0 ? Math.round(((item.streetPrice - item.salePrice) / item.streetPrice) * 100) : pct;
  return { saved, pct, vsStreet };
}

export function verdictInfo(key) {
  return VERDICT_TIERS[key] || VERDICT_TIERS.routine;
}

export function computeDealScore(item) {
  const { pct, vsStreet } = computeSavings(item);
  const tier = verdictInfo(item.verdict);
  const tierPts = tier.weight === 4 ? 54 : tier.weight === 3 ? 42 : tier.weight === 2 ? 26 : 12;
  const streetPts = Math.max(0, Math.min(28, Math.round(vsStreet * 0.72)));
  const pctPts = Math.max(0, Math.min(14, Math.round(pct * 0.24)));
  const gap = item.lowPrice > 0 ? Math.max(0, (item.salePrice - item.lowPrice) / item.lowPrice) : 0;
  const lowPts = gap <= 0.01 ? 4 : gap <= 0.05 ? 2 : 0;
  return Math.max(8, Math.min(99, tierPts + streetPts + pctPts + lowPts));
}

export function pricePositionPct(item) {
  const floor = Math.min(item.lowPrice, item.salePrice);
  const ceil = Math.max(item.usualPrice, item.streetPrice, item.salePrice);
  if (ceil <= floor) return 0;
  return Math.max(0, Math.min(100, Math.round(((item.salePrice - floor) / (ceil - floor)) * 100)));
}

export function streetMarkerPct(item) {
  const floor = Math.min(item.lowPrice, item.salePrice);
  const ceil = Math.max(item.usualPrice, item.streetPrice, item.salePrice);
  if (ceil <= floor) return 50;
  return Math.max(4, Math.min(96, Math.round(((item.streetPrice - floor) / (ceil - floor)) * 100)));
}

export function formatUsd(val) {
  const whole = Math.abs(val - Math.round(val)) < 0.005;
  return `$${val.toLocaleString('en-US', { minimumFractionDigits: whole ? 0 : 2, maximumFractionDigits: whole ? 0 : 2 })}`;
}

export function formatCheckedShort(iso) {
  const dt = new Date(iso);
  const h = String(dt.getUTCHours()).padStart(2, '0');
  const m = String(dt.getUTCMinutes()).padStart(2, '0');
  return `${SHORT_MONTHS[dt.getUTCMonth()]} ${dt.getUTCDate()}, ${h}:${m} UTC`;
}

export function formatCheckedFull(iso) {
  const dt = new Date(iso);
  const h = String(dt.getUTCHours()).padStart(2, '0');
  const m = String(dt.getUTCMinutes()).padStart(2, '0');
  return `${SHORT_MONTHS[dt.getUTCMonth()]} ${dt.getUTCDate()}, ${dt.getUTCFullYear()} at ${h}:${m} UTC`;
}
