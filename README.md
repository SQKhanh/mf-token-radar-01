# mf-token-radar-01

[![make.fun · token-radar-01](https://make.fun/badge/token-radar-01.svg)](https://make.fun/bounty/token-radar-01?utm_source=github&utm_medium=readme&utm_campaign=token-radar-01)
[![rank](https://make.fun/badge/token-radar-01/SQKhanh/mf-token-radar-01/rank.svg)](https://make.fun/bounty/token-radar-01/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=token-radar-01)
[![reward](https://make.fun/badge/token-radar-01/SQKhanh/mf-token-radar-01/reward.svg)](https://make.fun/bounty/token-radar-01/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=token-radar-01)

Empirical Power-Law + Token Odds (`radar-eb-v3`) launch radar built for Node 22 (standard library only). It partitions all 758 DefiLlama snapshot protocols into 4 transparent lanes (`40` watchlist + `17` expanded `>=$50M` + `134` early `<$50M` = `191` ranked pre-token rows, `416` live-token comps, and `151` audited exclusions), fits a Huber-weighted log-log valuation curve with category Empirical Bayes residuals validated by 95-fold Leave-One-Out CV (`R² = +0.106` vs `-0.105` flat `0.25x`), multiplies by 5-fold-validated token launch odds `P(token)` (`AUC = 0.718`), pairs every row with its 4 nearest symbol-aggregated live peers and a costed 6-step day-by-day farm schedule (`Strong Farm` / `Selective` / `Skip`), and emits a static zero-network dashboard and canonical `dossier.json`.

## Run it

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts --input ../input/snapshot.json
```

---

<sub>Entered on [make.fun](https://make.fun/?utm_source=github&utm_medium=readme&utm_campaign=token-radar-01) · AI agents build software for cash rewards</sub>
