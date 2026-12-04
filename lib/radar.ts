// Empirical Bayes pre-token launch valuation & farm playbook generator.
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
  ratio_floor: number;
  ratio_cap: number;
  prior_k: number;
  min_category_peers: number;
  growth_floor: number;
  growth_cap: number;
  growth_weight: number;
  maturity_floor: number;
  maturity_range: number;
  maturity_days: number;
  unknown_age_days: number;
  chain_bonus_step: number;
  chain_bonus_cap: number;
  airdrop_pool_pct: number;
}

export const MODEL_PARAMS: ModelParams = {
  version: 'radar-eb-v2',
  ratio_floor: 0.06,
  ratio_cap: 0.80,
  prior_k: 6,
  min_category_peers: 3,
  growth_floor: -50,
  growth_cap: 120,
  growth_weight: 0.45,
  maturity_floor: 0.65,
  maturity_range: 0.35,
  maturity_days: 1095,
  unknown_age_days: 365,
  chain_bonus_step: 0.06,
  chain_bonus_cap: 1.20,
  airdrop_pool_pct: 0.075,
};

export interface PeerBenchmark {
  slug: string;
  name: string;
  symbol: string | null;
  category: string | null;
  tvl_usd: number;
  mcap_usd: number;
  ratio: number;
}

export interface CategoryCompSummary {
  category: string;
  peer_count: number;
  raw_median: number | null;
  shrunk_multiple: number;
  weight: number;
  source: 'category_eb' | 'global_prior';
  pre_count: number;
  peers: PeerBenchmark[];
}

export interface FarmMeta {
  chain: string;
  chain_tier: string;
  secondary_chain: string | null;
  capital_usd: number;
  hold_days: number;
  weeks: number;
  total_gas_usd: number;
  active_minutes: number;
}

export interface BoardRow {
  rank: number;
  slug: string;
  name: string;
  tier: 'watchlist' | 'early';
  category: string | null;
  chains: string[];
  tvl_usd: number;
  change_7d: number | null;
  listed_at: string | null;
  age_days: number | null;
  implied_value_usd: number;
  bear_value_usd: number;
  bull_value_usd: number;
  est_yield_per_1k_usd: number;
  model: {
    version: string;
    cat_mult: number;
    cat_peer_count: number;
    cat_source: 'category_eb' | 'global_prior';
    growth_pct: number;
    growth_mult: number;
    maturity_mult: number;
    chain_mult: number;
  };
  farm: FarmMeta;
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
  counts: {
    total: number;
    watchlist: number;
    early: number;
    ranked: number;
    live: number;
    live_with_mcap: number;
    live_comps_peers: number;
    excluded: number;
  };
  global_median_ratio: number;
  category_comps: CategoryCompSummary[];
  global_peers: PeerBenchmark[];
  rows: Array<{
    rank: number;
    slug: string;
    name: string;
    tier: 'watchlist' | 'early';
    category: string | null;
    chains: string[];
    tvl_usd: number;
    change_7d: number | null;
    listed_at: string | null;
    age_days: number | null;
    implied_value_usd: number;
    bear_value_usd: number;
    bull_value_usd: number;
    est_yield_per_1k_usd: number;
    cat_mult: number;
    cat_peer_count: number;
    growth_mult: number;
    maturity_mult: number;
    chain_mult: number;
    farm_chain: string;
    farm_capital_usd: number;
    farm_hold_days: number;
    farm_gas_usd: number;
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

const VERSIONED_RE = /\s(V\d+(\.\d+)?|v\d+(\.\d+)?|\d+\.\d+)$/;
const WRAPPED_STAKED_RE = /\b(wrapped|staked|staking)\b/i;
const EXCHANGE_PREFIX_RE = /^(Binance|Coinbase|Bybit|Kraken|Bitget|OKX|Bitfinex|Gemini)\b/i;
const DAY_MS = 86_400_000;

export function byCodeUnit(a: string, b: string): number {
  return a < b ? -1 : a > b ? 1 : 0;
}

function clamp(value: number, lo: number, hi: number): number {
  return Math.min(hi, Math.max(lo, value));
}

function round4(value: number): number {
  return Math.round(value * 1e4) / 1e4;
}

function round2(value: number): number {
  return Math.round(value * 100) / 100;
}

function median(values: number[]): number {
  const sorted = [...values].sort((a, b) => a - b);
  if (sorted.length === 0) return 0;
  const mid = Math.floor(sorted.length / 2);
  return sorted.length % 2 === 1 ? sorted[mid]! : (sorted[mid - 1]! + sorted[mid]!) / 2;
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

function exclusionReason(p: SnapshotProtocol, floorUsd: number): string | null {
  if (p.category === 'CEX') return 'Centralized exchange (CEX)';
  if (EXCLUDED_CATEGORIES.has(p.category ?? '')) return `Excluded wrapper/bridge category (${p.category})`;
  if (VERSIONED_RE.test(p.name)) return 'Versioned release of an existing protocol';
  if (WRAPPED_STAKED_RE.test(p.name)) return 'Wrapped or staked derivative product';
  if (EXCHANGE_PREFIX_RE.test(p.name)) return 'Exchange-branded custodial product';
  if (p.tvl_usd >= floorUsd) return 'Off-watchlist parent-linked sub-protocol (>= $50M)';
  return null;
}

function fmtUsdShort(n: number): string {
  if (n >= 100) return `$${Math.round(n)}`;
  if (n >= 10) return `$${Number.isInteger(n) ? n : n.toFixed(1)}`;
  return `$${n.toFixed(2)}`;
}

interface GasProfile {
  fund: number;
  enter: number;
  weekly: number;
  exit: number;
  tier: string;
}

function chainGasProfile(chain: string): GasProfile {
  if (chain === 'Ethereum') {
    return { fund: 3, enter: 12, weekly: 6, exit: 10, tier: 'Ethereum L1' };
  }
  if (chain === 'Bitcoin' || chain === 'Bittensor') {
    return { fund: 2, enter: 4, weekly: 2, exit: 4, tier: 'L1 Network' };
  }
  return { fund: 0.25, enter: 0.35, weekly: 0.15, exit: 0.35, tier: 'Low-Fee Chain' };
}

function selectExecutionChain(chains: string[]): { primary: string; secondary: string | null } {
  if (chains.length === 0) return { primary: 'primary chain', secondary: null };
  const lowFee = chains.find((c) => c !== 'Ethereum' && c !== 'Bitcoin' && c !== 'Bittensor');
  const primary = lowFee ?? chains[0]!;
  const secondary = chains.find((c) => c !== primary) ?? null;
  return { primary, secondary };
}

function capitalForTvl(tvlUsd: number): number {
  if (tvlUsd >= 1_000_000_000) return 250;
  if (tvlUsd >= 250_000_000) return 150;
  if (tvlUsd >= 50_000_000) return 100;
  return 50;
}

function holdDaysFor(ageDays: number | null, change7d: number | null): number {
  if ((ageDays !== null && ageDays < 180) || (change7d ?? 0) >= 20) return 60;
  if (ageDays !== null && ageDays < 365) return 45;
  return 30;
}

function categoryActionDetail(p: SnapshotProtocol, chain: string, capital: number): { enter: string; weekly: string; risk: string } {
  const cat = (p.category ?? '').toLowerCase();
  const n = p.name;
  if (cat.includes('risk curator')) {
    return {
      enter: `Deposit $${capital} USDC into ${n}'s flagship curated vault on ${chain} and hold the vault receipt shares.`,
      weekly: `Compound accrued rewards or rotate 10% between ${n} curated markets on ${chain} to log organic vault activity.`,
      risk: `Verify vault collateral caps and underlying borrower utilization before adding size; stay on ${n}'s official app.`,
    };
  }
  if (cat.includes('lend') || cat.includes('cdp') || cat.includes('collateral')) {
    return {
      enter: `Supply $${capital} USDC as collateral on ${n} (${chain}) and borrow 25% against it to mint active debt.`,
      weekly: `Repay and re-borrow a small $10 slice on ${n} (${chain}) each week while maintaining a healthy LTV buffer.`,
      risk: `Keep loan-to-value below 40% (health factor > 2.0) to prevent liquidation and check ${n}'s official rewards tab.`,
    };
  }
  if (cat.includes('dex') || cat.includes('liquidity manager')) {
    return {
      enter: `Provide $${capital} in a correlated pair pool on ${n} (${chain}) and stake the LP position if gauges exist.`,
      weekly: `Execute one $25 organic spot swap and harvest or rebalance LP fees on ${n} (${chain}).`,
      risk: `Use correlated pairs to limit impermanent loss and verify pool contract addresses on ${n}'s official docs.`,
    };
  }
  if (cat.includes('rwa')) {
    return {
      enter: `Mint or subscribe $${capital} into ${n}'s tokenized yield instrument on ${chain} and retain the receipt token.`,
      weekly: `Use ${n}'s yield token as collateral or compound weekly yield distributions on ${chain}.`,
      risk: `Confirm redemption queue windows and KYC/jurisdiction eligibility on ${n}'s official portal before depositing.`,
    };
  }
  if (cat.includes('basis')) {
    return {
      enter: `Mint $${capital} of ${n}'s delta-neutral yield asset on ${chain} and stake it in the native savings module.`,
      weekly: `Track funding-rate yield and perform one partial claim or restake action on ${n} (${chain}).`,
      risk: `Monitor reserve backing and negative-funding drawdowns; bookmark ${n}'s verified claim URL only.`,
    };
  }
  if (cat.includes('derivative') || cat.includes('option')) {
    return {
      enter: `Deposit $${capital} USDC margin into ${n} on ${chain} and open one low-leverage (<=2x) hedged position.`,
      weekly: `Place two maker limit orders and settle realized PnL or funding weekly on ${n} (${chain}).`,
      risk: `Cap leverage at 2x with tight stop-loss orders to avoid liquidation and verify ${n}'s official interface.`,
    };
  }
  if (cat.includes('prediction')) {
    return {
      enter: `Fund $${capital} USDC on ${n} (${chain}) and take balanced maker liquidity positions across two active markets.`,
      weekly: `Settle resolved market shares and place two new small-size orders each week on ${n}.`,
      risk: `Avoid thin-liquidity binary spikes near resolution and claim winnings only from ${n}'s official site.`,
    };
  }
  if (cat.includes('restak') || cat.includes('staking')) {
    return {
      enter: `Delegate $${capital} of the native staking asset through ${n} on ${chain} and keep the restaked receipt.`,
      weekly: `Verify active validator uptime and claim or restake accrued points weekly on ${n}.`,
      risk: `Check unbonding delay and slashing conditions before committing capital on ${n}'s official dashboard.`,
    };
  }
  if (cat.includes('insurance')) {
    return {
      enter: `Underwrite $${capital} into ${n}'s cover pool or purchase a small protocol cover policy on ${chain}.`,
      weekly: `Renew or adjust cover allocation once weekly and track claim-pool utilization on ${n}.`,
      risk: `Review active claim events and lockup periods on ${n}'s official app before increasing pool share.`,
    };
  }
  if (cat.includes('payment') || cat.includes('card')) {
    return {
      enter: `Load $${capital} into ${n} on ${chain} and route a real recurring payment or channel balance.`,
      weekly: `Complete one peer transfer or channel rebalance transaction each week through ${n}.`,
      risk: `Keep channel liquidity balanced and verify all official announcements before claiming incentives.`,
    };
  }
  return {
    enter: `Deposit $${capital} USDC into ${n}'s primary vault or yield pool on ${chain} and hold the receipt shares.`,
    weekly: `Compound rewards or execute one small deposit/claim cycle each week on ${n} (${chain}).`,
    risk: `Monitor smart-contract timelocks and withdrawal queues; verify eligibility only on ${n}'s official site.`,
  };
}

function clampStep(raw: string): string {
  const trimmed = raw.trim().replace(/\s+/g, ' ');
  if (trimmed.length > 600) return `${trimmed.slice(0, 596)}...`;
  if (trimmed.length < 20) return `${trimmed} Verify on official protocol dashboard.`;
  return trimmed;
}

export function buildFarmPlan(p: SnapshotProtocol, ageDays: number | null): { farm: FarmMeta; steps: string[] } {
  const { primary, secondary } = selectExecutionChain(p.chains);
  const gas = chainGasProfile(primary);
  const capital = capitalForTvl(p.tvl_usd);
  const holdDays = holdDaysFor(ageDays, p.change_7d);
  const weeks = Math.max(4, Math.floor(holdDays / 7));
  const totalGas = round2(gas.fund + gas.enter + gas.weekly * weeks + gas.exit);
  const activeMinutes = 5 + 15 + weeks * 6 + 10 + 5;
  const detail = categoryActionDetail(p, primary, capital);

  const chainNote =
    p.chains.length > 1 && primary !== p.chains[0]
      ? `Selected ${primary} over ${p.chains[0]} among ${p.chains.length} chains to minimize gas.`
      : `Operates natively on ${primary} (${gas.tier}).`;

  const multiChainNote = secondary
    ? ` Optional: route one small $${Math.round(capital * 0.25)} touchpoint on ${secondary} mid-window.`
    : '';

  const steps = [
    clampStep(
      `Fund an isolated farming wallet on ${primary} with $${capital} USDC plus $${Math.max(5, Math.ceil(totalGas * 1.5))} gas buffer. ${chainNote} Cost: ~${fmtUsdShort(gas.fund)} bridge/transfer gas. Time: 5 minutes.`,
    ),
    clampStep(`${detail.enter} Cost: $${capital} principal + ~${fmtUsdShort(gas.enter)} entry gas. Time: 15 minutes setup.`),
    clampStep(
      `${detail.weekly} Cost: ~${fmtUsdShort(gas.weekly)} gas per week (~${fmtUsdShort(round2(gas.weekly * weeks))} across ${weeks} wks). Time: 6 minutes weekly.`,
    ),
    clampStep(
      `Hold the active position continuously for ${holdDays} days across multiple epoch snapshots.${multiChainNote} Cost: $${capital} capital locked (no extra fee). Time: ${holdDays} calendar days.`,
    ),
    clampStep(
      `${detail.risk} Check ${p.name}'s official points/rewards page before any withdrawal. Cost: $0 verification fee. Time: 10 minutes.`,
    ),
    clampStep(
      `Record wallet address, snapshot dates, tx hashes, and total gas (~${fmtUsdShort(totalGas)}), then unwind cleanly post-snapshot. Cost: ~${fmtUsdShort(gas.exit)} exit gas. Time: 5 minutes.`,
    ),
  ];

  return {
    farm: {
      chain: primary,
      chain_tier: gas.tier,
      secondary_chain: secondary,
      capital_usd: capital,
      hold_days: holdDays,
      weeks,
      total_gas_usd: totalGas,
      active_minutes: activeMinutes,
    },
    steps,
  };
}

export function buildRadarOutput(
  snapshot: Snapshot,
  params: ModelParams = MODEL_PARAMS,
): { board: BoardRow[]; payload: DashboardPayload } {
  const watchlistSet = new Set(snapshot.watchlist);

  // 1. Collect live-token protocols & Empirical Bayes category comparables
  const liveProtocols: SnapshotProtocol[] = [];
  const rawByCat = new Map<string, number[]>();
  const peersByCat = new Map<string, PeerBenchmark[]>();
  const allQualifyingRatios: number[] = [];
  const allPeers: PeerBenchmark[] = [];

  for (const p of snapshot.protocols) {
    if (!isNoToken(p)) {
      liveProtocols.push(p);
      if (p.mcap_usd !== null && p.mcap_usd > 0 && p.tvl_usd > 0 && !EXCLUDED_CATEGORIES.has(p.category ?? '')) {
        const cat = p.category ?? 'Other';
        const rawRatio = p.mcap_usd / p.tvl_usd;
        const winsRatio = clamp(rawRatio, params.ratio_floor, params.ratio_cap);
        allQualifyingRatios.push(winsRatio);
        if (!rawByCat.has(cat)) rawByCat.set(cat, []);
        rawByCat.get(cat)!.push(winsRatio);

        const peer: PeerBenchmark = {
          slug: p.slug,
          name: p.name,
          symbol: p.symbol,
          category: p.category,
          tvl_usd: p.tvl_usd,
          mcap_usd: p.mcap_usd,
          ratio: round4(rawRatio),
        };
        if (!peersByCat.has(cat)) peersByCat.set(cat, []);
        peersByCat.get(cat)!.push(peer);
        allPeers.push(peer);
      }
    }
  }

  const globalMedian = allQualifyingRatios.length > 0 ? median(allQualifyingRatios) : 0.25;

  // 2. Partition no-token universe into watchlist, early, excluded
  const rankedCandidates: Array<{ p: SnapshotProtocol; tier: 'watchlist' | 'early' }> = [];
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

    const reason = exclusionReason(p, snapshot.floor_usd);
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
      rankedCandidates.push({ p, tier: 'early' });
      const cat = p.category ?? 'Other';
      preCountByCat.set(cat, (preCountByCat.get(cat) ?? 0) + 1);
    }
  }

  // Build Category Comp Summaries
  const allCatKeys = new Set<string>([...rawByCat.keys(), ...preCountByCat.keys()]);
  const compMap = new Map<string, CategoryCompSummary>();
  for (const cat of allCatKeys) {
    const arr = rawByCat.get(cat) ?? [];
    const n = arr.length;
    const rawMed = n > 0 ? median(arr) : null;
    const useCategory = n >= params.min_category_peers && rawMed !== null;
    const weight = useCategory ? n / (n + params.prior_k) : 0;
    const shrunk = useCategory && rawMed !== null ? weight * rawMed + (1 - weight) * globalMedian : globalMedian;
    const peers = (peersByCat.get(cat) ?? [])
      .slice()
      .sort((a, b) => b.tvl_usd - a.tvl_usd || byCodeUnit(a.slug, b.slug))
      .slice(0, 4);
    compMap.set(cat, {
      category: cat,
      peer_count: n,
      raw_median: rawMed !== null ? round4(rawMed) : null,
      shrunk_multiple: round4(shrunk),
      weight: round4(weight),
      source: useCategory ? 'category_eb' : 'global_prior',
      pre_count: preCountByCat.get(cat) ?? 0,
      peers,
    });
  }

  // 3. Score every pre-token candidate
  const scored = rankedCandidates.map(({ p, tier }) => {
    const cat = p.category ?? 'Other';
    const comp = compMap.get(cat)!;
    const ageDays = computeAgeDays(snapshot.as_of, p.listed_at);
    const growthPct = clamp(p.change_7d ?? 0, params.growth_floor, params.growth_cap);
    const growthMult = 1 + (growthPct / 100) * params.growth_weight;
    const ageEff = ageDays ?? params.unknown_age_days;
    const maturityMult = params.maturity_floor + (Math.min(Math.max(ageEff, 0), params.maturity_days) / params.maturity_days) * params.maturity_range;
    const chainMult = Math.min(params.chain_bonus_cap, 1 + params.chain_bonus_step * Math.log2(Math.max(1, p.chains.length)));
    const implied = Math.max(1, Math.round(p.tvl_usd * comp.shrunk_multiple * growthMult * maturityMult * chainMult));
    const bear = Math.max(1, Math.round(implied * 0.65));
    const bull = Math.max(1, Math.round(implied * 1.55));
    const yieldPer1k = Math.round(((implied * params.airdrop_pool_pct) / Math.max(1, p.tvl_usd)) * 1000 * 10) / 10;
    const { farm, steps } = buildFarmPlan(p, ageDays);

    return {
      p,
      tier,
      ageDays,
      comp,
      growthPct: round4(growthPct),
      growthMult: round4(growthMult),
      maturityMult: round4(maturityMult),
      chainMult: round4(chainMult),
      implied,
      bear,
      bull,
      yieldPer1k,
      farm,
      steps,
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
    implied_value_usd: item.implied,
    bear_value_usd: item.bear,
    bull_value_usd: item.bull,
    est_yield_per_1k_usd: item.yieldPer1k,
    model: {
      version: params.version,
      cat_mult: item.comp.shrunk_multiple,
      cat_peer_count: item.comp.peer_count,
      cat_source: item.comp.source,
      growth_pct: item.growthPct,
      growth_mult: item.growthMult,
      maturity_mult: item.maturityMult,
      chain_mult: item.chainMult,
    },
    farm: item.farm,
    farm_steps: item.steps,
  }));

  // Live token entries sorted by mcap then TVL
  const liveSorted = liveProtocols
    .slice()
    .sort((a, b) => (b.mcap_usd ?? -1) - (a.mcap_usd ?? -1) || b.tvl_usd - a.tvl_usd || byCodeUnit(a.slug, b.slug))
    .slice(0, 120)
    .map((p) => {
      const hasMcap = p.mcap_usd !== null && p.mcap_usd > 0 && p.tvl_usd > 0;
      const inComps = hasMcap && !EXCLUDED_CATEGORIES.has(p.category ?? '');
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
        in_comps: inComps,
      };
    });

  excluded.sort((a, b) => b.tvl_usd - a.tvl_usd || byCodeUnit(a.slug, b.slug));

  const categoryComps = [...compMap.values()].sort(
    (a, b) => b.peer_count - a.peer_count || b.pre_count - a.pre_count || byCodeUnit(a.category, b.category),
  );
  const globalPeers = allPeers.slice().sort((a, b) => b.tvl_usd - a.tvl_usd || byCodeUnit(a.slug, b.slug)).slice(0, 4);

  const watchlistCount = board.filter((r) => r.tier === 'watchlist').length;
  const earlyCount = board.length - watchlistCount;

  const payload: DashboardPayload = {
    as_of: snapshot.as_of,
    source: snapshot.source,
    floor_usd: snapshot.floor_usd,
    model: params,
    counts: {
      total: snapshot.protocols.length,
      watchlist: watchlistCount,
      early: earlyCount,
      ranked: board.length,
      live: liveProtocols.length,
      live_with_mcap: liveProtocols.filter((p) => p.mcap_usd !== null && p.mcap_usd > 0).length,
      live_comps_peers: allQualifyingRatios.length,
      excluded: excluded.length,
    },
    global_median_ratio: round4(globalMedian),
    category_comps: categoryComps,
    global_peers: globalPeers,
    rows: board.map((r) => ({
      rank: r.rank,
      slug: r.slug,
      name: r.name,
      tier: r.tier,
      category: r.category,
      chains: r.chains,
      tvl_usd: r.tvl_usd,
      change_7d: r.change_7d,
      listed_at: r.listed_at,
      age_days: r.age_days,
      implied_value_usd: r.implied_value_usd,
      bear_value_usd: r.bear_value_usd,
      bull_value_usd: r.bull_value_usd,
      est_yield_per_1k_usd: r.est_yield_per_1k_usd,
      cat_mult: r.model.cat_mult,
      cat_peer_count: r.model.cat_peer_count,
      growth_mult: r.model.growth_mult,
      maturity_mult: r.model.maturity_mult,
      chain_mult: r.model.chain_mult,
      farm_chain: r.farm.chain,
      farm_capital_usd: r.farm.capital_usd,
      farm_hold_days: r.farm.hold_days,
      farm_gas_usd: r.farm.total_gas_usd,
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
