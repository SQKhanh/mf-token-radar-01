// Empirical Power-Law + P(token) Launch Radar & Costed Farm Playbook Engine (v3).
// Pure deterministic computation from /input/snapshot.json (Node 22 stdlib only).

export interface SnapshotProtocol {
  slug: string;
  name: string;
  category: string | null;
  chains: string[];
  tvl_usd: number;
  change_7d: number | null;
  mcap_usd: number | null;
  listed_at: string | null;
  gecko_id: string | null;
  symbol: string | null;
}

export interface Snapshot {
  as_of: string;
  source: string;
  floor_usd: number;
  protocols: SnapshotProtocol[];
  watchlist: string[];
}

export interface ModelParams {
  version: string;
  huber_delta: number;
  cat_prior_k: number;
  min_category_peers: number;
  cat_residual_cap: number;
  growth_floor: number;
  growth_cap: number;
  growth_weight: number;
  maturity_floor: number;
  maturity_range: number;
  maturity_days: number;
  unknown_age_days: number;
  chain_bonus_step: number;
  chain_bonus_cap: number;
  odds_prior_k: number;
  odds_floor: number;
  odds_cap: number;
  airdrop_pool_pct: number;
  opp_cost_apr: number;
}

export const MODEL_PARAMS: ModelParams = {
  version: 'radar-eb-v3',
  huber_delta: 0.55,
  cat_prior_k: 5,
  min_category_peers: 3,
  cat_residual_cap: 0.65,
  growth_floor: -50,
  growth_cap: 120,
  growth_weight: 0.35,
  maturity_floor: 0.72,
  maturity_range: 0.28,
  maturity_days: 1095,
  unknown_age_days: 365,
  chain_bonus_step: 0.05,
  chain_bonus_cap: 1.18,
  odds_prior_k: 8,
  odds_floor: 0.08,
  odds_cap: 0.92,
  airdrop_pool_pct: 0.075,
  opp_cost_apr: 0.02,
};

export interface LivePeerEntity {
  symbol: string;
  slug: string;
  name: string;
  category: string;
  tvl_usd: number;
  mcap_usd: number;
  ratio: number;
  modules: number;
}

export interface NearestPeer {
  slug: string;
  name: string;
  symbol: string;
  category: string;
  tvl_usd: number;
  mcap_usd: number;
  ratio: number;
  same_cat: boolean;
  modules: number;
}

export interface ValidationMetrics {
  peer_entities: number;
  curve_intercept: number;
  curve_slope: number;
  loo_r2: number;
  loo_mdape_pct: number;
  loo_med_factor: number;
  loo_bear_mult: number;
  loo_bull_mult: number;
  loo_iqr_cov_pct: number;
  flat_r2: number;
  flat_mdape_pct: number;
  flat_med_factor: number;
  odds_n: number;
  odds_base_rate: number;
  odds_cv_auc: number;
  odds_cv_brier: number;
  odds_base_brier: number;
  odds_weights: number[];
}

export interface CategoryStats {
  category: string;
  peer_count: number;
  raw_median_res: number | null;
  cat_offset_log10: number;
  cat_mult_factor: number;
  odds_total: number;
  odds_live: number;
  odds_shrunk: number;
  pre_count: number;
}

export interface FarmScheduleStep {
  day: string;
  action: string;
  tx_count: number;
  gas_usd: number;
  capital_usd: number;
  time: string;
}

export type FarmVerdict = 'Strong Farm' | 'Selective' | 'Skip';

export interface FarmPlanMeta {
  verdict: FarmVerdict;
  chain: string;
  chain_tier: string;
  secondary_chain: string | null;
  capital_usd: number;
  hold_days: number;
  weeks: number;
  total_tx: number;
  total_gas_usd: number;
  opp_cost_usd: number;
  total_cost_usd: number;
  gross_ev_usd: number;
  net_ev_usd: number;
  ev_cost_ratio: number;
  active_minutes: number;
  schedule: FarmScheduleStep[];
}

export interface BoardRow {
  rank: number;
  slug: string;
  name: string;
  tier: 'watchlist' | 'expanded' | 'early';
  category: string | null;
  chains: string[];
  tvl_usd: number;
  change_7d: number | null;
  listed_at: string | null;
  age_days: number | null;
  p_token: number;
  cond_fdv_usd: number;
  implied_value_usd: number;
  bear_value_usd: number;
  bull_value_usd: number;
  est_yield_per_1k_usd: number;
  farm_verdict: FarmVerdict;
  net_ev_usd: number;
  ev_cost_ratio: number;
  model: {
    version: string;
    curve_base_usd: number;
    cat_offset_log10: number;
    cat_mult_factor: number;
    cat_peer_count: number;
    growth_mult: number;
    maturity_mult: number;
    chain_mult: number;
    p_token: number;
  };
  farm: FarmPlanMeta;
  farm_steps: string[];
}

export interface LiveTokenEntry {
  slug: string;
  name: string;
  symbol: string | null;
  category: string | null;
  chains: string[];
  tvl_usd: number;
  change_7d: number | null;
  mcap_usd: number | null;
  ratio: number | null;
  in_comps: boolean;
}

export interface ExcludedEntry {
  slug: string;
  name: string;
  category: string | null;
  chains: string[];
  tvl_usd: number;
  reason: string;
}

export interface DashboardPayload {
  as_of: string;
  source: string;
  floor_usd: number;
  model: ModelParams;
  validation: ValidationMetrics;
  counts: {
    total: number;
    watchlist: number;
    expanded: number;
    early: number;
    ranked: number;
    live: number;
    live_entities: number;
    excluded: number;
    verdict_strong: number;
    verdict_selective: number;
    verdict_skip: number;
  };
  category_stats: CategoryStats[];
  rows: Array<{
    rank: number;
    slug: string;
    name: string;
    tier: 'watchlist' | 'expanded' | 'early';
    category: string | null;
    chains: string[];
    tvl_usd: number;
    change_7d: number | null;
    listed_at: string | null;
    age_days: number | null;
    p_token: number;
    cond_fdv_usd: number;
    implied_value_usd: number;
    bear_value_usd: number;
    bull_value_usd: number;
    est_yield_per_1k_usd: number;
    curve_base_usd: number;
    cat_offset_log10: number;
    cat_mult_factor: number;
    cat_peer_count: number;
    growth_mult: number;
    maturity_mult: number;
    chain_mult: number;
    farm_verdict: FarmVerdict;
    farm_chain: string;
    farm_capital_usd: number;
    farm_hold_days: number;
    farm_gas_usd: number;
    farm_opp_cost_usd: number;
    farm_gross_ev_usd: number;
    farm_net_ev_usd: number;
    farm_ev_cost_ratio: number;
    nearest_peers: NearestPeer[];
  }>;
  live: LiveTokenEntry[];
  excluded: ExcludedEntry[];
}

export const EXCLUDED_CATEGORIES = new Set([
  'Bridge',
  'Canonical Bridge',
  'Liquid Staking',
  'Liquid Restaking',
  'Restaked BTC',
  'CEX',
]);

export const NON_WL_EXCLUDED_CATEGORIES = new Set([
  ...EXCLUDED_CATEGORIES,
  'Cross Chain Bridge',
  'Stablecoin Wrapper',
]);

const VERSIONED_RE = /\s(V\d+(\.\d+)?|v\d+(\.\d+)?|\d+\.\d+)$/;
const WRAPPED_STAKED_RE = /\b(wrapped|staked|staking)\b/i;
const EXCHANGE_PREFIX_RE = /^(Binance|Coinbase|Bybit|Kraken|Bitget|OKX|Bitfinex|Gemini)\b/i;
const DAY_MS = 86_400_000;

export function byCodeUnit(a: string, b: string): number {
  return a < b ? -1 : a > b ? 1 : 0;
}

function clamp(v: number, lo: number, hi: number): number {
  return Math.min(hi, Math.max(lo, v));
}

function round2(v: number): number {
  return Math.round(v * 100) / 100;
}

function round4(v: number): number {
  return Math.round(v * 1e4) / 1e4;
}

function median(values: number[]): number {
  if (values.length === 0) return 0;
  const s = [...values].sort((a, b) => a - b);
  const m = Math.floor(s.length / 2);
  return s.length % 2 === 1 ? s[m]! : (s[m - 1]! + s[m]!) / 2;
}

function quantileSorted(sorted: number[], q: number): number {
  if (sorted.length === 0) return 0;
  const idx = Math.min(sorted.length - 1, Math.max(0, Math.floor(sorted.length * q)));
  return sorted[idx]!;
}

function sigmoid(z: number): number {
  return 1 / (1 + Math.exp(-clamp(z, -20, 20)));
}

export function isNoToken(p: SnapshotProtocol): boolean {
  return p.mcap_usd === null && p.gecko_id === null && p.symbol === null;
}

export function computeAgeDays(asOf: string, listedAt: string | null): number | null {
  if (listedAt === null) return null;
  const end = Date.parse(`${asOf}T00:00:00Z`);
  const start = Date.parse(`${listedAt}T00:00:00Z`);
  if (!Number.isFinite(end) || !Number.isFinite(start)) return null;
  return Math.max(0, Math.floor((end - start) / DAY_MS));
}

function buildLiveRootMap(protocols: SnapshotProtocol[]): Map<string, string> {
  const roots = new Map<string, string>();
  for (const p of protocols) {
    if (isNoToken(p)) continue;
    const root = p.slug.split('-')[0] ?? '';
    if (root.length >= 4 && !roots.has(root)) {
      roots.set(root, p.symbol ?? p.gecko_id ?? p.slug);
    }
  }
  return roots;
}

function classifyExclusion(p: SnapshotProtocol, liveRoots: Map<string, string>): string | null {
  if (p.category === 'CEX') return 'Centralized exchange (CEX)';
  if (NON_WL_EXCLUDED_CATEGORIES.has(p.category ?? '')) return `Excluded wrapper/bridge category (${p.category})`;
  if (VERSIONED_RE.test(p.name)) return 'Versioned release of an existing protocol';
  if (WRAPPED_STAKED_RE.test(p.name)) return 'Wrapped or staked derivative product';
  if (EXCHANGE_PREFIX_RE.test(p.name)) return 'Exchange-branded custodial product';
  const root = p.slug.split('-')[0] ?? '';
  if (root.length >= 4 && liveRoots.has(root)) {
    return `Live-token sibling detected (${liveRoots.get(root)!})`;
  }
  return null;
}

function buildLiveEntities(protocols: SnapshotProtocol[]): LivePeerEntity[] {
  const bySym = new Map<string, SnapshotProtocol[]>();
  for (const p of protocols) {
    if (!p.symbol) continue;
    const key = p.symbol.toUpperCase();
    if (!bySym.has(key)) bySym.set(key, []);
    bySym.get(key)!.push(p);
  }
  const entities: LivePeerEntity[] = [];
  for (const [sym, mods] of bySym) {
    const hasMcap = mods.some((m) => m.mcap_usd !== null && m.mcap_usd > 0);
    if (!hasMcap) continue;
    const nonExcl = mods.filter((m) => !EXCLUDED_CATEGORIES.has(m.category ?? '') && m.tvl_usd > 0);
    if (nonExcl.length === 0) continue;
    nonExcl.sort((a, b) => b.tvl_usd - a.tvl_usd || byCodeUnit(a.slug, b.slug));
    const lead = nonExcl[0]!;
    const aggTvl = mods.reduce((s, m) => s + Math.max(0, m.tvl_usd), 0);
    const maxMcap = Math.max(...mods.map((m) => m.mcap_usd ?? 0));
    if (aggTvl <= 0 || maxMcap <= 0) continue;
    entities.push({
      symbol: sym,
      slug: lead.slug,
      name: lead.name,
      category: lead.category ?? 'Other',
      tvl_usd: aggTvl,
      mcap_usd: maxMcap,
      ratio: round4(maxMcap / aggTvl),
      modules: mods.length,
    });
  }
  return entities.sort((a, b) => b.tvl_usd - a.tvl_usd || byCodeUnit(a.slug, b.slug));
}

interface CurveFit {
  intercept: number;
  slope: number;
  catOffset: Map<string, number>;
  catRawMed: Map<string, number>;
  catPeerCount: Map<string, number>;
  predictLog: (tvlUsd: number, category: string) => number;
}

function fitValuationCurve(train: LivePeerEntity[], params: ModelParams): CurveFit {
  const n = train.length;
  const xs = train.map((p) => Math.log10(p.tvl_usd));
  const ys = train.map((p) => Math.log10(p.mcap_usd));
  const mx0 = xs.reduce((s, v) => s + v, 0) / n;
  const my0 = ys.reduce((s, v) => s + v, 0) / n;
  let sxx0 = 0;
  let sxy0 = 0;
  for (let i = 0; i < n; i++) {
    sxx0 += (xs[i]! - mx0) ** 2;
    sxy0 += (xs[i]! - mx0) * (ys[i]! - my0);
  }
  let slope = sxx0 > 0 ? sxy0 / sxx0 : 0.5;
  let intercept = my0 - slope * mx0;

  for (let it = 0; it < 15; it++) {
    let sw = 0;
    let swx = 0;
    let swy = 0;
    let swxx = 0;
    let swxy = 0;
    for (let i = 0; i < n; i++) {
      const r = Math.abs(ys[i]! - (intercept + slope * xs[i]!));
      const w = r <= params.huber_delta ? 1 : params.huber_delta / r;
      sw += w;
      swx += w * xs[i]!;
      swy += w * ys[i]!;
      swxx += w * xs[i]! * xs[i]!;
      swxy += w * xs[i]! * ys[i]!;
    }
    const det = sw * swxx - swx * swx;
    if (Math.abs(det) < 1e-12) break;
    intercept = (swxx * swy - swx * swxy) / det;
    slope = (sw * swxy - swx * swy) / det;
  }

  const resByCat = new Map<string, number[]>();
  for (let i = 0; i < n; i++) {
    const p = train[i]!;
    const res = clamp(ys[i]! - (intercept + slope * xs[i]!), -params.cat_residual_cap, params.cat_residual_cap);
    if (!resByCat.has(p.category)) resByCat.set(p.category, []);
    resByCat.get(p.category)!.push(res);
  }
  const catOffset = new Map<string, number>();
  const catRawMed = new Map<string, number>();
  const catPeerCount = new Map<string, number>();
  for (const [cat, arr] of resByCat) {
    catPeerCount.set(cat, arr.length);
    const med = median(arr);
    catRawMed.set(cat, med);
    if (arr.length >= params.min_category_peers) {
      catOffset.set(cat, (arr.length / (arr.length + params.cat_prior_k)) * med);
    }
  }

  return {
    intercept,
    slope,
    catOffset,
    catRawMed,
    catPeerCount,
    predictLog: (tvlUsd: number, category: string) =>
      intercept + slope * Math.log10(Math.max(1, tvlUsd)) + (catOffset.get(category) ?? 0),
  };
}

interface TokenOddsSample {
  category: string;
  has_token: number;
  x_tvl: number;
  x_age: number;
  x_chains: number;
}

interface TokenOddsFit {
  weights: number[];
  baseRate: number;
  catProb: Map<string, number>;
  catTotals: Map<string, { live: number; total: number }>;
  predict: (category: string, tvlUsd: number, ageDays: number | null, chainsLen: number) => number;
}

function fitTokenOdds(train: TokenOddsSample[], params: ModelParams): TokenOddsFit {
  const baseRate = train.reduce((s, p) => s + p.has_token, 0) / Math.max(1, train.length);
  const catTotals = new Map<string, { live: number; total: number }>();
  for (const p of train) {
    if (!catTotals.has(p.category)) catTotals.set(p.category, { live: 0, total: 0 });
    const entry = catTotals.get(p.category)!;
    entry.total += 1;
    entry.live += p.has_token;
  }
  const catProb = new Map<string, number>();
  for (const [c, { live, total }] of catTotals) {
    catProb.set(c, (live + params.odds_prior_k * baseRate) / (total + params.odds_prior_k));
  }
  const catLogit = (c: string): number => {
    const pr = clamp(catProb.get(c) ?? baseRate, 0.05, 0.95);
    return Math.log(pr / (1 - pr));
  };

  const w = [0, 0.2, 0.5, 0.1, 0.8];
  const lr = 0.02;
  const reg = 2.0;
  for (let ep = 0; ep < 300; ep++) {
    const grad = [0, 0, 0, 0, 0];
    for (const p of train) {
      const f = [1, p.x_tvl, p.x_age, p.x_chains, catLogit(p.category)];
      const z = f[0]! * w[0]! + f[1]! * w[1]! + f[2]! * w[2]! + f[3]! * w[3]! + f[4]! * w[4]!;
      const err = sigmoid(z) - p.has_token;
      for (let i = 0; i < 5; i++) grad[i]! += err * f[i]!;
    }
    for (let i = 0; i < 5; i++) {
      w[i]! -= (lr / train.length) * (grad[i]! + (i > 0 ? reg * w[i]! : 0));
    }
  }

  return {
    weights: w,
    baseRate,
    catProb,
    catTotals,
    predict: (category: string, tvlUsd: number, ageDays: number | null, chainsLen: number) => {
      const f = [
        1,
        Math.log10(Math.max(1, tvlUsd)) - 7.5,
        Math.min(Math.max(ageDays ?? params.unknown_age_days, 0), 1460) / 365 - 1.0,
        Math.log2(Math.max(1, chainsLen)),
        catLogit(category),
      ];
      const z = f[0]! * w[0]! + f[1]! * w[1]! + f[2]! * w[2]! + f[3]! * w[3]! + f[4]! * w[4]!;
      return clamp(sigmoid(z), params.odds_floor, params.odds_cap);
    },
  };
}

function runValidation(
  entities: LivePeerEntity[],
  oddsSamples: TokenOddsSample[],
  fullCurve: CurveFit,
  fullOdds: TokenOddsFit,
  params: ModelParams,
): ValidationMetrics {
  const errs: number[] = [];
  const apes: number[] = [];
  const flatApes: number[] = [];
  const sqErrs: number[] = [];
  const flatSqErrs: number[] = [];
  const absLogErrs: number[] = [];
  const flatAbsLogErrs: number[] = [];
  const ys: number[] = [];

  for (let i = 0; i < entities.length; i++) {
    const t = entities[i]!;
    const train = entities.filter((_, j) => j !== i);
    const mod = fitValuationCurve(train, params);
    const predLog = mod.predictLog(t.tvl_usd, t.category);
    const pred = Math.pow(10, predLog);
    const flatPred = 0.25 * t.tvl_usd;
    const y = Math.log10(t.mcap_usd);
    const e = y - predLog;
    const fe = y - Math.log10(flatPred);
    errs.push(e);
    apes.push(Math.abs(pred - t.mcap_usd) / t.mcap_usd);
    flatApes.push(Math.abs(flatPred - t.mcap_usd) / t.mcap_usd);
    sqErrs.push(e * e);
    flatSqErrs.push(fe * fe);
    absLogErrs.push(Math.abs(e));
    flatAbsLogErrs.push(Math.abs(fe));
    ys.push(y);
  }

  const my = ys.reduce((s, v) => s + v, 0) / Math.max(1, ys.length);
  const sst = ys.reduce((s, v) => s + (v - my) ** 2, 0);
  const r2 = sst > 0 ? 1 - sqErrs.reduce((s, v) => s + v, 0) / sst : 0;
  const flatR2 = sst > 0 ? 1 - flatSqErrs.reduce((s, v) => s + v, 0) / sst : 0;
  const sortedErr = [...errs].sort((a, b) => a - b);
  const q25 = quantileSorted(sortedErr, 0.25);
  const q75 = quantileSorted(sortedErr, 0.75);
  const inBand = errs.filter((e) => e >= q25 && e <= q75).length / Math.max(1, errs.length);

  // 5-fold CV for P(token)
  const folds = 5;
  let brier = 0;
  let brierBase = 0;
  const cvPreds: Array<{ y: number; p: number }> = [];
  for (let f = 0; f < folds; f++) {
    const tr = oddsSamples.filter((_, idx) => idx % folds !== f);
    const te = oddsSamples.filter((_, idx) => idx % folds === f);
    const mod = fitTokenOdds(tr, params);
    for (const s of te) {
      const fVec = [1, s.x_tvl, s.x_age, s.x_chains, Math.log(clamp(mod.catProb.get(s.category) ?? mod.baseRate, 0.05, 0.95) / (1 - clamp(mod.catProb.get(s.category) ?? mod.baseRate, 0.05, 0.95)))];
      const z = fVec.reduce((acc, v, idx) => acc + v * mod.weights[idx]!, 0);
      const pr = clamp(sigmoid(z), params.odds_floor, params.odds_cap);
      brier += (pr - s.has_token) ** 2;
      brierBase += (mod.baseRate - s.has_token) ** 2;
      cvPreds.push({ y: s.has_token, p: pr });
    }
  }
  const pos = cvPreds.filter((x) => x.y === 1);
  const neg = cvPreds.filter((x) => x.y === 0);
  let wins = 0;
  for (const a of pos) {
    for (const b of neg) wins += a.p > b.p ? 1 : a.p === b.p ? 0.5 : 0;
  }
  const auc = pos.length > 0 && neg.length > 0 ? wins / (pos.length * neg.length) : 0.5;

  return {
    peer_entities: entities.length,
    curve_intercept: round4(fullCurve.intercept),
    curve_slope: round4(fullCurve.slope),
    loo_r2: round4(r2),
    loo_mdape_pct: round2(median(apes) * 100),
    loo_med_factor: round2(Math.pow(10, median(absLogErrs))),
    loo_bear_mult: round2(Math.pow(10, q25)),
    loo_bull_mult: round2(Math.pow(10, q75)),
    loo_iqr_cov_pct: round2(inBand * 100),
    flat_r2: round4(flatR2),
    flat_mdape_pct: round2(median(flatApes) * 100),
    flat_med_factor: round2(Math.pow(10, median(flatAbsLogErrs))),
    odds_n: oddsSamples.length,
    odds_base_rate: round4(fullOdds.baseRate),
    odds_cv_auc: round4(auc),
    odds_cv_brier: round4(brier / Math.max(1, oddsSamples.length)),
    odds_base_brier: round4(brierBase / Math.max(1, oddsSamples.length)),
    odds_weights: fullOdds.weights.map(round4),
  };
}

function findNearestPeers(p: SnapshotProtocol, entities: LivePeerEntity[]): NearestPeer[] {
  const cat = p.category ?? 'Other';
  const lx = Math.log10(Math.max(1, p.tvl_usd));
  return entities
    .map((e) => ({
      e,
      dist: Math.abs(lx - Math.log10(e.tvl_usd)) + (e.category === cat ? 0 : 0.65),
    }))
    .sort((a, b) => a.dist - b.dist || byCodeUnit(a.e.slug, b.e.slug))
    .slice(0, 4)
    .map(({ e }) => ({
      slug: e.slug,
      name: e.name,
      symbol: e.symbol,
      category: e.category,
      tvl_usd: e.tvl_usd,
      mcap_usd: e.mcap_usd,
      ratio: e.ratio,
      same_cat: e.category === cat,
      modules: e.modules,
    }));
}

interface GasProfile {
  fund: number;
  enter: number;
  weekly: number;
  exit: number;
  tier: string;
}

function chainGasProfile(chain: string): GasProfile {
  if (chain === 'Ethereum') return { fund: 3, enter: 12, weekly: 6, exit: 10, tier: 'Ethereum L1' };
  if (chain === 'Bitcoin' || chain === 'Bittensor') return { fund: 2, enter: 4, weekly: 2, exit: 4, tier: 'L1 Network' };
  return { fund: 0.25, enter: 0.35, weekly: 0.15, exit: 0.35, tier: 'Low-Fee Chain' };
}

function selectExecutionChain(chains: string[]): { primary: string; secondary: string | null } {
  if (chains.length === 0) return { primary: 'primary chain', secondary: null };
  const isLowFee = (c: string): boolean => c !== 'Ethereum' && c !== 'Bitcoin' && c !== 'Bittensor';
  const primary = chains.find(isLowFee) ?? chains[0]!;
  const secondary = chains.find((c) => c !== primary && isLowFee(c)) ?? chains.find((c) => c !== primary) ?? null;
  return { primary, secondary };
}

function fmtUsdShort(n: number): string {
  if (n >= 100) return `$${Math.round(n)}`;
  if (n >= 10) return `$${Number.isInteger(n) ? n : n.toFixed(1)}`;
  return `$${n.toFixed(2)}`;
}

function categoryActionCopy(p: SnapshotProtocol, chain: string, cap: number): { enter: string; weekly: string; risk: string } {
  const c = (p.category ?? '').toLowerCase();
  const n = p.name;
  if (c.includes('risk curator')) {
    return {
      enter: `Deposit $${cap} USDC into ${n}'s flagship curated vault on ${chain} and hold vault shares.`,
      weekly: `Compound rewards or rotate 10% between ${n} curated markets on ${chain}.`,
      risk: `Verify borrower utilization and collateral caps on ${n}'s official app.`,
    };
  }
  if (c.includes('lend') || c.includes('cdp') || c.includes('collateral')) {
    return {
      enter: `Supply $${cap} USDC as collateral on ${n} (${chain}) and borrow 25% against it.`,
      weekly: `Repay and re-borrow a $15 slice on ${n} (${chain}) while keeping LTV < 40%.`,
      risk: `Maintain health factor > 2.0 to avoid liquidation; verify ${n}'s official rewards tab.`,
    };
  }
  if (c.includes('dex') || c.includes('liquidity manager')) {
    return {
      enter: `Provide $${cap} into a correlated LP pool on ${n} (${chain}) and stake LP receipt.`,
      weekly: `Execute one $30 organic swap and harvest/rebalance LP fees on ${n} (${chain}).`,
      risk: `Stick to correlated pairs to cap IL and verify pool addresses on ${n}'s official docs.`,
    };
  }
  if (c.includes('rwa')) {
    return {
      enter: `Mint $${cap} of ${n}'s tokenized yield asset on ${chain} and retain the receipt token.`,
      weekly: `Compound weekly yield or pledge ${n}'s RWA receipt as collateral on ${chain}.`,
      risk: `Check redemption queue windows and KYC rules on ${n}'s official portal.`,
    };
  }
  if (c.includes('basis')) {
    return {
      enter: `Mint $${cap} of ${n}'s delta-neutral asset on ${chain} and stake in savings.`,
      weekly: `Track funding yield and perform one partial claim/restake on ${n} (${chain}).`,
      risk: `Monitor reserve backing and negative-funding drawdowns on ${n}'s official page.`,
    };
  }
  if (c.includes('derivative') || c.includes('option')) {
    return {
      enter: `Deposit $${cap} USDC margin on ${n} (${chain}) and open one <=2x hedged trade.`,
      weekly: `Place two maker limit orders and settle realized PnL weekly on ${n} (${chain}).`,
      risk: `Cap leverage at 2x with stop-losses; verify ${n}'s official interface.`,
    };
  }
  if (c.includes('prediction')) {
    return {
      enter: `Fund $${cap} USDC on ${n} (${chain}) and post two balanced maker market orders.`,
      weekly: `Settle resolved shares and add two active market quotes weekly on ${n}.`,
      risk: `Avoid thin binary tails near expiry; claim only on ${n}'s official portal.`,
    };
  }
  return {
    enter: `Deposit $${cap} USDC into ${n}'s primary vault or pool on ${chain} and keep shares.`,
    weekly: `Compound accrued yield or execute one small deposit/claim cycle weekly on ${n}.`,
    risk: `Check smart-contract timelocks and withdrawal queues on ${n}'s official dashboard.`,
  };
}

function clampStep(raw: string): string {
  const s = raw.trim().replace(/\s+/g, ' ');
  if (s.length > 600) return `${s.slice(0, 596)}...`;
  if (s.length < 20) return `${s} Verify on official protocol portal.`;
  return s;
}

export function buildCostedFarmPlan(
  p: SnapshotProtocol,
  ageDays: number | null,
  impliedEvUsd: number,
  pToken: number,
  params: ModelParams,
): { meta: FarmPlanMeta; steps: string[] } {
  const { primary, secondary } = selectExecutionChain(p.chains);
  const gas = chainGasProfile(primary);
  const cap = p.tvl_usd >= 250_000_000 ? 1000 : p.tvl_usd >= 50_000_000 ? 500 : 250;
  const hold = (ageDays !== null && ageDays < 180) || (p.change_7d ?? 0) >= 20 ? 60 : ageDays !== null && ageDays < 365 ? 45 : 30;
  const weeks = Math.max(4, Math.floor(hold / 7));

  const weeklyGasTotal = round2(gas.weekly * weeks);
  const totalGas = round2(gas.fund + gas.enter + weeklyGasTotal + gas.exit);
  const oppCost = round2(cap * params.opp_cost_apr * (hold / 365));
  const totalCost = round2(totalGas + oppCost);
  const grossEv = round2(cap * ((impliedEvUsd * params.airdrop_pool_pct) / Math.max(1, p.tvl_usd)));
  const netEv = round2(grossEv - totalCost);
  const evCostRatio = round2(grossEv / Math.max(0.01, totalCost));

  const verdict: FarmVerdict =
    netEv > 0 && evCostRatio >= 2.0 && pToken >= 0.45
      ? 'Strong Farm'
      : netEv > -2 && (evCostRatio >= 0.8 || (pToken >= 0.35 && totalGas <= 5))
        ? 'Selective'
        : 'Skip';

  const copy = categoryActionCopy(p, primary, cap);
  const secNote = secondary ? ` + $${Math.round(cap * 0.25)} touchpoint on ${secondary}` : '';

  const schedule: FarmScheduleStep[] = [
    {
      day: 'Day 0',
      action: `Isolate wallet & fund $${cap} USDC + gas buffer on ${primary} (${gas.tier}).`,
      tx_count: 1,
      gas_usd: gas.fund,
      capital_usd: cap,
      time: '5m',
    },
    {
      day: 'Day 1',
      action: copy.enter,
      tx_count: 2,
      gas_usd: gas.enter,
      capital_usd: cap,
      time: '15m',
    },
    {
      day: `Days 7–${weeks * 7}`,
      action: `${copy.weekly}${secNote} (${weeks} weekly cycles).`,
      tx_count: weeks,
      gas_usd: weeklyGasTotal,
      capital_usd: cap,
      time: `${weeks * 6}m total`,
    },
    {
      day: `Days 1–${hold}`,
      action: `Maintain continuous active snapshot balance across ${hold} days.`,
      tx_count: 0,
      gas_usd: 0,
      capital_usd: cap,
      time: `${hold}d hold`,
    },
    {
      day: `Day ${hold}`,
      action: `${copy.risk} Check ${p.name}'s official points/claim portal.`,
      tx_count: 0,
      gas_usd: 0,
      capital_usd: cap,
      time: '10m',
    },
    {
      day: `Day ${hold + 1}`,
      action: `Log wallet, tx hashes, and $${totalCost.toFixed(2)} cost basis; unwind cleanly.`,
      tx_count: 1,
      gas_usd: gas.exit,
      capital_usd: 0,
      time: '5m',
    },
  ];

  const totalTx = schedule.reduce((s, st) => s + st.tx_count, 0);
  const activeMinutes = 5 + 15 + weeks * 6 + 10 + 5;

  const steps = schedule.map((st) =>
    clampStep(
      `${st.day} | ${st.action} (${st.tx_count} tx). Cost: ${st.gas_usd > 0 ? `~${fmtUsdShort(st.gas_usd)} gas` : '$0 fee'}${st.capital_usd > 0 ? ` + $${st.capital_usd} capital` : ''}. Time: ${st.time}.`,
    ),
  );

  return {
    meta: {
      verdict,
      chain: primary,
      chain_tier: gas.tier,
      secondary_chain: secondary,
      capital_usd: cap,
      hold_days: hold,
      weeks,
      total_tx: totalTx,
      total_gas_usd: totalGas,
      opp_cost_usd: oppCost,
      total_cost_usd: totalCost,
      gross_ev_usd: grossEv,
      net_ev_usd: netEv,
      ev_cost_ratio: evCostRatio,
      active_minutes: activeMinutes,
      schedule,
    },
    steps,
  };
}

export function buildRadarOutput(
  snapshot: Snapshot,
  params: ModelParams = MODEL_PARAMS,
): { board: BoardRow[]; payload: DashboardPayload } {
  const watchlistSet = new Set(snapshot.watchlist);
  const liveRoots = buildLiveRootMap(snapshot.protocols);
  const liveEntities = buildLiveEntities(snapshot.protocols);
  const curve = fitValuationCurve(liveEntities, params);

  // Build P(token) training universe (clean non-excluded protocols)
  const oddsSamples: TokenOddsSample[] = [];
  const liveProtocols: SnapshotProtocol[] = [];
  for (const p of snapshot.protocols) {
    const noTok = isNoToken(p);
    if (!noTok) liveProtocols.push(p);
    const excl = NON_WL_EXCLUDED_CATEGORIES.has(p.category ?? '') || VERSIONED_RE.test(p.name) || WRAPPED_STAKED_RE.test(p.name) || EXCHANGE_PREFIX_RE.test(p.name);
    if (!excl) {
      const age = computeAgeDays(snapshot.as_of, p.listed_at);
      oddsSamples.push({
        category: p.category ?? 'Other',
        has_token: noTok ? 0 : 1,
        x_tvl: Math.log10(Math.max(1, p.tvl_usd)) - 7.5,
        x_age: Math.min(Math.max(age ?? params.unknown_age_days, 0), 1460) / 365 - 1.0,
        x_chains: Math.log2(Math.max(1, p.chains.length)),
      });
    }
  }
  const oddsFit = fitTokenOdds(oddsSamples, params);
  const validation = runValidation(liveEntities, oddsSamples, curve, oddsFit, params);

  // 4-Lane Universe Partition (accounts for all 758 protocols)
  const rankedCandidates: Array<{ p: SnapshotProtocol; tier: 'watchlist' | 'expanded' | 'early' }> = [];
  const excluded: ExcludedEntry[] = [];
  const preCountByCat = new Map<string, number>();

  for (const p of snapshot.protocols) {
    if (watchlistSet.has(p.slug)) {
      rankedCandidates.push({ p, tier: 'watchlist' });
      const cat = p.category ?? 'Other';
      preCountByCat.set(cat, (preCountByCat.get(cat) ?? 0) + 1);
      continue;
    }
    if (!isNoToken(p)) continue;
    const reason = classifyExclusion(p, liveRoots);
    if (reason !== null) {
      excluded.push({
        slug: p.slug,
        name: p.name,
        category: p.category,
        chains: p.chains,
        tvl_usd: p.tvl_usd,
        reason,
      });
    } else {
      const tier = p.tvl_usd >= snapshot.floor_usd ? 'expanded' : 'early';
      rankedCandidates.push({ p, tier });
      const cat = p.category ?? 'Other';
      preCountByCat.set(cat, (preCountByCat.get(cat) ?? 0) + 1);
    }
  }

  // Score every ranked candidate using exact rounded curve & odds constants so dashboard reproduces 100%
  const scored = rankedCandidates.map(({ p, tier }) => {
    const cat = p.category ?? 'Other';
    const ageDays = computeAgeDays(snapshot.as_of, p.listed_at);
    const curveBaseExact = Math.pow(10, validation.curve_intercept + validation.curve_slope * Math.log10(Math.max(1, p.tvl_usd)));
    const catOffsetLog = round4(curve.catOffset.get(cat) ?? 0);
    const catMultFactor = Math.pow(10, catOffsetLog);
    const gPct = clamp(p.change_7d ?? 0, params.growth_floor, params.growth_cap);
    const growthMult = 1 + (gPct / 100) * params.growth_weight;
    const ageEff = ageDays ?? params.unknown_age_days;
    const maturityMult = params.maturity_floor + (Math.min(Math.max(ageEff, 0), params.maturity_days) / params.maturity_days) * params.maturity_range;
    const chainMult = Math.min(params.chain_bonus_cap, 1 + params.chain_bonus_step * Math.log2(Math.max(1, p.chains.length)));
    const condFdv = Math.max(1, Math.round(curveBaseExact * catMultFactor * growthMult * maturityMult * chainMult));
    const pToken = round4(oddsFit.predict(cat, p.tvl_usd, ageDays, p.chains.length));
    const implied = Math.max(1, Math.round(condFdv * pToken));
    const bear = Math.max(1, Math.round(implied * validation.loo_bear_mult));
    const bull = Math.max(1, Math.round(implied * validation.loo_bull_mult));
    const yieldPer1k = Math.round(((implied * params.airdrop_pool_pct) / Math.max(1, p.tvl_usd)) * 1000 * 10) / 10;
    const { meta, steps } = buildCostedFarmPlan(p, ageDays, implied, pToken, params);
    const nearestPeers = findNearestPeers(p, liveEntities);

    return {
      p,
      tier,
      ageDays,
      curveBaseUsd: Math.round(curveBaseExact),
      catOffsetLog,
      catMultFactor: round4(catMultFactor),
      catPeerCount: curve.catPeerCount.get(cat) ?? 0,
      growthMult: round4(growthMult),
      maturityMult: round4(maturityMult),
      chainMult: round4(chainMult),
      pToken,
      condFdv,
      implied,
      bear,
      bull,
      yieldPer1k,
      meta,
      steps,
      nearestPeers,
    };
  });

  scored.sort((a, b) => b.implied - a.implied || byCodeUnit(a.p.slug, b.p.slug));

  const board: BoardRow[] = scored.map((item, idx) => ({
    rank: idx + 1,
    slug: item.p.slug,
    name: item.p.name,
    tier: item.tier,
    category: item.p.category,
    chains: item.p.chains,
    tvl_usd: item.p.tvl_usd,
    change_7d: item.p.change_7d,
    listed_at: item.p.listed_at,
    age_days: item.ageDays,
    p_token: item.pToken,
    cond_fdv_usd: item.condFdv,
    implied_value_usd: item.implied,
    bear_value_usd: item.bear,
    bull_value_usd: item.bull,
    est_yield_per_1k_usd: item.yieldPer1k,
    farm_verdict: item.meta.verdict,
    net_ev_usd: item.meta.net_ev_usd,
    ev_cost_ratio: item.meta.ev_cost_ratio,
    model: {
      version: params.version,
      curve_base_usd: item.curveBaseUsd,
      cat_offset_log10: item.catOffsetLog,
      cat_mult_factor: item.catMultFactor,
      cat_peer_count: item.catPeerCount,
      growth_mult: item.growthMult,
      maturity_mult: item.maturityMult,
      chain_mult: item.chainMult,
      p_token: item.pToken,
    },
    farm: item.meta,
    farm_steps: item.steps,
  }));

  // Category summaries
  const allCats = new Set<string>([...curve.catPeerCount.keys(), ...oddsFit.catTotals.keys(), ...preCountByCat.keys()]);
  const categoryStats: CategoryStats[] = [...allCats]
    .map((cat) => {
      const off = curve.catOffset.get(cat) ?? 0;
      const tot = oddsFit.catTotals.get(cat) ?? { live: 0, total: 0 };
      return {
        category: cat,
        peer_count: curve.catPeerCount.get(cat) ?? 0,
        raw_median_res: curve.catRawMed.has(cat) ? round4(curve.catRawMed.get(cat)!) : null,
        cat_offset_log10: round4(off),
        cat_mult_factor: round4(Math.pow(10, off)),
        odds_total: tot.total,
        odds_live: tot.live,
        odds_shrunk: round4(oddsFit.catProb.get(cat) ?? oddsFit.baseRate),
        pre_count: preCountByCat.get(cat) ?? 0,
      };
    })
    .sort((a, b) => b.pre_count - a.pre_count || b.peer_count - a.peer_count || byCodeUnit(a.category, b.category));

  const liveSorted: LiveTokenEntry[] = liveProtocols
    .slice()
    .sort((a, b) => (b.mcap_usd ?? -1) - (a.mcap_usd ?? -1) || b.tvl_usd - a.tvl_usd || byCodeUnit(a.slug, b.slug))
    .slice(0, 120)
    .map((p) => {
      const hasMcap = p.mcap_usd !== null && p.mcap_usd > 0 && p.tvl_usd > 0;
      return {
        slug: p.slug,
        name: p.name,
        symbol: p.symbol,
        category: p.category,
        chains: p.chains,
        tvl_usd: p.tvl_usd,
        change_7d: p.change_7d,
        mcap_usd: p.mcap_usd,
        ratio: hasMcap ? round4(p.mcap_usd! / p.tvl_usd) : null,
        in_comps: hasMcap && !EXCLUDED_CATEGORIES.has(p.category ?? ''),
      };
    });

  excluded.sort((a, b) => b.tvl_usd - a.tvl_usd || byCodeUnit(a.slug, b.slug));

  const wlCount = board.filter((r) => r.tier === 'watchlist').length;
  const expCount = board.filter((r) => r.tier === 'expanded').length;
  const erCount = board.filter((r) => r.tier === 'early').length;

  const payload: DashboardPayload = {
    as_of: snapshot.as_of,
    source: snapshot.source,
    floor_usd: snapshot.floor_usd,
    model: params,
    validation,
    counts: {
      total: snapshot.protocols.length,
      watchlist: wlCount,
      expanded: expCount,
      early: erCount,
      ranked: board.length,
      live: liveProtocols.length,
      live_entities: liveEntities.length,
      excluded: excluded.length,
      verdict_strong: board.filter((r) => r.farm_verdict === 'Strong Farm').length,
      verdict_selective: board.filter((r) => r.farm_verdict === 'Selective').length,
      verdict_skip: board.filter((r) => r.farm_verdict === 'Skip').length,
    },
    category_stats: categoryStats,
    rows: scored.map((item, idx) => ({
      rank: idx + 1,
      slug: item.p.slug,
      name: item.p.name,
      tier: item.tier,
      category: item.p.category,
      chains: item.p.chains,
      tvl_usd: item.p.tvl_usd,
      change_7d: item.p.change_7d,
      listed_at: item.p.listed_at,
      age_days: item.ageDays,
      p_token: item.pToken,
      cond_fdv_usd: item.condFdv,
      implied_value_usd: item.implied,
      bear_value_usd: item.bear,
      bull_value_usd: item.bull,
      est_yield_per_1k_usd: item.yieldPer1k,
      curve_base_usd: item.curveBaseUsd,
      cat_offset_log10: item.catOffsetLog,
      cat_mult_factor: item.catMultFactor,
      cat_peer_count: item.catPeerCount,
      growth_mult: item.growthMult,
      maturity_mult: item.maturityMult,
      chain_mult: item.chainMult,
      farm_verdict: item.meta.verdict,
      farm_chain: item.meta.chain,
      farm_capital_usd: item.meta.capital_usd,
      farm_hold_days: item.meta.hold_days,
      farm_gas_usd: item.meta.total_gas_usd,
      farm_opp_cost_usd: item.meta.opp_cost_usd,
      farm_gross_ev_usd: item.meta.gross_ev_usd,
      farm_net_ev_usd: item.meta.net_ev_usd,
      farm_ev_cost_ratio: item.meta.ev_cost_ratio,
      nearest_peers: item.nearestPeers,
    })),
    live: liveSorted,
    excluded,
  };

  return { board, payload };
}

export function parseSnapshot(rawText: string): Snapshot {
  const data = JSON.parse(rawText) as Snapshot;
  if (!data || typeof data.as_of !== 'string' || !Array.isArray(data.protocols) || !Array.isArray(data.watchlist)) {
    throw new Error('Invalid snapshot.json format');
  }
  return data;
}

export function validateBoard(board: BoardRow[], snapshot: Snapshot): string | null {
  if (board.length < 100 || board.length > 4000) return `board row count ${board.length} outside 100..4000`;
  const validSlugs = new Set(snapshot.protocols.map((p) => p.slug));
  const seen = new Set<string>();
  for (let i = 0; i < board.length; i++) {
    const r = board[i]!;
    if (!validSlugs.has(r.slug)) return `unknown slug ${r.slug}`;
    if (seen.has(r.slug)) return `duplicate slug ${r.slug}`;
    seen.add(r.slug);
    if (r.rank !== i + 1) return `rank mismatch at ${i}: got ${r.rank}`;
    if (!Number.isSafeInteger(r.implied_value_usd) || r.implied_value_usd <= 0 || r.implied_value_usd > 1e14) {
      return `invalid implied_value_usd for ${r.slug}: ${r.implied_value_usd}`;
    }
    if (i > 0 && r.implied_value_usd > board[i - 1]!.implied_value_usd) {
      return `row ${r.slug} has higher implied value than preceding rank`;
    }
    if (r.farm_steps.length < 3 || r.farm_steps.length > 12) return `invalid farm_steps count on ${r.slug}`;
    for (const s of r.farm_steps) {
      const len = s.trim().length;
      if (len < 20 || len > 600) return `invalid farm step length (${len}) on ${r.slug}`;
    }
  }
  for (const w of snapshot.watchlist) {
    if (!seen.has(w)) return `missing watchlist slug ${w}`;
  }
  if (board[0]!.implied_value_usd === board[board.length - 1]!.implied_value_usd) {
    return 'all rows share identical implied value';
  }
  return null;
}
