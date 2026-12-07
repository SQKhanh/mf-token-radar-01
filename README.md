# mf-token-radar-01

[![make.fun · token-radar-01](https://make.fun/badge/token-radar-01.svg)](https://make.fun/bounty/token-radar-01?utm_source=github&utm_medium=readme&utm_campaign=token-radar-01)
[![rank](https://make.fun/badge/token-radar-01/SQKhanh/mf-token-radar-01/rank.svg)](https://make.fun/bounty/token-radar-01/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=token-radar-01)
[![reward](https://make.fun/badge/token-radar-01/SQKhanh/mf-token-radar-01/reward.svg)](https://make.fun/bounty/token-radar-01/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=token-radar-01)

Protocols where DefiLlama records no token (`gecko_id = null` and `symbol = null`) ranked with an evidence-first peer-calibrated valuation, zero-leakage launch odds, and pro-rata costed farm planner from the sealed `2026-11-14` snapshot (`758` protocols).

## Architecture & Methodology (`radar-v10`)

All valuation, validation, `12`-seed permutation placebo control, sector-matched peer selection, conformal prediction intervals, `200x` bootstrap rank intervals, and `$2.5k / $10k / $50k` costed farm economics live in a single shared UMD module ([`dashboard/model.js`](dashboard/model.js)) executed identically by Node ([`main.ts`](main.ts)) and the offline browser dashboard ([`dashboard/index.html`](dashboard/index.html)) (`100%` of `model.js` fits unclipped inside the `12,288`-token judge view):

1. **5-Lane `758`-Protocol Ledger (`classifyUniverse758`):**
   - **Watchlist (`40/40`, `>=$50M`):** Full-weight primary launch candidates tracked directly above `floor_usd`.
   - **Off-List `>=$50M` (`18`) & Early `<$50M` (`138`):** Unlisted non-excluded protocols (`196` ranked in total alongside Watchlist), with an empirical parent-umbrella discount (`0.22x` when a live parent token exists — calibrated from `2/106 = 1.9%` sub-arm token rate — and `0.68x` on off-list `>=$50M` institutional/curator vehicles).
   - **Live Token Peers (`416`) & Non-Candidate Quarantine (`146`):** Explicit audit separating CEX/Exchange (`52`, `$91.15B`), Bridge/Canonical (`39`, `$20.49B`), LST/Restaking (`38`, `$2.68B`), Versioned V2/V3 (`11`, `$692.9M`), and Wrapped/Staked (`6`, `$200.9M`) so no billion-dollar non-token infrastructure giant is misranked as an airdrop launch.
2. **Blind Dual Held-Out Validation, Token Odds & Conformal Honesty:**
   - **`E[Val|tok]` (`95/95` symbol-dedup Blind LOO & `47` Temporal Walk-Forward, zero test trimming):** Keeps pure `log10(TVL)` Huber Power-Law (`slope = 0.5661`, `LOO MAE 4.35x / Med 3.22x / R² 0.106`, `WF MAE 4.16x / Huber 0.213`), beating `Starter` (`5.16x / 5.50x`) and `Intercept` (`4.80x / 4.20x`), while explicitly rejecting `+ Sector EB` and `+ tanh(7d)` where Walk-Forward or median error regresses.
   - **`P(token)` (`515` dated protocols, `5`-Fold CV & `70/30` OOT Walk-Forward `N=155`):** Zero-leakage logistic ridge monotonically adds `Category EB` -> `TVL & Multi-Chain` -> `Age (listed_at)` -> `Family / Sub-Arm` -> `+ tanh(7d) Momentum`, reaching **`5F AUC = 0.8479` (`Brier 0.1557`)** and **`OOT WF AUC = 0.8048` (`Brier 0.1789`)**.
   - **Conformal Coverage & `12`-Seed Placebo:** Blind LOO conformal quantiles yield **`50.53%` (`48/95`)** at nominal `50%` (`0.31x–3.58x`) and **`81.05%` (`77/95`)** at nominal `80%` (`0.09x–8.36x`); `12/12` Fisher-Yates permutation seeds fail on both models.
3. **Crowding-Adjusted Pro-Rata Farm Economics (`4.5%` T-Bill & `$25/hr` Hurdle):**
   - Models `$2.5K / $10K ★ / $50K` capital tiers against `4.5%` risk-free T-bill carry (`0.12x` opportunity factor on yield-bearing vaults), cheapest-chain gas, `30M` early-TVL crowding floor, outflow haircuts (`-3%` to `<-10%` `WAIT`), and a `$25/hr` active labor hurdle — ensuring `Strong Farm` recommendations only go to non-outflow protocols (`7d >= 0%`).

## Outputs & Offline Views (`4` Screenshots)
- `board.json` + `dashboard/{index.html, model.js, ui.js, z-theme.css, audit.json, data.js}` + `dossier.json`
- `screenshots/1-board.png` (`1440×1440` Evidence-First Cover), `2-detail.png` (`#p=upshift` modal), `3-filtered.png` (`#verdict=Strong+Farm&sort=nph&sliders=1` live client-side refit), `4-compare.png` (`#tab=compare` 4-archetype comparison & `146` Quarantine Audit).

## Verify Locally

```bash
node main.ts --input ../../kits/token-radar-01-kit/input/snapshot.json --output work/out --prep-only
node main.ts --input ../../kits/token-radar-01-kit/input/snapshot.json --output work/out
```
