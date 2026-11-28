// Lazy-loaded single-deal audit report view.

import {
  computeDealScore,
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
  const score = computeDealScore(deal);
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
          <div class="top-badges">
            <span class="score-pill">${score}/100</span>
            <span class="verdict-pill tone-${v.tone}">${escapeHtml(v.short)}</span>
            ${deal.condition ? `<span class="cond-pill">${escapeHtml(deal.condition)}</span>` : ''}
          </div>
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
          <h2>Honest Deal Verdict: ${escapeHtml(v.label)} (${score}/100)</h2>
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
                          <td><strong>${escapeHtml(p.store)}</strong>${idx === 0 ? ' <span class="best-tag">Lowest</span>' : ''}</td>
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
            <dt>Promo / Terms</dt><dd>${escapeHtml(deal.condition || 'Direct markdown — no code needed')}</dd>
          </dl>
          <p class="source-note">Audited during Black Friday &amp; Cyber Weekend 2026. Retail inventory and flash promos can change quickly.</p>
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
            <li>${peers.length > 1 ? `Cross-checked across ${peers.length} stores (${peers.map((p) => p.store).join(' vs ')})` : 'Evaluated against tracked street-price baseline'}</li>
            <li>Timestamped ${escapeHtml(formatCheckedShort(deal.checkedAt))}</li>
          </ul>
        </div>
      </aside>
    </div>
  </section>`;
}
