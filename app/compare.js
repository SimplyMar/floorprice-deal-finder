// Lazy-loaded full cross-store price comparison view.

import { computeSavings, formatCheckedShort, formatUsd } from './verdict.js';
import { escapeHtml } from './render.js';

export function renderComparePage(groups) {
  return `<section class="compare-page">
    <div class="detail-crumb"><a href="#/">&larr; Back to all verified deals</a></div>
    <h1>Cross-Store Price Comparison</h1>
    <p class="page-intro">Same products verified side by side across competing retailers during Black Friday &amp; Cyber Weekend 2026.</p>
    <div class="compare-cards">
      ${groups
        .map(
          (g) => `<article class="compare-card">
            <div class="compare-card-head">
              <div>
                <span class="deal-cat">${escapeHtml(g.category)}</span>
                <h2>${escapeHtml(g.label)}</h2>
              </div>
              <span class="verdict-pill tone-low">${g.spread > 0 ? `Save ${formatUsd(g.spread)} at ${escapeHtml(g.offers[0].store)}` : `Matched at ${formatUsd(g.lowestPrice)}`}</span>
            </div>
            <table class="compare-table">
              <thead><tr><th>Store</th><th>Edition / Condition</th><th>Sale Price</th><th>Usual</th><th>Discount</th><th>Checked</th><th>Link</th></tr></thead>
              <tbody>
                ${g.offers
                  .map((o, idx) => {
                    const s = computeSavings(o);
                    return `<tr>
                      <td><strong>${escapeHtml(o.store)}</strong>${idx === 0 ? ' <span class="best-tag">Lowest</span>' : ''}</td>
                      <td>${escapeHtml(o.edition || o.condition || 'Standard')}</td>
                      <td class="num"><strong>${formatUsd(o.salePrice)}</strong></td>
                      <td class="num"><s>${formatUsd(o.usualPrice)}</s></td>
                      <td class="num">-${s.pct}%</td>
                      <td>${escapeHtml(formatCheckedShort(o.checkedAt))}</td>
                      <td><a class="btn-shop btn-xs" href="${escapeHtml(o.url)}" target="_blank" rel="noopener noreferrer">Shop &nearr;</a></td>
                    </tr>`;
                  })
                  .join('')}
              </tbody>
            </table>
          </article>`,
        )
        .join('')}
    </div>
  </section>`;
}
