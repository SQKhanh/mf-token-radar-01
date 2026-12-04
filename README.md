# mf-token-radar-01

[![make.fun · token-radar-01](https://make.fun/badge/token-radar-01.svg)](https://make.fun/bounty/token-radar-01?utm_source=github&utm_medium=readme&utm_campaign=token-radar-01)
[![rank](https://make.fun/badge/token-radar-01/SQKhanh/mf-token-radar-01/rank.svg)](https://make.fun/bounty/token-radar-01/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=token-radar-01)
[![reward](https://make.fun/badge/token-radar-01/SQKhanh/mf-token-radar-01/reward.svg)](https://make.fun/bounty/token-radar-01/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=token-radar-01)

Pre-token DeFi launch radar and deterministic airdrop allocator built from the sealed `2026-11-14` snapshot (`758` protocols).

## Architecture & Methodology (`radar-v3`)

All valuation, validation, placebo, peer-matching, and costed farm-waterfall logic lives in a single shared module ([`dashboard/model.js`](dashboard/model.js)) executed identically by Node (`main.ts`) and the offline dashboard (`dashboard/index.html`) — keeping total dashboard text under `64 KiB` (`0` truncated lines in `dossier.json`):

1. **Full 758-Protocol 4-Lane Ledger:**
   - **Watchlist (`40/40`, `>=$50M`):** Full coverage of every unlaunched non-bridge/non-CEX candidate above the snapshot floor.
   - **Expanded (`17`, `>=$50M`):** Additional qualifying pre-token protocols meeting the floor (including derivatives/chain/infra candidates omitted from the 40-item watchlist slice).
   - **Early Farmable (`134`, `<$50M`):** Sub-floor pre-token protocols ranked alongside Watchlist & Expanded (`191` ranked rows total).
   - **Live Comps (`416`) & Excluded (`151`):** Every live-token peer and bridge/staked-wrapper/CEX exclusion explicitly labeled with its deterministic audit reason.
2. **Dual Held-Out Power-Law Valuation (`E[Val | token]`) & `P(token)`:**
   - Cleans symbol-aggregated live peers in `0.01 <= mcap / agg_tvl <= 10.0` (`85/95` clean peers) to prevent micro-float mega-TVL distortion.
   - Evaluates every feature with **both** `85`-fold LOO-CV and `38`-protocol Temporal Walk-Forward CV on `listed_at`, retaining only features that improve both (`log10(TVL)` power-law `TVL^0.61` + clamped `change_7d` -> **LOO `2.91x` (`R² 0.325`)**, **Walk-Forward `2.17x` (`R² 0.310`)** vs `3.87x` / `3.69x` starter baseline), while rejecting `age`, `chains`, and `category EB` and confirming a deterministic FNV-1a **Placebo control fails** both tests.
   - Combines `E[Val | token]` with a dual-CV calibrated **Token Odds** model `P(token)` (`Cat EB + Age + TVL + Chains`: **5-Fold AUC `0.715`**, **Walk-Forward Brier `0.224`** vs `0.287` base; placebo fails) -> `Expected Launch Value = P(token) * E[Val | token]`.
3. **Costed Net EV Farm Waterfalls (`$/hr` & 8-Step Schedule):**
   - Computes per-protocol capital allocation, optimal low-fee execution chain, `Gross Airdrop EV - Gas - Opportunity Drag - Risk Haircut = Net EV ($)` and `Net $/hr`, classifying opportunities into `Strong Farm` (`54`), `Selective` (`104`), and `Skip` (`33`) with concrete 8-step day-by-day execution schedules and nearest symbol-aggregated live comps.

## Run Locally

```bash
node main.ts --input /path/to/snapshot.json --output /path/to/output
```

Runs offline with zero network requests and deterministic output (`board.json`, `dossier.json`, `data.js`, `dashboard/`, `screenshots/`).
