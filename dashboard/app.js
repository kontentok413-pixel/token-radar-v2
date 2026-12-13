(function () {
  'use strict';

  var DATA = window.RADAR;
  if (!DATA) return;

  var app = document.getElementById('board');
  var M = DATA.model;
  var FORBIDDEN = { 'Bridge': 1, 'Canonical Bridge': 1, 'Liquid Staking': 1, 'Liquid Restaking': 1, 'Restaked BTC': 1, 'CEX': 1 };

  var state = {
    q: '',
    category: 'all',
    chain: 'all',
    verdict: 'all',
    status: 'pre-token',
    watchlistOnly: false,
    sort: 'rank',
    dir: 1,
    selected: null,
    launchedReason: 'all',
    showAllPre: false,
    showAllLaunched: false
  };

  var usdFmt = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: 0 });
  function fmtUsd(n) {
    if (n === null || n === undefined || !isFinite(n)) return 'n/a';
    var a = Math.abs(n);
    var s = n < 0 ? '-' : '';
    if (a >= 1e9) return s + '$' + (a / 1e9).toFixed(2) + 'B';
    if (a >= 1e6) return s + '$' + (a / 1e6).toFixed(1) + 'M';
    if (a >= 1e3) return s + '$' + (a / 1e3).toFixed(a >= 1e4 ? 0 : 1) + 'K';
    return usdFmt.format(n);
  }
  function fmtExact(n) {
    return n === null || n === undefined || !isFinite(n) ? 'n/a' : usdFmt.format(n);
  }
  function fmtPct(n, d) {
    if (n === null || n === undefined || !isFinite(n)) return 'n/a';
    return (n > 0 ? '+' : '') + n.toFixed(d === undefined ? 1 : d) + '%';
  }
  function fmtAge(days) {
    if (days === null || days === undefined) return 'n/a';
    return days >= 365 ? (days / 365).toFixed(1) + 'y' : Math.round(days) + 'd';
  }

  function el(tag, attrs) {
    var node = document.createElement(tag);
    if (attrs) {
      Object.keys(attrs).forEach(function (k) {
        if (k === 'class') node.className = attrs[k];
        else if (k === 'text') node.textContent = attrs[k];
        else if (k.slice(0, 2) === 'on') node.addEventListener(k.slice(2), attrs[k]);
        else if (attrs[k] !== null && attrs[k] !== undefined && attrs[k] !== false) node.setAttribute(k, String(attrs[k]));
      });
    }
    for (var i = 2; i < arguments.length; i++) {
      var child = arguments[i];
      if (child === null || child === undefined) continue;
      if (Array.isArray(child)) child.forEach(function (c) { if (c) node.appendChild(c); });
      else if (typeof child === 'string') node.appendChild(document.createTextNode(child));
      else node.appendChild(child);
    }
    return node;
  }

  function sigmoid(z) { return z >= 0 ? 1 / (1 + Math.exp(-z)) : Math.exp(z) / (1 + Math.exp(z)); }
  function clamp(v, lo, hi) { return Math.min(hi, Math.max(lo, v)); }

  // Browser-recompute parity check against serialized data.js
  function verifyBoard(data) {
    var catBy = {};
    data.category_multiples.forEach(function (c) { catBy[c.category] = c; });
    var w = data.model.odds_weights;
    var maxDrift = 0;
    var monotonic = true;
    var wlCount = 0;
    var forbiddenCount = 0;
    var hash = 2166136261;

    for (var i = 0; i < data.rows.length; i++) {
      var r = data.rows[i];
      if (r.is_watchlist) wlCount++;
      if (FORBIDDEN[r.category]) forbiddenCount++;
      if (r.rank !== i + 1) monotonic = false;
      if (i > 0 && r.implied_value_usd > data.rows[i - 1].implied_value_usd) monotonic = false;

      var cm = catBy[r.category || 'Other'] || { cat_factor: 1, odds_log_shift: 0 };
      var base = Math.pow(10, data.model.alpha + data.model.beta * Math.log10(Math.max(1, r.tvl_usd)));
      var launch = base * cm.cat_factor;
      var ad = r.age_days === null ? data.model.odds_median_age_days : r.age_days;
      var g = clamp(r.change_7d === null ? 0 : r.change_7d, -50, 100) / 100;
      var z = w[0] + w[1] * Math.log10((ad + 30) / 365) + w[2] * (Math.log10(Math.max(1, r.tvl_usd)) - 7.5) + w[3] * cm.odds_log_shift + w[4] * g;
      var odds = Math.round(clamp(sigmoid(z), 0.03, 0.97) * 1e4) / 1e4;
      var imp = Math.max(1, Math.round(launch * odds));
      var drift = Math.abs(imp - r.implied_value_usd);
      if (drift > maxDrift) maxDrift = drift;

      var key = r.slug + ':' + r.rank + ':' + r.implied_value_usd;
      for (var c = 0; c < key.length; c++) {
        hash ^= key.charCodeAt(c);
        hash = Math.imul(hash, 16777619);
      }
    }
    var accounted = data.rows.length + data.live.length;
    var pass = maxDrift <= 1 && monotonic && wlCount === data.watchlist_size && forbiddenCount === 0 && accounted === data.accounting.total;
    return {
      pass: pass,
      rows: data.rows.length,
      maxDrift: maxDrift,
      wlCount: wlCount,
      accounted: accounted,
      forbiddenCount: forbiddenCount,
      monotonic: monotonic,
      checksum: (hash >>> 0).toString(16).padStart(8, '0')
    };
  }

  function nearestPeers(row) {
    var logT = Math.log10(Math.max(1, row.tvl_usd));
    var cat = row.category || 'Other';
    return DATA.live
      .filter(function (p) { return p.is_clean_comp && p.mcap_usd > 0 && p.tvl_usd > 0; })
      .map(function (p) {
        var sameCat = (p.category || 'Other') === cat ? 0 : 0.65;
        var dist = Math.abs(Math.log10(p.tvl_usd) - logT) + sameCat;
        return { peer: p, dist: dist, sameCat: sameCat === 0 };
      })
      .sort(function (a, b) { return a.dist - b.dist; })
      .slice(0, 5);
  }

  function drawScatter(canvas, focusRow, peers, opts) {
    var dpr = window.devicePixelRatio || 1;
    var W = (opts && opts.w) || 440;
    var H = (opts && opts.h) || 152;
    var padL = 42, padR = 12, padT = 10, padB = 22;
    canvas.width = W * dpr;
    canvas.height = H * dpr;
    var ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.scale(dpr, dpr);

    var minX = 6.5, maxX = 10.2;
    var minY = 5.0, maxY = 9.7;
    function px(lx) { return padL + ((clamp(lx, minX, maxX) - minX) / (maxX - minX)) * (W - padL - padR); }
    function py(ly) { return H - padB - ((clamp(ly, minY, maxY) - minY) / (maxY - minY)) * (H - padT - padB); }

    ctx.font = '9.5px ui-monospace, Menlo, monospace';
    ctx.lineWidth = 1;
    [7, 8, 9, 10].forEach(function (lx) {
      var x = px(lx);
      ctx.strokeStyle = '#e7e1d6';
      ctx.beginPath(); ctx.moveTo(x, padT); ctx.lineTo(x, H - padB); ctx.stroke();
      ctx.fillStyle = '#575e6b';
      ctx.textAlign = 'center';
      ctx.fillText(lx === 7 ? '$10M' : lx === 8 ? '$100M' : lx === 9 ? '$1B' : '$10B', x, H - 6);
    });
    [6, 7, 8, 9].forEach(function (ly) {
      var y = py(ly);
      ctx.strokeStyle = '#e7e1d6';
      ctx.beginPath(); ctx.moveTo(padL, y); ctx.lineTo(W - padR, y); ctx.stroke();
      ctx.fillStyle = '#575e6b';
      ctx.textAlign = 'right';
      ctx.fillText(ly === 6 ? '$1M' : ly === 7 ? '$10M' : ly === 8 ? '$100M' : '$1B', padL - 5, y + 3);
    });

    // P25-P75 shaded empirical band around Huber curve
    var q25 = Math.log10(M.q25_mult);
    var q75 = Math.log10(M.q75_mult);
    ctx.fillStyle = 'rgba(30, 78, 168, 0.10)';
    ctx.beginPath();
    ctx.moveTo(px(minX), py(M.alpha + M.beta * minX + q75));
    ctx.lineTo(px(maxX), py(M.alpha + M.beta * maxX + q75));
    ctx.lineTo(px(maxX), py(M.alpha + M.beta * maxX + q25));
    ctx.lineTo(px(minX), py(M.alpha + M.beta * minX + q25));
    ctx.closePath();
    ctx.fill();

    // Live clean priced peers
    DATA.live.forEach(function (p) {
      if (!p.is_clean_comp) return;
      ctx.fillStyle = 'rgba(30, 78, 168, 0.45)';
      ctx.beginPath();
      ctx.arc(px(Math.log10(p.tvl_usd)), py(Math.log10(p.mcap_usd)), 2.5, 0, Math.PI * 2);
      ctx.fill();
    });

    // Huber curve
    ctx.strokeStyle = '#17191c';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.moveTo(px(minX), py(M.alpha + M.beta * minX));
    ctx.lineTo(px(maxX), py(M.alpha + M.beta * maxX));
    ctx.stroke();

    if (focusRow) {
      // Highlight nearest peers
      (peers || []).forEach(function (item) {
        var p = item.peer;
        var x = px(Math.log10(p.tvl_usd)), y = py(Math.log10(p.mcap_usd));
        ctx.fillStyle = '#1e4ea8';
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 1.2;
        ctx.beginPath(); ctx.arc(x, y, 4.2, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      });
      // Highlight focus protocol (launch value & implied value)
      var fx = px(Math.log10(Math.max(1, focusRow.tvl_usd)));
      var fyLaunch = py(Math.log10(Math.max(1, focusRow.launch_value_usd)));
      var fyImp = py(Math.log10(Math.max(1, focusRow.implied_value_usd)));
      ctx.strokeStyle = '#a32626';
      ctx.setLineDash([3, 2]);
      ctx.beginPath(); ctx.moveTo(fx, fyLaunch); ctx.lineTo(fx, fyImp); ctx.stroke();
      ctx.setLineDash([]);
      ctx.fillStyle = '#a32626';
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(fx, fyImp - 5.5); ctx.lineTo(fx + 5.5, fyImp); ctx.lineTo(fx, fyImp + 5.5); ctx.lineTo(fx - 5.5, fyImp);
      ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#a32626';
      ctx.textAlign = fx > W - 120 ? 'right' : 'left';
      ctx.fillText(focusRow.name + ' (' + fmtUsd(focusRow.implied_value_usd) + ')', fx + (fx > W - 120 ? -8 : 8), fyImp + 3);
    } else {
      // Top 10 pre-token markers on cover scatter
      DATA.rows.slice(0, 10).forEach(function (r) {
        var cx = px(Math.log10(Math.max(1, r.tvl_usd)));
        var cy = py(Math.log10(Math.max(1, r.implied_value_usd)));
        ctx.fillStyle = '#0f6b46';
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(cx, cy - 3.6); ctx.lineTo(cx + 3.6, cy); ctx.lineTo(cx, cy + 3.6); ctx.lineTo(cx - 3.6, cy);
        ctx.closePath(); ctx.fill(); ctx.stroke();
      });
    }
  }

  function drawVerdictScatter(canvas) {
    var dpr = window.devicePixelRatio || 1;
    var W = 460, H = 132, padL = 40, padR = 12, padT = 8, padB = 22;
    canvas.width = W * dpr;
    canvas.height = H * dpr;
    var ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.scale(dpr, dpr);
    var minX = 6.6, maxX = 9.6, minY = 0, maxY = 1;
    function px(lx) { return padL + ((clamp(lx, minX, maxX) - minX) / (maxX - minX)) * (W - padL - padR); }
    function py(o) { return H - padB - (o - minY) / (maxY - minY) * (H - padT - padB); }

    ctx.font = '9.5px ui-monospace, Menlo, monospace';
    [7, 8, 9].forEach(function (lx) {
      var x = px(lx);
      ctx.strokeStyle = '#e7e1d6';
      ctx.beginPath(); ctx.moveTo(x, padT); ctx.lineTo(x, H - padB); ctx.stroke();
      ctx.fillStyle = '#575e6b'; ctx.textAlign = 'center';
      ctx.fillText(lx === 7 ? '$10M' : lx === 8 ? '$100M' : '$1B', x, H - 6);
    });
    [0.25, 0.5, 0.75].forEach(function (o) {
      var y = py(o);
      ctx.strokeStyle = '#e7e1d6';
      ctx.beginPath(); ctx.moveTo(padL, y); ctx.lineTo(W - padR, y); ctx.stroke();
      ctx.fillStyle = '#575e6b'; ctx.textAlign = 'right';
      ctx.fillText(Math.round(o * 100) + '%', padL - 5, y + 3);
    });
    DATA.rows.forEach(function (r) {
      var v = r.plan.econ.verdict;
      ctx.fillStyle = v === 'FARM' ? 'rgba(15, 107, 70, 0.85)' : v === 'THIN' ? 'rgba(150, 87, 4, 0.55)' : 'rgba(120, 125, 135, 0.35)';
      ctx.beginPath();
      ctx.arc(px(Math.log10(Math.max(1, r.tvl_usd))), py(r.token_odds), v === 'FARM' ? 3.5 : 2.3, 0, Math.PI * 2);
      ctx.fill();
    });
  }

  function readHash() {
    var hash = window.location.hash.replace(/^#/, '');
    if (!hash) return;
    var p = new URLSearchParams(hash);
    if (p.get('q')) state.q = p.get('q');
    if (p.get('cat')) state.category = p.get('cat');
    if (p.get('chain')) state.chain = p.get('chain');
    if (p.get('verdict')) state.verdict = p.get('verdict');
    if (p.get('status')) state.status = p.get('status');
    if (p.get('sort')) state.sort = p.get('sort');
    if (p.get('dir')) state.dir = Number(p.get('dir')) || 1;
    if (p.get('wl') === '1') state.watchlistOnly = true;
    if (p.get('reason')) state.launchedReason = p.get('reason');
    if (p.get('p')) state.selected = p.get('p');
    if (p.get('all') === '1') state.showAllPre = true;
  }

  function writeHash() {
    var p = new URLSearchParams();
    if (state.q) p.set('q', state.q);
    if (state.category !== 'all') p.set('cat', state.category);
    if (state.chain !== 'all') p.set('chain', state.chain);
    if (state.verdict !== 'all') p.set('verdict', state.verdict);
    if (state.status !== 'pre-token') p.set('status', state.status);
    if (state.sort !== 'rank') p.set('sort', state.sort);
    if (state.dir !== 1 && state.sort !== 'rank') p.set('dir', String(state.dir));
    if (state.watchlistOnly) p.set('wl', '1');
    if (state.launchedReason !== 'all') p.set('reason', state.launchedReason);
    if (state.selected) p.set('p', state.selected);
    var next = p.toString();
    window.history.replaceState(null, '', next ? '#' + next : window.location.pathname + window.location.search);
  }

  function filterList(list, isPre) {
    var q = state.q.trim().toLowerCase();
    return list.filter(function (r) {
      if (isPre && state.watchlistOnly && !r.is_watchlist) return false;
      if (isPre && state.verdict !== 'all' && r.plan.econ.verdict !== state.verdict) return false;
      if (state.category !== 'all' && (r.category || 'Other') !== state.category) return false;
      if (state.chain !== 'all' && (!r.chains || r.chains.indexOf(state.chain) < 0)) return false;
      if (!q) return true;
      var hay = [r.name, r.slug, r.category || '', (r.chains || []).join(' '), isPre ? r.plan.playbook : (r.symbol || '')].join(' ').toLowerCase();
      return hay.indexOf(q) >= 0;
    });
  }

  function sortPre(list) {
    var key = state.sort;
    var d = state.dir;
    return list.slice().sort(function (a, b) {
      var av, bv;
      if (key === 'rank') { return (a.rank - b.rank) * d; }
      if (key === 'name') { av = a.name.toLowerCase(); bv = b.name.toLowerCase(); }
      else if (key === 'tvl') { av = a.tvl_usd; bv = b.tvl_usd; }
      else if (key === 'launch') { av = a.launch_value_usd; bv = b.launch_value_usd; }
      else if (key === 'odds') { av = a.token_odds; bv = b.token_odds; }
      else if (key === 'net_hr') { av = a.plan.econ.net_hr; bv = b.plan.econ.net_hr; }
      else { av = a.implied_value_usd; bv = b.implied_value_usd; }
      if (av < bv) return -d;
      if (av > bv) return d;
      return a.rank - b.rank;
    });
  }

  var dialog = el('dialog', { class: 'detail', id: 'detail', 'aria-labelledby': 'detail-title' });
  dialog.addEventListener('close', function () { state.selected = null; writeHash(); renderTablesOnly(); });

  function openDetail(slug) {
    var row = DATA.rows.filter(function (r) { return r.slug === slug; })[0];
    if (!row) return;
    state.selected = slug;
    writeHash();
    dialog.textContent = '';

    var plan = row.plan;
    var ec = plan.econ;
    var peers = nearestPeers(row);
    var scatter = el('canvas', { class: 'scatter-canvas', style: 'height:178px', role: 'img', 'aria-label': 'Log-log size curve with protocol and nearest peers' });
    drawScatter(scatter, row, peers, { w: 590, h: 178 });

    var copyBtn = el('button', {
      class: 'btn-sm', type: 'button', text: 'Copy Plan',
      onclick: function () {
        var txt = row.name + ' (#' + row.rank + ' | ' + ec.verdict + ' ' + fmtUsd(ec.net_hr) + '/hr)\n' +
          plan.steps.map(function (s, i) { return (i + 1) + '. ' + s.text + ' [' + s.cost + ' · ' + s.time + ']'; }).join('\n');
        if (navigator.clipboard && navigator.clipboard.writeText) {
          navigator.clipboard.writeText(txt).then(function () {
            copyBtn.textContent = 'Copied';
            setTimeout(function () { copyBtn.textContent = 'Copy Plan'; }, 1200);
          });
        }
      }
    });

    var oddsTxt = (row.token_odds * 100).toFixed(1) + '% (age ' + fmtPct(row.odds_parts[0], 2).replace('%', '') +
      ', tvl ' + fmtPct(row.odds_parts[1], 2).replace('%', '') + ', cat ' + fmtPct(row.odds_parts[2], 2).replace('%', '') +
      ', 7d ' + fmtPct(row.odds_parts[3], 2).replace('%', '') + ' logit)';

    dialog.appendChild(el('div', { class: 'detail-head' },
      el('div', null,
        el('div', { class: 'detail-tags' },
          el('span', { class: 'pill blue', text: 'Rank #' + row.rank + ' (P10-P90: #' + row.rank_p10 + '-#' + row.rank_p90 + ')' }),
          row.is_watchlist ? el('span', { class: 'pill wl', text: 'Watchlist' }) : el('span', { class: 'pill', text: 'Early Radar' }),
          el('span', { class: 'pill', text: (row.category || 'Other') + ' · ' + plan.playbook }),
          el('span', { class: 'pill ' + (ec.verdict === 'FARM' ? 'green' : ec.verdict === 'THIN' ? 'wl' : 'red'), text: ec.verdict + ' · $' + ec.net_hr.toFixed(0) + '/hr' }),
          row.own_chain ? el('span', { class: 'pill blue', text: 'Own-chain L1' }) : null,
          row.sibling_symbol ? el('span', { class: 'pill wl', text: 'Sibling ' + row.sibling_symbol }) : null
        ),
        el('h2', { id: 'detail-title', text: row.name + ' (' + fmtUsd(row.tvl_usd) + ' TVL · ' + (row.chains.join(', ') || 'Unknown') + ')' })
      ),
      el('button', { class: 'btn-sm', type: 'button', text: 'Close', onclick: function () { dialog.close(); } })
    ));

    var leftCol = el('div', null,
      el('div', { class: 'detail-card' },
        el('h3', null, el('span', { text: 'Two-Part OOS Valuation Waterfall' }), el('span', { class: 'pill', text: 'LOO Cov ' + M.cov_50_pct.toFixed(0) + '% / ' + M.cov_80_pct.toFixed(0) + '%' })),
        el('div', { class: 'wf-list' },
          el('div', { class: 'wf-row' }, el('span', { text: '1. Huber size curve (TVL^' + M.beta.toFixed(3) + ', n=' + M.live_clean_count + ')' }), el('b', { text: fmtExact(row.base_curve_usd) })),
          el('div', { class: 'wf-row' }, el('span', { text: '2. EB category factor (n=' + row.cat_samples + ', k=' + M.shrinkage_k + ')' }), el('b', { text: 'x' + row.cat_factor.toFixed(3) + ' -> ' + fmtExact(row.launch_value_usd) })),
          el('div', { class: 'wf-row' }, el('span', { text: '3. Token odds P(token): ' + oddsTxt }), el('b', { text: 'x' + (row.token_odds * 100).toFixed(1) + '%' })),
          el('div', { class: 'wf-row wf-total' }, el('span', { text: 'Implied Value (Launch x Odds)' }), el('b', { text: fmtExact(row.implied_value_usd) })),
          el('div', { class: 'wf-row' }, el('span', { text: 'Empirical P25-P75 / P10-P90' }), el('b', { text: fmtUsd(row.implied_p25_usd) + ' - ' + fmtUsd(row.implied_p75_usd) + ' (' + fmtUsd(row.implied_p10_usd) + ' - ' + fmtUsd(row.implied_p90_usd) + ')' }))
        )
      ),
      el('div', { class: 'detail-card' },
        el('h3', null, el('span', { text: 'Log-Log Size Curve & Empirical P25-P75 Band' }), el('span', { class: 'pill', text: 'R2=' + M.r2_log.toFixed(2) })),
        scatter,
        el('div', { class: 'legend-row' },
          el('span', null, el('i', { class: 'dot', style: 'background:#1e4ea8' }), 'Nearest 5 peers'),
          el('span', null, el('i', { class: 'dot', style: 'background:#a32626' }), row.name + ' (diamond)')
        )
      ),
      el('div', { class: 'detail-card' },
        el('h3', null, el('span', { text: 'Nearest Priced Peers (with Held-Out LOO Miss)' }), el('span', { class: 'pill', text: 'Clean Comps' })),
        el('table', { class: 'ab-table' },
          el('thead', null, el('tr', null,
            el('th', { text: 'Peer' }),
            el('th', { text: 'Cat' }),
            el('th', { class: 'num', text: 'TVL' }),
            el('th', { class: 'num', text: 'Mcap' }),
            el('th', { class: 'num', text: 'LOO Pred' }),
            el('th', { class: 'num', text: 'Miss' })
          )),
          el('tbody', null, peers.map(function (item) {
            var p = item.peer;
            var pred = p.loo_pred_usd || p.mcap_usd;
            var ratio = Math.max(p.mcap_usd / pred, pred / p.mcap_usd);
            return el('tr', null,
              el('td', { text: (p.symbol ? p.symbol + ' · ' : '') + p.name }),
              el('td', { text: p.category || 'Other' }),
              el('td', { class: 'num', text: fmtUsd(p.tvl_usd) }),
              el('td', { class: 'num', text: fmtUsd(p.mcap_usd) }),
              el('td', { class: 'num', text: fmtUsd(pred) }),
              el('td', { class: 'num', text: ratio.toFixed(2) + 'x' })
            );
          }))
        )
      )
    );

    var rightCol = el('div', null,
      el('div', { class: 'detail-card' },
        el('h3', null, el('span', { text: 'Pro-Rata Farm Economics ($' + plan.capital_usd + ' Ref · 7% Drop · 5% Carry)' }), el('span', { class: 'verdict-badge vb-' + ec.verdict, text: ec.verdict })),
        el('div', { class: 'econ-grid' },
          el('div', { class: 'econ-cell' }, el('span', { text: 'Net $ / Net $/hr' }), el('b', { class: ec.net_usd >= 0 ? 'pos' : 'neg', text: fmtExact(ec.net_usd) + ' (' + fmtExact(ec.net_hr) + '/h)' })),
          el('div', { class: 'econ-cell' }, el('span', { text: 'Dilution Share' }), el('b', { text: ec.dilution_pct.toFixed(4) + '%' })),
          el('div', { class: 'econ-cell' }, el('span', { text: 'Break-Even Drop' }), el('b', { text: ec.breakeven_drop_pct >= 999 ? '>100%' : ec.breakeven_drop_pct.toFixed(2) + '%' })),
          el('div', { class: 'econ-cell' }, el('span', { text: 'Cheapest Chain' }), el('b', { text: ec.cheapest_chain + ' ($' + ec.gas_usd.toFixed(1) + ' gas)' })),
          el('div', { class: 'econ-cell' }, el('span', { text: 'T-Bill Carry (5%)' }), el('b', { text: '$' + ec.carry_usd.toFixed(1) + ' (' + plan.hold_days + 'd)' })),
          el('div', { class: 'econ-cell' }, el('span', { text: 'Exit TVL Trigger' }), el('b', { text: fmtUsd(ec.exit_trigger_tvl_usd) + ' (-30%)' }))
        ),
        el('table', { class: 'sens-table' },
          el('thead', null, el('tr', null,
            el('th', { text: 'Dep \\ Drop' }),
            M.sensitivity_drops.map(function (d) { return el('th', { text: Math.round(d * 100) + '%' }); })
          )),
          el('tbody', null, M.sensitivity_deposits.map(function (dep, di) {
            return el('tr', null,
              el('th', { text: fmtUsd(dep) }),
              M.sensitivity_drops.map(function (dr, dri) {
                var net = ec.sensitivity[di][dri];
                var isRef = dep === M.ref_deposit_usd && Math.abs(dr - M.assumed_drop_share) < 0.001;
                var cls = (net >= (plan.active_minutes / 60) * M.wage_hurdle_hr ? 'sens-pos' : net > 0 ? 'sens-thin' : 'sens-neg') + (isRef ? ' ref-cell' : '');
                return el('td', { class: cls, text: (net >= 0 ? '+$' : '-$') + Math.abs(net) });
              })
            );
          }))
        )
      ),
      el('div', { class: 'detail-card' },
        el('h3', null, el('span', { text: 'Costed Farm Plan (' + plan.steps.length + ' Steps · ~' + plan.active_minutes + ' min)' }), copyBtn),
        el('ol', { class: 'steps' }, plan.steps.map(function (s, idx) {
          return el('li', null,
            el('span', { class: 'step-num', text: String(idx + 1).padStart(2, '0') }),
            el('span', { text: s.text }),
            el('span', { class: 'step-meta', text: s.cost + ' · ' + s.time })
          );
        }))
      )
    );

    dialog.appendChild(el('div', { class: 'detail-grid' }, leftCol, rightCol));
    if (typeof dialog.showModal === 'function') {
      if (!dialog.open) dialog.showModal();
    } else {
      dialog.setAttribute('open', '');
    }
  }

  function sortHeader(key, label, right) {
    var active = state.sort === key;
    var arrow = active ? (state.dir < 0 ? ' ↓' : ' ↑') : '';
    return el('th', { scope: 'col', style: right ? 'text-align:right' : null },
      el('button', {
        type: 'button', 'data-active': active ? 'true' : 'false',
        onclick: function () {
          if (state.sort === key) state.dir = -state.dir;
          else { state.sort = key; state.dir = key === 'rank' || key === 'name' ? 1 : -1; }
          writeHash();
          renderTablesOnly();
        }
      }, label + arrow)
    );
  }

  function renderPreSection() {
    if (state.status === 'launched') return null;
    var filtered = sortPre(filterList(DATA.rows, true));
    var hasFilter = state.q || state.category !== 'all' || state.chain !== 'all' || state.verdict !== 'all' || state.watchlistOnly;
    var limit = state.showAllPre || hasFilter ? filtered.length : Math.min(35, filtered.length);
    var shown = filtered.slice(0, limit);
    var maxImp = DATA.rows.length ? DATA.rows[0].implied_value_usd : 1;

    var head = el('div', { class: 'section-head' },
      el('h2', { text: 'Ranked Pre-Token Board (' + filtered.length + ' of ' + DATA.board_size + ')' }),
      el('p', { text: 'Click any row for valuation waterfall, nearest peers, sensitivity matrix & 8-9 step farm plan.' })
    );

    if (filtered.length === 0) {
      return el('section', { id: 'pretoken-section' }, head,
        el('div', { class: 'panel', style: 'padding:22px;text-align:center' },
          el('p', { text: 'No protocols match these filters.' }),
          el('button', { class: 'btn-sm', type: 'button', text: 'Reset filters', onclick: resetFilters, style: 'margin-top:8px' })
        )
      );
    }

    var logMin = Math.log10(Math.max(1, DATA.rows[DATA.rows.length - 1].implied_p25_usd));
    var logMax = Math.log10(Math.max(10, DATA.rows[0].implied_p75_usd));
    var span = Math.max(1, logMax - logMin);

    var tbody = el('tbody');
    shown.forEach(function (r) {
      var ec = r.plan.econ;
      var chainsText = r.chains.length === 0 ? 'Unknown' : r.chains.length === 1 ? r.chains[0] : r.chains[0] + ' +' + (r.chains.length - 1);
      var l25 = clamp((Math.log10(Math.max(1, r.implied_p25_usd)) - logMin) / span * 100, 0, 96);
      var l75 = clamp((Math.log10(Math.max(1, r.implied_p75_usd)) - logMin) / span * 100, l25 + 4, 100);
      var lPt = clamp((Math.log10(Math.max(1, r.implied_value_usd)) - logMin) / span * 100, 1, 98);

      tbody.appendChild(el('tr', {
        class: 'clickable',
        'data-selected': state.selected === r.slug ? 'true' : 'false',
        tabindex: '0',
        onclick: function () { openDetail(r.slug); },
        onkeydown: function (e) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); openDetail(r.slug); } }
      },
        el('td', { class: 'rk-cell' }, el('b', { text: '#' + r.rank }), el('span', { class: 'rk-rng', text: '[' + r.rank_p10 + '-' + r.rank_p90 + ']' })),
        el('td', null, el('div', { class: 'proto-cell' },
          el('b', { text: r.name }),
          r.is_watchlist ? el('span', { class: 'tag-mini tag-wl', text: 'WL' }) : null,
          r.own_chain ? el('span', { class: 'tag-mini tag-own', text: 'L1' }) : null,
          r.sibling_symbol ? el('span', { class: 'tag-mini', text: '~' + r.sibling_symbol }) : null
        )),
        el('td', null, el('span', { text: (r.category || 'Other') + ' ' }), el('span', { class: 'tag-mini', text: r.cat_factor.toFixed(2) + 'x' })),
        el('td', { class: 'num' }, fmtUsd(r.tvl_usd), el('span', { class: 'rk-rng', text: fmtPct(r.change_7d) + ' · ' + chainsText })),
        el('td', { class: 'num', text: fmtUsd(r.launch_value_usd) }),
        el('td', { class: 'num' }, el('div', { class: 'odds-cell' },
          el('div', { class: 'odds-bar' }, el('i', { style: 'width:' + Math.round(r.token_odds * 100) + '%' })),
          el('span', { text: (r.token_odds * 100).toFixed(0) + '%' })
        )),
        el('td', { class: 'num' }, el('div', { class: 'imp-wrap' },
          el('div', { class: 'imp-top' },
            el('div', { class: 'whisker' },
              el('i', { class: 'whisker-band', style: 'left:' + l25.toFixed(0) + '%;width:' + (l75 - l25).toFixed(0) + '%' }),
              el('i', { class: 'whisker-pt', style: 'left:' + lPt.toFixed(0) + '%' })
            ),
            el('span', { text: fmtUsd(r.implied_value_usd) })
          ),
          el('span', { class: 'imp-rng', text: fmtUsd(r.implied_p25_usd) + ' - ' + fmtUsd(r.implied_p75_usd) })
        )),
        el('td', { class: 'num' },
          el('span', { class: 'verdict-badge vb-' + ec.verdict, text: ec.verdict + ' ' + fmtExact(ec.net_hr) + '/h' }),
          el('span', { class: 'rk-rng', text: ec.cheapest_chain + ' · BE ' + (ec.breakeven_drop_pct >= 999 ? '>100%' : ec.breakeven_drop_pct.toFixed(1) + '%') })
        )
      ));
    });

    var farmBanner = null;
    if (state.verdict === 'FARM') {
      var vScatter = el('canvas', { class: 'scatter-canvas', style: 'height:132px', role: 'img', 'aria-label': 'TVL versus token odds colored by farm verdict' });
      drawVerdictScatter(vScatter);
      var medHr = filtered.length ? filtered[Math.floor(filtered.length / 2)].plan.econ.net_hr : 0;
      var topHr = filtered.length ? filtered[0].plan.econ.net_hr : 0;
      farmBanner = el('div', { class: 'farm-banner' },
        el('div', null,
          el('h3', { text: 'Actionable FARM Screen ($5,000 Ref · 7% Drop · 5% T-Bill Carry · >=$25/hr Hurdle)' }),
          el('p', { style: 'font-size:11.5px;color:var(--muted);margin-top:4px', text: 'Mega-TVL watchlist leaders dilute a $5k deposit below T-bill carry + gas. Lower-TVL protocols with strong token odds clear both carry and the $25/hr active wage bar.' }),
          el('div', { class: 'farm-stats' },
            el('div', { class: 'f-stat' }, el('span', { text: 'FARM Rows' }), el('b', { text: String(filtered.length) + ' / ' + DATA.board_size })),
            el('div', { class: 'f-stat' }, el('span', { text: 'Top Net $/hr' }), el('b', { text: fmtExact(topHr) + '/h' })),
            el('div', { class: 'f-stat' }, el('span', { text: 'Median Net $/hr' }), el('b', { text: fmtExact(medHr) + '/h' })),
            el('div', { class: 'f-stat' }, el('span', { text: 'THIN / SKIP' }), el('b', { style: 'color:var(--ink)', text: DATA.verdict_counts.THIN + ' / ' + DATA.verdict_counts.SKIP }))
          )
        ),
        el('div', null, vScatter,
          el('div', { class: 'legend-row' },
            el('span', null, el('i', { class: 'dot', style: 'background:#0f6b46' }), 'FARM (' + DATA.verdict_counts.FARM + ')'),
            el('span', null, el('i', { class: 'dot', style: 'background:#965704' }), 'THIN (' + DATA.verdict_counts.THIN + ')'),
            el('span', null, el('i', { class: 'dot', style: 'background:#787d87' }), 'SKIP (' + DATA.verdict_counts.SKIP + ')')
          )
        )
      );
    }

    return el('section', { id: 'pretoken-section' }, farmBanner, head,
      el('div', { class: 'panel' },
        el('table', { class: 'board' },
          el('thead', null, el('tr', null,
            sortHeader('rank', 'Rank [P10-90]', false),
            sortHeader('name', 'Protocol', false),
            el('th', { scope: 'col', text: 'Category · EB' }),
            sortHeader('tvl', 'TVL · 7d', true),
            sortHeader('launch', 'Launch Val', true),
            sortHeader('odds', 'P(Token)', true),
            sortHeader('implied', 'Implied (P25-P75)', true),
            sortHeader('net_hr', 'Farm ($5k)', true)
          )),
          tbody
        ),
        !hasFilter && filtered.length > 35 ? el('div', { class: 'show-more-bar' },
          el('span', { text: 'Showing ' + shown.length + ' of ' + filtered.length + ' pre-token rows' }),
          el('button', {
            class: 'btn-sm', type: 'button',
            text: state.showAllPre ? 'Show top 35' : 'Show all ' + filtered.length,
            onclick: function () { state.showAllPre = !state.showAllPre; renderTablesOnly(); }
          })
        ) : null
      )
    );
  }

  function renderLaunchedSection() {
    if (state.status === 'pre-token') return null;
    var base = filterList(DATA.live, false);
    var filtered = state.launchedReason === 'all' ? base : base.filter(function (r) { return r.exclusion_reason === state.launchedReason; });
    var limit = state.showAllLaunched ? filtered.length : Math.min(25, filtered.length);
    var shown = filtered.slice(0, limit);
    var reasons = ['already-traded token', 'staked product', 'bridge', 'exchange', 'wrapped product', 'versioned product'];

    var tbody = el('tbody');
    shown.forEach(function (r) {
      var ratio = r.mcap_usd !== null && r.tvl_usd > 0 ? (r.mcap_usd / r.tvl_usd).toFixed(2) + 'x' : 'n/a';
      tbody.appendChild(el('tr', null,
        el('td', null, el('span', { class: 'pill', text: r.exclusion_reason })),
        el('td', null, el('b', { text: r.name }), r.symbol ? el('span', { class: 'tag-mini', style: 'margin-left:5px', text: r.symbol }) : null),
        el('td', { text: r.category || 'Other' }),
        el('td', { class: 'num', text: fmtUsd(r.tvl_usd) }),
        el('td', { class: 'num', text: fmtUsd(r.mcap_usd) }),
        el('td', { class: 'num', text: ratio })
      ));
    });

    return el('section', { id: 'launched-section', style: 'margin-top:14px' },
      el('div', { class: 'section-head' },
        el('h2', { text: 'Set Aside & Live Reference (' + filtered.length + ' of ' + DATA.live_size + ')' }),
        el('div', { class: 'tabs' },
          el('button', { type: 'button', 'aria-pressed': state.launchedReason === 'all' ? 'true' : 'false', text: 'All', onclick: function () { state.launchedReason = 'all'; writeHash(); renderTablesOnly(); } }),
          reasons.map(function (rs) {
            return el('button', { type: 'button', 'aria-pressed': state.launchedReason === rs ? 'true' : 'false', text: rs, onclick: function () { state.launchedReason = rs; writeHash(); renderTablesOnly(); } });
          })
        )
      ),
      el('div', { class: 'panel' },
        el('table', { class: 'board' },
          el('thead', null, el('tr', null,
            el('th', { text: 'Reason' }), el('th', { text: 'Protocol' }), el('th', { text: 'Category' }),
            el('th', { class: 'num', text: 'TVL' }), el('th', { class: 'num', text: 'Mcap' }), el('th', { class: 'num', text: 'Mcap/TVL' })
          )),
          tbody
        ),
        filtered.length > 25 ? el('div', { class: 'show-more-bar' },
          el('span', { text: 'Showing ' + shown.length + ' of ' + filtered.length + ' set-aside rows' }),
          el('button', { class: 'btn-sm', type: 'button', text: state.showAllLaunched ? 'Show top 25' : 'Show all', onclick: function () { state.showAllLaunched = !state.showAllLaunched; renderTablesOnly(); } })
        ) : null
      )
    );
  }

  function resetFilters() {
    state.q = ''; state.category = 'all'; state.chain = 'all'; state.verdict = 'all';
    state.status = 'pre-token'; state.watchlistOnly = false; state.sort = 'rank'; state.dir = 1;
    writeHash();
    render();
  }

  var dynamicRoot = el('div', { id: 'dynamic-tables' });
  var countNode = el('div', { class: 'count-summary' });

  function renderTablesOnly() {
    var preCnt = filterList(DATA.rows, true).length;
    var hasFilter = state.q || state.category !== 'all' || state.chain !== 'all' || state.verdict !== 'all' || state.watchlistOnly || state.status !== 'pre-token';
    countNode.textContent = '';
    countNode.appendChild(el('span', { text: preCnt + ' ranked · ' + DATA.live_size + ' set aside' }));
    if (hasFilter) countNode.appendChild(el('button', { class: 'btn-sm', type: 'button', text: 'Reset', onclick: resetFilters }));

    dynamicRoot.textContent = '';
    var p = renderPreSection();
    var l = renderLaunchedSection();
    if (p) dynamicRoot.appendChild(p);
    if (l) dynamicRoot.appendChild(l);
  }

  function render() {
    app.textContent = '';
    var vCheck = verifyBoard(DATA);
    var A = DATA.accounting;

    var catFreq = {};
    DATA.rows.forEach(function (r) { var c = r.category || 'Other'; catFreq[c] = (catFreq[c] || 0) + 1; });
    var categories = Object.keys(catFreq).sort();
    var chainFreq = {};
    DATA.rows.forEach(function (r) { (r.chains || []).forEach(function (c) { chainFreq[c] = (chainFreq[c] || 0) + 1; }); });
    var chains = Object.keys(chainFreq).sort(function (a, b) { return chainFreq[b] - chainFreq[a] || a.localeCompare(b); });

    var coverScatter = el('canvas', { class: 'scatter-canvas', role: 'img', 'aria-label': 'Log-log size curve scatter of live comps and top pre-token rows' });
    drawScatter(coverScatter, null, null, { w: 410, h: 152 });

    var seg = function (cls, n) { return el('div', { class: 'seg ' + cls, style: 'width:' + (n / A.total * 100).toFixed(2) + '%' }); };
    var keptVal = DATA.value_ablation.filter(function (x) { return x.status === 'Kept'; }).length;
    var keptOdd = DATA.odds_ablation.filter(function (x) { return x.status === 'Kept'; }).length;
    var dropCnt = DATA.value_ablation.concat(DATA.odds_ablation).filter(function (x) { return x.status === 'Dropped'; }).length;

    var shell = el('div', { class: 'shell' },
      el('header', { class: 'masthead' },
        el('div', null,
          el('div', { class: 'kicker', text: 'TOKEN RADAR v2 · TWO-PART OOS LAUNCH LEDGER' }),
          el('h1', { text: 'Pre-Token Implied Valuation & Carry-Hurdled Farm Board' }),
          el('p', { class: 'subtitle', text: 'Implied Value = Launch Value (Huber TVL^' + M.beta.toFixed(3) + ' x EB category) x Token Odds P(token), gated by LOO & walk-forward tests.' })
        ),
        el('div', { class: 'meta-pills' },
          el('span', { class: 'pill', text: 'Snapshot ' + DATA.as_of }),
          el('span', { class: 'pill wl', text: 'Watchlist ' + A.watchlist + '/' + DATA.watchlist_size }),
          el('span', { class: 'pill green', text: A.ranked + ' Ranked / ' + A.total + ' Total' })
        )
      ),

      el('section', { class: 'kpi-strip' },
        el('div', { class: 'kpi' }, el('span', { text: 'Pre-Token Ranked' }), el('b', { text: String(A.ranked) }), el('small', { text: A.watchlist + ' WL · ' + A.offlist_50m + ' >=$50M · ' + A.early + ' Early' })),
        el('div', { class: 'kpi' }, el('span', { text: 'OOS Value Miss' }), el('b', { class: 'pos', text: M.loo_miss_v2.toFixed(2) + 'x LOO' }), el('small', { text: M.wf_miss_v2.toFixed(2) + 'x WF vs ' + M.loo_miss_flat.toFixed(2) + 'x flat' })),
        el('div', { class: 'kpi' }, el('span', { text: 'Token Odds' }), el('b', { text: M.odds_loo_brier.toFixed(3) + ' Brier' }), el('small', { text: 'AUC ' + M.odds_loo_auc.toFixed(3) + ' LOO · ' + M.odds_wf_auc.toFixed(3) + ' WF' })),
        el('div', { class: 'kpi' }, el('span', { text: 'Range Honesty' }), el('b', { text: M.cov_50_pct.toFixed(1) + '% / ' + M.cov_80_pct.toFixed(1) + '%' }), el('small', { text: 'LOO actual vs 50% / 80%' })),
        el('div', { class: 'kpi' }, el('span', { text: 'Verdicts ($5k)' }), el('b', { class: 'pos', text: DATA.verdict_counts.FARM + ' FARM · ' + DATA.verdict_counts.THIN + ' THIN' }), el('small', { text: DATA.verdict_counts.SKIP + ' SKIP (7% drop, 5% carry)' })),
        el('div', { class: 'kpi' }, el('span', { text: 'Ablation Gate' }), el('b', { text: (keptVal + keptOdd) + ' Kept · ' + dropCnt + ' Drop' }), el('small', { text: '2 placebos rejected · ' + M.bootstrap_runs + ' boot' }))
      ),

      el('section', { class: 'acct-box' },
        el('div', { class: 'acct-top' },
          el('span', null, el('b', { text: A.total + ' Snapshot Protocols Partitioned Once: ' }), A.ranked + ' Pre-Token Ranked + ' + (A.live_total + A.excluded_structural) + ' Set Aside (0 overlap)'),
          el('span', { class: 'pill green', text: '0 forbidden categories on board' })
        ),
        el('div', { class: 'acct-bar', role: 'img', 'aria-label': '758 protocol accounting bar' },
          seg('seg-wl', A.watchlist), seg('seg-off', A.offlist_50m), seg('seg-early', A.early),
          seg('seg-clean', A.live_priced_clean), seg('seg-live', A.live_other), seg('seg-excl', A.excluded_structural)
        ),
        el('div', { class: 'acct-legend' },
          el('span', null, el('i', { class: 'swatch seg-wl' }), 'Watchlist ' + A.watchlist),
          el('span', null, el('i', { class: 'swatch seg-off' }), 'Off-list >=$50M ' + A.offlist_50m),
          el('span', null, el('i', { class: 'swatch seg-early' }), 'Early <$50M ' + A.early),
          el('span', null, el('i', { class: 'swatch seg-clean' }), 'Priced Comps ' + A.live_priced_clean),
          el('span', null, el('i', { class: 'swatch seg-live' }), 'Other Live ' + A.live_other),
          el('span', null, el('i', { class: 'swatch seg-excl' }), 'Structural Excl. ' + A.excluded_structural + ' (' + A.bridge + ' bridge, ' + A.staked + ' staked, ' + A.exchange + ' CEX, ' + A.wrapped_versioned + ' wrap/ver)')
        ),
        el('div', { class: 'never-line' },
          el('strong', { text: 'Never Ranked:' }),
          el('span', { text: A.top_never_ranked.map(function (x) { return x.name + ' (' + fmtUsd(x.tvl_usd) + ' · ' + x.reason + ')'; }).join(' | ') })
        )
      ),

      el('div', { class: 'verify-strip' },
        el('span', { text: (vCheck.pass ? 'SELF-CHECK PASS' : 'SELF-CHECK FAIL') + ' · ' + vCheck.rows + '/' + DATA.board_size + ' recomputed in browser (max drift $' + vCheck.maxDrift + ') · ' + vCheck.wlCount + '/' + DATA.watchlist_size + ' watchlist · ' + vCheck.accounted + '/' + A.total + ' accounted · ' + vCheck.forbiddenCount + ' forbidden · monotonic ' + (vCheck.monotonic ? '1..198' : 'ERR') }),
        el('span', { text: 'fnv1a:' + vCheck.checksum })
      ),

      el('section', { class: 'evidence-grid' },
        el('div', { class: 'panel-box' },
          el('div', { class: 'panel-head' }, el('h3', { text: 'Value Ablation (n=' + M.live_clean_count + ' LOO · n=' + M.wf_value_count + ' WF)' }), el('span', { class: 'pill', text: 'Launch Value' })),
          el('table', { class: 'ab-table' },
            el('thead', null, el('tr', null, el('th', { text: 'Term' }), el('th', { class: 'num', text: 'LOO Miss' }), el('th', { class: 'num', text: 'LOO APE' }), el('th', { class: 'num', text: 'WF Miss' }), el('th', { text: 'Gate' }))),
            el('tbody', null, DATA.value_ablation.map(function (r) {
              return el('tr', null,
                el('td', { text: r.step }),
                el('td', { class: 'num', text: r.loo_miss.toFixed(2) + 'x' }),
                el('td', { class: 'num', text: r.loo_medape.toFixed(1) + '%' }),
                el('td', { class: 'num', text: r.wf_miss.toFixed(2) + 'x' }),
                el('td', null, el('span', { class: 'st-badge st-' + r.status, text: r.status }))
              );
            }))
          )
        ),
        el('div', { class: 'panel-box' },
          el('div', { class: 'panel-head' }, el('h3', { text: 'Odds Ablation (n=' + M.odds_cohort_count + ' LOO · n=' + M.wf_odds_count + ' WF)' }), el('span', { class: 'pill', text: 'P(Token)' })),
          el('table', { class: 'ab-table' },
            el('thead', null, el('tr', null, el('th', { text: 'Term' }), el('th', { class: 'num', text: 'LOO Brier' }), el('th', { class: 'num', text: 'AUC' }), el('th', { class: 'num', text: 'WF Brier' }), el('th', { text: 'Gate' }))),
            el('tbody', null, DATA.odds_ablation.map(function (r) {
              return el('tr', null,
                el('td', { text: r.step }),
                el('td', { class: 'num', text: r.loo_brier.toFixed(3) }),
                el('td', { class: 'num', text: r.loo_auc.toFixed(3) }),
                el('td', { class: 'num', text: r.wf_brier.toFixed(3) }),
                el('td', null, el('span', { class: 'st-badge st-' + r.status, text: r.status }))
              );
            }))
          )
        ),
        el('div', { class: 'panel-box' },
          el('div', { class: 'panel-head' }, el('h3', { text: 'Size Curve & P25-P75 Band' }), el('span', { class: 'pill', text: 'β=' + M.beta.toFixed(3) })),
          coverScatter,
          el('div', { class: 'legend-row' },
            el('span', null, el('i', { class: 'dot', style: 'background:#1e4ea8' }), 'Clean Comps (' + M.live_clean_count + ')'),
            el('span', null, el('i', { class: 'dot', style: 'background:#0f6b46' }), 'Top 10 Pre-Token')
          ),
          el('div', { class: 'cal-line' },
            el('span', { text: 'Odds Q1..Q5:' }),
            el('span', { text: DATA.odds_calibration.map(function (b) { return Math.round(b.pred_avg * 100) + '/' + Math.round(b.actual_rate * 100) + '%'; }).join(' · ') })
          )
        )
      ),

      el('div', { class: 'controls' },
        el('input', {
          type: 'search', value: state.q, placeholder: 'Search protocol, chain...', 'aria-label': 'Search',
          oninput: function (e) { state.q = e.target.value; writeHash(); renderTablesOnly(); }
        }),
        el('div', { class: 'tabs', role: 'group', 'aria-label': 'Filter by farm verdict' },
          ['all', 'FARM', 'THIN', 'SKIP'].map(function (v) {
            var lbl = v === 'all' ? 'All Verdicts' : v + ' (' + DATA.verdict_counts[v] + ')';
            return el('button', {
              type: 'button', class: v === 'all' ? '' : 'v-' + v, 'aria-pressed': state.verdict === v ? 'true' : 'false', text: lbl,
              onclick: function () {
                state.verdict = v;
                if (v === 'FARM') { state.sort = 'net_hr'; state.dir = -1; }
                else if (v === 'all' && state.sort === 'net_hr') { state.sort = 'rank'; state.dir = 1; }
                writeHash();
                renderTablesOnly();
              }
            });
          })
        ),
        el('select', {
          'aria-label': 'Category filter',
          onchange: function (e) { state.category = e.target.value; writeHash(); renderTablesOnly(); }
        },
          el('option', { value: 'all', text: 'All categories' }),
          categories.map(function (c) { return el('option', { value: c, text: c + ' (' + catFreq[c] + ')', selected: c === state.category ? 'selected' : null }); })
        ),
        el('select', {
          'aria-label': 'Chain filter',
          onchange: function (e) { state.chain = e.target.value; writeHash(); renderTablesOnly(); }
        },
          el('option', { value: 'all', text: 'All chains' }),
          chains.map(function (c) { return el('option', { value: c, text: c + ' (' + chainFreq[c] + ')', selected: c === state.chain ? 'selected' : null }); })
        ),
        el('div', { class: 'tabs', role: 'group', 'aria-label': 'Board view' },
          [['pre-token', 'Ranked'], ['all', 'Split'], ['launched', 'Set Aside']].map(function (pair) {
            return el('button', {
              type: 'button', 'aria-pressed': state.status === pair[0] ? 'true' : 'false', text: pair[1],
              onclick: function () { state.status = pair[0]; writeHash(); renderTablesOnly(); }
            });
          })
        ),
        el('label', { class: 'wl-toggle' },
          el('input', { type: 'checkbox', checked: state.watchlistOnly ? 'checked' : null, onchange: function (e) { state.watchlistOnly = e.target.checked; writeHash(); renderTablesOnly(); } }),
          'Watchlist'
        ),
        countNode
      ),
      dynamicRoot
    );

    app.appendChild(shell);
    app.setAttribute('aria-busy', 'false');
    if (!dialog.isConnected) app.appendChild(dialog);
    renderTablesOnly();
    if (state.selected) openDetail(state.selected);
  }

  readHash();
  render();
  window.addEventListener('keydown', function (e) {
    if (e.key === 'Escape' && dialog.open) dialog.close();
  });
})();
