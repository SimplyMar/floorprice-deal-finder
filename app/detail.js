// Lazy-loaded detail audit and cross-store comparison views.

import {
  computeSavings,
  formatCheckedFull,
  formatCheckedShort,
  formatUsd,
  verdictInfo,
} from './verdict.js';
import { findCrossStorePeers } from './filter.js';
import { escapeHtml, renderPriceBar } from './render.js';

export function renderDealDetail(deal, allDeals, isSaved) {
  const { saved, pct, vsStreet } = computeSavings(deal);
  const v = verdictInfo(deal.verdict);
  const peers = findCrossStorePeers(allDeals, deal);

  return `<section class="detail-wrap">
    <div class="detail-crumb">
      <a href="#/">&larr; Back to all verified deals</a>
      <span>/</span>
      <span>${escapeHtml(deal.category)}</span>
    </div>

    <div class="detail-grid">
      <div class="detail-main">
        <div class="card-top">
          <span class="store-tag">${escapeHtml(deal.store)}</span>
          <span class="verdict-pill tone-${v.tone}">${escapeHtml(v.short)}</span>
          ${deal.condition ? `<span class="cond-pill">${escapeHtml(deal.condition)}</span>` : ''}
        </div>

        <h1 class="detail-title">${escapeHtml(deal.title)}</h1>

        <div class="detail-price-box">
          <div class="detail-price-figures">
            <span class="detail-sale">${formatUsd(deal.salePrice)}</span>
            <span class="detail-usual">Usual list <s>${formatUsd(deal.usualPrice)}</s></span>
            <span class="pct-badge pct-lg tone-${v.tone}">-${pct}% · Save ${formatUsd(saved)}</span>
          </div>
          <div class="detail-cta-row">
            <a class="btn-shop btn-lg" href="${escapeHtml(deal.url)}" target="_blank" rel="noopener noreferrer">Open Deal at ${escapeHtml(deal.store)} &nearr;</a>
            <button type="button" class="btn-save btn-lg${isSaved ? ' is-saved' : ''}" data-save="${escapeHtml(deal.id)}">${isSaved ? 'Saved in Watchlist' : 'Save to Watchlist'}</button>
          </div>
        </div>

        <div class="audit-panel tone-panel-${v.tone}">
          <h2>Honest Deal Verdict: ${escapeHtml(v.label)}</h2>
          <p class="audit-lead">${escapeHtml(deal.verdictNote)}</p>
          <p class="audit-sub">${escapeHtml(v.summary)}</p>
          <div class="audit-metrics">
            <div><span class="am-k">Tracked Low</span><strong class="am-v">${formatUsd(deal.lowPrice)}</strong></div>
            <div><span class="am-k">Typical Street</span><strong class="am-v">${formatUsd(deal.streetPrice)}</strong></div>
            <div><span class="am-k">List / Usual</span><strong class="am-v">${formatUsd(deal.usualPrice)}</strong></div>
            <div><span class="am-k">vs Street Price</span><strong class="am-v">${vsStreet >= 0 ? `-${vsStreet}%` : `+${Math.abs(vsStreet)}%`}</strong></div>
          </div>
          ${renderPriceBar(deal)}
        </div>

        ${
          peers.length > 1
            ? `<div class="peer-panel">
                <h2>Cross-Store Comparison (${peers.length} Verified Listings)</h2>
                <table class="compare-table">
                  <thead><tr><th>Store</th><th>Edition / Terms</th><th>Sale</th><th>Usual</th><th>Discount</th><th>Action</th></tr></thead>
                  <tbody>
                    ${peers
                      .map((p, idx) => {
                        const ps = computeSavings(p);
                        return `<tr class="${p.id === deal.id ? 'is-current' : ''}">
                          <td><strong>${escapeHtml(p.store)}</strong>${idx === 0 ? ' <span class="best-tag">Best</span>' : ''}</td>
                          <td>${escapeHtml(p.edition || p.condition || 'Standard retail')}</td>
                          <td class="num"><strong>${formatUsd(p.salePrice)}</strong></td>
                          <td class="num"><s>${formatUsd(p.usualPrice)}</s></td>
                          <td class="num">-${ps.pct}%</td>
                          <td><a href="${escapeHtml(p.url)}" target="_blank" rel="noopener noreferrer">Visit &nearr;</a></td>
                        </tr>`;
                      })
                      .join('')}
                  </tbody>
                </table>
              </div>`
            : ''
        }
      </div>

      <aside class="detail-aside">
        <div class="meta-card">
          <h3>Verification Ledger</h3>
          <dl class="meta-dl">
            <dt>Store</dt><dd>${escapeHtml(deal.store)}</dd>
            <dt>Brand</dt><dd>${escapeHtml(deal.brand)}</dd>
            <dt>Category</dt><dd>${escapeHtml(deal.category)}</dd>
            <dt>Checked</dt><dd>${escapeHtml(formatCheckedFull(deal.checkedAt))}</dd>
            <dt>Price Source</dt><dd>${escapeHtml(deal.sourceName)}</dd>
            <dt>Promo / Terms</dt><dd>${escapeHtml(deal.condition || 'Direct markdown — no code required')}</dd>
          </dl>
          <p class="source-note">Verified during Black Friday 2026 live audit. Prices and stock can shift quickly over Cyber Monday weekend.</p>
        </div>

        <div class="meta-card">
          <h3>Shopper Notes</h3>
          <p class="shopper-note">${escapeHtml(deal.shopperNote)}</p>
        </div>

        <div class="meta-card">
          <h3>Price Check Signals</h3>
          <ul class="check-list">
            <li>Discount math verified: ${formatUsd(deal.salePrice)} vs ${formatUsd(deal.usualPrice)} (-${pct}%)</li>
            <li>Direct merchant link to ${escapeHtml(deal.store)} (no redirect wrapper)</li>
            <li>${peers.length > 1 ? `Cross-checked across ${peers.length} stores (${peers.map((p) => p.store).join(' vs ')})` : 'Checked against tracked street-price baseline'}</li>
            <li>Timestamped ${escapeHtml(formatCheckedShort(deal.checkedAt))}</li>
          </ul>
        </div>
      </aside>
    </div>
  </section>`;
}

export function renderComparePage(groups) {
  return `<section class="compare-page">
    <div class="detail-crumb"><a href="#/">&larr; Back to all verified deals</a></div>
    <h1>Cross-Store Price Comparison</h1>
    <p class="page-intro">Same products verified side by side across multiple retailers on Nov 27, 2026. Check whether a rival store undercuts the headline deal or offers better fulfillment.</p>
    <div class="compare-cards">
      ${groups
        .map(
          (g) => `<article class="compare-card">
            <div class="compare-card-head">
              <div>
                <span class="deal-cat">${escapeHtml(g.category)}</span>
                <h2>${escapeHtml(g.label)}</h2>
              </div>
              <span class="verdict-pill tone-low">${g.spread > 0 ? `Save ${formatUsd(g.spread)} by picking ${escapeHtml(g.offers[0].store)}` : `Matched at ${formatUsd(g.lowestPrice)}`}</span>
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
