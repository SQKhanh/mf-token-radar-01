# mf-token-radar-01

[![make.fun · token-radar-01](https://make.fun/badge/token-radar-01.svg)](https://make.fun/bounty/token-radar-01?utm_source=github&utm_medium=readme&utm_campaign=token-radar-01)
[![rank](https://make.fun/badge/token-radar-01/SQKhanh/mf-token-radar-01/rank.svg)](https://make.fun/bounty/token-radar-01/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=token-radar-01)
[![reward](https://make.fun/badge/token-radar-01/SQKhanh/mf-token-radar-01/reward.svg)](https://make.fun/bounty/token-radar-01/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=token-radar-01)

Pre-token DeFi launch radar and deterministic airdrop allocator built from the sealed `2026-11-14` snapshot (`758` protocols).

## Architecture & Methodology (`radar-v4`)

All valuation, validation, 9-seed placebo, peer-matching, caveat tagging, and costed farm-waterfall logic lives in a single shared UMD module ([`dashboard/model.js`](dashboard/model.js)) executed identically by Node (`main.ts`) and the offline dashboard (`dashboard/index.html`) — keeping total dashboard text at `63,471` bytes (`0` truncated lines in `dossier.json`, total `dossier.json = 345.9 KiB`):

1. **Complete 758-Protocol 4-Lane Ledger:**
   - **Watchlist (`40/40`, `>=$50M`):** Full coverage of every unlaunched candidate in `snapshot.watchlist`, paired with data-driven category caveats (`Curator vault`, `Unverified on DL`, `Infra / DL null`) where DefiLlama records `gecko_id: null` or curated-vault structures.
   - **Expanded (`17`, `>=$50M`) & Early (`134`, `<$50M`):** `191` ranked rows total, plus `416` Live Comps and `151` deterministically excluded records.
2. **All-95 Blind Evaluation & Huber Power-Law (`E[Val | token]`):**
   - Evaluates LOO-CV across **all `95/95`** symbol-aggregated live peers and Walk-Forward CV across **all `47`** later dated peers (**zero test filtering**); robust Huber IRLS (`delta=0.5`) and `[0.01, 10]` ratio trimming are applied strictly **inside training folds only**.
   - Retains only `log10(TVL)` power-law (`TVL^0.57`: LOO `MAE 4.35x`, `Med 3.22x`, `R² 0.106` vs `4.43x`/`5.16x` starter; WF `MAE 4.16x`, `Huber 0.213`), rejecting `change_7d`, `listed_at Age`, `log2(Chains)`, and `Category EB`.
3. **Step-by-Step `P(token)` Ablation & 9-Seed Placebo Control:**
   - Ablates features individually (`n=435`, WF `n=189`) with per-fold mean AUC (`Base Rate = 0.5000` -> `+ Category EB 0.6301` -> `+ Age 0.7018` -> `+ log10(TVL) 0.7204` KEEP -> `+ log2(Chains) 0.7201` REJECT).
   - 9-seed slug-hash **Placebo control fails** both `E[Val|tok]` (`MAE 4.39x`, `WF 4.26x`) and `P(token)` (`AUC 0.7191`, `WF Brier 0.2278`).
4. **Costed Net EV Waterfalls (`$/hr` & 8-Step Schedule):**
   - Displays visual stacked waterfall splits (`Gross EV` -> `Gas` -> `Opp Drag` -> `Risk Cut` -> `Net Retained`), `$/hr`, nearest train-band comps, and 8-step day-by-day execution plans (`66 Strong Farm · 91 Selective · 34 Skip`).

## Run Locally

```bash
node main.ts --input /path/to/snapshot.json --output /path/to/output
```

Runs offline with zero network requests and deterministic output (`board.json`, `dossier.json`, `data.js`, `dashboard/`, `screenshots/`).
