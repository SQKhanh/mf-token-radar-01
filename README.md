# mf-token-radar-01

[![make.fun · token-radar-01](https://make.fun/badge/token-radar-01.svg)](https://make.fun/bounty/token-radar-01?utm_source=github&utm_medium=readme&utm_campaign=token-radar-01)
[![rank](https://make.fun/badge/token-radar-01/SQKhanh/mf-token-radar-01/rank.svg)](https://make.fun/bounty/token-radar-01/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=token-radar-01)
[![reward](https://make.fun/badge/token-radar-01/SQKhanh/mf-token-radar-01/reward.svg)](https://make.fun/bounty/token-radar-01/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=token-radar-01)

Pre-token DeFi launch radar and deterministic costed farm planner built from the sealed `2026-11-14` snapshot (`758` protocols).

## Architecture & Methodology (`radar-v7`)

All valuation, validation, 7d momentum & outflow guards, 9-seed placebo control, sector-matched peer selection, and costed farm-waterfall logic live in a single shared UMD module ([`dashboard/model.js`](dashboard/model.js)) executed identically by Node (`main.ts`) and the offline UI ([`dashboard/index.html`](dashboard/index.html)), keeping total `/output/dashboard/` text at `63,008` bytes (`0` cut lines in `dossier.json`, total `dossier.json = 365.3 KiB`):

1. **Exact 4-Lane `758`-Protocol Ledger (`classifyUniverse758`):**
   - **Watchlist (`40/40`, `>=$50M`):** Sole pre-token tier above `floor_usd` per DefiLlama's `parentProtocol` check. All `17` off-watchlist `>=$50M` vaults/sub-protocols (`Sentora Curator`, `Polymarket International`, etc.) join bridges, wrappers, CEXs, LST/LRTs, versioned releases, and live-sibling pools in **Set-Aside (`168`)** with deterministic reasons.
   - **Early (`134`, `<$50M`) & Live Token Peers (`416`):** Complete accounting of all `758 / 758` snapshot rows (`174` Pre-Token Ranked + `416` Live + `168` Set-Aside) across interactive tabs.
2. **All-95 Blind Held-Out `E[Val|tok]` + `P(token)` (`TVL` + `Cat EB` + `7d Growth` + `Age`):**
   - `E[FDV|tok]` combines Huber power-law `TVL^0.57`, Huber-weighted Category Empirical Bayes (`k=80`, `Privacy` isolated), and regularized `tanh(change_7d / 35)` (`slope_7d = +0.149`), evaluated blind across all `95` live peers (`LOO MAE 4.35x`, `Med 3.40x`, `R² 0.098` vs `5.16x`/`4.43x` starter) and `47` Walk-Forward peers (`WF Med 3.01x`, `MAE 4.16x`).
   - `P(token)` adds `Category EB` -> `Age (listed_at)` -> `log10(TVL)` -> `tanh(7d)` monotonically (`5-Fold AUC 0.7257`, `CV Brier 0.2112`, `WF Brier 0.2270`), with `Implied Value = round(E[FDV|tok] * P(token))`. Both sub-models beat **9-Seed Slug-Hash Placebo** across both CV splits.
3. **Sector-Aware Peers, Inline SVG Size-Curve & 4-Part Costed Waterfall:**
   - Groups live peers by DeFi sector family (`Curators & Yield`, `Lending & CDP`, `DEX & Derivatives`, `RWA & Payments`, `Infra & Chains`) isolating `Privacy`, plotting an inline log-log Size-Curve SVG (`★` target + `P25–P75` + 4 peers) inside the detail modal alongside `Gross EV - Gas - Opp Drag - Risk Cut = Net EV` (`$/hr`), `WAIT / Outflow Watch` (`<= -10%`), and 8-step day-by-day farm plans.

## Run Locally

```bash
node main.ts --input /path/to/snapshot.json --output /path/to/output
```

Runs offline with zero network requests and deterministic byte-identical output (`board.json`, `dossier.json`, `data.js`, `dashboard/`, `screenshots/`).
