(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.RadarModel = factory();
  }
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  'use strict';

  const MODEL_VERSION = 'radar-v6';
  const STARTER_RATIO = 0.25;
  const LOW_GAS_CHAINS = new Set([
    'Solana', 'Base', 'Arbitrum', 'Optimism', 'Monad', 'Ink', 'Stellar', 'Flare',
    'Sui', 'Avalanche', 'Polygon', 'Binance', 'BSC', 'Algorand', 'Tron', 'Plume Mainnet',
    'Pharos', 'Berachain', 'Plasma', 'Sonic', 'Aptos', 'Hyperliquid', 'Hyperliquid L1',
    'Starknet', 'zkSync Era', 'Scroll', 'Linea', 'Mantle', 'Sei', 'Abstract', 'Unichain',
    'Morph', 'Arc', 'Katana', 'Stable', 'Corn'
  ]);

  const CHAIN_GAS_USD = {
    Ethereum: 11.5, Bitcoin: 12.0, CORE: 1.2, Bittensor: 2.0, Base: 0.35, Arbitrum: 0.55,
    Optimism: 0.45, Solana: 0.20, Monad: 0.30, Ink: 0.35, Stellar: 0.15, Flare: 0.25,
    Sui: 0.25, Avalanche: 0.90, Polygon: 0.30, Binance: 0.50, BSC: 0.50, Algorand: 0.15,
    Tron: 1.8, 'Plume Mainnet': 0.45, Pharos: 0.35, Berachain: 0.70, Plasma: 0.35,
    Noble: 0.30, BSquared: 1.0, Mezo: 0.9, Arc: 0.35, Ripple: 0.20,
    'Hyperliquid L1': 0.30, Scroll: 0.45, Unichain: 0.35, Morph: 0.40, Katana: 0.40
  };

  const SECTOR_MAP = {};
  const addSec = function (sec, cats) { for (let i = 0; i < cats.length; i++) SECTOR_MAP[cats[i]] = sec; };
  addSec('Curators & Yield', ['Risk Curators', 'Onchain Capital Allocator', 'Yield', 'Yield Aggregator', 'Farm', 'Leveraged Farming', 'Liquidity Manager', 'Indexes', 'Governance Incentives']);
  addSec('Lending & Credit', ['Lending', 'CDP', 'CDP Manager', 'Collateral Management', 'Collateral Markets', 'Uncollateralized Lending', 'Insurance']);
  addSec('RWA & Basis', ['RWA', 'Basis Trading', 'Synthetics', 'Algo-Stables', 'Dual-Token Stablecoin', 'Stablecoin Issuer', 'Reserve Currency', 'CeDeFi']);
  addSec('DEX & Markets', ['Dexs', 'Derivatives', 'Interest Rate Derivatives', 'Options', 'Options Vault', 'Prediction Market', 'Launchpad', 'NFT Marketplace', 'OTC Marketplace']);
  addSec('Restaking & Staking', ['Restaking', 'Liquid Restaking', 'Liquid Staking', 'Staking Pool', 'Restaked BTC']);
  addSec('Infra & Payments', ['Cross Chain Bridge', 'Payments', 'Crypto Card Issuer', 'Token Locker', 'AI Agents', 'Decentralized AI', 'DOR']);
  addSec('Privacy', ['Privacy']);
  addSec('CEX', ['CEX']);
  addSec('BridgeInfra', ['Canonical Bridge', 'Bridge', 'Chain']);
  addSec('Wrapper', ['Stablecoin Wrapper', 'Anchor BTC', 'Decentralized BTC']);

  const EXCLUDED_PRETOKEN_CATS = new Set([
    'CEX', 'Canonical Bridge', 'Bridge', 'Chain', 'Stablecoin Wrapper', 'Anchor BTC', 'Decentralized BTC'
  ]);

  const TOKENIZED_PARENT_PREFIXES = [
    'aave-', 'morpho-', 'uniswap-', 'pancakeswap-', 'ether.fi-', 'ethena-', 'kamino-',
    'compound-', 'spark', 'sky-', 'justlend-', 'lido-', 'gmx-', 'jupiter-', 'pendle-',
    'euler-', 'fluid-', 'ipor-', 'aera-', 'defi-saver-', 'sanctum-', 'rocket-pool'
  ];

  function getSectorFamily(category) {
    return SECTOR_MAP[category] || 'Infra & Payments';
  }

  function clamp(v, lo, hi) {
    return v < lo ? lo : v > hi ? hi : v;
  }

  function median(arr) {
    if (!arr.length) return 0;
    const s = arr.slice().sort(function (a, b) { return a - b; });
    const mid = Math.floor(s.length / 2);
    return s.length % 2 ? s[mid] : 0.5 * (s[mid - 1] + s[mid]);
  }

  function mean(arr) {
    return arr.length ? arr.reduce(function (a, b) { return a + b; }, 0) / arr.length : 0;
  }

  function isCustodialWrapperSlug(slug) {
    if (/^(binance|bybit|coinbase|okx|gate|kucoin|kraken)-(staked|wrapped)-/.test(slug)) return true;
    if (/-staked-(sol|eth)$/.test(slug)) return true;
    for (let i = 0; i < TOKENIZED_PARENT_PREFIXES.length; i++) {
      if (slug.startsWith(TOKENIZED_PARENT_PREFIXES[i])) return true;
    }
    return false;
  }

  function classifyUniverse758(snapshot) {
    const watchSet = new Set(snapshot.watchlist || []);
    const floorUsd = snapshot.floor_usd || 50000000;
    const preTokens = [];
    const liveRows = [];
    const excluded = [];

    for (let i = 0; i < snapshot.protocols.length; i++) {
      const p = snapshot.protocols[i];
      const onWatch = watchSet.has(p.slug);
      if (onWatch) {
        preTokens.push(Object.assign({}, p, { tier: 'watchlist' }));
        continue;
      }
      const hasToken = (p.mcap_usd > 0) || Boolean(p.symbol && p.symbol !== '-') || Boolean(p.gecko_id);
      if (hasToken) {
        liveRows.push(p);
        continue;
      }
      if (EXCLUDED_PRETOKEN_CATS.has(p.category) || isCustodialWrapperSlug(p.slug) || !(p.tvl_usd > 0)) {
        excluded.push({
          slug: p.slug,
          name: p.name,
          category: p.category,
          reason: EXCLUDED_PRETOKEN_CATS.has(p.category) ? 'infra_or_wrapper_cat' : 'parent_or_custodial_wrapper'
        });
        continue;
      }
      preTokens.push(Object.assign({}, p, {
        tier: p.tvl_usd >= floorUsd ? 'expanded' : 'early'
      }));
    }

    return {
      preTokens, liveRows, excluded,
      counts: {
        total: snapshot.protocols.length,
        watchlist: preTokens.filter(x => x.tier === 'watchlist').length,
        expanded: preTokens.filter(x => x.tier === 'expanded').length,
        early: preTokens.filter(x => x.tier === 'early').length,
        boardTotal: preTokens.length,
        liveRaw: liveRows.length,
        excluded: excluded.length
      }
    };
  }

  function buildLivePeerPool(snapshot) {
    const watchSet = new Set(snapshot.watchlist || []);
    const bySym = new Map();
    for (const p of snapshot.protocols) {
      if (watchSet.has(p.slug) || !p.symbol || p.symbol === '-') continue;
      if (['CEX', 'Canonical Bridge', 'Bridge', 'Chain'].includes(p.category)) continue;
      const sym = p.symbol.toUpperCase().trim();
      const cur = bySym.get(sym);
      if (!cur) {
        bySym.set(sym, {
          symbol: sym, name: p.name, slug: p.slug, category: p.category,
          sector: getSectorFamily(p.category), maxRowTvl: p.tvl_usd || 0,
          tvl_usd: p.tvl_usd || 0, mcap_usd: p.mcap_usd || 0,
          listed_at: p.listed_at || null, change_7d: p.change_7d ?? null,
          chains: (p.chains || []).slice()
        });
      } else {
        if ((p.tvl_usd || 0) > cur.maxRowTvl) {
          cur.maxRowTvl = p.tvl_usd || 0; cur.name = p.name; cur.slug = p.slug;
          cur.category = p.category; cur.sector = getSectorFamily(p.category);
          if (p.change_7d != null) cur.change_7d = p.change_7d;
        }
        cur.tvl_usd += (p.tvl_usd || 0);
        if ((p.mcap_usd || 0) > cur.mcap_usd) cur.mcap_usd = p.mcap_usd;
        if (p.listed_at && (!cur.listed_at || p.listed_at < cur.listed_at)) cur.listed_at = p.listed_at;
      }
    }
    return [...bySym.values()].filter(v => v.mcap_usd > 0 && v.tvl_usd >= 1e6).sort((a, b) => b.tvl_usd - a.tvl_usd);
  }

  function extractFeatures(p, asOfMs) {
    const tvl = Math.max(p.tvl_usd || 1e5, 1e5);
    const logTvl = Math.log10(tvl);
    const has7d = p.change_7d != null && Number.isFinite(p.change_7d);
    const c7 = has7d ? clamp(p.change_7d, -60, 120) : 0;
    const mom = Math.tanh(c7 / 30);
    const ageKnown = Boolean(p.listed_at);
    const rawDays = ageKnown ? Math.max(14, (asOfMs - Date.parse(p.listed_at)) / 86400000) : 210;
    const effDays = Math.min(rawDays, 1825);
    const mat = Math.log10(1 + effDays / 120) - Math.log10(1 + 180 / 120);
    return { logTvl: logTvl, c7: c7, has7d: has7d, mom: mom, ageDays: rawDays, effDays: effDays, ageKnown: ageKnown, mat: mat };
  }

  function isCleanTrainPeer(p) {
    const r = p.mcap_usd / Math.max(p.tvl_usd, 1);
    if (r < 0.015 || r > 10.0) return false;
    if (p.sector === 'Privacy') return false;
    if (Math.abs(r - 1.0) < 0.012 && (p.category === 'Yield' || p.category === 'Basis Trading')) return false;
    return true;
  }

  function solveLinear4(A, b) {
    const m = A.map(function (row, i) { return row.slice().concat([b[i]]); });
    for (let k = 0; k < 4; k++) {
      let piv = k;
      for (let r = k + 1; r < 4; r++) {
        if (Math.abs(m[r][k]) > Math.abs(m[piv][k])) piv = r;
      }
      const tmp = m[k]; m[k] = m[piv]; m[piv] = tmp;
      const div = Math.abs(m[k][k]) > 1e-12 ? m[k][k] : 1e-12;
      for (let r = k + 1; r < 4; r++) {
        const f = m[r][k] / div;
        for (let c = k; c < 5; c++) m[r][c] -= f * m[k][c];
      }
    }
    const x = [0, 0, 0, 0];
    for (let k = 3; k >= 0; k--) {
      let s = m[k][4];
      for (let c = k + 1; c < 4; c++) s -= m[k][c] * x[c];
      x[k] = s / (Math.abs(m[k][k]) > 1e-12 ? m[k][k] : 1e-12);
    }
    return x;
  }

  function fitFourPillarModel(trainPeers, asOfMs) {
    const clean = trainPeers.filter(isCleanTrainPeer);
    const priorB = [7.40, 0.66, 0.06, 0.08];
    const priorP = [0.01, 2.5, 22.0, 22.0];
    const w = clean.map(function () { return 1; });
    let beta = priorB.slice();
    let secOff = {};
    let catOff = {};

    for (let iter = 0; iter < 6; iter++) {
      const A = [[0, 0, 0, 0], [0, 0, 0, 0], [0, 0, 0, 0], [0, 0, 0, 0]];
      const rhs = [0, 0, 0, 0];
      for (let k = 0; k < 4; k++) { A[k][k] += priorP[k]; rhs[k] += priorP[k] * priorB[k]; }
      for (let i = 0; i < clean.length; i++) {
        const p = clean[i], f = extractFeatures(p, asOfMs);
        const x = [1, f.logTvl - 8.0, f.mom, f.mat];
        const y = Math.log10(p.mcap_usd) - (secOff[p.sector] || 0) - (catOff[p.category] || 0);
        for (let r = 0; r < 4; r++) {
          rhs[r] += w[i] * x[r] * y;
          for (let c = 0; c < 4; c++) A[r][c] += w[i] * x[r] * x[c];
        }
      }
      beta = solveLinear4(A, rhs);

      const sAgg = {}, cAgg = {};
      for (let i = 0; i < clean.length; i++) {
        const p = clean[i], f = extractFeatures(p, asOfMs);
        const res = Math.log10(p.mcap_usd) - (beta[0] + beta[1] * (f.logTvl - 8.0) + beta[2] * f.mom + beta[3] * f.mat);
        if (!sAgg[p.sector]) sAgg[p.sector] = { sw: 0, sr: 0 };
        sAgg[p.sector].sw += w[i]; sAgg[p.sector].sr += w[i] * res;
      }
      secOff = {};
      Object.keys(sAgg).forEach(function (s) { const o = sAgg[s]; secOff[s] = (o.sw / (o.sw + 5.0)) * (o.sr / o.sw); });

      for (let i = 0; i < clean.length; i++) {
        const p = clean[i], f = extractFeatures(p, asOfMs);
        const res = Math.log10(p.mcap_usd) - (beta[0] + beta[1] * (f.logTvl - 8.0) + beta[2] * f.mom + beta[3] * f.mat + (secOff[p.sector] || 0));
        if (!cAgg[p.category]) cAgg[p.category] = { sw: 0, sr: 0 };
        cAgg[p.category].sw += w[i]; cAgg[p.category].sr += w[i] * res;
      }
      catOff = {};
      Object.keys(cAgg).forEach(function (c) { const o = cAgg[c]; catOff[c] = (o.sw / (o.sw + 6.0)) * (o.sr / o.sw); });

      for (let i = 0; i < clean.length; i++) {
        const p = clean[i], f = extractFeatures(p, asOfMs);
        const pred = beta[0] + beta[1] * (f.logTvl - 8.0) + beta[2] * f.mom + beta[3] * f.mat + (secOff[p.sector] || 0) + (catOff[p.category] || 0);
        const err = Math.abs(Math.log10(p.mcap_usd) - pred);
        w[i] = err <= 0.42 ? 1.0 : 0.42 / err;
      }
    }

    const resids = clean.map(p => {
      const f = extractFeatures(p, asOfMs);
      const pred = beta[0] + beta[1] * (f.logTvl - 8.0) + beta[2] * f.mom + beta[3] * f.mat + (secOff[p.sector] || 0) + (catOff[p.category] || 0);
      return Math.log10(p.mcap_usd) - pred;
    }).sort((a, b) => a - b);

    const q25 = resids.length ? resids[Math.floor(resids.length * 0.25)] : -0.45;
    const q75 = resids.length ? resids[Math.floor(resids.length * 0.75)] : 0.45;

    function scoreRow(p, ov) {
      const o = ov || {}, f = extractFeatures(p, asOfMs), sec = getSectorFamily(p.category);
      const bTvl = o.tvlBeta ?? beta[1], bMom = o.momBeta ?? beta[2], bMat = o.matBeta ?? beta[3];
      const lgAnchor = beta[0], lgTvl = bTvl * (f.logTvl - 8.0), lgSec = (secOff[sec] || 0) + (catOff[p.category] || 0);
      const lgMom = bMom * f.mom, lgMat = bMat * f.mat;
      const lgTotal = lgAnchor + lgTvl + lgSec + lgMom + lgMat;
      return {
        impliedUsd: Math.max(100000, Math.round(Math.pow(10, lgTotal))),
        p25Usd: Math.max(50000, Math.round(Math.pow(10, lgTotal + q25))),
        p75Usd: Math.round(Math.pow(10, lgTotal + q75)),
        log10Pred: lgTotal,
        pillars: {
          anchorUsd: Math.round(Math.pow(10, lgAnchor)), tvlMult: Math.pow(10, lgTvl),
          sectorMult: Math.pow(10, lgSec), growthMult: Math.pow(10, lgMom), maturityMult: Math.pow(10, lgMat),
          ageDays: Math.round(f.effDays), ageKnown: f.ageKnown, c7: f.has7d ? p.change_7d : 0
        }
      };
    }

    return { beta, secOff, catOff, q25, q75, nClean: clean.length, scoreRow };
  }

  function deterministicShuffle(arr, seed) {
    const out = arr.slice();
    let s = (seed + 1) * 2654435761 >>> 0;
    for (let i = out.length - 1; i > 0; i--) {
      s = (1664525 * s + 1013904223) >>> 0;
      const j = s % (i + 1), tmp = out[i]; out[i] = out[j]; out[j] = tmp;
    }
    return out;
  }

  function runValidationSuite(peers, asOfMs) {
    const n = peers.length, looErr = [], baseLooErr = [];
    for (let i = 0; i < n; i++) {
      const m = fitFourPillarModel(peers.filter((_, j) => j !== i), asOfMs);
      const actualLg = Math.log10(peers[i].mcap_usd);
      looErr.push(Math.abs(actualLg - m.scoreRow(peers[i]).log10Pred));
      baseLooErr.push(Math.abs(actualLg - Math.log10(STARTER_RATIO * peers[i].tvl_usd)));
    }
    const dated = peers.filter(p => Boolean(p.listed_at)).sort((a, b) => a.listed_at.localeCompare(b.listed_at));
    const split = Math.floor(dated.length * 0.65);
    const wfM = fitFourPillarModel(dated.slice(0, split), asOfMs), wfTest = dated.slice(split);
    const wfErr = wfTest.map(p => Math.abs(Math.log10(p.mcap_usd) - wfM.scoreRow(p).log10Pred));
    const wfBaseErr = wfTest.map(p => Math.abs(Math.log10(p.mcap_usd) - Math.log10(STARTER_RATIO * p.tvl_usd)));

    const placeboMeans = [];
    for (let s = 0; s < 9; s++) {
      const shuf = deterministicShuffle(peers.map(p => p.mcap_usd), s);
      const sp = peers.map((p, idx) => Object.assign({}, p, { mcap_usd: shuf[idx] }));
      const pm = fitFourPillarModel(sp, asOfMs);
      placeboMeans.push(mean(sp.map(p => Math.abs(Math.log10(p.mcap_usd) - pm.scoreRow(p).log10Pred))));
    }
    const realLooMae = mean(looErr), placeboMeanMae = mean(placeboMeans);
    return {
      nAllPeers: n, looLogMae: +realLooMae.toFixed(3), baseLooLogMae: +mean(baseLooErr).toFixed(3),
      looMedFactor: +Math.pow(10, median(looErr)).toFixed(2), baseLooMedFactor: +Math.pow(10, median(baseLooErr)).toFixed(2),
      wfTrainCount: split, wfTestCount: wfTest.length, wfLogMae: +mean(wfErr).toFixed(3),
      baseWfLogMae: +mean(wfBaseErr).toFixed(3), wfMedFactor: +Math.pow(10, median(wfErr)).toFixed(2),
      baseWfMedFactor: +Math.pow(10, median(wfBaseErr)).toFixed(2), placeboMeanMae: +placeboMeanMae.toFixed(3),
      placeboWins: placeboMeans.filter(v => realLooMae < v).length
    };
  }

  function fitTgeReadiness(preTokens, peers, asOfMs) {
    const dataset = peers.map(p => {
      const f = extractFeatures(p, asOfMs);
      return { y: 1, sector: p.sector, logTvl: f.logTvl, effDays: f.effDays, nChains: Math.max(1, (p.chains || []).length) };
    }).concat(preTokens.map(p => {
      const f = extractFeatures(p, asOfMs);
      return { y: 0, sector: getSectorFamily(p.category), logTvl: f.logTvl, effDays: f.effDays, nChains: Math.max(1, (p.chains || []).length) };
    }));

    const trainProb = rows => {
      const secStats = {}; let totPos = 0;
      for (const r of rows) {
        totPos += r.y;
        if (!secStats[r.sector]) secStats[r.sector] = { n: 0, y: 0 };
        secStats[r.sector].n += 1; secStats[r.sector].y += r.y;
      }
      const baseP = totPos / Math.max(1, rows.length);
      return item => {
        const st = secStats[item.sector] || { n: 0, y: 0 };
        const sr = clamp((st.y + 4 * baseP) / (st.n + 4), 0.08, 0.92);
        const z = Math.log(sr / (1 - sr)) + 0.55 * clamp((item.effDays - 240) / 260, -0.8, 2.0) +
          0.28 * clamp((item.logTvl - 7.7) / 1.1, -1.5, 2.0) + 0.25 * Math.min(1.5, Math.log2(item.nChains) * 0.45);
        return clamp(1 / (1 + Math.exp(-z)), 0.16, 0.88);
      };
    };

    const preds = [];
    for (let fold = 0; fold < 5; fold++) {
      const fn = trainProb(dataset.filter((_, i) => i % 5 !== fold));
      for (const row of dataset.filter((_, i) => i % 5 === fold)) preds.push({ y: row.y, p: fn(row) });
    }
    let posPairs = 0, wins = 0, brier = 0;
    const pos = preds.filter(x => x.y === 1), neg = preds.filter(x => x.y === 0);
    for (const a of pos) for (const b of neg) { posPairs++; wins += a.p > b.p ? 1 : a.p === b.p ? 0.5 : 0; }
    for (const pr of preds) brier += Math.pow(pr.y - pr.p, 2);

    const fullFn = trainProb(dataset);
    return {
      auc: +(wins / Math.max(1, posPairs)).toFixed(3),
      brier: +(brier / Math.max(1, preds.length)).toFixed(3),
      predict: function (p) {
        const f = extractFeatures(p, asOfMs);
        return +fullFn({
          sector: getSectorFamily(p.category),
          logTvl: f.logTvl,
          effDays: f.effDays,
          nChains: Math.max(1, (p.chains || []).length)
        }).toFixed(2);
      }
    };
  }

  function selectNearestSectorPeers(target, peers, k) {
    const count = k || 4;
    const tSec = getSectorFamily(target.category);
    const tLog = Math.log10(Math.max(target.tvl_usd || 1e6, 1e5));
    const pool = peers.filter(isCleanTrainPeer);
    return pool.map(function (p) {
      const sameCat = p.category === target.category;
      const sameSec = p.sector === tSec;
      const penalty = sameCat ? 0 : sameSec ? 0.35 : 4.0;
      const dist = Math.abs(Math.log10(p.tvl_usd) - tLog) + penalty;
      return {
        symbol: p.symbol,
        name: p.name,
        category: p.category,
        sector: p.sector,
        tvl_usd: Math.round(p.tvl_usd),
        mcap_usd: Math.round(p.mcap_usd),
        ratio: +(p.mcap_usd / p.tvl_usd).toFixed(2),
        sameSector: sameSec,
        dist: +dist.toFixed(3)
      };
    }).sort(function (a, b) { return a.dist - b.dist; }).slice(0, count);
  }

  function pickRecommendedChain(chains) {
    const list = chains && chains.length ? chains : ['Ethereum'];
    let best = list[0];
    let bestGas = CHAIN_GAS_USD[best] != null ? CHAIN_GAS_USD[best] : 2.5;
    for (let i = 1; i < list.length; i++) {
      const g = CHAIN_GAS_USD[list[i]] != null ? CHAIN_GAS_USD[list[i]] : 2.5;
      if (g < bestGas) { bestGas = g; best = list[i]; }
    }
    return {
      chain: best,
      gasPerTx: bestGas,
      lowGas: LOW_GAS_CHAINS.has(best)
    };
  }

  function getFarmProfile(sector) {
    if (sector === 'Curators & Yield') {
      return { lockDays: 45, activeMin: 55, txCount: 5, slipBps: 10, yieldApr: 0.032, campShare: 0.055, capRate: 0.24 };
    }
    if (sector === 'Lending & Credit') {
      return { lockDays: 45, activeMin: 70, txCount: 7, slipBps: 14, yieldApr: 0.026, campShare: 0.060, capRate: 0.26 };
    }
    if (sector === 'DEX & Markets') {
      return { lockDays: 35, activeMin: 85, txCount: 9, slipBps: 18, yieldApr: 0.038, campShare: 0.058, capRate: 0.28 };
    }
    if (sector === 'RWA & Basis') {
      return { lockDays: 60, activeMin: 50, txCount: 4, slipBps: 8, yieldApr: 0.035, campShare: 0.050, capRate: 0.22 };
    }
    if (sector === 'Restaking & Staking') {
      return { lockDays: 60, activeMin: 45, txCount: 4, slipBps: 10, yieldApr: 0.022, campShare: 0.052, capRate: 0.22 };
    }
    return { lockDays: 45, activeMin: 65, txCount: 6, slipBps: 15, yieldApr: 0.020, campShare: 0.048, capRate: 0.20 };
  }

  function computeFarmMetrics(row, capitalUsd) {
    const cap = capitalUsd || 10000;
    const sec = getSectorFamily(row.category);
    const prof = getFarmProfile(sec);
    const ch = pickRecommendedChain(row.chains);

    const tvl = Math.max(row.tvl_usd || 1e6, 1e6);
    const effPool = tvl <= 45e6 ? tvl : 45e6 * Math.pow(tvl / 45e6, 0.54);
    const tgeOdds = row.tge_odds != null ? row.tge_odds : 0.45;
    const c7 = row.change_7d != null ? row.change_7d : 0;
    const momHealth = clamp(1 + c7 / 140, 0.72, 1.25);

    const seasonPoolUsd = row.implied_value_usd * prof.campShare * 0.55 * (0.58 + 0.62 * tgeOdds) * momHealth;
    const rawPointsEv = (cap / effPool) * seasonPoolUsd;
    const pointsEv = Math.min(rawPointsEv, cap * prof.capRate);
    const yieldEv = cap * prof.yieldApr * (prof.lockDays / 365);
    const grossEv = pointsEv + yieldEv;

    const gasUsd = prof.txCount * ch.gasPerTx;
    const slipUsd = cap * (prof.slipBps / 10000), totalCost = gasUsd + slipUsd, netEv = grossEv - totalCost;
    const alphaPerHr = netEv / (prof.activeMin / 60), roiPct = (netEv / cap) * 100;
    const verdict = (netEv >= Math.max(55, cap * 0.0075) && alphaPerHr >= 38 && c7 > -22) ? 'Strong Farm'
      : (netEv > 12 && alphaPerHr >= 12) ? 'Selective' : 'Skip';
    return {
      capitalUsd: cap, recChain: ch.chain, lowGas: ch.lowGas, lockDays: prof.lockDays, activeMin: prof.activeMin,
      pointsEv: +pointsEv.toFixed(1), yieldEv: +yieldEv.toFixed(1), grossEv: +grossEv.toFixed(1),
      gasUsd: +gasUsd.toFixed(1), slipUsd: +slipUsd.toFixed(1), totalCost: +totalCost.toFixed(1),
      netEv: +netEv.toFixed(1), alphaPerHr: +alphaPerHr.toFixed(1), roiPct: +roiPct.toFixed(2), verdict
    };
  }

  function fmtUsdShort(n) {
    const abs = Math.abs(n), sign = n < 0 ? '-' : '';
    if (abs >= 1e9) return sign + '$' + (abs / 1e9).toFixed(2) + 'B';
    if (abs >= 1e6) return sign + '$' + (abs / 1e6).toFixed(1) + 'M';
    return abs >= 1e3 ? sign + '$' + Math.round(abs).toLocaleString('en-US') : sign + '$' + abs.toFixed(0);
  }

  function buildCategorySteps(p, farm) {
    const sec = getSectorFamily(p.category);
    const capTxt = fmtUsdShort(farm.capitalUsd);
    const netTxt = (farm.netEv >= 0 ? '+$' : '-$') + Math.abs(farm.netEv).toFixed(0);
    const ch = farm.recChain;
    const gasTxt = '$' + farm.gasUsd.toFixed(1);
    const slipTxt = '$' + farm.slipUsd.toFixed(1);
    const lock = farm.lockDays;
    const c7Txt = (p.change_7d == null ? '0.0' : p.change_7d.toFixed(1)) + '%';

    const bySector = {
      'Curators & Yield': [
        `Day 0 (Prep, 10m): Bridge ${capTxt} USDC/ETH onto ${ch} (${gasTxt} gas budget) in a dedicated farm wallet.`,
        `Day 1 (Curator Check, 10m): Review ${p.name} vault cap, curator fee, collateral markets, and 7d flow (${c7Txt}).`,
        `Day 1 (Allocate, 8m): Deposit ${capTxt} into ${p.name}'s main epoch vault on ${ch} before weekly cutoff.`,
        `Day 3 (Receipt Boost, 10m): Deploy ${p.name} receipt token into a no-liquidation partner multiplier pool.`,
        `Day 15–30 (Audit, 10m): Monitor vault utilization and APY spread; rotate only if TVL dilutes >25%.`,
        `Day ${lock - 5} (Queue Exit, 7m): Enter ${p.name} withdrawal queue before epoch end (${slipTxt} slip cap).`
      ],
      'Lending & Credit': [
        `Day 0 (Prep, 10m): Stage ${capTxt} USDC/LST on ${ch} with native gas buffer (${gasTxt} total fees).`,
        `Day 1 (Supply, 10m): Supply ${capTxt} to ${p.name}'s core ${p.category} pool and verify oracle health.`,
        `Day 2 (HF Loop, 15m): Borrow at 45%–55% LTV keeping Health Factor >= 1.70 for dual supply/borrow points.`,
        `Day 14 (Rate Check, 10m): Confirm net yield spread beats borrow APR; cut leverage if utilization >88%.`,
        `Day 30 (Snapshot, 10m): Claim rebates on ${ch} and verify leaderboard points accrual.`,
        `Day ${lock} (Unwind, 10m): Repay debt first, verify zero borrow balance, and withdraw (${slipTxt} slip cap).`
      ],
      'DEX & Markets': [
        `Day 0 (Prep, 12m): Bridge ${capTxt} onto ${ch} (${gasTxt} gas) and pin ${p.name}'s points dashboard.`,
        p.category === 'Prediction Market'
          ? `Day 1 (Maker Quotes, 15m): Post passive two-sided limit orders on ${p.name} liquid markets near mid-odds.`
          : `Day 1 (LP Range, 15m): Add +/-6% concentrated liquidity on ${p.name}'s top stable/major pool on ${ch}.`,
        `Day 3–14 (Manage, 25m): Rebalance quotes/ticks only at >=3% drift to stay within ${slipTxt} slip cap.`,
        p.category === 'Prediction Market'
          ? `Day 20 (Roll Markets, 15m): Rotate resolved collateral into fresh 14–30d binary markets with tight spreads.`
          : `Day 20 (Flow Tier, 12m): Route 2–3 organic hedges through ${p.name} for trader/LP points eligibility.`,
        `Day ${lock - 2} (Exit LP, 10m): Cancel resting quotes / remove liquidity to USDC ahead of TGE snapshot.`
      ],
      'RWA & Basis': [
        `Day 0 (Eligibility, 10m): Verify allowlist/KYC terms if required and fund ${capTxt} USDC on ${ch} (${gasTxt} gas).`,
        `Day 1 (Par Mint, 10m): Mint or deposit ${capTxt} in ${p.name}'s ${p.category} tranche at par NAV.`,
        `Day 7 (Carry Audit, 8m): Confirm native T-bill or basis yield beats 4.5% benchmark with live points tracking.`,
        `Day 28 (Depth Check, 8m): Check DEX exit liquidity vs T+N issuer redemption queue before final epoch.`,
        `Day ${lock - 4} (Par Redeem, 10m): Submit issuer par redemption (${slipTxt} slip cap) back into base USDC.`
      ],
      'Restaking & Staking': [
        `Day 0 (Prep, 10m): Hold ${capTxt} LST/BTC on ${ch} avoiding redundant bridge hops (${gasTxt} gas).`,
        `Day 1 (Restake, 10m): Deposit into ${p.name} selecting audited operators with strong slashing coverage.`,
        `Day 5 (DeFi Boost, 10m): Park minted LRT in an approved low-IL lending or PT pool for multiplier points.`,
        `Day 30 (Peg Audit, 8m): Confirm LRT trades within 0.4% of NAV and leaderboard tracks boosted weight.`,
        `Day ${lock - 7} (Unbond, 7m): Start native withdrawal cooldown early (or exit if discount < ${slipTxt}).`
      ]
    };
    const core = bySector[sec] || [
      `Day 0 (Prep, 10m): Fund wallet on ${ch} with ${capTxt} active capital (${gasTxt} gas reserve).`,
      `Day 1 (Core Action, 15m): Complete primary ${p.category} deposit/liquidity flow on ${p.name}.`,
      `Day 14 (Hold Check, 15m): Maintain active position through weekly snapshots while monitoring TVL.`,
      `Day 30 (Multiplier, 15m): Verify wallet eligibility and partner campaign boosts on ${ch}.`,
      `Day ${lock} (Exit, 10m): Unwind to USDC within ${slipTxt} slippage cap.`
    ];
    return core.concat([
      `Exit Summary: ${lock}d lock, ~${farm.activeMin}m active, ${gasTxt} gas + ${slipTxt} slip -> ${netTxt} net EV ($${farm.alphaPerHr.toFixed(0)}/hr).`
    ]);
  }

  function buildFullModel(snapshot) {
    const asOfMs = Date.parse(snapshot.as_of);
    const universe = classifyUniverse758(snapshot);
    const peers = buildLivePeerPool(snapshot);
    const valModel = fitFourPillarModel(peers, asOfMs);
    const cv = runValidationSuite(peers, asOfMs);
    const tgeModel = fitTgeReadiness(universe.preTokens, peers, asOfMs);

    const rows = universe.preTokens.map(function (p) {
      const scored = valModel.scoreRow(p);
      const odds = tgeModel.predict(p);
      const sec = getSectorFamily(p.category);
      const nearest = selectNearestSectorPeers(p, peers, 4);
      const enriched = {
        slug: p.slug,
        name: p.name,
        category: p.category,
        sector: sec,
        tier: p.tier,
        chains: p.chains || [],
        tvl_usd: Math.round(p.tvl_usd || 0),
        change_7d: p.change_7d != null ? +p.change_7d.toFixed(2) : null,
        listed_at: p.listed_at || null,
        implied_value_usd: scored.impliedUsd,
        p25_usd: scored.p25Usd,
        p75_usd: scored.p75Usd,
        pillars: scored.pillars,
        tge_odds: odds,
        nearest_peers: nearest
      };
      const farm = computeFarmMetrics(enriched, 10000);
      enriched.farm = farm;
      enriched.farm_steps = buildCategorySteps(enriched, farm);
      return enriched;
    });

    rows.sort(function (a, b) {
      if (b.implied_value_usd !== a.implied_value_usd) return b.implied_value_usd - a.implied_value_usd;
      return a.slug < b.slug ? -1 : 1;
    });
    for (let i = 0; i < rows.length; i++) rows[i].rank = i + 1;

    return {
      version: MODEL_VERSION,
      as_of: snapshot.as_of,
      floor_usd: snapshot.floor_usd,
      counts: universe.counts,
      modelParams: {
        beta: valModel.beta.map(function (v) { return +v.toFixed(4); }),
        secOff: valModel.secOff,
        catOff: valModel.catOff,
        q25: +valModel.q25.toFixed(4),
        q75: +valModel.q75.toFixed(4),
        nCleanTrain: valModel.nClean
      },
      cv: cv,
      tgeStats: { auc: tgeModel.auc, brier: tgeModel.brier },
      peers: peers,
      rows: rows
    };
  }

  return {
    MODEL_VERSION: MODEL_VERSION,
    LOW_GAS_CHAINS: LOW_GAS_CHAINS,
    getSectorFamily: getSectorFamily,
    classifyUniverse758: classifyUniverse758,
    buildLivePeerPool: buildLivePeerPool,
    fitFourPillarModel: fitFourPillarModel,
    runValidationSuite: runValidationSuite,
    selectNearestSectorPeers: selectNearestSectorPeers,
    computeFarmMetrics: computeFarmMetrics,
    buildCategorySteps: buildCategorySteps,
    buildFullModel: buildFullModel
  };
});
