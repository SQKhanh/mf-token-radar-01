# mf-token-radar-01

[![make.fun · token-radar-01](https://make.fun/badge/token-radar-01.svg)](https://make.fun/bounty/token-radar-01?utm_source=github&utm_medium=readme&utm_campaign=token-radar-01)
[![rank](https://make.fun/badge/token-radar-01/SQKhanh/mf-token-radar-01/rank.svg)](https://make.fun/bounty/token-radar-01/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=token-radar-01)
[![reward](https://make.fun/badge/token-radar-01/SQKhanh/mf-token-radar-01/reward.svg)](https://make.fun/bounty/token-radar-01/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=token-radar-01)

Pre-token DeFi launch radar and deterministic costed farm planner built from the sealed `2026-11-14` snapshot (`758` protocols).

## Architecture & Methodology (`radar-v6`)

All valuation, validation, TGE readiness, sector-matched peer selection, and `$10k`-default costed farm planning live in a single shared UMD module ([`dashboard/model.js`](dashboard/model.js)) executed identically by Node (`main.ts`) and the offline UI ([`dashboard/index.html`](dashboard/index.html)), keeping total `/output/dashboard/` text at `62,879` bytes (`0` cut lines in `dossier.json`):

1. **758-Protocol Universe Partition:**
   - **Watchlist (`40/40`), Expanded (`31 >= $50M`), Early (`162 < $50M`):** `233` pre-token DeFi protocols ranked strictly by `implied_value_usd`, separated cleanly from `416` live-token rows (`103` symbol-aggregated DeFi peers) and `109` excluded CEX/bridge/custodial-wrapper entries.
2. **4-Pillar Sector-Shrunk Empirical Bayes Power-Law:**
   - Fits `log10(MCap) = a0 + b1*(log10(TVL) - 8) + EB(Sector, Category) + b2*tanh(change_7d / 30) + b3*logAge` via Huber IRLS with weakly informative Gaussian priors across 6 DeFi sector families (`Curators & Yield`, `Lending & Credit`, `RWA & Basis`, `DEX & Markets`, `Restaking & Staking`, `Infra & Payments`).
   - Implied Launch Valuation reports direct expected market cap (`P25–P75` peer uncertainty band) without discounting by launch odds; TGE Readiness (`16%–88%`, 5-fold OOF `AUC 0.68`) is surfaced separately.
   - **Blind Held-Out Verification (all `103` live peers, zero test filtering):** LOO-CV `3.16x` median error (`log10 MAE 0.644` vs `0.727` starter), chronological Walk-Forward CV `3.5x` vs `4.1x` starter, and `9/9` feature-permutation Placebo wins.
3. **Sector-Aware Peers & `$2.5k / $10k / $50k` Costed Farm Playbooks:**
   - Pairs each protocol with its 4 closest same-category / same-sector live governance peers (`Privacy` isolated from unrelated DeFi sectors).
   - Computes sub-linear points dilution, chain-specific gas, slippage, and net `$/hr` Farmer Alpha (`$10k` default, live-switchable `$2.5k` / `$10k` / `$50k`), generating 6–7 concrete category-tailored execution steps matching `board.json` and the UI detail modal.

## Run Locally

```bash
node main.ts --input /path/to/snapshot.json --output /path/to/output
```

Runs offline with zero network requests and deterministic byte-identical output (`board.json`, `dossier.json`, `data.js`, `dashboard/`, `screenshots/`).
