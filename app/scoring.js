// Deal score formula, honest verdict rubric, discount math, and formatters.

export const VERDICT_META = {
  'all-time-low': {
    label: 'All-Time Low',
    badge: 'ALL-TIME LOW',
    tone: 'low',
    rank: 4,
    detail: 'Matches or beats the lowest tracked retail price on record.',
  },
  strong: {
    label: 'Strong Drop',
    badge: 'STRONG DROP',
    tone: 'strong',
    rank: 3,
    detail: 'Meaningfully below typical 90-day street price—solid holiday buy.',
  },
  routine: {
    label: 'Routine Sale',
    badge: 'ROUTINE SALE',
    tone: 'routine',
    rank: 2,
    detail: 'Recurring promo price; fine if needed today, not an urgent floor.',
  },
  inflated: {
    label: 'Fake / Weak',
    badge: 'FAKE / SKIP',
    tone: 'warn',
    rank: 1,
    detail: 'Minimal real cut off everyday street price or beaten by a better offer.',
  },
};

export function verdictInfo(key) {
  return VERDICT_META[key] || VERDICT_META.routine;
}

export function computeSavings(item) {
  const saved = Math.max(0, Number((item.usualPrice - item.salePrice).toFixed(2)));
  const pct = item.usualPrice > 0 ? Math.round((saved / item.usualPrice) * 100) : 0;
  const vsStreet = item.streetPrice > 0
    ? Math.round(((item.streetPrice - item.salePrice) / item.streetPrice) * 100)
    : 0;
  const vsLow = item.lowPrice > 0 ? Number((item.salePrice - item.lowPrice).toFixed(2)) : 0;
  return { saved, pct, vsStreet, vsLow };
}

export function computeDealScore(item) {
  const { pct, vsStreet } = computeSavings(item);
  const base = item.verdict === 'all-time-low' ? 62
    : item.verdict === 'strong' ? 50
    : item.verdict === 'routine' ? 30
    : 12;
  const streetPts = Math.max(-8, Math.min(18, Math.round(vsStreet * 0.42)));
  const pctPts = Math.min(15, Math.round(pct * 0.19));
  const floorPts = item.salePrice <= item.lowPrice ? 4 : 0;
  return Math.max(9, Math.min(98, base + streetPts + pctPts + floorPts));
}

export function pricePositionPct(item) {
  const span = item.usualPrice - item.lowPrice;
  if (span <= 0) return 0;
  const raw = ((item.salePrice - item.lowPrice) / span) * 100;
  return Math.max(2, Math.min(98, Math.round(raw)));
}

export function streetMarkerPct(item) {
  const span = item.usualPrice - item.lowPrice;
  if (span <= 0) return 60;
  const raw = ((item.streetPrice - item.lowPrice) / span) * 100;
  return Math.max(8, Math.min(94, Math.round(raw)));
}

export function buildRealBenchmarks(item, peers) {
  const pts = [
    { label: 'List / MSRP', price: item.usualPrice, kind: 'ref' },
    { label: '90d Street Avg', price: item.streetPrice, kind: 'street' },
  ];
  const rival = (peers || []).find((p) => p.id !== item.id && p.salePrice !== item.salePrice);
  if (rival) {
    pts.push({ label: rival.store + ' Now', price: rival.salePrice, kind: 'rival' });
  } else {
    pts.push({ label: 'Tracked Floor', price: item.lowPrice, kind: 'floor' });
  }
  pts.push({ label: item.store + ' Audit', price: item.salePrice, kind: 'now' });
  return pts;
}

export function formatUsd(amount) {
  const n = Number(amount);
  const hasCents = Math.abs(n - Math.round(n)) > 0.004;
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    minimumFractionDigits: hasCents ? 2 : 0,
    maximumFractionDigits: hasCents ? 2 : 0,
  }).format(n);
}

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

export function formatCheckedShort(iso) {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  const hh = String(d.getUTCHours()).padStart(2, '0');
  const mm = String(d.getUTCMinutes()).padStart(2, '0');
  return `${MONTHS[d.getUTCMonth()]} ${d.getUTCDate()}, ${hh}:${mm} UTC`;
}

export function formatCheckedFull(iso) {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  const hh = String(d.getUTCHours()).padStart(2, '0');
  const mm = String(d.getUTCMinutes()).padStart(2, '0');
  return `${MONTHS[d.getUTCMonth()]} ${d.getUTCDate()}, ${d.getUTCFullYear()} at ${hh}:${mm} UTC`;
}

export function escapeHtml(str) {
  return String(str ?? '')
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}
