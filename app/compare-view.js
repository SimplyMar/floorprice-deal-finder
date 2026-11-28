// Dedicated Cross-Store Arbitrage Matrix and Fake-Sale Watch receipt views.

import { computeSavings, escapeHtml, formatCheckedShort, formatUsd, verdictInfo } from './scoring.js';

export function renderComparePage(groups) {
  const cards = groups.map((g) => {
    const low = g.offers[0];
    const rows = g.offers.map((o, idx) => {
      const s = computeSavings(o);
      const diff = Number((o.salePrice - low.salePrice).toFixed(2));
      return `<tr class="${idx === 0 ? 'is-best' : ''}">
        <td><b>${escapeHtml(o.store)}</b>${idx === 0 ? ' <span class="fp-best-tag">Best</span>' : diff > 0 ? ` <span class="fp-delta-tag">+${formatUsd(diff)}</span>` : ''}</td>
        <td>${escapeHtml(o.edition || o.condition)}</td>
        <td class="num"><b>${formatUsd(o.salePrice)}</b></td>
        <td class="num"><s>${formatUsd(o.usualPrice)}</s></td>
        <td class="num">-${s.pct}%</td>
        <td>${escapeHtml(formatCheckedShort(o.checkedAt))}</td>
        <td><a class="fp-mini-link" href="${escapeHtml(o.url)}" target="_blank" rel="noopener noreferrer">Shop &nearr;</a></td>
      </tr>`;
    }).join('');

    const badge = g.spread > 0
      ? `<span class="fp-verdict is-low">Save ${formatUsd(g.spread)} at ${escapeHtml(low.store)}</span>`
      : `<span class="fp-verdict is-strong">Price-Matched (${formatUsd(low.salePrice)})</span>`;

    return `<article class="fp-cmp-card">
      <div class="fp-cmp-head">
        <div><h2><a href="#/deal/${encodeURIComponent(low.id)}">${escapeHtml(g.label)}</a></h2><span class="fp-sub">${escapeHtml(g.category)} · ${g.offers.length} stores verified</span></div>
        ${badge}
      </div>
      <div class="fp-table-wrap">
        <table class="fp-table">
          <thead><tr><th>Store</th><th>Edition / Perks</th><th class="num">Sale</th><th class="num">Usual</th><th class="num">Off</th><th>Audited</th><th>Link</th></tr></thead>
          <tbody>${rows}</tbody>
        </table>
      </div>
    </article>`;
  }).join('');

  return `<section class="fp-page-block">
    <div class="fp-block-head">
      <div><h1>Cross-Store Price Arbitrage (${groups.length} Matchups)</h1><p>Exact same products audited across competing retailers on Nov 27–28, sorted by real cash spread first.</p></div>
      <a class="fp-mini-btn" href="#/">&larr; Back to All Deals</a>
    </div>
    <div class="fp-cmp-grid">${cards}</div>
  </section>`;
}

export function renderFakeWatchPage(deals) {
  const flagged = deals
    .filter((d) => d.verdict === 'inflated' || d.verdict === 'routine')
    .sort((a, b) => (a.verdict === 'inflated' ? -1 : 1) - (b.verdict === 'inflated' ? -1 : 1) || computeSavings(a).vsStreet - computeSavings(b).vsStreet);

  const rows = flagged.map((d) => {
    const s = computeSavings(d);
    const v = verdictInfo(d.verdict);
    return `<tr>
      <td><a href="#/deal/${encodeURIComponent(d.id)}"><b>${escapeHtml(d.title)}</b></a><div class="fp-sub">${escapeHtml(d.store)} · ${escapeHtml(d.sourceName)}</div></td>
      <td><span class="fp-verdict is-${v.tone}">${escapeHtml(v.badge)}</span></td>
      <td class="num"><b>${formatUsd(d.salePrice)}</b></td>
      <td class="num"><s>${formatUsd(d.usualPrice)}</s> (-${s.pct}%)</td>
      <td class="num">${formatUsd(d.streetPrice)} (<b>${s.vsStreet >= 0 ? `-${s.vsStreet}%` : `+${Math.abs(s.vsStreet)}%`}</b>)</td>
      <td class="fp-why">${escapeHtml(d.verdictNote)}</td>
      <td><a class="fp-mini-link" href="#/deal/${encodeURIComponent(d.id)}">Receipt</a></td>
    </tr>`;
  }).join('');

  return `<section class="fp-page-block">
    <div class="fp-block-head">
      <div><h1>Fake-Sale &amp; Inflated MSRP Watch (${flagged.length} Audited)</h1><p>Real Black Friday listings exposed for marginal street-price cuts, bundle traps, or strictly better alternatives.</p></div>
      <a class="fp-mini-btn" href="#/">&larr; Back to All Deals</a>
    </div>
    <div class="fp-table-wrap">
      <table class="fp-table">
        <thead><tr><th>Listing &amp; Source</th><th>Verdict</th><th class="num">Sale</th><th class="num">Claimed Off</th><th class="num">Real vs 90d Street</th><th>Forensic Receipt</th><th>Detail</th></tr></thead>
        <tbody>${rows}</tbody>
      </table>
    </div>
  </section>`;
}
