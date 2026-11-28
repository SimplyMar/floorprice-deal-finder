// Watchlist budget calculator, shareable URL hash codec, and CSV/JSON export.

import { computeDealScore, computeSavings, escapeHtml, formatUsd, verdictInfo } from './scoring.js';

export function buildShareUrl(savedIds) {
  const ids = [...savedIds].join(',');
  const base = location.href.split('#')[0];
  return ids ? `${base}#/?saved=${encodeURIComponent(ids)}` : `${base}#/`;
}

export function summarizeShortlist(deals, savedIds) {
  const items = deals.filter((d) => savedIds.has(d.id));
  let totalSale = 0;
  let totalList = 0;
  let totalStreet = 0;
  for (const d of items) {
    totalSale += d.salePrice;
    totalList += d.usualPrice;
    totalStreet += d.streetPrice;
  }
  return {
    items,
    count: items.length,
    totalSale: Number(totalSale.toFixed(2)),
    totalList: Number(totalList.toFixed(2)),
    savedVsList: Number(Math.max(0, totalList - totalSale).toFixed(2)),
    savedVsStreet: Number(Math.max(0, totalStreet - totalSale).toFixed(2)),
  };
}

export function renderShortlistBanner(deals, savedIds, copied) {
  const sum = summarizeShortlist(deals, savedIds);
  if (sum.count === 0) return '';
  return `<section class="fp-shortbar" aria-label="Active shortlist summary">
    <div class="fp-shortbar-left">
      <span class="fp-short-pill">SHORTLIST ${sum.count}</span>
      <span>Checkout total <b>${formatUsd(sum.totalSale)}</b></span>
      <span class="fp-short-save">Save <b>${formatUsd(sum.savedVsList)}</b> vs MSRP (${formatUsd(sum.savedVsStreet)} vs street)</span>
    </div>
    <div class="fp-shortbar-acts">
      <a class="fp-mini-btn" href="#/saved">Open Shortlist</a>
      <button type="button" class="fp-mini-btn" data-copy-share="1">${copied ? 'Link Copied' : 'Copy Share Link'}</button>
      <button type="button" class="fp-mini-btn" data-export="csv">Export CSV</button>
    </div>
  </section>`;
}

export function renderShortlistPage(deals, savedIds, copied) {
  const sum = summarizeShortlist(deals, savedIds);
  if (sum.count === 0) {
    return `<section class="fp-empty">
      <h2>Your Black Friday shortlist is empty</h2>
      <p>Click <b>Save</b> on any deal card to track checkout totals, verify real street savings, and export CSV/JSON.</p>
      <a class="fp-btn-shop" href="#/">Browse all ${deals.length} verified deals</a>
    </section>`;
  }
  const rows = sum.items.map((d) => {
    const s = computeSavings(d);
    const v = verdictInfo(d.verdict);
    return `<tr>
      <td><a href="#/deal/${encodeURIComponent(d.id)}"><b>${escapeHtml(d.title)}</b></a><div class="fp-sub">${escapeHtml(d.store)} · ${escapeHtml(d.condition)}</div></td>
      <td><span class="fp-verdict is-${v.tone}">${escapeHtml(v.badge)}</span></td>
      <td class="num"><b>${formatUsd(d.salePrice)}</b></td>
      <td class="num"><s>${formatUsd(d.usualPrice)}</s></td>
      <td class="num">-${s.pct}%</td>
      <td class="num">${computeDealScore(d)}/100</td>
      <td class="fp-td-act"><a class="fp-mini-link" href="${escapeHtml(d.url)}" target="_blank" rel="noopener noreferrer">Shop &nearr;</a><button type="button" class="fp-mini-btn" data-save="${escapeHtml(d.id)}">Remove</button></td>
    </tr>`;
  }).join('');

  return `<section class="fp-page-block">
    <div class="fp-block-head">
      <div>
        <h1>Saved Shortlist &amp; Budget Planner</h1>
        <p>${sum.count} tracked deals · Total <b>${formatUsd(sum.totalSale)}</b> · Save <b>${formatUsd(sum.savedVsList)}</b> vs MSRP (<b>${formatUsd(sum.savedVsStreet)}</b> vs 90-day street).</p>
      </div>
      <div class="fp-shortbar-acts">
        <button type="button" class="fp-mini-btn" data-copy-share="1">${copied ? 'Share Link Copied' : 'Copy Share Link'}</button>
        <button type="button" class="fp-mini-btn" data-export="csv">Export CSV</button>
        <button type="button" class="fp-mini-btn" data-export="json">Export JSON</button>
      </div>
    </div>
    <div class="fp-table-wrap">
      <table class="fp-table">
        <thead><tr><th>Product</th><th>Verdict</th><th class="num">Sale</th><th class="num">Usual</th><th class="num">Off</th><th class="num">Score</th><th>Action</th></tr></thead>
        <tbody>${rows}</tbody>
      </table>
    </div>
  </section>`;
}

export function triggerExport(deals, savedIds, format) {
  const items = deals.filter((d) => savedIds.has(d.id));
  if (!items.length) return;
  let content = '';
  let mime = 'application/json';
  let ext = 'json';
  if (format === 'csv') {
    const head = 'id,title,store,category,salePrice,usualPrice,streetPrice,verdict,checkedAt,url';
    const esc = (v) => '"' + String(v ?? '').replaceAll('"', '""') + '"';
    const lines = items.map((d) => [d.id, d.title, d.store, d.category, d.salePrice, d.usualPrice, d.streetPrice, d.verdict, d.checkedAt, d.url].map(esc).join(','));
    content = [head, ...lines].join('\n');
    mime = 'text/csv;charset=utf-8';
    ext = 'csv';
  } else {
    content = JSON.stringify(items, null, 2);
  }
  const blob = new Blob([content], { type: mime });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = `floorprice-shortlist.${ext}`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 2000);
}
