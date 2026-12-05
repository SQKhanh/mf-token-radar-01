(function () {
  'use strict';

  const D = window.RADAR_DATA;
  const M = window.RadarModel;
  if (!D || !M) return;

  const state = {
    tier: 'all',
    verdict: 'all',
    sector: 'all',
    chain: 'all',
    lowGas: false,
    search: '',
    capitalUsd: 10000,
    sandbox: false,
    tvlBeta: D.modelParams.beta[1],
    momBeta: D.modelParams.beta[2],
    matBeta: D.modelParams.beta[3],
    sortKey: 'implied_value_usd',
    sortDir: 'desc',
    page: 1,
    selectedSlug: null
  };

  function parseHash() {
    const h = window.location.hash ? window.location.hash.slice(1) : '';
    if (!h) return;
    const params = new URLSearchParams(h);
    if (params.get('p')) state.selectedSlug = params.get('p');
    if (params.get('tier')) state.tier = params.get('tier');
    if (params.get('verdict')) state.verdict = params.get('verdict');
    if (params.get('lowgas') === '1') state.lowGas = true;
    if (params.get('sandbox') === '1') state.sandbox = true;
    if (params.get('sort')) state.sortKey = params.get('sort');
    if (params.get('cap')) {
      const c = Number(params.get('cap'));
      if ([2500, 10000, 50000].includes(c)) state.capitalUsd = c;
    }
  }

  function fmtUsd(n) {
    const abs = Math.abs(n);
    const sign = n < 0 ? '-' : '';
    if (abs >= 1e9) return sign + '$' + (abs / 1e9).toFixed(2) + 'B';
    if (abs >= 1e6) return sign + '$' + (abs / 1e6).toFixed(1) + 'M';
    if (abs >= 1e3) return sign + '$' + (abs / 1e3).toFixed(1) + 'K';
    return sign + '$' + Math.round(abs);
  }

  function fmtSignedUsd(n) {
    return (n >= 0 ? '+$' : '-$') + Math.abs(Math.round(n)).toLocaleString('en-US');
  }

  function esc(s) {
    return String(s == null ? '' : s)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function computeDynamicRows() {
    const tvlScale = state.tvlBeta / D.modelParams.beta[1];
    const momDelta = state.momBeta - D.modelParams.beta[2];
    const matDelta = state.matBeta - D.modelParams.beta[3];
    const isDefaultModel =
      Math.abs(state.tvlBeta - D.modelParams.beta[1]) < 1e-4 &&
      Math.abs(momDelta) < 1e-4 &&
      Math.abs(matDelta) < 1e-4;
    const isDefaultCap = state.capitalUsd === 10000;

    return D.rows.map(function (r) {
      let implied = r.implied_value_usd;
      let p25 = r.p25_usd;
      let p75 = r.p75_usd;
      let pillars = r.pillars;

      if (!isDefaultModel) {
        const logTvlTerm = Math.log10(pillars.tvlMult) * tvlScale;
        const fMom = Math.tanh(Math.max(-60, Math.min(120, pillars.c7)) / 30);
        const fMat = Math.log10(1 + pillars.ageDays / 120) - Math.log10(1 + 180 / 120);
        const lgMom = state.momBeta * fMom;
        const lgMat = state.matBeta * fMat;
        const lgSec = Math.log10(pillars.sectorMult);
        const lgTotal = D.modelParams.beta[0] + logTvlTerm + lgSec + lgMom + lgMat;
        implied = Math.max(100000, Math.round(Math.pow(10, lgTotal)));
        p25 = Math.max(50000, Math.round(Math.pow(10, lgTotal + D.modelParams.q25)));
        p75 = Math.round(Math.pow(10, lgTotal + D.modelParams.q75));
        pillars = Object.assign({}, pillars, {
          tvlMult: Math.pow(10, logTvlTerm),
          growthMult: Math.pow(10, lgMom),
          maturityMult: Math.pow(10, lgMat)
        });
      }

      const rowProxy = Object.assign({}, r, { implied_value_usd: implied, p25_usd: p25, p75_usd: p75, pillars: pillars });
      const farm = (isDefaultModel && isDefaultCap) ? r.farm : M.computeFarmMetrics(rowProxy, state.capitalUsd);
      const steps = (isDefaultModel && isDefaultCap) ? r.farm_steps : M.buildCategorySteps(rowProxy, farm);
      return Object.assign({}, rowProxy, { farm: farm, farm_steps: steps });
    });
  }

  function sortRows(rows) {
    const key = state.sortKey;
    const mul = state.sortDir === 'asc' ? 1 : -1;
    return rows.slice().sort(function (a, b) {
      let va, vb;
      if (key === 'tvl_usd') { va = a.tvl_usd; vb = b.tvl_usd; }
      else if (key === 'change_7d') { va = a.change_7d == null ? -999 : a.change_7d; vb = b.change_7d == null ? -999 : b.change_7d; }
      else if (key === 'ageDays') { va = a.pillars.ageDays; vb = b.pillars.ageDays; }
      else if (key === 'tge_odds') { va = a.tge_odds; vb = b.tge_odds; }
      else if (key === 'alphaPerHr') { va = a.farm.alphaPerHr; vb = b.farm.alphaPerHr; }
      else if (key === 'name') { return mul * a.name.localeCompare(b.name); }
      else { va = a.implied_value_usd; vb = b.implied_value_usd; }
      if (va !== vb) return mul * (va - vb);
      return a.rank - b.rank;
    });
  }

  function filterRows(rows) {
    const q = state.search.trim().toLowerCase();
    return rows.filter(function (r) {
      if (state.tier !== 'all' && r.tier !== state.tier) return false;
      if (state.verdict !== 'all' && r.farm.verdict !== state.verdict) return false;
      if (state.sector !== 'all' && r.sector !== state.sector) return false;
      if (state.chain !== 'all' && !(r.chains || []).includes(state.chain)) return false;
      if (state.lowGas && !r.farm.lowGas) return false;
      if (q && !(r.name.toLowerCase().includes(q) || r.category.toLowerCase().includes(q) || r.slug.includes(q))) return false;
      return true;
    });
  }

  function tierBadge(tier) {
    if (tier === 'watchlist') return '<span class="badge b-watch">Watchlist</span>';
    if (tier === 'expanded') return '<span class="badge b-exp">Expanded &ge;$50M</span>';
    return '<span class="badge b-early">Early</span>';
  }

  function verdictBadge(v) {
    if (v === 'Strong Farm') return '<span class="badge b-strong">Strong Farm</span>';
    if (v === 'Selective') return '<span class="badge b-sel">Selective</span>';
    return '<span class="badge b-skip">Skip</span>';
  }

  function ageLabel(r) {
    const d = r.pillars.ageDays;
    const txt = d >= 365 ? (d / 365).toFixed(1) + 'y' : Math.round(d / 30.4) + 'm';
    return r.pillars.ageKnown ? txt : '~' + txt;
  }

  function renderModal(allRows) {
    const r = allRows.find(function (x) { return x.slug === state.selectedSlug; });
    if (!r) return '';
    const p = r.pillars;
    const f = r.farm;
    const totBar = Math.max(1, f.pointsEv + f.yieldEv + f.totalCost);
    const wPts = Math.round((f.pointsEv / totBar) * 100);
    const wYld = Math.round((f.yieldEv / totBar) * 100);
    const wCost = Math.max(3, 100 - wPts - wYld);

    const peerRows = r.nearest_peers.map(function (pr) {
      return `<tr>
        <td><b>${esc(pr.symbol)}</b> <span style="color:var(--muted)">${esc(pr.name)}</span></td>
        <td>${esc(pr.category)}</td>
        <td class="r num">${fmtUsd(pr.tvl_usd)}</td>
        <td class="r num">${fmtUsd(pr.mcap_usd)}</td>
        <td class="r num"><b>${pr.ratio.toFixed(2)}x</b></td>
      </tr>`;
    }).join('');

    const stepItems = r.farm_steps.map(function (s) {
      const idx = s.indexOf(':');
      if (idx > 0 && idx < 42) {
        return `<li><strong>${esc(s.slice(0, idx + 1))}</strong>${esc(s.slice(idx + 1))}</li>`;
      }
      return `<li>${esc(s)}</li>`;
    }).join('');

    return `<div class="modal-backdrop" id="modal-bg"><div class="modal" role="dialog" aria-modal="true">
      <div class="m-head"><div>
        <h2 class="m-title">#${r.rank} ${esc(r.name)} ${tierBadge(r.tier)} ${verdictBadge(f.verdict)}</h2>
        <div class="m-meta"><span>Sector: <b>${esc(r.sector)}</b> (${esc(r.category)})</span><span>&middot; Chains: <b>${esc((r.chains || []).slice(0, 4).join(', '))}</b></span><span>&middot; TVL: <b class="num">${fmtUsd(r.tvl_usd)}</b></span><span>&middot; 7d: <b class="num ${p.c7 >= 0 ? 'pos' : 'neg'}">${p.c7 >= 0 ? '+' : ''}${p.c7.toFixed(1)}%</b></span><span>&middot; Age: <b class="num">${ageLabel(r)}</b></span><span>&middot; TGE Odds: <b class="num">${Math.round(r.tge_odds * 100)}%</b></span></div>
      </div><button class="btn-close" id="btn-close-modal">Close &times;</button></div>
      <div class="m-grid"><div>
        <div class="card"><h3>4-Pillar Sector-Shrunk Empirical Bayes Valuation</h3>
          <div class="pillar-grid">
            <div class="pillar-box"><div class="lbl">1. $100M Anchor</div><div class="val">${fmtUsd(p.anchorUsd)}</div></div>
            <div class="pillar-box"><div class="lbl">2. TVL Power-Law</div><div class="val">${p.tvlMult.toFixed(2)}x</div></div>
            <div class="pillar-box"><div class="lbl">3. Sector/Cat EB</div><div class="val">${p.sectorMult.toFixed(2)}x</div></div>
            <div class="pillar-box"><div class="lbl">4a. 7d Growth</div><div class="val ${p.growthMult >= 1 ? 'pos' : 'neg'}">${p.growthMult.toFixed(3)}x</div></div>
            <div class="pillar-box"><div class="lbl">4b. Maturity</div><div class="val">${p.maturityMult.toFixed(3)}x</div></div>
          </div>
          <div class="pillar-eq">Launch Val = ${fmtUsd(p.anchorUsd)} &times; ${p.tvlMult.toFixed(2)} &times; ${p.sectorMult.toFixed(2)} &times; ${p.growthMult.toFixed(3)} &times; ${p.maturityMult.toFixed(3)} = <strong>${fmtUsd(r.implied_value_usd)}</strong> (P25–P75: ${fmtUsd(r.p25_usd)}–${fmtUsd(r.p75_usd)})</div>
        </div>
        <div class="card"><h3>Sector-Matched Live Peers (${esc(r.sector)})</h3>
          <table class="peer-tbl"><thead><tr><th>Token / Protocol</th><th>Category</th><th class="r">TVL</th><th class="r">MCap</th><th class="r">MCap/TVL</th></tr></thead><tbody>${peerRows}</tbody></table>
        </div>
      </div><div>
        <div class="card"><h3>Costed Farm Waterfall (${fmtUsd(f.capitalUsd)} on ${esc(f.recChain)})</h3>
          <div class="wf-bar"><div class="wf-pts" style="width:${wPts}%"></div><div class="wf-yld" style="width:${wYld}%"></div><div class="wf-cost" style="width:${wCost}%"></div></div>
          <div class="wf-stats">
            <div class="wf-cell"><div class="lbl">Points EV</div><div class="val pos">+$${f.pointsEv.toFixed(0)}</div></div>
            <div class="wf-cell"><div class="lbl">Yield (${f.lockDays}d)</div><div class="val" style="color:var(--cyan)">+$${f.yieldEv.toFixed(0)}</div></div>
            <div class="wf-cell"><div class="lbl">Gas+Slip</div><div class="val neg">-$${f.totalCost.toFixed(1)}</div></div>
            <div class="wf-cell"><div class="lbl">Net EV / Alpha</div><div class="val ${f.netEv >= 0 ? 'pos' : 'neg'}">${fmtSignedUsd(f.netEv)} (${Math.round(f.alphaPerHr)}/h)</div></div>
          </div>
        </div>
        <div class="card"><h3>${r.farm_steps.length}-Step ${esc(r.sector)} Playbook (${f.activeMin}m active &middot; ${f.lockDays}d)</h3><ul class="step-list">${stepItems}</ul></div>
      </div></div>
    </div></div>`;
  }

  function render() {
    const dynamicAll = computeDynamicRows();
    const filtered = sortRows(filterRows(dynamicAll));
    const pageSize = state.sandbox ? 8 : 11;
    const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize));
    if (state.page > totalPages) state.page = totalPages;
    const startIdx = (state.page - 1) * pageSize;
    const visible = filtered.slice(startIdx, startIdx + pageSize);

    const sectors = Array.from(new Set(D.rows.map(function (r) { return r.sector; }))).sort();
    const chains = ['Ethereum', 'Base', 'Arbitrum', 'Solana', 'Monad', 'Ink', 'Stellar', 'Flare', 'Sui', 'Avalanche', 'Polygon', 'Plume Mainnet'];
    const strongCount = dynamicAll.filter(function (r) { return r.farm.verdict === 'Strong Farm'; }).length;

    const arrow = state.sortDir === 'asc' ? ' &#9650;' : ' &#9660;';
    const thCls = function (k, right) {
      return (right ? 'r ' : '') + (state.sortKey === k ? 'sort-active' : '');
    };
    const thArrow = function (k) { return state.sortKey === k ? arrow : ''; };

    const rowsHtml = visible.map(function (r) {
      const c7 = r.change_7d == null ? 0 : r.change_7d;
      const c7Cls = c7 > 0.05 ? 'pos' : c7 < -0.05 ? 'neg' : '';
      const f = r.farm;
      const ch = r.chains || [];
      const chainList = ch.slice(0, 2).join(', ') + (ch.length > 2 ? ' +' + (ch.length - 2) : '');
      return `<tr data-slug="${esc(r.slug)}"><td class="num col-rank">#${r.rank}</td><td class="col-proto"><div class="p-main">${esc(r.name)} ${tierBadge(r.tier)}</div><div class="p-sub">${esc(r.category)} &middot; ${esc(chainList)} &middot; Rail: ${esc(f.recChain)}</div></td><td class="r num col-tvl">${fmtUsd(r.tvl_usd)}</td><td class="r num col-7d ${c7Cls}">${c7 >= 0 ? '+' : ''}${c7.toFixed(1)}%</td><td class="r num col-age">${ageLabel(r)}</td><td class="r col-val"><div class="val-main num">${fmtUsd(r.implied_value_usd)}</div><div class="val-band num">P25–P75: ${fmtUsd(r.p25_usd)}–${fmtUsd(r.p75_usd)}</div></td><td class="r col-odds"><div class="num">${Math.round(r.tge_odds * 100)}%</div><div class="odds-bar"><div class="odds-fill" style="width:${Math.round(r.tge_odds * 100)}%"></div></div></td><td class="r col-farm"><div class="farm-top">${verdictBadge(f.verdict)} <span class="num"><b>${fmtSignedUsd(f.netEv)}</b> (${f.alphaPerHr >= 0 ? '+' : ''}$${Math.round(f.alphaPerHr)}/h)</span></div><div class="farm-sub num">${f.lockDays}d &middot; ${f.activeMin}m &middot; Cost $${f.totalCost.toFixed(1)} &middot; +${f.roiPct.toFixed(1)}%</div></td></tr>`;
    }).join('');

    const sandboxHtml = state.sandbox ? `<div class="sandbox-panel"><div class="sb-sliders"><div class="sb-item"><label><span>TVL Scale &beta;</span><strong>${state.tvlBeta.toFixed(2)}</strong></label><input type="range" id="sl-tvl" min="0.35" max="0.85" step="0.01" value="${state.tvlBeta.toFixed(2)}" /></div><div class="sb-item"><label><span>7d Growth Tilt</span><strong>${state.momBeta.toFixed(3)}</strong></label><input type="range" id="sl-mom" min="0.00" max="0.20" step="0.005" value="${state.momBeta.toFixed(3)}" /></div><div class="sb-item"><label><span>Maturity Tilt</span><strong>${state.matBeta.toFixed(3)}</strong></label><input type="range" id="sl-mat" min="0.00" max="0.20" step="0.005" value="${state.matBeta.toFixed(3)}" /></div><div class="sb-item"><label><span>Farm Capital</span><strong>${fmtUsd(state.capitalUsd)}</strong></label><input type="range" id="sl-cap" min="0" max="2" step="1" value="${state.capitalUsd === 2500 ? 0 : state.capitalUsd === 10000 ? 1 : 2}" /></div></div><div class="sb-card"><div class="sb-card-head"><span class="sb-formula">log10(Val) = a0 + &beta;1*logTVL + EB(Sector,Cat) + &beta;2*tanh(7d) + &beta;3*logAge</span><button class="btn-reset" id="btn-reset-sb">Reset</button></div><div class="sb-metrics"><span>Blind LOO (all ${D.cv.nAllPeers}): <b>${D.cv.looMedFactor}x</b> vs ${D.cv.baseLooMedFactor}x starter</span><span>Walk-Forward (${D.cv.wfTestCount}): <b>${D.cv.wfMedFactor}x</b> vs ${D.cv.baseWfMedFactor}x</span><span>9-Seed Placebo: <b>${D.cv.placeboWins}/9 wins</b></span><span>TGE OOF AUC: <b>${D.tgeStats.auc}</b></span></div></div></div>` : '';

    document.getElementById('app').innerHTML = `<header class="topbar"><div class="brand-row"><h1 class="brand-title">Token Radar</h1><span class="brand-sub">4-Pillar Sector-Shrunk Empirical Bayes Valuation &amp; Costed Farm Planner &middot; Snapshot ${esc(D.as_of)}</span></div><div class="kpi-pills"><div class="kpi-pill">Watchlist <strong>${D.counts.watchlist}/40</strong></div><div class="kpi-pill">Pre-Token <strong>${D.counts.boardTotal}</strong></div><div class="kpi-pill">Strong Farm (${fmtUsd(state.capitalUsd)}) <strong>${strongCount}</strong></div></div></header><div class="integrity-strip"><div class="int-group"><span class="int-tag">BLIND HELD-OUT VERIFIED</span><span class="int-item"><span>Universe:</span> <b>${D.counts.total}</b> (${D.counts.boardTotal} ranked, ${D.counts.liveRaw} live, ${D.counts.excluded} infra/wrappers)</span><span class="int-item"><span>LOO-CV (all ${D.cv.nAllPeers}):</span> <b>${D.cv.looMedFactor}x med err</b> (log MAE ${D.cv.looLogMae} vs ${D.cv.baseLooLogMae} starter)</span><span class="int-item"><span>Walk-Forward:</span> <b>${D.cv.wfMedFactor}x</b> vs ${D.cv.baseWfMedFactor}x</span></div><div class="int-group"><span class="int-item"><span>Placebo:</span> <b>${D.cv.placeboWins}/9 seeds beaten</b></span><span class="int-item"><span>TGE Readiness:</span> <b>AUC ${D.tgeStats.auc}</b></span></div></div><section class="controls"><div class="ctrl-left"><div class="seg" id="seg-tier">${[['all', 'All (' + D.counts.boardTotal + ')'], ['watchlist', 'Watchlist (' + D.counts.watchlist + ')'], ['expanded', 'Exp &ge;$50M'], ['early', 'Early <$50M']].map(function (it) { return `<button class="btn-seg ${state.tier === it[0] ? 'active' : ''}" data-tier="${it[0]}">${it[1]}</button>`; }).join('')}</div><div class="seg" id="seg-verdict">${['all', 'Strong Farm', 'Selective', 'Skip'].map(function (v) { return `<button class="btn-seg ${state.verdict === v ? 'active' : ''}" data-verdict="${v}">${v === 'all' ? 'All Verdicts' : v}</button>`; }).join('')}</div><button class="btn-toggle ${state.lowGas ? 'active' : ''}" id="btn-lowgas">Low-Gas Chains</button></div><div class="ctrl-right"><select class="sel" id="sel-sector"><option value="all">All Sectors</option>${sectors.map(function (s) { return `<option value="${esc(s)}" ${state.sector === s ? 'selected' : ''}>${esc(s)}</option>`; }).join('')}</select><select class="sel" id="sel-chain"><option value="all">All Chains</option>${chains.map(function (c) { return `<option value="${esc(c)}" ${state.chain === c ? 'selected' : ''}>${esc(c)}</option>`; }).join('')}</select><input class="inp" id="inp-search" type="search" placeholder="Search protocol..." value="${esc(state.search)}" /><div class="seg" id="seg-cap" title="Farm capital tier">${[[2500, '$2.5k'], [10000, '$10k'], [50000, '$50k']].map(function (c) { return `<button class="btn-seg ${state.capitalUsd === c[0] ? 'active' : ''}" data-cap="${c[0]}">${c[1]}</button>`; }).join('')}</div><button class="btn-toggle btn-sandbox ${state.sandbox ? 'active' : ''}" id="btn-sandbox">4-Pillar Sandbox</button></div></section>${sandboxHtml}<main id="board-main" class="table-card"><table><thead><tr><th class="col-rank" data-sort="rank">#</th><th class="col-proto ${thCls('name', false)}" data-sort="name">Protocol / Sector / Rail${thArrow('name')}</th><th class="col-tvl ${thCls('tvl_usd', true)}" data-sort="tvl_usd">TVL${thArrow('tvl_usd')}</th><th class="col-7d ${thCls('change_7d', true)}" data-sort="change_7d">7d &Delta;${thArrow('change_7d')}</th><th class="col-age ${thCls('ageDays', true)}" data-sort="ageDays">Age${thArrow('ageDays')}</th><th class="col-val ${thCls('implied_value_usd', true)}" data-sort="implied_value_usd">Implied Launch Val${thArrow('implied_value_usd')}</th><th class="col-odds ${thCls('tge_odds', true)}" data-sort="tge_odds">TGE Odds${thArrow('tge_odds')}</th><th class="col-farm ${thCls('alphaPerHr', true)}" data-sort="alphaPerHr">Farmer Alpha (${fmtUsd(state.capitalUsd)})${thArrow('alphaPerHr')}</th></tr></thead><tbody>${rowsHtml || '<tr><td colspan="8" style="text-align:center;color:var(--muted);padding:24px;">No protocols match the current filters.</td></tr>'}</tbody></table><div class="table-foot"><span>Showing <b class="num">${filtered.length ? startIdx + 1 : 0}&ndash;${Math.min(startIdx + visible.length, filtered.length)}</b> of <b class="num">${filtered.length}</b> pre-token protocols &middot; Click any row for 4-pillar breakdown &amp; peers</span><div class="pager"><button class="btn-page" id="btn-prev" ${state.page <= 1 ? 'disabled' : ''}>Prev</button><span class="num">Page ${state.page} / ${totalPages}</span><button class="btn-page" id="btn-next" ${state.page >= totalPages ? 'disabled' : ''}>Next</button></div></div></main>${state.selectedSlug ? renderModal(dynamicAll) : ''}`;

    bindEvents();
  }

  let bound = false;
  function bindEvents() {
    if (bound) return;
    bound = true;
    const app = document.getElementById('app');
    app.addEventListener('click', function (e) {
      const t = e.target;
      if (t.dataset.tier) { state.tier = t.dataset.tier; state.page = 1; render(); }
      else if (t.dataset.verdict) { state.verdict = t.dataset.verdict; state.page = 1; render(); }
      else if (t.dataset.cap) { state.capitalUsd = Number(t.dataset.cap); render(); }
      else if (t.id === 'btn-lowgas') { state.lowGas = !state.lowGas; state.page = 1; render(); }
      else if (t.id === 'btn-sandbox') { state.sandbox = !state.sandbox; state.page = 1; render(); }
      else if (t.id === 'btn-prev' && state.page > 1) { state.page--; render(); }
      else if (t.id === 'btn-next') { state.page++; render(); }
      else if (t.id === 'btn-close-modal' || t.id === 'modal-bg') { state.selectedSlug = null; render(); }
      else if (t.id === 'btn-reset-sb') {
        state.tvlBeta = D.modelParams.beta[1]; state.momBeta = D.modelParams.beta[2];
        state.matBeta = D.modelParams.beta[3]; state.capitalUsd = 10000; render();
      } else {
        const th = t.closest('th[data-sort]');
        if (th) {
          const k = th.dataset.sort === 'rank' ? 'implied_value_usd' : th.dataset.sort;
          if (state.sortKey === k) state.sortDir = state.sortDir === 'desc' ? 'asc' : 'desc';
          else { state.sortKey = k; state.sortDir = k === 'name' ? 'asc' : 'desc'; }
          state.page = 1; render(); return;
        }
        const tr = t.closest('tbody tr[data-slug]');
        if (tr) { state.selectedSlug = tr.dataset.slug; render(); }
      }
    });
    app.addEventListener('change', function (e) {
      const t = e.target;
      if (t.id === 'sel-sector') { state.sector = t.value; state.page = 1; render(); }
      else if (t.id === 'sel-chain') { state.chain = t.value; state.page = 1; render(); }
    });
    app.addEventListener('input', function (e) {
      const t = e.target;
      if (t.id === 'inp-search') {
        const pos = t.selectionStart;
        state.search = t.value; state.page = 1; render();
        const ni = document.getElementById('inp-search');
        if (ni) { ni.focus(); ni.setSelectionRange(pos, pos); }
      } else if (t.id === 'sl-tvl') { state.tvlBeta = Number(t.value); render(); }
      else if (t.id === 'sl-mom') { state.momBeta = Number(t.value); render(); }
      else if (t.id === 'sl-mat') { state.matBeta = Number(t.value); render(); }
      else if (t.id === 'sl-cap') { state.capitalUsd = [2500, 10000, 50000][Number(t.value)] || 10000; render(); }
    });
  }

  window.addEventListener('hashchange', function () { parseHash(); render(); });
  parseHash();
  render();
})();
