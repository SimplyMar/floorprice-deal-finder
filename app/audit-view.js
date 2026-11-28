// Forensic single-deal audit view with verified price-benchmark SVG chart and cross-store ledger.

import { buildRealBenchmarks, computeDealScore, computeSavings, escapeHtml, formatCheckedFull, formatCheckedShort, formatUsd, verdictInfo } from './scoring.js';
import { findCrossStorePeers } from './filters.js';
import { storeChip } from './board-view.js';

function drawBenchmarkChart(deal, peerOffers) {
  const points = buildRealBenchmarks(deal, peerOffers);
  const svgW = 660;
  const svgH = 158;
  const leftPad = 62;
  const rightPad = 54;
  const topPad = 26;
  const bottomPad = 30;

  const vals = points.map((pt) => pt.price);
  const ceiling = Math.max(...vals) * 1.04;
  const floor = Math.max(0, Math.min(...vals) * 0.86);
  const delta = Math.max(1, ceiling - floor);

  const mapX = (idx) => Math.round(leftPad + (idx / (points.length - 1)) * (svgW - leftPad - rightPad));
  const mapY = (price) => Math.round(topPad + ((ceiling - price) / delta) * (svgH - topPad - bottomPad));

  const plotted = points.map((pt, idx) => ({ ...pt, x: mapX(idx), y: mapY(pt.price) }));
  const linePath = plotted.map((pt) => `${pt.x},${pt.y}`).join(' ');
  const fillPoly = `${plotted[0].x},${svgH - bottomPad} ${linePath} ${plotted[plotted.length - 1].x},${svgH - bottomPad}`;

  const streetY = mapY(deal.streetPrice);
  const msrpY = mapY(deal.usualPrice);
  const tone = verdictInfo(deal.verdict).tone;
  const accent = tone === 'low' ? '#0D7A52' : tone === 'strong' ? '#1D56B8' : tone === 'routine' ? '#B4690E' : '#C82834';

  const markers = plotted.map((pt, idx) => {
    const finalPt = idx === plotted.length - 1;
    return `<circle cx="${pt.x}" cy="${pt.y}" r="${finalPt ? 5.5 : 4}" fill="${finalPt ? accent : '#FFFFFF'}" stroke="${accent}" stroke-width="2.4"/>
      <text x="${pt.x}" y="${pt.y - 10}" text-anchor="middle" font-size="11" font-weight="${finalPt ? '800' : '700'}" fill="${finalPt ? accent : '#1E293B'}">${formatUsd(pt.price)}</text>
      <text x="${pt.x}" y="${svgH - 9}" text-anchor="middle" font-size="10.5" font-weight="${finalPt ? '700' : '500'}" fill="${finalPt ? '#0F172A' : '#64748B'}">${escapeHtml(pt.label)}</text>`;
  }).join('');

  return `<div class="fp-chart-box">
    <div class="fp-chart-head">
      <span>Verified Price Benchmarks (MSRP &rarr; 90d Street &rarr; Competing Offer &rarr; Audited Price)</span>
      <span class="fp-chart-leg"><i style="background:${accent}"></i>Audited · <b>- -</b> 90d Street (${formatUsd(deal.streetPrice)})</span>
    </div>
    <svg viewBox="0 0 ${svgW} ${svgH}" class="fp-svg" role="img" aria-label="Verified price benchmarks chart">
      <line x1="${leftPad}" y1="${msrpY}" x2="${svgW - rightPad}" y2="${msrpY}" stroke="#CBD5E1" stroke-dasharray="3 3"/>
      <line x1="${leftPad}" y1="${streetY}" x2="${svgW - rightPad}" y2="${streetY}" stroke="#D97706" stroke-dasharray="5 4" stroke-width="1.3"/>
      <polygon points="${fillPoly}" fill="${accent}" fill-opacity="0.09"/>
      <polyline points="${linePath}" fill="none" stroke="${accent}" stroke-width="2.5" stroke-linejoin="round"/>
      <text x="6" y="${msrpY + 4}" font-size="10" fill="#64748B">MSRP</text>
      <text x="6" y="${streetY + 4}" font-size="10" fill="#B45309">Street</text>
      ${markers}
    </svg>
  </div>`;
}

export function renderDealDetail(deal, allDeals, isSaved) {
  const { saved: amt, pct, vsStreet } = computeSavings(deal);
  const score = computeDealScore(deal);
  const v = verdictInfo(deal.verdict);
  const peers = findCrossStorePeers(allDeals, deal);

  const related = allDeals
    .filter((entry) => entry.category === deal.category && entry.id !== deal.id && entry.compareGroup !== deal.compareGroup)
    .sort((a, b) => computeDealScore(b) - computeDealScore(a))
    .slice(0, 3);

  const peerRows = peers.map((peer, idx) => {
    const ps = computeSavings(peer);
    const overLow = Number((peer.salePrice - peers[0].salePrice).toFixed(2));
    const badge = idx === 0
      ? ' <span class="fp-best-tag">Lowest</span>'
      : overLow > 0
        ? ` <span class="fp-delta-tag">+${formatUsd(overLow)}</span>`
        : '';
    return `<tr class="${peer.id === deal.id ? 'is-cur' : ''}">
      <td><b>${escapeHtml(peer.store)}</b>${badge}</td>
      <td>${escapeHtml(peer.edition || peer.condition)}</td>
      <td class="num"><b>${formatUsd(peer.salePrice)}</b></td>
      <td class="num"><s>${formatUsd(peer.usualPrice)}</s></td>
      <td class="num">-${ps.pct}%</td>
      <td><a class="fp-mini-link" href="${escapeHtml(peer.url)}" target="_blank" rel="noopener noreferrer">Visit &nearr;</a></td>
    </tr>`;
  }).join('');

  const relatedHtml = related.map((rel) => {
    const rs = computeSavings(rel);
    return `<a class="fp-rel-row" href="#/deal/${encodeURIComponent(rel.id)}">
      <div><b>${escapeHtml(rel.title)}</b><span>${escapeHtml(rel.store)} · ${escapeHtml(verdictInfo(rel.verdict).label)}</span></div>
      <div class="fp-rel-price"><b>${formatUsd(rel.salePrice)}</b><span>-${rs.pct}%</span></div>
    </a>`;
  }).join('');

  let merchantHost = deal.store;
  try { merchantHost = new URL(deal.url).hostname.replace(/^www\./, ''); } catch {}

  return `<section class="fp-det-wrap">
    <div class="fp-crumb"><a href="#/">&larr; Back to all verified deals</a><span>/</span><span>${escapeHtml(deal.category)}</span><span>/</span><b>${escapeHtml(deal.brand)}</b></div>
    <div class="fp-det-grid">
      <div class="fp-det-main">
        <div class="fp-card-top">
          ${storeChip(deal.store)}
          <div class="fp-badges">
            <span class="fp-score">${score}/100</span>
            <span class="fp-verdict is-${v.tone}">${escapeHtml(v.badge)}</span>
            <span class="fp-cond-pill">${escapeHtml(deal.condition)}</span>
          </div>
        </div>
        <h1 class="fp-det-title">${escapeHtml(deal.title)}</h1>
        <div class="fp-det-box">
          <div class="fp-det-figs">
            <b class="fp-det-sale">${formatUsd(deal.salePrice)}</b>
            <span class="fp-det-usual">Usual list <s>${formatUsd(deal.usualPrice)}</s></span>
            <span class="fp-pct is-${v.tone} lg">-${pct}% · Save ${formatUsd(amt)}</span>
          </div>
          <div class="fp-det-cta">
            <a class="fp-btn-shop lg" href="${escapeHtml(deal.url)}" target="_blank" rel="noopener noreferrer">Open Deal at ${escapeHtml(deal.store)} &nearr;</a>
            <button type="button" class="fp-btn-save lg${isSaved ? ' is-saved' : ''}" data-save="${escapeHtml(deal.id)}">${isSaved ? 'Saved in Shortlist' : 'Save to Shortlist'}</button>
          </div>
        </div>

        <div class="fp-audit-panel panel-${v.tone}">
          <h2>Honest Deal Verdict: ${escapeHtml(v.label)} (${score}/100)</h2>
          <p class="fp-audit-lead">${escapeHtml(deal.verdictNote)}</p>
          <div class="fp-metrics">
            <div><span>Tracked Floor</span><b>${formatUsd(deal.lowPrice)}</b></div>
            <div><span>90d Street Avg</span><b>${formatUsd(deal.streetPrice)}</b></div>
            <div><span>List / MSRP</span><b>${formatUsd(deal.usualPrice)}</b></div>
            <div><span>Real Drop vs Street</span><b>${vsStreet >= 0 ? `-${vsStreet}%` : `+${Math.abs(vsStreet)}%`}</b></div>
          </div>
          ${drawBenchmarkChart(deal, peers)}
        </div>

        ${peers.length > 1 ? `<div class="fp-peer-panel">
          <h2>Cross-Store Arbitrage Check (${peers.length} Verified Listings)</h2>
          <table class="fp-table">
            <thead><tr><th>Retailer</th><th>Edition / Fulfillment</th><th class="num">Sale</th><th class="num">Usual</th><th class="num">Off</th><th>Action</th></tr></thead>
            <tbody>${peerRows}</tbody>
          </table>
        </div>` : ''}
      </div>

      <aside class="fp-det-aside">
        <div class="fp-meta-card">
          <h3>Verification Receipt</h3>
          <dl class="fp-dl">
            <dt>Retailer</dt><dd>${escapeHtml(deal.store)} (${escapeHtml(merchantHost)})</dd>
            <dt>Category</dt><dd>${escapeHtml(deal.category)}</dd>
            <dt>Audited</dt><dd>${escapeHtml(formatCheckedFull(deal.checkedAt))}</dd>
            <dt>Source</dt><dd>${escapeHtml(deal.sourceName)}</dd>
            <dt>Terms</dt><dd>${escapeHtml(deal.condition)}</dd>
          </dl>
        </div>
        <div class="fp-meta-card">
          <h3>Shopper Notes</h3>
          <p class="fp-note">${escapeHtml(deal.shopperNote)}</p>
        </div>
        <div class="fp-meta-card">
          <h3>Audit Checklist</h3>
          <ul class="fp-checks">
            <li>Exact math: ${formatUsd(deal.salePrice)} vs ${formatUsd(deal.usualPrice)} (-${pct}%, save ${formatUsd(amt)})</li>
            <li>Direct merchant URL on <code>${escapeHtml(merchantHost)}</code> (zero affiliate wrapper)</li>
            <li>${peers.length > 1 ? `Cross-checked across ${peers.map((p) => p.store).join(' vs ')}` : `Checked against ${formatUsd(deal.streetPrice)} street baseline`}</li>
            <li>Timestamped ${escapeHtml(formatCheckedShort(deal.checkedAt))}</li>
          </ul>
        </div>
        <div class="fp-meta-card">
          <h3>Top Audited in ${escapeHtml(deal.category)}</h3>
          <div class="fp-rel-list">${relatedHtml}</div>
        </div>
      </aside>
    </div>
  </section>`;
}
