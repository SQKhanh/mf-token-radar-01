// Token Launch Radar v3 — Static Zero-Network Dashboard (mirrors lib/radar.ts arithmetic).
(function () {
  'use strict';

  var DATA = window.TOKEN_RADAR;
  if (!DATA) return;

  var app = document.getElementById('app');
  var DEFAULT_MODEL = Object.assign({}, DATA.model);
  var state = {
    tab: 'pre-token',
    tier: 'all',
    verdict: 'all',
    category: 'all',
    chain: 'all',
    q: '',
    sort: 'implied',
    dir: -1,
    selected: null,
    sandbox: false,
    capScale: 1,
    model: Object.assign({}, DATA.model),
    slope: DATA.validation.curve_slope,
  };

  function el(tag, attrs) {
    var node = document.createElement(tag);
    if (attrs) {
      Object.keys(attrs).forEach(function (k) {
        if (k === 'class') node.className = attrs[k];
        else if (k === 'text') node.textContent = attrs[k];
        else if (k.slice(0, 2) === 'on') node.addEventListener(k.slice(2), attrs[k]);
        else if (attrs[k] !== null && attrs[k] !== undefined) node.setAttribute(k, attrs[k]);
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

  function radarSvg() {
    var ns = 'http://www.w3.org/2000/svg';
    var svg = document.createElementNS(ns, 'svg');
    svg.setAttribute('viewBox', '0 0 36 36');
    svg.setAttribute('class', 'radar-mark');
    svg.setAttribute('aria-hidden', 'true');
    [['circle', { cx: '18', cy: '18', r: '16', fill: '#142B47' }],
     ['circle', { cx: '18', cy: '18', r: '11', fill: 'none', stroke: '#4BA39E', 'stroke-width': '1.2' }],
     ['circle', { cx: '18', cy: '18', r: '5.5', fill: 'none', stroke: '#4BA39E', 'stroke-width': '1.2' }],
     ['line', { x1: '18', y1: '18', x2: '29', y2: '10', stroke: '#38D2C6', 'stroke-width': '2', 'stroke-linecap': 'round' }],
     ['circle', { cx: '26', cy: '12', r: '2.5', fill: '#F5B841' }]
    ].forEach(function (sp) {
      var ch = document.createElementNS(ns, sp[0]);
      Object.keys(sp[1]).forEach(function (k) { ch.setAttribute(k, sp[1][k]); });
      svg.appendChild(ch);
    });
    return svg;
  }

  function fmtUsd(n) {
    if (n === null || n === undefined || !isFinite(n)) return 'n/a';
    if (Math.abs(n) >= 1e9) return '$' + (n / 1e9).toFixed(2) + 'B';
    if (Math.abs(n) >= 1e6) return '$' + (n / 1e6).toFixed(1) + 'M';
    if (Math.abs(n) >= 1e3) return '$' + Math.round(n / 1e3) + 'K';
    return '$' + Math.round(n);
  }
  function fmtPct(n) {
    if (n === null || n === undefined || !isFinite(n)) return 'n/a';
    return (n > 0 ? '+' : '') + n.toFixed(1) + '%';
  }
  function fmtAge(d) { return d === null || d === undefined ? 'n/a' : d >= 365 ? (d / 365).toFixed(1) + 'y' : Math.round(d) + 'd'; }
  function fmtShortUsd(n) { return n >= 100 ? '$' + Math.round(n) : n >= 10 ? '$' + (Number.isInteger(n) ? n : n.toFixed(1)) : '$' + n.toFixed(2); }
  function clamp(v, lo, hi) { return Math.min(hi, Math.max(lo, v)); }
  function round2(v) { return Math.round(v * 100) / 100; }
  function round4(v) { return Math.round(v * 1e4) / 1e4; }

  // Mirrors lib/radar.ts curve + P(token) + costed verdict exactly
  function scoreRow(row, m, slope, capScale) {
    var v = DATA.validation;
    var adjInt = Math.abs(slope - v.curve_slope) > 1e-6 ? v.curve_intercept + (v.curve_slope - slope) * 7.5 : v.curve_intercept;
    var curveBase = Math.pow(10, adjInt + slope * Math.log10(Math.max(1, row.tvl_usd)));
    var catMult = Math.pow(10, row.cat_offset_log10);
    var gPct = clamp(row.change_7d === null ? 0 : row.change_7d, m.growth_floor, m.growth_cap);
    var gMult = 1 + (gPct / 100) * m.growth_weight;
    var ageEff = row.age_days === null ? m.unknown_age_days : row.age_days;
    var mMult = m.maturity_floor + (Math.min(Math.max(ageEff, 0), m.maturity_days) / m.maturity_days) * m.maturity_range;
    var chLen = row.chains ? row.chains.length : 1;
    var cMult = Math.min(m.chain_bonus_cap, 1 + m.chain_bonus_step * Math.log2(Math.max(1, chLen)));
    var condFdv = Math.max(1, Math.round(curveBase * catMult * gMult * mMult * cMult));
    var implied = Math.max(1, Math.round(condFdv * row.p_token));
    var yield1k = Math.round(((implied * m.airdrop_pool_pct) / Math.max(1, row.tvl_usd)) * 1000 * 10) / 10;

    var cap = Math.round(row.farm_capital_usd * capScale);
    var gas = row.farm_gas_usd;
    var opp = round2(cap * m.opp_cost_apr * (row.farm_hold_days / 365));
    var totCost = round2(gas + opp);
    var grossEv = round2(cap * ((implied * m.airdrop_pool_pct) / Math.max(1, row.tvl_usd)));
    var netEv = round2(grossEv - totCost);
    var ratio = round2(grossEv / Math.max(0.01, totCost));
    var verdict = netEv > 0 && ratio >= 2.0 && row.p_token >= 0.45
      ? 'Strong Farm'
      : netEv > -2 && (ratio >= 0.8 || (row.p_token >= 0.35 && gas <= 5))
        ? 'Selective'
        : 'Skip';

    return {
      curveBase: Math.round(curveBase), catMult: round4(catMult), gMult: round4(gMult), mMult: round4(mMult), cMult: round4(cMult),
      condFdv: condFdv, implied: implied, bear: Math.max(1, Math.round(implied * v.loo_bear_mult)), bull: Math.max(1, Math.round(implied * v.loo_bull_mult)),
      yield1k: yield1k, cap: cap, opp: opp, totCost: totCost, grossEv: grossEv, netEv: netEv, ratio: ratio, verdict: verdict
    };
  }

  var verifiedCount = DATA.rows.filter(function (r) {
    var s = scoreRow(r, DEFAULT_MODEL, DATA.validation.curve_slope, 1);
    return s.implied === r.implied_value_usd && s.verdict === r.farm_verdict;
  }).length;

  function isCustom() {
    return Math.abs(state.slope - DATA.validation.curve_slope) > 1e-6 ||
      Math.abs(state.capScale - 1) > 1e-6 ||
      ['growth_weight', 'maturity_floor', 'airdrop_pool_pct'].some(function (k) { return Math.abs(state.model[k] - DEFAULT_MODEL[k]) > 1e-6; });
  }

  function chainGasProfile(ch) {
    if (ch === 'Ethereum') return { fund: 3, enter: 12, weekly: 6, exit: 10, tier: 'Ethereum L1' };
    if (ch === 'Bitcoin' || ch === 'Bittensor') return { fund: 2, enter: 4, weekly: 2, exit: 4, tier: 'L1 Network' };
    return { fund: 0.25, enter: 0.35, weekly: 0.15, exit: 0.35, tier: 'Low-Fee Chain' };
  }
  function buildSchedule(r, scored) {
    var ch = r.farm_chain;
    var gas = chainGasProfile(ch);
    var cap = scored.cap;
    var hold = r.farm_hold_days;
    var weeks = Math.max(4, Math.floor(hold / 7));
    var wGas = round2(gas.weekly * weeks);
    var cat = (r.category || '').toLowerCase();
    var n = r.name;
    var enter, weekly, risk;
    if (cat.indexOf('risk curator') >= 0) {
      enter = 'Deposit $' + cap + ' USDC into ' + n + "'s flagship curated vault on " + ch + ' and hold shares.';
      weekly = 'Compound rewards or rotate 10% between ' + n + ' curated markets on ' + ch + '.';
      risk = 'Verify borrower utilization and collateral caps on ' + n + "'s official app.";
    } else if (cat.indexOf('lend') >= 0 || cat.indexOf('cdp') >= 0 || cat.indexOf('collateral') >= 0) {
      enter = 'Supply $' + cap + ' USDC as collateral on ' + n + ' (' + ch + ') and borrow 25% against it.';
      weekly = 'Repay and re-borrow a $15 slice on ' + n + ' (' + ch + ') while keeping LTV < 40%.';
      risk = 'Maintain health factor > 2.0 to avoid liquidation; verify ' + n + "'s official rewards tab.";
    } else if (cat.indexOf('dex') >= 0 || cat.indexOf('liquidity manager') >= 0) {
      enter = 'Provide $' + cap + ' into a correlated LP pool on ' + n + ' (' + ch + ') and stake LP receipt.';
      weekly = 'Execute one $30 organic swap and harvest/rebalance LP fees on ' + n + ' (' + ch + ').';
      risk = 'Stick to correlated pairs to cap IL and verify pool addresses on ' + n + "'s official docs.";
    } else if (cat.indexOf('rwa') >= 0) {
      enter = 'Mint $' + cap + ' of ' + n + "'s tokenized yield asset on " + ch + ' and retain the receipt token.';
      weekly = 'Compound weekly yield or pledge ' + n + "'s RWA receipt as collateral on " + ch + '.';
      risk = 'Check redemption queue windows and KYC rules on ' + n + "'s official portal.";
    } else if (cat.indexOf('basis') >= 0) {
      enter = 'Mint $' + cap + ' of ' + n + "'s delta-neutral asset on " + ch + ' and stake in savings.';
      weekly = 'Track funding yield and perform one partial claim/restake on ' + n + ' (' + ch + ').';
      risk = 'Monitor reserve backing and negative-funding drawdowns on ' + n + "'s official page.";
    } else if (cat.indexOf('derivative') >= 0 || cat.indexOf('option') >= 0) {
      enter = 'Deposit $' + cap + ' USDC margin on ' + n + ' (' + ch + ') and open one <=2x hedged trade.';
      weekly = 'Place two maker limit orders and settle realized PnL weekly on ' + n + ' (' + ch + ').';
      risk = 'Cap leverage at 2x with stop-losses; verify ' + n + "'s official interface.";
    } else if (cat.indexOf('prediction') >= 0) {
      enter = 'Fund $' + cap + ' USDC on ' + n + ' (' + ch + ') and post two balanced maker market orders.';
      weekly = 'Settle resolved shares and add two active market quotes weekly on ' + n + '.';
      risk = 'Avoid thin binary tails near expiry; claim only on ' + n + "'s official portal.";
    } else {
      enter = 'Deposit $' + cap + ' USDC into ' + n + "'s primary vault or pool on " + ch + ' and keep shares.';
      weekly = 'Compound accrued yield or execute one small deposit/claim cycle weekly on ' + n + '.';
      risk = 'Check smart-contract timelocks and withdrawal queues on ' + n + "'s official dashboard.";
    }
    var sec = (r.chains || []).find(function (c) { return c !== ch && c !== 'Ethereum' && c !== 'Bitcoin' && c !== 'Bittensor'; }) ||
      (r.chains || []).find(function (c) { return c !== ch; });
    var secTxt = sec ? ' + $' + Math.round(cap * 0.25) + ' touchpoint on ' + sec : '';
    return [
      { day: 'Day 0', action: 'Isolate wallet & fund $' + cap + ' USDC + gas buffer on ' + ch + ' (' + gas.tier + ').', tx: 1, gas: gas.fund, cap: cap, time: '5m' },
      { day: 'Day 1', action: enter, tx: 2, gas: gas.enter, cap: cap, time: '15m' },
      { day: 'Days 7–' + (weeks * 7), action: weekly + secTxt + ' (' + weeks + ' weekly cycles).', tx: weeks, gas: wGas, cap: cap, time: (weeks * 6) + 'm' },
      { day: 'Days 1–' + hold, action: 'Maintain continuous active snapshot balance across ' + hold + ' days.', tx: 0, gas: 0, cap: cap, time: hold + 'd hold' },
      { day: 'Day ' + hold, action: risk + ' Check ' + n + "'s official points/claim portal.", tx: 0, gas: 0, cap: cap, time: '10m' },
      { day: 'Day ' + (hold + 1), action: 'Log wallet, tx hashes, and $' + scored.totCost.toFixed(2) + ' cost basis; unwind cleanly.', tx: 1, gas: gas.exit, cap: 0, time: '5m' }
    ];
  }

  function readHash() {
    var h = window.location.hash.replace(/^#/, '');
    if (!h) return;
    var p = new URLSearchParams(h);
    if (p.get('tab')) state.tab = p.get('tab');
    if (p.get('tier')) state.tier = p.get('tier');
    if (p.get('verdict')) state.verdict = p.get('verdict');
    if (p.get('category')) state.category = p.get('category');
    if (p.get('chain')) state.chain = p.get('chain');
    if (p.get('q')) state.q = p.get('q');
    if (p.get('p')) state.selected = p.get('p');
    if (p.get('sandbox') === '1') state.sandbox = true;
  }
  function writeHash() {
    var p = new URLSearchParams();
    if (state.tab !== 'pre-token') p.set('tab', state.tab);
    if (state.tier !== 'all') p.set('tier', state.tier);
    if (state.verdict !== 'all') p.set('verdict', state.verdict);
    if (state.category !== 'all') p.set('category', state.category);
    if (state.chain !== 'all') p.set('chain', state.chain);
    if (state.q) p.set('q', state.q);
    if (state.selected) p.set('p', state.selected);
    if (state.sandbox) p.set('sandbox', '1');
    var s = p.toString();
    window.history.replaceState(null, '', s ? '#' + s : window.location.pathname + window.location.search);
  }

  function computedRows() {
    var list = DATA.rows.map(function (r) {
      var s = scoreRow(r, state.model, state.slope, state.capScale);
      return Object.assign({}, r, { s: s });
    });
    list.sort(function (a, b) { return b.s.implied - a.s.implied || (a.slug < b.slug ? -1 : 1); });
    list.forEach(function (r, idx) { r.live_rank = idx + 1; });
    return list;
  }

  function filteredRows(allScored) {
    var q = state.q.trim().toLowerCase();
    return allScored.filter(function (r) {
      if (state.tier !== 'all' && r.tier !== state.tier) return false;
      if (state.verdict !== 'all' && r.s.verdict !== state.verdict) return false;
      if (state.category !== 'all' && (r.category || 'Other') !== state.category) return false;
      if (state.chain !== 'all' && (!r.chains || r.chains.indexOf(state.chain) < 0)) return false;
      if (!q) return true;
      return (r.name + ' ' + r.slug + ' ' + (r.category || '') + ' ' + (r.chains || []).join(' ')).toLowerCase().indexOf(q) >= 0;
    });
  }

  function sortList(list) {
    var k = state.sort;
    return list.slice().sort(function (a, b) {
      var av, bv;
      if (k === 'name') { av = a.name.toLowerCase(); bv = b.name.toLowerCase(); }
      else if (k === 'tvl') { av = a.tvl_usd; bv = b.tvl_usd; }
      else if (k === 'growth') { av = a.change_7d === null ? -Infinity : a.change_7d; bv = b.change_7d === null ? -Infinity : b.change_7d; }
      else if (k === 'age') { av = a.age_days === null ? Infinity : a.age_days; bv = b.age_days === null ? Infinity : b.age_days; }
      else if (k === 'ptok') { av = a.p_token; bv = b.p_token; }
      else if (k === 'cond') { av = a.s.condFdv; bv = b.s.condFdv; }
      else if (k === 'netev') { av = a.s.netEv; bv = b.s.netEv; }
      else { av = a.s.implied; bv = b.s.implied; }
      if (av < bv) return -state.dir;
      if (av > bv) return state.dir;
      return a.slug < b.slug ? -1 : a.slug > b.slug ? 1 : 0;
    });
  }

  function topbar() {
    var c = DATA.counts;
    var pct = function (n) { return ((n / c.total) * 100).toFixed(1) + '%'; };
    return el('header', { class: 'topbar' },
      el('div', { class: 'brand-row' },
        radarSvg(),
        el('div', { class: 'brand-text' },
          el('h1', { text: 'Token Launch Radar' }),
          el('p', { class: 'brand-sub', text: 'Snapshot ' + DATA.as_of + ' · Power-Law + P(token) (' + DATA.model.version + ') · Records no token on DefiLlama — estimate, not a promise' })
        )
      ),
      el('div', { class: 'universe-box' },
        el('div', { class: 'universe-head' },
          el('span', { text: '4-Lane Snapshot Universe Partition' }),
          el('span', { class: 'mono', text: c.total + ' / ' + c.total + ' accounted' })
        ),
        el('div', { class: 'part-bar' },
          el('div', { class: 'seg-wl', style: 'width:' + pct(c.watchlist) }),
          el('div', { class: 'seg-exp', style: 'width:' + pct(c.expanded) }),
          el('div', { class: 'seg-er', style: 'width:' + pct(c.early) }),
          el('div', { class: 'seg-lv', style: 'width:' + pct(c.live) }),
          el('div', { class: 'seg-ex', style: 'width:' + pct(c.excluded) })
        ),
        el('div', { class: 'part-legend' },
          el('span', null, el('i', { class: 'dot seg-wl' }), c.watchlist + ' Watchlist'),
          el('span', null, el('i', { class: 'dot seg-exp' }), c.expanded + ' Exp >=$50M'),
          el('span', null, el('i', { class: 'dot seg-er' }), c.early + ' Early <$50M'),
          el('span', null, el('i', { class: 'dot seg-lv' }), c.live + ' Live'),
          el('span', null, el('i', { class: 'dot seg-ex' }), c.excluded + ' Excluded')
        )
      )
    );
  }

  function integrityStrip() {
    var v = DATA.validation;
    var custom = isCustom();
    return el('div', null,
      el('section', { class: 'integrity-strip' },
        el('div', { class: 'integrity-metrics' },
          el('div', { class: 'int-item' },
            el('span', { class: 'int-lbl', text: 'LOO Size Curve (n=' + v.peer_entities + ')' }),
            el('span', { class: 'int-val mono', text: 'R² ' + v.loo_r2.toFixed(3) }),
            el('span', { class: 'int-delta mono', text: 'vs ' + v.flat_r2.toFixed(3) + ' flat' })
          ),
          el('div', { class: 'int-item' },
            el('span', { class: 'int-lbl', text: 'LOO Factor Err' }),
            el('span', { class: 'int-val mono', text: v.loo_med_factor.toFixed(2) + 'x' }),
            el('span', { class: 'int-delta mono', text: 'vs ' + v.flat_med_factor.toFixed(2) + 'x flat (MdAPE ' + v.loo_mdape_pct.toFixed(1) + '%)' })
          ),
          el('div', { class: 'int-item' },
            el('span', { class: 'int-lbl', text: 'P(token) 5-Fold CV (n=' + v.odds_n + ')' }),
            el('span', { class: 'int-val mono', text: 'AUC ' + v.odds_cv_auc.toFixed(3) }),
            el('span', { class: 'int-delta mono', text: 'Brier ' + v.odds_cv_brier.toFixed(3) + ' vs ' + v.odds_base_brier.toFixed(3) })
          )
        ),
        el('div', { class: 'integrity-right' },
          el('span', { class: 'badge-ok' + (custom ? ' badge-warn' : ''), text: custom ? 'Sandbox custom weights' : 'Verified: ' + verifiedCount + '/' + DATA.rows.length + ' match board.json' }),
          el('button', { type: 'button', class: 'btn btn-inv', text: state.sandbox ? 'Hide Sandbox & LOO' : 'Model Sandbox & LOO', onclick: function () { state.sandbox = !state.sandbox; writeHash(); render(); } })
        )
      ),
      state.sandbox ? sandboxDrawer() : null
    );
  }

  function sliderRow(lbl, val, min, max, step, fmt, onChg) {
    return el('div', { class: 'slider-item' },
      el('div', null, el('span', { text: lbl }), el('b', { class: 'mono', text: fmt(val) })),
      el('input', { type: 'range', min: String(min), max: String(max), step: String(step), value: String(val), oninput: function (e) { onChg(parseFloat(e.target.value)); render(); } })
    );
  }

  function sandboxDrawer() {
    var v = DATA.validation;
    var topCats = DATA.category_stats.filter(function (c) { return c.pre_count > 0; }).slice(0, 6);
    return el('section', { class: 'sandbox' },
      el('div', null,
        el('div', { style: 'display:flex;justify-content:space-between;align-items:center;margin-bottom:6px;' },
          el('h3', { style: 'margin:0;', text: 'Live Valuation & Cost Sensitivity' }),
          el('button', { type: 'button', class: 'btn', text: 'Reset Defaults', onclick: function () { state.model = Object.assign({}, DEFAULT_MODEL); state.slope = v.curve_slope; state.capScale = 1; render(); } })
        ),
        el('div', { class: 'sliders' },
          sliderRow('TVL Elasticity (Slope b)', state.slope, 0.25, 0.85, 0.01, function (x) { return 'b=' + x.toFixed(2); }, function (x) { state.slope = x; }),
          sliderRow('7d Momentum Weight', state.model.growth_weight, 0, 0.8, 0.05, function (x) { return x.toFixed(2) + 'x'; }, function (x) { state.model.growth_weight = x; }),
          sliderRow('Maturity Floor (Age=0)', state.model.maturity_floor, 0.5, 0.9, 0.02, function (x) { return x.toFixed(2) + 'x'; }, function (x) { state.model.maturity_floor = x; state.model.maturity_range = round4(1 - x); }),
          sliderRow('Launch Pool Share', state.model.airdrop_pool_pct, 0.02, 0.15, 0.005, function (x) { return (x * 100).toFixed(1) + '%'; }, function (x) { state.model.airdrop_pool_pct = x; }),
          sliderRow('Farm Capital Multiplier', state.capScale, 0.5, 4.0, 0.25, function (x) { return x.toFixed(2) + 'x'; }, function (x) { state.capScale = x; })
        )
      ),
      el('div', null,
        el('h3', { text: 'Held-Out LOO-CV Benchmark & Category Token Odds' }),
        el('table', { class: 'bench-table mono' },
          el('thead', null, el('tr', null, el('th', { text: 'Model (n=' + v.peer_entities + ' peers)' }), el('th', { text: 'LOO R²' }), el('th', { text: 'Med Factor' }), el('th', { text: 'MdAPE' }), el('th', { text: 'P25–P75 Cov' }))),
          el('tbody', null,
            el('tr', null, el('td', { text: 'Huber Log-Log + Cat EB (v3)' }), el('td', { class: 'pos', text: '+' + v.loo_r2.toFixed(3) }), el('td', { class: 'pos', text: v.loo_med_factor.toFixed(2) + 'x' }), el('td', { text: v.loo_mdape_pct.toFixed(1) + '%' }), el('td', { text: v.loo_iqr_cov_pct.toFixed(1) + '%' })),
            el('tr', null, el('td', { text: 'Flat 0.25x TVL Baseline' }), el('td', { class: 'neg', text: v.flat_r2.toFixed(3) }), el('td', { text: v.flat_med_factor.toFixed(2) + 'x' }), el('td', { text: v.flat_mdape_pct.toFixed(1) + '%' }), el('td', { text: 'n/a' }))
          )
        ),
        el('div', { class: 'comps-grid' }, topCats.map(function (c) {
          return el('div', { class: 'comp-chip' },
            el('span', { text: c.category }),
            el('b', { class: 'mono', text: Math.round(c.odds_shrunk * 100) + '% · ' + c.cat_mult_factor.toFixed(2) + 'x' })
          );
        }))
      )
    );
  }

  function kpiStrip(allScored) {
    var c = DATA.counts;
    var v = DATA.validation;
    var strong = allScored.filter(function (r) { return r.s.verdict === 'Strong Farm'; }).length;
    var sel = allScored.filter(function (r) { return r.s.verdict === 'Selective'; }).length;
    var skip = allScored.length - strong - sel;
    var totalEv = allScored.reduce(function (s, r) { return s + r.s.implied; }, 0);
    return el('section', { class: 'kpis' },
      el('div', { class: 'kpi' },
        el('span', { class: 'kpi-label', text: 'Watchlist Floor (>= $50M)' }),
        el('b', { class: 'kpi-val mono', text: c.watchlist + ' / ' + c.watchlist + ' (100%)' }),
        el('span', { class: 'kpi-sub', text: 'Plus ' + c.expanded + ' clean >=$50M off-watchlist' })
      ),
      el('div', { class: 'kpi' },
        el('span', { class: 'kpi-label', text: 'Pre-Token Radar Ranked' }),
        el('b', { class: 'kpi-val mono', text: c.ranked + ' Protocols' }),
        el('span', { class: 'kpi-sub', text: 'Aggregate EV ' + fmtUsd(totalEv) + ' · ' + c.early + ' early <$50M' })
      ),
      el('div', { class: 'kpi' },
        el('span', { class: 'kpi-label', text: 'Costed Farm Verdicts' }),
        el('b', { class: 'kpi-val mono', text: strong + ' Strong · ' + sel + ' Sel' }),
        el('span', { class: 'kpi-sub', text: skip + ' Skip (gas/drag > gross ' + (state.model.airdrop_pool_pct * 100).toFixed(1) + '% EV)' })
      ),
      el('div', { class: 'kpi' },
        el('span', { class: 'kpi-label', text: 'Empirical Power-Law Curve' }),
        el('b', { class: 'kpi-val mono', text: 'MCap ~ TVL^' + state.slope.toFixed(2) }),
        el('span', { class: 'kpi-sub', text: v.peer_entities + ' symbol-dedup peers · LOO ' + v.loo_bear_mult + 'x–' + v.loo_bull_mult + 'x' })
      )
    );
  }

  function toolbar(allScored, filtered) {
    var cats = Array.from(new Set(DATA.rows.map(function (r) { return r.category || 'Other'; }))).sort();
    var chCounts = {};
    DATA.rows.forEach(function (r) { (r.chains || []).forEach(function (ch) { chCounts[ch] = (chCounts[ch] || 0) + 1; }); });
    var chains = Object.keys(chCounts).sort(function (a, b) { return chCounts[b] - chCounts[a] || (a < b ? -1 : 1); });

    var search = el('input', { type: 'search', placeholder: 'Search protocol, slug, chain...', value: state.q, 'aria-label': 'Search protocols' });
    search.addEventListener('input', function () { state.q = search.value; writeHash(); render(); });

    var catSel = el('select', { 'aria-label': 'Filter by category', onchange: function (e) { state.category = e.target.value; writeHash(); render(); } },
      el('option', { value: 'all', text: 'All categories (' + cats.length + ')' }),
      cats.map(function (c) { return el('option', { value: c, text: c, selected: c === state.category ? 'selected' : null }); })
    );
    var chSel = el('select', { 'aria-label': 'Filter by chain', onchange: function (e) { state.chain = e.target.value; writeHash(); render(); } },
      el('option', { value: 'all', text: 'All chains (' + chains.length + ')' }),
      chains.map(function (ch) { return el('option', { value: ch, text: ch + ' (' + chCounts[ch] + ')', selected: ch === state.chain ? 'selected' : null }); })
    );

    var pill = function (cur, id, lbl, fn) {
      return el('button', { type: 'button', 'aria-pressed': cur === id ? 'true' : 'false', text: lbl, onclick: fn });
    };

    var hasF = state.tier !== 'all' || state.verdict !== 'all' || state.category !== 'all' || state.chain !== 'all' || state.q.trim() !== '';
    var sTvl = filtered.reduce(function (s, r) { return s + r.tvl_usd; }, 0);
    var sEv = filtered.reduce(function (s, r) { return s + r.s.implied; }, 0);
    var sNet = filtered.reduce(function (s, r) { return s + r.s.netEv; }, 0);

    return el('div', null,
      el('div', { class: 'toolbar' },
        el('div', { class: 'view-tabs' },
          pill(state.tab, 'pre-token', 'Pre-Token Radar (' + DATA.counts.ranked + ')', function () { state.tab = 'pre-token'; writeHash(); render(); }),
          pill(state.tab, 'live', 'Live Token Comps (' + DATA.counts.live + ')', function () { state.tab = 'live'; writeHash(); render(); }),
          pill(state.tab, 'excluded', 'Filtered Out Audit (' + DATA.counts.excluded + ')', function () { state.tab = 'excluded'; writeHash(); render(); })
        ),
        state.tab === 'pre-token' ? el('div', { class: 'filters' },
          search,
          el('div', { class: 'pill-group' },
            pill(state.tier, 'all', 'All Tiers', function () { state.tier = 'all'; writeHash(); render(); }),
            pill(state.tier, 'watchlist', 'Watchlist', function () { state.tier = 'watchlist'; writeHash(); render(); }),
            pill(state.tier, 'expanded', 'Expanded', function () { state.tier = 'expanded'; writeHash(); render(); }),
            pill(state.tier, 'early', 'Early', function () { state.tier = 'early'; writeHash(); render(); })
          ),
          el('div', { class: 'pill-group' },
            pill(state.verdict, 'all', 'All Verdicts', function () { state.verdict = 'all'; writeHash(); render(); }),
            pill(state.verdict, 'Strong Farm', 'Strong Farm', function () { state.verdict = 'Strong Farm'; writeHash(); render(); }),
            pill(state.verdict, 'Selective', 'Selective', function () { state.verdict = 'Selective'; writeHash(); render(); }),
            pill(state.verdict, 'Skip', 'Skip', function () { state.verdict = 'Skip'; writeHash(); render(); })
          ),
          catSel,
          chSel
        ) : null
      ),
      state.tab === 'pre-token' && hasF ? el('div', { class: 'slice-bar' },
        el('span', { class: 'mono', text: 'Filtered slice: ' + filtered.length + ' / ' + allScored.length + ' protocols · TVL ' + fmtUsd(sTvl) + ' · Expected Launch Value ' + fmtUsd(sEv) + ' · Combined Retail Net EV ' + (sNet >= 0 ? '+$' : '-$') + Math.abs(sNet).toFixed(1) }),
        el('button', { type: 'button', class: 'btn', text: 'Clear filters', onclick: function () { state.tier = 'all'; state.verdict = 'all'; state.category = 'all'; state.chain = 'all'; state.q = ''; writeHash(); render(); } })
      ) : null
    );
  }

  function sortTh(key, lbl) {
    return el('th', null,
      el('button', { type: 'button', onclick: function () { if (state.sort === key) state.dir = -state.dir; else { state.sort = key; state.dir = key === 'name' ? 1 : -1; } render(); } },
        lbl,
        state.sort === key ? el('span', { class: 'mono', text: state.dir < 0 ? '▼' : '▲' }) : null
      )
    );
  }

  function preTokenTable(filtered) {
    var list = sortList(filtered);
    if (list.length === 0) {
      return el('div', { class: 'panel' }, el('div', { class: 'empty-box' },
        el('h3', { text: 'No protocols match these filters' }),
        el('button', { type: 'button', class: 'btn btn-primary', text: 'Reset filters', onclick: function () { state.tier = 'all'; state.verdict = 'all'; state.category = 'all'; state.chain = 'all'; state.q = ''; writeHash(); render(); } })
      ));
    }
    var maxEv = Math.max.apply(null, list.map(function (r) { return r.s.implied; })) || 1;
    var tbody = el('tbody');
    list.forEach(function (r) {
      var chText = r.chains && r.chains.length ? r.chains.slice(0, 2).join(', ') + (r.chains.length > 2 ? ' +' + (r.chains.length - 2) : '') : 'unlisted';
      var gCls = r.change_7d === null ? '' : r.change_7d >= 0 ? 'pos' : 'neg';
      var tCls = r.tier === 'watchlist' ? 'tag-wl' : r.tier === 'expanded' ? 'tag-exp' : 'tag-er';
      var tLbl = r.tier === 'watchlist' ? 'WL' : r.tier === 'expanded' ? 'EXP' : 'EARLY';
      var vCls = r.s.verdict === 'Strong Farm' ? 'v-strong' : r.s.verdict === 'Selective' ? 'v-sel' : 'v-skip';
      tbody.appendChild(el('tr', {
        class: 'clickable' + (state.selected === r.slug ? ' selected' : ''),
        tabindex: '0',
        onclick: function () { openModal(r.slug); },
        onkeydown: function (e) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); openModal(r.slug); } }
      },
        el('td', { class: 'mono', text: String(r.live_rank) }),
        el('td', null, el('div', { class: 'proto-cell' },
          el('div', { class: 'proto-top' }, el('b', { text: r.name }), el('span', { class: 'tag ' + tCls, text: tLbl })),
          el('span', { class: 'proto-sub', text: (r.category || 'Other') + ' · ' + chText })
        )),
        el('td', { class: 'mono', text: fmtUsd(r.tvl_usd) }),
        el('td', { class: 'mono ' + gCls, text: fmtPct(r.change_7d) }),
        el('td', { class: 'mono', text: fmtAge(r.age_days) }),
        el('td', null, el('div', { class: 'odds-wrap' },
          el('div', { class: 'odds-track' }, el('div', { class: 'odds-fill', style: 'width:' + Math.round(r.p_token * 100) + '%' })),
          el('span', { class: 'mono', text: Math.round(r.p_token * 100) + '%' })
        )),
        el('td', { class: 'mono', text: fmtUsd(r.s.condFdv) }),
        el('td', null, el('div', { class: 'implied-wrap' },
          el('div', { class: 'bar-track' }, el('div', { class: 'bar-fill', style: 'width:' + Math.max(4, Math.round((r.s.implied / maxEv) * 100)) + '%' })),
          el('div', null,
            el('b', { class: 'mono', text: fmtUsd(r.s.implied) }),
            el('span', { class: 'range-sub mono', text: fmtUsd(r.s.bear) + '–' + fmtUsd(r.s.bull) })
          )
        )),
        el('td', null,
          el('span', { class: 'tag ' + vCls, text: r.s.verdict }),
          el('span', { class: 'range-sub mono', text: (r.s.netEv >= 0 ? '+$' : '-$') + Math.abs(r.s.netEv).toFixed(1) + ' · ' + r.farm_chain })
        )
      ));
    });
    return el('div', { class: 'panel' },
      el('div', { class: 'table-wrap' },
        el('table', { class: 'main-tbl' },
          el('thead', null, el('tr', null,
            sortTh('implied', '#'),
            sortTh('name', 'Protocol'),
            sortTh('tvl', 'TVL'),
            sortTh('growth', '7d Δ'),
            sortTh('age', 'Age'),
            sortTh('ptok', 'P(token)'),
            sortTh('cond', 'E[MCap|tok]'),
            sortTh('implied', 'Expected Value (P25–P75)'),
            sortTh('netev', 'Farm Verdict (Net EV)')
          )),
          tbody
        )
      )
    );
  }

  function liveTable() {
    var tbody = el('tbody');
    DATA.live.forEach(function (r, idx) {
      tbody.appendChild(el('tr', null,
        el('td', { class: 'mono', text: String(idx + 1) }),
        el('td', null, el('div', { class: 'proto-cell' },
          el('div', { class: 'proto-top' }, el('b', { text: r.name }), r.symbol ? el('span', { class: 'tag tag-live mono', text: r.symbol }) : null),
          el('span', { class: 'proto-sub', text: (r.category || 'Other') + ' · ' + (r.chains.slice(0, 2).join(', ') || 'unlisted') })
        )),
        el('td', { class: 'mono', text: fmtUsd(r.tvl_usd) }),
        el('td', { class: 'mono ' + (r.change_7d !== null && r.change_7d >= 0 ? 'pos' : 'neg'), text: fmtPct(r.change_7d) }),
        el('td', { class: 'mono', text: fmtUsd(r.mcap_usd) }),
        el('td', { class: 'mono', text: r.ratio !== null ? r.ratio.toFixed(3) + 'x' : 'n/a' }),
        el('td', null, el('span', { class: 'chain-pill', text: r.in_comps ? 'Calibrating curve' : 'Excluded from curve' }))
      ));
    });
    return el('div', { class: 'panel' }, el('div', { class: 'table-wrap' },
      el('table', { class: 'main-tbl' },
        el('thead', null, el('tr', null, el('th', { text: '#' }), el('th', { text: 'Live Protocol (Top 120 of ' + DATA.counts.live + ')' }), el('th', { text: 'TVL' }), el('th', { text: '7d Δ' }), el('th', { text: 'Market Cap' }), el('th', { text: 'MCap / TVL' }), el('th', { text: 'Curve Role' }))),
        tbody
      )
    ));
  }

  function excludedTable() {
    var tbody = el('tbody');
    DATA.excluded.forEach(function (r, idx) {
      tbody.appendChild(el('tr', null,
        el('td', { class: 'mono', text: String(idx + 1) }),
        el('td', null, el('div', { class: 'proto-cell' }, el('b', { text: r.name }), el('span', { class: 'proto-sub', text: (r.category || 'Other') + ' · ' + (r.chains.slice(0, 2).join(', ') || 'unlisted') }))),
        el('td', { class: 'mono', text: fmtUsd(r.tvl_usd) }),
        el('td', null, el('span', { class: 'chain-pill', text: r.reason }))
      ));
    });
    return el('div', { class: 'panel' }, el('div', { class: 'table-wrap' },
      el('table', { class: 'main-tbl' },
        el('thead', null, el('tr', null, el('th', { text: '#' }), el('th', { text: 'Excluded Record (' + DATA.counts.excluded + ')' }), el('th', { text: 'TVL' }), el('th', { text: 'Deterministic Exclusion Reason' }))),
        tbody
      )
    ));
  }

  var modal = el('dialog', { class: 'detail-modal', id: 'detail-modal', 'aria-labelledby': 'modal-proto-name' });
  modal.addEventListener('close', function () { state.selected = null; writeHash(); });

  function openModal(slug) {
    var allScored = computedRows();
    var r = allScored.find(function (x) { return x.slug === slug; });
    if (!r) return;
    state.selected = slug;
    writeHash();
    modal.textContent = '';

    var s = r.s;
    var sched = buildSchedule(r, s);
    var tCls = r.tier === 'watchlist' ? 'tag-wl' : r.tier === 'expanded' ? 'tag-exp' : 'tag-er';
    var tLbl = r.tier === 'watchlist' ? 'Watchlist >=$50M' : r.tier === 'expanded' ? 'Expanded >=$50M' : 'Early <$50M';
    var vCls = s.verdict === 'Strong Farm' ? 'v-strong' : s.verdict === 'Selective' ? 'v-sel' : 'v-skip';

    modal.appendChild(el('div', { class: 'modal-head' },
      el('div', null,
        el('div', { class: 'modal-title' },
          el('span', { class: 'tag ' + tCls + ' mono', text: 'Rank #' + r.live_rank + ' / ' + DATA.counts.ranked }),
          el('span', { class: 'tag ' + tCls, text: tLbl }),
          el('h2', { id: 'modal-proto-name', text: r.name })
        ),
        el('p', { class: 'modal-meta', text: (r.category || 'Other') + ' · Optimal chain: ' + r.farm_chain + ' · All chains: ' + (r.chains.join(', ') || 'unlisted') })
      ),
      el('button', { type: 'button', class: 'btn', text: 'Close (Esc)', onclick: function () { modal.close(); } })
    ));

    modal.appendChild(el('div', { class: 'modal-grid' },
      el('div', { class: 'modal-left' },
        el('div', { class: 'val-hero' },
          el('div', { class: 'val-hero-top' },
            el('div', null,
              el('span', { class: 'kpi-label', text: 'Expected Launch Value = P(token) × E[MCap|tok]' }),
              el('div', { class: 'val-hero-num mono', text: fmtUsd(s.implied) })
            ),
            el('span', { class: 'badge-ok mono', text: s.implied === r.implied_value_usd && !isCustom() ? 'Matches board.json' : 'Custom sandbox' })
          ),
          el('div', { class: 'band-track' }, el('div', { class: 'band-fill' })),
          el('div', { class: 'band-row mono' },
            el('span', { text: 'LOO P25 (' + DATA.validation.loo_bear_mult + 'x): ' + fmtUsd(s.bear) }),
            el('span', { text: 'EV: ' + fmtUsd(s.implied) }),
            el('span', { text: 'LOO P75 (' + DATA.validation.loo_bull_mult + 'x): ' + fmtUsd(s.bull) })
          )
        ),
        el('div', null,
          el('div', { class: 'sec-title', text: 'Valuation Decomposition (' + state.model.version + ')' }),
          el('table', { class: 'audit-table' }, el('tbody', null,
            el('tr', null, el('td', { text: 'Snapshot TVL' }), el('td', { class: 'mono', text: fmtUsd(r.tvl_usd) })),
            el('tr', null, el('td', { text: 'Power-Law Base (TVL^' + state.slope.toFixed(2) + ')' }), el('td', { class: 'mono', text: fmtUsd(s.curveBase) })),
            el('tr', null, el('td', { text: 'Category EB Residual (' + r.cat_peer_count + (r.cat_peer_count === 1 ? ' peer)' : ' peers)') }), el('td', { class: 'mono', text: s.catMult.toFixed(3) + 'x' })),
            el('tr', null, el('td', { text: '7d Growth (' + fmtPct(r.change_7d) + ') × Age (' + fmtAge(r.age_days) + ')' }), el('td', { class: 'mono', text: s.gMult.toFixed(3) + ' × ' + s.mMult.toFixed(3) })),
            el('tr', null, el('td', { text: 'Chain Breadth (' + r.chains.length + ' chains) -> E[MCap|tok]' }), el('td', { class: 'mono', text: s.cMult.toFixed(3) + 'x -> ' + fmtUsd(s.condFdv) })),
            el('tr', null, el('td', { text: 'Empirical Token Odds P(token)' }), el('td', { class: 'mono', text: (r.p_token * 100).toFixed(1) + '% -> ' + fmtUsd(s.implied) }))
          ))
        ),
        el('div', null,
          el('div', { class: 'sec-title', text: 'Nearest Priced Live Peers (Symbol-Aggregated)' }),
          el('table', { class: 'peer-table' },
            el('thead', null, el('tr', null, el('th', { text: 'Peer' }), el('th', { text: 'TVL' }), el('th', { text: 'MCap' }), el('th', { text: 'MCap/TVL' }))),
            el('tbody', null, (r.nearest_peers || []).map(function (pr) {
              return el('tr', null,
                el('td', null, el('span', { text: pr.name + ' (' + pr.symbol + ')' }), pr.same_cat ? el('span', { class: 'tag tag-er', style: 'margin-left:4px;', text: 'Cat' }) : null),
                el('td', { class: 'mono', text: fmtUsd(pr.tvl_usd) }),
                el('td', { class: 'mono', text: fmtUsd(pr.mcap_usd) }),
                el('td', { class: 'mono', text: pr.ratio.toFixed(2) + 'x' })
              );
            }))
          )
        )
      ),
      el('div', { class: 'modal-right' },
        el('div', { class: 'verdict-box' },
          el('div', { class: 'verdict-head' },
            el('div', { class: 'sec-title', style: 'margin:0;', text: 'Costed Farm Economics (' + r.farm_hold_days + 'd Window)' }),
            el('span', { class: 'tag ' + vCls, text: s.verdict + ' (' + s.ratio.toFixed(1) + 'x EV/Cost)' })
          ),
          el('div', { class: 'verdict-kpis mono' },
            el('div', { class: 'vk' }, el('span', { text: 'Capital' }), el('b', { text: '$' + s.cap })),
            el('div', { class: 'vk' }, el('span', { text: 'Est. Gas' }), el('b', { text: '$' + r.farm_gas_usd.toFixed(2) })),
            el('div', { class: 'vk' }, el('span', { text: 'Opp. Drag' }), el('b', { text: '$' + s.opp.toFixed(2) })),
            el('div', { class: 'vk' }, el('span', { text: 'Gross EV' }), el('b', { text: '$' + s.grossEv.toFixed(2) })),
            el('div', { class: 'vk' }, el('span', { text: 'Net EV' }), el('b', { class: s.netEv >= 0 ? 'pos' : 'neg', text: (s.netEv >= 0 ? '+$' : '-$') + Math.abs(s.netEv).toFixed(2) }))
          )
        ),
        el('div', { class: 'sec-title', text: 'Day-by-Day Costed Farm Schedule (6 Steps)' }),
        el('table', { class: 'sched-table' },
          el('thead', null, el('tr', null, el('th', { text: 'Day' }), el('th', { text: 'Action' }), el('th', { class: 'num', text: 'Tx' }), el('th', { class: 'num', text: 'Gas' }), el('th', { class: 'num', text: 'Cap' }), el('th', { class: 'num', text: 'Time' }))),
          el('tbody', null, sched.map(function (st) {
            return el('tr', null,
              el('td', null, el('span', { class: 'day-pill mono', text: st.day })),
              el('td', { text: st.action }),
              el('td', { class: 'num mono', text: String(st.tx) }),
              el('td', { class: 'num mono', text: st.gas > 0 ? fmtShortUsd(st.gas) : '$0' }),
              el('td', { class: 'num mono', text: st.cap > 0 ? '$' + st.cap : '-' }),
              el('td', { class: 'num mono', text: st.time })
            );
          }))
        )
      )
    ));

    if (!modal.open) modal.showModal();
  }

  function render() {
    var allScored = computedRows();
    var filtered = filteredRows(allScored);
    app.textContent = '';
    var shell = el('div', { class: 'shell' },
      topbar(),
      integrityStrip(),
      kpiStrip(allScored),
      toolbar(allScored, filtered),
      state.tab === 'pre-token' ? preTokenTable(filtered) : state.tab === 'live' ? liveTable() : excludedTable(),
      el('footer', { class: 'foot' },
        el('span', { text: 'Source: ' + DATA.source }),
        el('span', { text: 'Illustrative expected-value estimates from frozen snapshot figures, never financial advice.' })
      )
    );
    app.appendChild(shell);
    if (!modal.isConnected) app.appendChild(modal);
    if (state.selected && !modal.open) openModal(state.selected);
  }

  readHash();
  render();
  window.addEventListener('keydown', function (e) {
    if (e.key === 'Escape' && modal.open) modal.close();
  });
})();
