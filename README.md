# mf-token-radar-01

[![make.fun · token-radar-01](https://make.fun/badge/token-radar-01.svg)](https://make.fun/bounty/token-radar-01?utm_source=github&utm_medium=readme&utm_campaign=token-radar-01)
[![rank](https://make.fun/badge/token-radar-01/SQKhanh/mf-token-radar-01/rank.svg)](https://make.fun/bounty/token-radar-01/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=token-radar-01)
[![reward](https://make.fun/badge/token-radar-01/SQKhanh/mf-token-radar-01/reward.svg)](https://make.fun/bounty/token-radar-01/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=token-radar-01)

Pre-token DeFi launch radar and deterministic multi-tier costed farm planner built from the sealed `2026-11-14` snapshot (`758` protocols).

## Architecture & Methodology (`radar-v8`)

All valuation, validation, 12-seed permutation placebo control, sector-matched peer selection, and `$2.5k / $10k / $50k` costed farm economics live in a single shared UMD module ([`dashboard/model.js`](dashboard/model.js)) executed identically by Node (`main.ts`) and the offline UI ([`dashboard/index.html`](dashboard/index.html)):

1. **Exact 4-Lane `758`-Protocol Ledger (`classifyUniverse758`):**
   - **Watchlist (`40/40`, `>=$50M`):** Sole pre-token tier above `floor_usd` per DefiLlama's `parentProtocol` check. All `17` off-watchlist `>=$50M` vaults/sub-protocols join bridges, wrappers, CEXs, LST/LRTs, versioned releases, and live-sibling pools in **Set-Aside (`168`)** with explicit reasons.
   - **Early (`134`, `<$50M`) & Live Token Peers (`416`):** Complete accounting of all `758 / 758` snapshot rows (`174` Pre-Token Ranked + `416` Live + `168` Set-Aside).
2. **Contradiction-Free Blind Dual Held-Out Validation & 12-Seed Permutation Placebo:**
   - **`E[Val|tok]` (`95` LOO / `47` WF, zero test-set filtering):** Keeps pure `log10(TVL)` Huber Power-Law (`slope = 0.5661`, `LOO MAE 4.35x`, `Med 3.22x`, `R² 0.106`, `WF MAE 4.16x`, `H 0.213`), beating `Starter` (`5.16x / 5.50x`) and `Intercept` (`4.80x / 4.20x`), while explicitly rejecting non-TVL additions (`+ Cat EB`, `+ tanh(7d)`) that fail the simultaneous LOO + Walk-Forward gate.
   - **`P(token)` (`435` 5-Fold CV / `189` WF):** Monotonically proves `Category EB` (`0.6301`) -> `Age` (`0.7018`) -> `log10(TVL)` (`0.7204`) -> `tanh(7d)` (`0.7257`, `CV Brier 0.2112`, `WF Brier 0.2270`), with `Implied Value = round(P(token) * E[Val|tok])`.
   - **12-Seed Fisher-Yates Feature-Permutation Placebo (`seeds = 1..12`):** Fails `12/12` seeds on both `E[Val|tok]` and `P(token)`.
3. **3-Tier Capital Sensitivity (`$2.5k / $10k / $50k`) & Two-Tier Outflow Warnings:**
   - Evaluates `Gross EV = P(tok) * E[Val|tok] * Pool% * Share` minus `(Gas + Slippage/Opp Drag + Risk Haircut)` across `$2.5k`, `$10k` (board default), and `$50k`, attaching prominent `OUTFLOW WAIT` (`<= -10%`) and `7D OUTFLOW` (`-10% < g <= -3%`) caution tags alongside Verdicts.

## Run Locally

```bash
node main.ts --input /path/to/snapshot.json --output /path/to/output
```

Runs offline with zero network requests and deterministic byte-identical output (`board.json`, `dossier.json`, `data.js`, `dashboard/`, `screenshots/`).
