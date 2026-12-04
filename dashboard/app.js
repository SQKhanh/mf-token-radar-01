// Token Launch Radar — Static Zero-Network Dashboard (mirrors lib/radar.ts arithmetic).
(function () {
  'use strict';

  var DATA = window.TOKEN_RADAR;
  if (!DATA) return;

  var app = document.getElementById('app');
  var DEFAULT_MODEL = Object.assign({}, DATA.model);
  var state = {
    tab: 'pre-token',
    tier: 'all',
    category: 'all',
    chain: 'all',
    growth: 'all',
    q: '',
    sort: 'implied',
    dir: -1,
    selected: null,
    sandbox: false,
    model: Object.assign({}, DATA.model),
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
    ].forEach(function (spec) {
      var child = document.createElementNS(ns, spec[0]);
      Object.keys(spec[1]).forEach(function (k) { child.setAttribute(k, spec[1][k]); });
      svg.appendChild(child);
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
  function fmtAge(days) {
    if (days === null || days === undefined) return 'n/a';
    if (days >= 365) return (days / 365).toFixed(1) + 'y';
    return Math.round(days) + 'd';
  }
  function fmtShortUsd(n) {
    if (n >= 100) return '$' + Math.round(n);
    if (n >= 10) return '$' + (Number.isInteger(n) ? n : n.toFixed(1));
    return '$' + n.toFixed(2);
  }
  function clamp(v, lo, hi) { return Math.min(hi, Math.max(lo, v)); }
  function round4(v) { return Math.round(v * 1e4) / 1e4; }
  function round2(v) { return Math.round(v * 100) / 100; }

  // Mirrors lib/radar.ts valuation function exactly
  function scoreRow(row, m) {
    var compMap = {};
    DATA.category_comps.forEach(function (c) { compMap[c.category] = c; });
    var cObj = compMap[row.category || 'Other'];
    var catMult = DATA.global_median_ratio;
    if (cObj && cObj.peer_count >= m.min_category_peers && cObj.raw_median !== null) {
      var w = cObj.peer_count / (cObj.peer_count + m.prior_k);
      catMult = round4(w * cObj.raw_median + (1 - w) * DATA.global_median_ratio);
    }
    var gPct = clamp(row.change_7d === null ? 0 : row.change_7d, m.growth_floor, m.growth_cap);
    var gMultRaw = 1 + (gPct / 100) * m.growth_weight;
    var ageEff = row.age_days === null ? m.unknown_age_days : row.age_days;
    var mMultRaw = m.maturity_floor + (Math.min(Math.max(ageEff, 0), m.maturity_days) / m.maturity_days) * m.maturity_range;
    var chCount = row.chains ? row.chains.length : 1;
    var cMultRaw = Math.min(m.chain_bonus_cap, 1 + m.chain_bonus_step * Math.log2(Math.max(1, chCount)));
    var implied = Math.max(1, Math.round(row.tvl_usd * catMult * gMultRaw * mMultRaw * cMultRaw));
    var yield1k = Math.round(((implied * m.airdrop_pool_pct) / Math.max(1, row.tvl_usd)) * 1000 * 10) / 10;
    return { catMult: catMult, growthPct: round4(gPct), growthMult: round4(gMultRaw), maturityMult: round4(mMultRaw), chainMult: round4(cMultRaw), implied: implied, bear: Math.round(implied * 0.65), bull: Math.round(implied * 1.55), yield1k: yield1k };
  }

  var verifiedCount = DATA.rows.filter(function (r) { return scoreRow(r, DEFAULT_MODEL).implied === r.implied_value_usd; }).length;
  var isCustomModel = function () {
    return ['prior_k', 'growth_weight', 'maturity_floor', 'chain_bonus_step', 'airdrop_pool_pct'].some(function (k) {
      return Math.abs(state.model[k] - DEFAULT_MODEL[k]) > 1e-6;
    });
  };

  // Mirrors lib/radar.ts farm playbook builder
  function chainGasProfile(chain) {
    if (chain === 'Ethereum') return { fund: 3, enter: 12, weekly: 6, exit: 10, tier: 'Ethereum L1' };
    if (chain === 'Bitcoin' || chain === 'Bittensor') return { fund: 2, enter: 4, weekly: 2, exit: 4, tier: 'L1 Network' };
    return { fund: 0.25, enter: 0.35, weekly: 0.15, exit: 0.35, tier: 'Low-Fee Chain' };
  }
  function selectChain(chains) {
    if (!chains || chains.length === 0) return { primary: 'primary chain', secondary: null };
    var low = chains.find(function (c) { return c !== 'Ethereum' && c !== 'Bitcoin' && c !== 'Bittensor'; });
    var primary = low || chains[0];
    var secondary = chains.find(function (c) { return c !== primary; }) || null;
    return { primary: primary, secondary: secondary };
  }
  function buildFarmPlan(r) {
    var sel = selectChain(r.chains);
    var gas = chainGasProfile(sel.primary);
    var cap = r.tvl_usd >= 1e9 ? 250 : r.tvl_usd >= 25e7 ? 150 : r.tvl_usd >= 5e7 ? 100 : 50;
    var hold = (r.age_days !== null && r.age_days < 180) || (r.change_7d || 0) >= 20 ? 60 : (r.age_days !== null && r.age_days < 365 ? 45 : 30);
    var weeks = Math.max(4, Math.floor(hold / 7));
    var totalGas = round2(gas.fund + gas.enter + gas.weekly * weeks + gas.exit);
    var cat = (r.category || '').toLowerCase();
    var n = r.name;
    var enter, weekly, risk;
    if (cat.indexOf('risk curator') >= 0) {
      enter = 'Deposit $' + cap + ' USDC into ' + n + "'s flagship curated vault on " + sel.primary + ' and hold the vault receipt shares.';
      weekly = 'Compound accrued rewards or rotate 10% between ' + n + ' curated markets on ' + sel.primary + ' to log organic vault activity.';
      risk = 'Verify vault collateral caps and underlying borrower utilization before adding size; stay on ' + n + "'s official app.";
    } else if (cat.indexOf('lend') >= 0 || cat.indexOf('cdp') >= 0 || cat.indexOf('collateral') >= 0) {
      enter = 'Supply $' + cap + ' USDC as collateral on ' + n + ' (' + sel.primary + ') and borrow 25% against it to mint active debt.';
      weekly = 'Repay and re-borrow a small $10 slice on ' + n + ' (' + sel.primary + ') each week while maintaining a healthy LTV buffer.';
      risk = 'Keep LTV below 40% (health factor > 2.0) to prevent liquidation and check ' + n + "'s official rewards tab.";
    } else if (cat.indexOf('dex') >= 0 || cat.indexOf('liquidity manager') >= 0) {
      enter = 'Provide $' + cap + ' in a correlated pair pool on ' + n + ' (' + sel.primary + ') and stake the LP position if gauges exist.';
      weekly = 'Execute one $25 organic spot swap and harvest or rebalance LP fees on ' + n + ' (' + sel.primary + ').';
      risk = 'Use correlated pairs to limit impermanent loss and verify pool contract addresses on ' + n + "'s official docs.";
    } else if (cat.indexOf('rwa') >= 0) {
      enter = 'Mint or subscribe $' + cap + ' into ' + n + "'s tokenized yield instrument on " + sel.primary + ' and retain the receipt token.';
      weekly = 'Use ' + n + "'s yield token as collateral or compound weekly yield distributions on " + sel.primary + '.';
      risk = 'Confirm redemption queue windows and KYC/jurisdiction eligibility on ' + n + "'s official portal before depositing.";
    } else if (cat.indexOf('basis') >= 0) {
      enter = 'Mint $' + cap + ' of ' + n + "'s delta-neutral yield asset on " + sel.primary + ' and stake it in the native savings module.';
      weekly = 'Track funding-rate yield and perform one partial claim or restake action on ' + n + ' (' + sel.primary + ').';
      risk = 'Monitor reserve backing and negative-funding drawdowns; bookmark ' + n + "'s verified claim URL only.";
    } else if (cat.indexOf('derivative') >= 0 || cat.indexOf('option') >= 0) {
      enter = 'Deposit $' + cap + ' USDC margin into ' + n + ' on ' + sel.primary + ' and open one low-leverage (<=2x) hedged position.';
      weekly = 'Place two maker limit orders and settle realized PnL or funding weekly on ' + n + ' (' + sel.primary + ').';
      risk = 'Cap leverage at 2x with tight stop-loss orders to avoid liquidation and verify ' + n + "'s official interface.";
    } else {
      enter = 'Deposit $' + cap + ' USDC into ' + n + "'s primary vault or yield pool on " + sel.primary + ' and hold the receipt shares.';
      weekly = 'Compound rewards or execute one small deposit/claim cycle each week on ' + n + ' (' + sel.primary + ').';
      risk = 'Monitor smart-contract timelocks and withdrawal queues; verify eligibility only on ' + n + "'s official site.";
    }
    var chainNote = r.chains.length > 1 && sel.primary !== r.chains[0]
      ? 'Selected ' + sel.primary + ' over ' + r.chains[0] + ' among ' + r.chains.length + ' chains to minimize gas.'
      : 'Operates natively on ' + sel.primary + ' (' + gas.tier + ').';
    var multiNote = sel.secondary ? ' Optional: route one $' + Math.round(cap * 0.25) + ' touchpoint on ' + sel.secondary + ' mid-window.' : '';
    return {
      meta: { chain: sel.primary, tier: gas.tier, cap: cap, hold: hold, weeks: weeks, totalGas: totalGas, activeMin: 5 + 15 + weeks * 6 + 15 },
      steps: [
        { text: 'Fund an isolated farming wallet on ' + sel.primary + ' with $' + cap + ' USDC plus $' + Math.max(5, Math.ceil(totalGas * 1.5)) + ' gas buffer. ' + chainNote, cost: '~' + fmtShortUsd(gas.fund) + ' gas', time: '5 min' },
        { text: enter, cost: '$' + cap + ' + ~' + fmtShortUsd(gas.enter) + ' gas', time: '15 min' },
        { text: weekly, cost: '~' + fmtShortUsd(gas.weekly) + '/wk (~' + fmtShortUsd(round2(gas.weekly * weeks)) + ' total)', time: '6 min/wk' },
        { text: 'Hold the active position continuously for ' + hold + ' days across multiple epoch snapshots.' + multiNote, cost: '$' + cap + ' locked', time: hold + ' days' },
        { text: risk + ' Check ' + n + "'s official points/rewards page before withdrawing.", cost: '$0 check fee', time: '10 min' },
        { text: 'Record wallet, snapshot dates, tx hashes, and total gas (~' + fmtShortUsd(totalGas) + '), then unwind cleanly post-snapshot.', cost: '~' + fmtShortUsd(gas.exit) + ' exit gas', time: '5 min' }
      ]
    };
  }

  function readHash() {
    var h = window.location.hash.replace(/^#/, '');
    if (!h) return;
    var p = new URLSearchParams(h);
    if (p.get('tab')) state.tab = p.get('tab');
    if (p.get('tier')) state.tier = p.get('tier');
    if (p.get('category')) state.category = p.get('category');
    if (p.get('chain')) state.chain = p.get('chain');
    if (p.get('growth')) state.growth = p.get('growth');
    if (p.get('q')) state.q = p.get('q');
    if (p.get('p')) state.selected = p.get('p');
    if (p.get('sandbox') === '1') state.sandbox = true;
  }
  function writeHash() {
    var p = new URLSearchParams();
    if (state.tab !== 'pre-token') p.set('tab', state.tab);
    if (state.tier !== 'all') p.set('tier', state.tier);
    if (state.category !== 'all') p.set('category', state.category);
    if (state.chain !== 'all') p.set('chain', state.chain);
    if (state.growth !== 'all') p.set('growth', state.growth);
    if (state.q) p.set('q', state.q);
    if (state.selected) p.set('p', state.selected);
    if (state.sandbox) p.set('sandbox', '1');
    var s = p.toString();
    window.history.replaceState(null, '', s ? '#' + s : window.location.pathname + window.location.search);
  }

  function computedRows() {
    var list = DATA.rows.map(function (r) {
      var s = scoreRow(r, state.model);
      return Object.assign({}, r, { live_implied: s.implied, live_bear: s.bear, live_bull: s.bull, live_cat_mult: s.catMult, live_growth_mult: s.growthMult, live_maturity_mult: s.maturityMult, live_chain_mult: s.chainMult, live_yield1k: s.yield1k });
    });
    list.sort(function (a, b) { return b.live_implied - a.live_implied || (a.slug < b.slug ? -1 : 1); });
    list.forEach(function (r, idx) { r.live_rank = idx + 1; });
    return list;
  }

  function filteredRows(allScored) {
    var q = state.q.trim().toLowerCase();
    return allScored.filter(function (r) {
      if (state.tier !== 'all' && r.tier !== state.tier) return false;
      if (state.category !== 'all' && (r.category || 'Other') !== state.category) return false;
      if (state.chain !== 'all' && (!r.chains || r.chains.indexOf(state.chain) < 0)) return false;
      if (state.growth === 'pos' && (r.change_7d === null || r.change_7d <= 0)) return false;
      if (state.growth === 'hot' && (r.change_7d === null || r.change_7d < 10)) return false;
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
      else if (k === 'mult') { av = a.live_cat_mult; bv = b.live_cat_mult; }
      else if (k === 'yield') { av = a.live_yield1k; bv = b.live_yield1k; }
      else { av = a.live_implied; bv = b.live_implied; }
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
          el('p', { class: 'brand-sub', text: 'Snapshot ' + DATA.as_of + ' · Empirical Bayes comps (' + DATA.model.version + ') · Records no token on DefiLlama — estimate, not a promise' })
        )
      ),
      el('div', { class: 'universe-box' },
        el('div', { class: 'universe-head' },
          el('span', { text: 'Snapshot Universe Partition' }),
          el('span', { class: 'mono', text: c.total + ' protocols (>= $5M TVL)' })
        ),
        el('div', { class: 'part-bar' },
          el('div', { class: 'seg-wl', style: 'width:' + pct(c.watchlist) }),
          el('div', { class: 'seg-er', style: 'width:' + pct(c.early) }),
          el('div', { class: 'seg-lv', style: 'width:' + pct(c.live) }),
          el('div', { class: 'seg-ex', style: 'width:' + pct(c.excluded) })
        ),
        el('div', { class: 'part-legend' },
          el('span', null, el('i', { class: 'dot seg-wl' }), c.watchlist + ' Watchlist'),
          el('span', null, el('i', { class: 'dot seg-er' }), c.early + ' Early (<$50M)'),
          el('span', null, el('i', { class: 'dot seg-lv' }), c.live + ' Live Token'),
          el('span', null, el('i', { class: 'dot seg-ex' }), c.excluded + ' Filtered Out')
        )
      )
    );
  }

  function kpiStrip(allScored) {
    var c = DATA.counts;
    var totalImplied = allScored.reduce(function (s, r) { return s + r.live_implied; }, 0);
    var sortedImp = allScored.map(function (r) { return r.live_implied; }).sort(function (a, b) { return a - b; });
    var medImp = sortedImp[Math.floor(sortedImp.length / 2)] || 0;
    var poolVal = Math.round(totalImplied * state.model.airdrop_pool_pct);
    return el('section', { class: 'kpis' },
      el('div', { class: 'kpi' },
        el('span', { class: 'kpi-label', text: 'Watchlist Floor (>= $50M)' }),
        el('b', { class: 'kpi-val mono', text: c.watchlist + ' / ' + c.watchlist + ' (100%)' }),
        el('span', { class: 'kpi-sub', text: 'Zero wrapped, staked, or CEX leakage' })
      ),
      el('div', { class: 'kpi' },
        el('span', { class: 'kpi-label', text: 'Pre-Token Radar Coverage' }),
        el('b', { class: 'kpi-val mono', text: c.ranked + ' Ranked' }),
        el('span', { class: 'kpi-sub', text: c.watchlist + ' watchlist + ' + c.early + ' clean early (<$50M)' })
      ),
      el('div', { class: 'kpi' },
        el('span', { class: 'kpi-label', text: 'Aggregate Implied Value' }),
        el('b', { class: 'kpi-val mono', text: fmtUsd(totalImplied) }),
        el('span', { class: 'kpi-sub', text: 'Median ' + fmtUsd(medImp) + ' · ' + (state.model.airdrop_pool_pct * 100).toFixed(1) + '% pool ' + fmtUsd(poolVal) })
      ),
      el('div', { class: 'kpi' },
        el('span', { class: 'kpi-label', text: 'Live Peer Calibration' }),
        el('b', { class: 'kpi-val mono', text: c.live_comps_peers + ' Comps · ' + DATA.global_median_ratio.toFixed(2) + 'x' }),
        el('span', { class: 'kpi-sub', text: c.live + ' live tokens set aside · ' + c.excluded + ' audited out' })
      )
    );
  }

  function formulaRibbon() {
    var m = state.model;
    var custom = isCustomModel();
    return el('div', null,
      el('section', { class: 'formula-bar' },
        el('div', { class: 'formula-expr mono', text: 'Implied = TVL × M_cat(k=' + m.prior_k + ', n>=' + m.min_category_peers + ') × (1 + clamp(7d,' + m.growth_floor + ',' + m.growth_cap + ')% × ' + m.growth_weight.toFixed(2) + ') × (' + m.maturity_floor.toFixed(2) + ' + age/' + m.maturity_days + ' × ' + (1 - m.maturity_floor).toFixed(2) + ') × min(1.20, 1 + ' + m.chain_bonus_step.toFixed(2) + '·log₂(chains))' }),
        el('div', { class: 'formula-actions' },
          el('span', { class: 'badge-ok' + (custom ? ' badge-warn' : ''), text: custom ? 'Sandbox custom weights' : 'Verified: ' + verifiedCount + '/' + DATA.rows.length + ' match board.json' }),
          el('button', { type: 'button', class: 'btn' + (state.sandbox ? ' btn-primary' : ''), text: state.sandbox ? 'Hide Sandbox & Comps' : 'Model Sandbox & Comps', onclick: function () { state.sandbox = !state.sandbox; writeHash(); render(); } })
        )
      ),
      state.sandbox ? sandboxDrawer() : null
    );
  }

  function sliderControl(label, key, min, max, step, fmt) {
    var val = state.model[key];
    return el('div', { class: 'slider-item' },
      el('div', null, el('span', { text: label }), el('b', { class: 'mono', text: fmt(val) })),
      el('input', {
        type: 'range', min: String(min), max: String(max), step: String(step), value: String(val),
        oninput: function (e) {
          state.model[key] = parseFloat(e.target.value);
          if (key === 'maturity_floor') state.model.maturity_range = round4(1 - state.model.maturity_floor);
          render();
        }
      })
    );
  }

  function sandboxDrawer() {
    var topComps = DATA.category_comps
      .filter(function (c) { return c.peer_count >= state.model.min_category_peers && c.pre_count > 0; })
      .slice(0, 8);
    return el('section', { class: 'sandbox' },
      el('div', null,
        el('div', { style: 'display:flex;justify-content:space-between;align-items:center;margin-bottom:8px;' },
          el('h3', { style: 'margin:0;', text: 'Live Valuation Sensitivity Sandbox' }),
          el('button', { type: 'button', class: 'btn', text: 'Reset Defaults', onclick: function () { state.model = Object.assign({}, DEFAULT_MODEL); render(); } })
        ),
        el('div', { class: 'sliders' },
          sliderControl('Bayesian Prior Shrinkage (k)', 'prior_k', 1, 15, 1, function (v) { return 'k=' + v; }),
          sliderControl('7d Momentum Weight', 'growth_weight', 0, 1, 0.05, function (v) { return v.toFixed(2) + 'x'; }),
          sliderControl('Maturity Floor (Age=0)', 'maturity_floor', 0.4, 0.9, 0.05, function (v) { return v.toFixed(2) + 'x'; }),
          sliderControl('Multi-Chain Log Step', 'chain_bonus_step', 0, 0.12, 0.01, function (v) { return '+' + (v * 100).toFixed(0) + '%/2x'; }),
          sliderControl('Illustrative Launch Pool', 'airdrop_pool_pct', 0.02, 0.15, 0.005, function (v) { return (v * 100).toFixed(1) + '%'; })
        )
      ),
      el('div', null,
        el('h3', { text: 'Empirical Category Comps (Winsorized MCap/TVL, Global Prior ' + DATA.global_median_ratio.toFixed(2) + 'x)' }),
        el('div', { class: 'comps-grid' }, topComps.map(function (c) {
          var w = c.peer_count / (c.peer_count + state.model.prior_k);
          var mult = w * c.raw_median + (1 - w) * DATA.global_median_ratio;
          return el('div', { class: 'comp-chip' },
            el('span', { text: c.category + ' (n=' + c.peer_count + ')' }),
            el('b', { class: 'mono', text: mult.toFixed(3) + 'x' })
          );
        }))
      )
    );
  }

  function toolbar(allScored, filtered) {
    var cats = Array.from(new Set(DATA.rows.map(function (r) { return r.category || 'Other'; }))).sort();
    var chainCounts = {};
    DATA.rows.forEach(function (r) { (r.chains || []).forEach(function (ch) { chainCounts[ch] = (chainCounts[ch] || 0) + 1; }); });
    var chains = Object.keys(chainCounts).sort(function (a, b) { return chainCounts[b] - chainCounts[a] || (a < b ? -1 : 1); });

    var search = el('input', { type: 'search', placeholder: 'Search protocol, slug, chain...', value: state.q, 'aria-label': 'Search protocols' });
    search.addEventListener('input', function () { state.q = search.value; writeHash(); render(); });

    var catSel = el('select', { 'aria-label': 'Filter by category', onchange: function (e) { state.category = e.target.value; writeHash(); render(); } },
      el('option', { value: 'all', text: 'All categories (' + cats.length + ')' }),
      cats.map(function (c) { return el('option', { value: c, text: c, selected: c === state.category ? 'selected' : null }); })
    );
    var chainSel = el('select', { 'aria-label': 'Filter by chain', onchange: function (e) { state.chain = e.target.value; writeHash(); render(); } },
      el('option', { value: 'all', text: 'All chains (' + chains.length + ')' }),
      chains.map(function (ch) { return el('option', { value: ch, text: ch + ' (' + chainCounts[ch] + ')', selected: ch === state.chain ? 'selected' : null }); })
    );

    var tierBtn = function (id, lbl) {
      return el('button', { type: 'button', 'aria-pressed': state.tier === id ? 'true' : 'false', text: lbl, onclick: function () { state.tier = id; writeHash(); render(); } });
    };
    var growBtn = function (id, lbl) {
      return el('button', { type: 'button', 'aria-pressed': state.growth === id ? 'true' : 'false', text: lbl, onclick: function () { state.growth = id; writeHash(); render(); } });
    };
    var tabBtn = function (id, lbl) {
      return el('button', { type: 'button', 'aria-pressed': state.tab === id ? 'true' : 'false', text: lbl, onclick: function () { state.tab = id; writeHash(); render(); } });
    };

    var hasFilter = state.tier !== 'all' || state.category !== 'all' || state.chain !== 'all' || state.growth !== 'all' || state.q.trim() !== '';
    var sliceTvl = filtered.reduce(function (s, r) { return s + r.tvl_usd; }, 0);
    var sliceImp = filtered.reduce(function (s, r) { return s + r.live_implied; }, 0);

    return el('div', null,
      el('div', { class: 'toolbar' },
        el('div', { class: 'view-tabs' },
          tabBtn('pre-token', 'Pre-Token Radar (' + DATA.counts.ranked + ')'),
          tabBtn('live', 'Live Token Comps (' + DATA.counts.live + ')'),
          tabBtn('excluded', 'Filtered Out Audit (' + DATA.counts.excluded + ')')
        ),
        state.tab === 'pre-token' ? el('div', { class: 'filters' },
          search,
          el('div', { class: 'pill-group' }, tierBtn('all', 'All'), tierBtn('watchlist', 'Watchlist'), tierBtn('early', 'Early <$50M')),
          catSel,
          chainSel,
          el('div', { class: 'pill-group' }, growBtn('all', 'All 7d'), growBtn('pos', '>0%'), growBtn('hot', '>=10%'))
        ) : null
      ),
      state.tab === 'pre-token' && hasFilter ? el('div', { class: 'slice-bar' },
        el('span', { class: 'mono', text: 'Filtered slice: ' + filtered.length + ' of ' + allScored.length + ' protocols · Combined TVL ' + fmtUsd(sliceTvl) + ' · Implied Value ' + fmtUsd(sliceImp) + (sliceTvl > 0 ? ' · Effective ' + (sliceImp / sliceTvl).toFixed(3) + 'x' : '') }),
        el('button', { type: 'button', class: 'btn', text: 'Clear filters', onclick: function () { state.tier = 'all'; state.category = 'all'; state.chain = 'all'; state.growth = 'all'; state.q = ''; writeHash(); render(); } })
      ) : null
    );
  }

  function sortTh(key, label) {
    return el('th', null,
      el('button', { type: 'button', onclick: function () { if (state.sort === key) state.dir = -state.dir; else { state.sort = key; state.dir = key === 'name' ? 1 : -1; } render(); } },
        label,
        state.sort === key ? el('span', { class: 'mono', text: state.dir < 0 ? '▼' : '▲' }) : null
      )
    );
  }

  function preTokenTable(filtered) {
    var list = sortList(filtered);
    if (list.length === 0) {
      return el('div', { class: 'panel' }, el('div', { class: 'empty-box' },
        el('h3', { text: 'No protocols match these filters' }),
        el('p', { text: 'Reset the filters to inspect all 178 ranked pre-token protocols.' }),
        el('button', { type: 'button', class: 'btn btn-primary', text: 'Reset filters', onclick: function () { state.tier = 'all'; state.category = 'all'; state.chain = 'all'; state.growth = 'all'; state.q = ''; writeHash(); render(); } })
      ));
    }
    var maxImp = Math.max.apply(null, list.map(function (r) { return r.live_implied; })) || 1;
    var tbody = el('tbody');
    list.forEach(function (r) {
      var chText = r.chains && r.chains.length ? r.chains.slice(0, 2).join(', ') + (r.chains.length > 2 ? ' +' + (r.chains.length - 2) : '') : 'unlisted';
      var gCls = r.change_7d === null ? '' : r.change_7d >= 0 ? 'pos' : 'neg';
      tbody.appendChild(el('tr', {
        class: 'clickable' + (state.selected === r.slug ? ' selected' : ''),
        tabindex: '0',
        onclick: function () { openModal(r.slug); },
        onkeydown: function (e) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); openModal(r.slug); } }
      },
        el('td', { class: 'mono', text: String(r.live_rank) }),
        el('td', null, el('div', { class: 'proto-cell' },
          el('div', { class: 'proto-top' },
            el('b', { text: r.name }),
            el('span', { class: 'tier-tag ' + (r.tier === 'watchlist' ? 'tier-wl' : 'tier-er'), text: r.tier === 'watchlist' ? 'Watchlist' : 'Early' })
          ),
          el('span', { class: 'proto-sub', text: (r.category || 'Other') + ' · ' + chText })
        )),
        el('td', { class: 'mono', text: fmtUsd(r.tvl_usd) }),
        el('td', { class: 'mono ' + gCls, text: fmtPct(r.change_7d) }),
        el('td', { class: 'mono', text: fmtAge(r.age_days) }),
        el('td', { class: 'mono', text: r.live_cat_mult.toFixed(2) + 'x' }),
        el('td', null,
          el('div', { class: 'implied-wrap' },
            el('div', { class: 'bar-track' }, el('div', { class: 'bar-fill', style: 'width:' + Math.max(4, Math.round((r.live_implied / maxImp) * 100)) + '%' })),
            el('div', null,
              el('b', { class: 'mono', text: fmtUsd(r.live_implied) }),
              el('span', { class: 'range-sub mono', text: fmtUsd(r.live_bear) + '–' + fmtUsd(r.live_bull) })
            )
          )
        ),
        el('td', null,
          el('b', { class: 'mono pos', text: '$' + r.live_yield1k.toFixed(0) }),
          el('span', { class: 'range-sub', text: r.farm_chain + ' (~$' + r.farm_gas_usd.toFixed(1) + ' gas)' })
        )
      ));
    });
    return el('div', { class: 'panel' },
      el('div', { class: 'table-wrap' },
        el('table', null,
          el('thead', null, el('tr', null,
            sortTh('implied', '#'),
            sortTh('name', 'Protocol'),
            sortTh('tvl', 'TVL'),
            sortTh('growth', '7d Δ'),
            sortTh('age', 'Age'),
            sortTh('mult', 'Cat Mult'),
            sortTh('implied', 'Implied Value (Bear–Bull)'),
            sortTh('yield', 'Est. / $1K TVL')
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
          el('div', { class: 'proto-top' }, el('b', { text: r.name }), r.symbol ? el('span', { class: 'tier-tag tier-live mono', text: r.symbol }) : null),
          el('span', { class: 'proto-sub', text: (r.category || 'Other') + ' · ' + (r.chains.slice(0, 2).join(', ') || 'unlisted') })
        )),
        el('td', { class: 'mono', text: fmtUsd(r.tvl_usd) }),
        el('td', { class: 'mono ' + (r.change_7d !== null && r.change_7d >= 0 ? 'pos' : 'neg'), text: fmtPct(r.change_7d) }),
        el('td', { class: 'mono', text: fmtUsd(r.mcap_usd) }),
        el('td', { class: 'mono', text: r.ratio !== null ? r.ratio.toFixed(3) + 'x' : 'n/a' }),
        el('td', null, el('span', { class: 'chain-pill', text: r.in_comps ? 'Calibrating comps' : 'Excluded from comps' }))
      ));
    });
    return el('div', { class: 'panel' },
      el('div', { class: 'table-wrap' },
        el('table', null,
          el('thead', null, el('tr', null,
            el('th', { text: '#' }), el('th', { text: 'Live Protocol (Top 120 of ' + DATA.counts.live + ')' }),
            el('th', { text: 'TVL' }), el('th', { text: '7d Δ' }), el('th', { text: 'Market Cap' }), el('th', { text: 'MCap / TVL' }), el('th', { text: 'Comps Role' })
          )),
          tbody
        )
      )
    );
  }

  function excludedTable() {
    var tbody = el('tbody');
    DATA.excluded.forEach(function (r, idx) {
      tbody.appendChild(el('tr', null,
        el('td', { class: 'mono', text: String(idx + 1) }),
        el('td', null, el('div', { class: 'proto-cell' },
          el('b', { text: r.name }),
          el('span', { class: 'proto-sub', text: (r.category || 'Other') + ' · ' + (r.chains.slice(0, 2).join(', ') || 'unlisted') })
        )),
        el('td', { class: 'mono', text: fmtUsd(r.tvl_usd) }),
        el('td', null, el('span', { class: 'chain-pill', text: r.reason }))
      ));
    });
    return el('div', { class: 'panel' },
      el('div', { class: 'table-wrap' },
        el('table', null,
          el('thead', null, el('tr', null, el('th', { text: '#' }), el('th', { text: 'Excluded Record (' + DATA.counts.excluded + ')' }), el('th', { text: 'TVL' }), el('th', { text: 'Deterministic Exclusion Reason' }))),
          tbody
        )
      )
    );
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

    var plan = buildFarmPlan(r);
    var comp = DATA.category_comps.find(function (c) { return c.category === (r.category || 'Other'); });
    var peers = [];
    if (comp && comp.peers) comp.peers.forEach(function (pr) { peers.push(pr); });
    if (!comp || comp.peer_count < state.model.min_category_peers) {
      DATA.global_peers.forEach(function (gp) {
        if (peers.length < 4 && !peers.some(function (x) { return x.slug === gp.slug; })) peers.push(gp);
      });
    }
    var peerLabel = comp && comp.peer_count >= state.model.min_category_peers
      ? (r.category + ' Peers (' + comp.peer_count + ' live comps)')
      : 'Category & Global Snapshot Peers (thin prior)';

    modal.appendChild(el('div', { class: 'modal-head' },
      el('div', null,
        el('div', { class: 'modal-title' },
          el('span', { class: 'tier-tag ' + (r.tier === 'watchlist' ? 'tier-wl' : 'tier-er') + ' mono', text: 'Rank #' + r.live_rank + ' / ' + DATA.counts.ranked }),
          el('span', { class: 'tier-tag ' + (r.tier === 'watchlist' ? 'tier-wl' : 'tier-er'), text: r.tier === 'watchlist' ? 'Watchlist >=$50M' : 'Early Radar' }),
          el('h2', { id: 'modal-proto-name', text: r.name })
        ),
        el('p', { class: 'modal-meta', text: (r.category || 'Other') + ' · Optimal chain: ' + plan.meta.chain + ' · All chains: ' + (r.chains.join(', ') || 'unlisted') })
      ),
      el('button', { type: 'button', class: 'btn', text: 'Close (Esc)', onclick: function () { modal.close(); } })
    ));

    modal.appendChild(el('div', { class: 'modal-grid' },
      el('div', { class: 'modal-left' },
        el('div', { class: 'val-hero' },
          el('div', { class: 'val-hero-top' },
            el('div', null,
              el('span', { class: 'kpi-label', text: 'Implied Launch Market Cap' }),
              el('div', { class: 'val-hero-num mono', text: fmtUsd(r.live_implied) })
            ),
            el('span', { class: 'badge-ok mono', text: r.live_implied === r.implied_value_usd ? 'Matches board.json' : 'Custom sandbox' })
          ),
          el('div', { class: 'band-track' }, el('div', { class: 'band-fill' })),
          el('div', { class: 'band-row mono' },
            el('span', { text: 'Bear (0.65x): ' + fmtUsd(r.live_bear) }),
            el('span', { text: 'Base: ' + fmtUsd(r.live_implied) }),
            el('span', { text: 'Bull (1.55x): ' + fmtUsd(r.live_bull) })
          )
        ),
        el('div', null,
          el('div', { class: 'sec-title', text: 'Valuation Model Audit (' + state.model.version + ')' }),
          el('table', { class: 'audit-table' }, el('tbody', null,
            el('tr', null, el('td', { text: 'Snapshot TVL' }), el('td', { class: 'mono', text: fmtUsd(r.tvl_usd) })),
            el('tr', null, el('td', { text: 'Empirical Bayes Cat Mult (' + r.cat_peer_count + (r.cat_peer_count === 1 ? ' peer)' : ' peers)') }), el('td', { class: 'mono', text: r.live_cat_mult.toFixed(4) + 'x' })),
            el('tr', null, el('td', { text: '7d Growth (' + fmtPct(r.change_7d) + ')' }), el('td', { class: 'mono', text: r.live_growth_mult.toFixed(4) + 'x' })),
            el('tr', null, el('td', { text: 'Maturity (' + fmtAge(r.age_days) + ' untokenized)' }), el('td', { class: 'mono', text: r.live_maturity_mult.toFixed(4) + 'x' })),
            el('tr', null, el('td', { text: 'Chain Footprint (' + r.chains.length + ' chains)' }), el('td', { class: 'mono', text: r.live_chain_mult.toFixed(4) + 'x' })),
            el('tr', null, el('td', { text: 'Est. ' + (state.model.airdrop_pool_pct * 100).toFixed(1) + '% Launch Pool / $1K TVL' }), el('td', { class: 'mono pos', text: '$' + r.live_yield1k.toFixed(1) + ' / $1K' }))
          ))
        ),
        el('div', null,
          el('div', { class: 'sec-title', text: peerLabel }),
          el('table', { class: 'peer-table' },
            el('thead', null, el('tr', null, el('th', { text: 'Peer' }), el('th', { text: 'TVL' }), el('th', { text: 'MCap' }), el('th', { text: 'MCap/TVL' }))),
            el('tbody', null, peers.map(function (pr) {
              return el('tr', null,
                el('td', { text: pr.name + (pr.symbol ? ' (' + pr.symbol + ')' : '') }),
                el('td', { class: 'mono', text: fmtUsd(pr.tvl_usd) }),
                el('td', { class: 'mono', text: fmtUsd(pr.mcap_usd) }),
                el('td', { class: 'mono', text: pr.ratio.toFixed(2) + 'x' })
              );
            }))
          )
        )
      ),
      el('div', { class: 'modal-right' },
        el('div', { class: 'sec-title', text: 'Concrete 6-Step Farm Playbook' }),
        el('div', { class: 'farm-summary' },
          el('div', { class: 'farm-stat' }, el('span', { text: 'Target Capital' }), el('b', { class: 'mono', text: '$' + plan.meta.cap + ' USDC' })),
          el('div', { class: 'farm-stat' }, el('span', { text: 'Est. Total Gas' }), el('b', { class: 'mono', text: '~' + fmtShortUsd(plan.meta.totalGas) + ' (' + plan.meta.chain + ')' })),
          el('div', { class: 'farm-stat' }, el('span', { text: 'Horizon & Effort' }), el('b', { class: 'mono', text: plan.meta.hold + 'd · ~' + plan.meta.activeMin + 'm' }))
        ),
        el('ol', { class: 'step-list' }, plan.steps.map(function (st, idx) {
          return el('li', { class: 'step-card' },
            el('span', { class: 'step-num mono', text: String(idx + 1) }),
            el('div', null,
              el('div', { class: 'step-action', text: st.text }),
              el('div', { class: 'step-badges' },
                el('span', { class: 'step-badge cost', text: 'Cost: ' + st.cost }),
                el('span', { class: 'step-badge time', text: 'Time: ' + st.time })
              )
            )
          );
        }))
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
      kpiStrip(allScored),
      formulaRibbon(),
      toolbar(allScored, filtered),
      state.tab === 'pre-token' ? preTokenTable(filtered) : state.tab === 'live' ? liveTable() : excludedTable(),
      el('footer', { class: 'foot' },
        el('span', { text: 'Source: ' + DATA.source }),
        el('span', { text: 'All valuations and farm yields are illustrative estimates from frozen snapshot figures, never financial advice.' })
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
