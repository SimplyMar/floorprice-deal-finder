// Dedicated Cross-Store Arbitrage Matrix and Fake-Sale Watch receipt views.

import { computeSavings, escapeHtml, formatCheckedShort, formatUsd, verdictInfo } from './scoring.js';

export function renderComparePage(matchups) {
  const blocks = matchups.map((grp) => {
    const lowest = grp.offers[0];
    const tableRows = grp.offers.map((offer, idx) => {
      const s = computeSavings(offer);
      const delta = Number((offer.salePrice - lowest.salePrice).toFixed(2));
      const tag = idx === 0
        ? ' <span class="fp-best-tag">Best</span>'
        : delta > 0
          ? ` <span class="fp-delta-tag">+${formatUsd(delta)}</span>`
          : '';
      return `<tr class="${idx === 0 ? 'is-best' : ''}">
        <td><b>${escapeHtml(offer.store)}</b>${tag}</td>
        <td>${escapeHtml(offer.edition || offer.condition)}</td>
        <td class="num"><b>${formatUsd(offer.salePrice)}</b></td>
        <td class="num"><s>${formatUsd(offer.usualPrice)}</s></td>
        <td class="num">-${s.pct}%</td>
        <td>${escapeHtml(formatCheckedShort(offer.checkedAt))}</td>
        <td><a class="fp-mini-link" href="${escapeHtml(offer.url)}" target="_blank" rel="noopener noreferrer">Shop &nearr;</a></td>
      </tr>`;
    }).join('');

    const spreadBadge = grp.spread > 0
      ? `<span class="fp-verdict is-low">Save ${formatUsd(grp.spread)} at ${escapeHtml(lowest.store)}</span>`
      : `<span class="fp-verdict is-strong">Price-Matched (${formatUsd(lowest.salePrice)})</span>`;

    return `<article class="fp-cmp-card">
      <div class="fp-cmp-head">
        <div><h2><a href="#/deal/${encodeURIComponent(lowest.id)}">${escapeHtml(grp.label)}</a></h2><span class="fp-sub">${escapeHtml(grp.category)} · ${grp.offers.length} stores verified</span></div>
        ${spreadBadge}
      </div>
      <div class="fp-table-wrap">
        <table class="fp-table">
          <thead><tr><th>Store</th><th>Edition / Perks</th><th class="num">Sale</th><th class="num">Usual</th><th class="num">Off</th><th>Audited</th><th>Link</th></tr></thead>
          <tbody>${tableRows}</tbody>
        </table>
      </div>
    </article>`;
  }).join('');

  return `<section class="fp-page-block">
    <div class="fp-block-head">
      <div><h1>Cross-Store Price Arbitrage (${matchups.length} Matchups)</h1><p>Exact same products audited across competing retailers on Nov 27–28, sorted by real cash spread first.</p></div>
      <a class="fp-mini-btn" href="#/">&larr; Back to All Deals</a>
    </div>
    <div class="fp-cmp-grid">${blocks}</div>
  </section>`;
}

export function renderFakeWatchPage(allDeals) {
  const audited = allDeals
    .filter((entry) => entry.verdict === 'inflated' || entry.verdict === 'routine')
    .sort((a, b) => (a.verdict === 'inflated' ? -1 : 1) - (b.verdict === 'inflated' ? -1 : 1) || computeSavings(a).vsStreet - computeSavings(b).vsStreet);

  const tableRows = audited.map((entry) => {
    const s = computeSavings(entry);
    const v = verdictInfo(entry.verdict);
    return `<tr>
      <td><a href="#/deal/${encodeURIComponent(entry.id)}"><b>${escapeHtml(entry.title)}</b></a><div class="fp-sub">${escapeHtml(entry.store)} · ${escapeHtml(entry.sourceName)}</div></td>
      <td><span class="fp-verdict is-${v.tone}">${escapeHtml(v.badge)}</span></td>
      <td class="num"><b>${formatUsd(entry.salePrice)}</b></td>
      <td class="num"><s>${formatUsd(entry.usualPrice)}</s> (-${s.pct}%)</td>
      <td class="num">${formatUsd(entry.streetPrice)} (<b>${s.vsStreet >= 0 ? `-${s.vsStreet}%` : `+${Math.abs(s.vsStreet)}%`}</b>)</td>
      <td class="fp-why">${escapeHtml(entry.verdictNote)}</td>
      <td><a class="fp-mini-link" href="#/deal/${encodeURIComponent(entry.id)}">Receipt</a></td>
    </tr>`;
  }).join('');

  return `<section class="fp-page-block">
    <div class="fp-block-head">
      <div><h1>Fake-Sale &amp; Inflated MSRP Watch (${audited.length} Audited)</h1><p>Real Black Friday listings exposed for marginal street-price cuts, bundle traps, or strictly better alternatives.</p></div>
      <a class="fp-mini-btn" href="#/">&larr; Back to All Deals</a>
    </div>
    <div class="fp-table-wrap">
      <table class="fp-table">
        <thead><tr><th>Listing &amp; Source</th><th>Verdict</th><th class="num">Sale</th><th class="num">Claimed Off</th><th class="num">Real vs 90d Street</th><th>Forensic Receipt</th><th>Detail</th></tr></thead>
        <tbody>${tableRows}</tbody>
      </table>
    </div>
  </section>`;
}
