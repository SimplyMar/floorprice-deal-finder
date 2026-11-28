// Forensic single-deal audit view with verified price-benchmark SVG chart and cross-store ledger.

import { buildRealBenchmarks, computeDealScore, computeSavings, escapeHtml, formatCheckedFull, formatCheckedShort, formatUsd, verdictInfo } from './scoring.js';
import { findCrossStorePeers } from './filters.js';
import { storeChip } from './board-view.js';

function renderBenchmarkSvg(item, peers) {
  const pts = buildRealBenchmarks(item, peers);
  const w = 660;
  const h = 158;
  const padL = 62;
  const padR = 54;
  const padT = 26;
  const padB = 30;
  const prices = pts.map((p) => p.price);
  const maxP = Math.max(...prices) * 1.04;
  const minP = Math.max(0, Math.min(...prices) * 0.86);
  const span = Math.max(1, maxP - minP);
  const xAt = (i) => Math.round(padL + (i / (pts.length - 1)) * (w - padL - padR));
  const yAt = (p) => Math.round(padT + ((maxP - p) / span) * (h - padT - padB));

  const coords = pts.map((p, i) => ({ ...p, x: xAt(i), y: yAt(p.price) }));
  const poly = coords.map((c) => `${c.x},${c.y}`).join(' ');
  const area = `${coords[0].x},${h - padB} ${poly} ${coords[coords.length - 1].x},${h - padB}`;
  const streetY = yAt(item.streetPrice);
  const msrpY = yAt(item.usualPrice);
  const v = verdictInfo(item.verdict);
  const stroke = v.tone === 'low' ? '#0D7A52' : v.tone === 'strong' ? '#1D56B8' : v.tone === 'routine' ? '#B4690E' : '#C82834';

  const dots = coords.map((c, idx) => {
    const isLast = idx === coords.length - 1;
    const lblY = c.y - 10;
    return `<circle cx="${c.x}" cy="${c.y}" r="${isLast ? 5.5 : 4}" fill="${isLast ? stroke : '#FFFFFF'}" stroke="${stroke}" stroke-width="2.4"/>
      <text x="${c.x}" y="${lblY}" text-anchor="middle" font-size="11" font-weight="${isLast ? '800' : '700'}" fill="${isLast ? stroke : '#1E293B'}">${formatUsd(c.price)}</text>
      <text x="${c.x}" y="${h - 9}" text-anchor="middle" font-size="10.5" font-weight="${isLast ? '700' : '500'}" fill="${isLast ? '#0F172A' : '#64748B'}">${escapeHtml(c.label)}</text>`;
  }).join('');

  return `<div class="fp-chart-box">
    <div class="fp-chart-head">
      <span>Verified Price Benchmarks (MSRP &rarr; 90d Street &rarr; Competing Offer &rarr; Audited Price)</span>
      <span class="fp-chart-leg"><i style="background:${stroke}"></i>Audited · <b>- -</b> 90d Street (${formatUsd(item.streetPrice)})</span>
    </div>
    <svg viewBox="0 0 ${w} ${h}" class="fp-svg" role="img" aria-label="Verified price benchmarks chart">
      <line x1="${padL}" y1="${msrpY}" x2="${w - padR}" y2="${msrpY}" stroke="#CBD5E1" stroke-dasharray="3 3"/>
      <line x1="${padL}" y1="${streetY}" x2="${w - padR}" y2="${streetY}" stroke="#D97706" stroke-dasharray="5 4" stroke-width="1.3"/>
      <polygon points="${area}" fill="${stroke}" fill-opacity="0.09"/>
      <polyline points="${poly}" fill="none" stroke="${stroke}" stroke-width="2.5" stroke-linejoin="round"/>
      <text x="6" y="${msrpY + 4}" font-size="10" fill="#64748B">MSRP</text>
      <text x="6" y="${streetY + 4}" font-size="10" fill="#B45309">Street</text>
      ${dots}
    </svg>
  </div>`;
}

export function renderDealDetail(item, allDeals, saved) {
  const { saved: amt, pct, vsStreet } = computeSavings(item);
  const score = computeDealScore(item);
  const v = verdictInfo(item.verdict);
  const peers = findCrossStorePeers(allDeals, item);
  const related = allDeals
    .filter((d) => d.category === item.category && d.id !== item.id && d.compareGroup !== item.compareGroup)
    .sort((a, b) => computeDealScore(b) - computeDealScore(a))
    .slice(0, 3);

  const peerRows = peers.map((p, idx) => {
    const ps = computeSavings(p);
    const diff = Number((p.salePrice - peers[0].salePrice).toFixed(2));
    return `<tr class="${p.id === item.id ? 'is-cur' : ''}">
      <td><b>${escapeHtml(p.store)}</b>${idx === 0 ? ' <span class="fp-best-tag">Lowest</span>' : diff > 0 ? ` <span class="fp-delta-tag">+${formatUsd(diff)}</span>` : ''}</td>
      <td>${escapeHtml(p.edition || p.condition)}</td>
      <td class="num"><b>${formatUsd(p.salePrice)}</b></td>
      <td class="num"><s>${formatUsd(p.usualPrice)}</s></td>
      <td class="num">-${ps.pct}%</td>
      <td><a class="fp-mini-link" href="${escapeHtml(p.url)}" target="_blank" rel="noopener noreferrer">Visit &nearr;</a></td>
    </tr>`;
  }).join('');

  const relCards = related.map((r) => {
    const rs = computeSavings(r);
    return `<a class="fp-rel-row" href="#/deal/${encodeURIComponent(r.id)}">
      <div><b>${escapeHtml(r.title)}</b><span>${escapeHtml(r.store)} · ${escapeHtml(verdictInfo(r.verdict).label)}</span></div>
      <div class="fp-rel-price"><b>${formatUsd(r.salePrice)}</b><span>-${rs.pct}%</span></div>
    </a>`;
  }).join('');

  let host = item.store;
  try { host = new URL(item.url).hostname.replace(/^www\./, ''); } catch {}

  return `<section class="fp-det-wrap">
    <div class="fp-crumb"><a href="#/">&larr; Back to all verified deals</a><span>/</span><span>${escapeHtml(item.category)}</span><span>/</span><b>${escapeHtml(item.brand)}</b></div>
    <div class="fp-det-grid">
      <div class="fp-det-main">
        <div class="fp-card-top">
          ${storeChip(item.store)}
          <div class="fp-badges">
            <span class="fp-score">${score}/100</span>
            <span class="fp-verdict is-${v.tone}">${escapeHtml(v.badge)}</span>
            <span class="fp-cond-pill">${escapeHtml(item.condition)}</span>
          </div>
        </div>
        <h1 class="fp-det-title">${escapeHtml(item.title)}</h1>
        <div class="fp-det-box">
          <div class="fp-det-figs">
            <b class="fp-det-sale">${formatUsd(item.salePrice)}</b>
            <span class="fp-det-usual">Usual list <s>${formatUsd(item.usualPrice)}</s></span>
            <span class="fp-pct is-${v.tone} lg">-${pct}% · Save ${formatUsd(amt)}</span>
          </div>
          <div class="fp-det-cta">
            <a class="fp-btn-shop lg" href="${escapeHtml(item.url)}" target="_blank" rel="noopener noreferrer">Open Deal at ${escapeHtml(item.store)} &nearr;</a>
            <button type="button" class="fp-btn-save lg${saved ? ' is-saved' : ''}" data-save="${escapeHtml(item.id)}">${saved ? 'Saved in Shortlist' : 'Save to Shortlist'}</button>
          </div>
        </div>

        <div class="fp-audit-panel panel-${v.tone}">
          <h2>Honest Deal Verdict: ${escapeHtml(v.label)} (${score}/100)</h2>
          <p class="fp-audit-lead">${escapeHtml(item.verdictNote)}</p>
          <div class="fp-metrics">
            <div><span>Tracked Floor</span><b>${formatUsd(item.lowPrice)}</b></div>
            <div><span>90d Street Avg</span><b>${formatUsd(item.streetPrice)}</b></div>
            <div><span>List / MSRP</span><b>${formatUsd(item.usualPrice)}</b></div>
            <div><span>Real Drop vs Street</span><b>${vsStreet >= 0 ? `-${vsStreet}%` : `+${Math.abs(vsStreet)}%`}</b></div>
          </div>
          ${renderBenchmarkSvg(item, peers)}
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
            <dt>Retailer</dt><dd>${escapeHtml(item.store)} (${escapeHtml(host)})</dd>
            <dt>Category</dt><dd>${escapeHtml(item.category)}</dd>
            <dt>Audited</dt><dd>${escapeHtml(formatCheckedFull(item.checkedAt))}</dd>
            <dt>Source</dt><dd>${escapeHtml(item.sourceName)}</dd>
            <dt>Terms</dt><dd>${escapeHtml(item.condition)}</dd>
          </dl>
        </div>
        <div class="fp-meta-card">
          <h3>Shopper Notes</h3>
          <p class="fp-note">${escapeHtml(item.shopperNote)}</p>
        </div>
        <div class="fp-meta-card">
          <h3>Audit Checklist</h3>
          <ul class="fp-checks">
            <li>Exact math: ${formatUsd(item.salePrice)} vs ${formatUsd(item.usualPrice)} (-${pct}%, save ${formatUsd(amt)})</li>
            <li>Direct merchant URL on <code>${escapeHtml(host)}</code> (zero affiliate wrapper)</li>
            <li>${peers.length > 1 ? `Cross-checked across ${peers.map((p) => p.store).join(' vs ')}` : `Checked against ${formatUsd(item.streetPrice)} street baseline`}</li>
            <li>Timestamped ${escapeHtml(formatCheckedShort(item.checkedAt))}</li>
          </ul>
        </div>
        <div class="fp-meta-card">
          <h3>Top Audited in ${escapeHtml(item.category)}</h3>
          <div class="fp-rel-list">${relCards}</div>
        </div>
      </aside>
    </div>
  </section>`;
}
