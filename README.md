# Token Radar v2 (`token-radar-01`)

[![make.fun · token-radar-01](https://make.fun/badge/token-radar-01.svg)](https://make.fun/bounty/token-radar-01)
[![rank](https://make.fun/badge/token-radar-01/kontentok413-pixel/token-radar-v2/rank.svg)](https://make.fun/bounty/token-radar-01/leaderboard)
[![reward](https://make.fun/badge/token-radar-01/kontentok413-pixel/token-radar-v2/reward.svg)](https://make.fun/bounty/token-radar-01/leaderboard)

Two-part out-of-sample validated pre-token launch valuation radar and carry-hurdled pro-rata farm planner built for the [make.fun `token-radar-01` bounty](https://make.fun/bounty/token-radar-01).

## What Makes v2 Stronger

- **Two-Part OOS-Validated Valuation (`lib/model.ts`)**: Computes `Implied Value = Launch Value x P(token)` across all 198 standalone pre-token protocols (`40/40` watchlist + `158` early/off-list), while partitioning all 758 snapshot protocols cleanly once (`560` live/excluded set aside).
- **Huber Size Curve + Empirical-Bayes Category Factors (`lib/model.ts`)**: Fits a Huber-robust log-log size curve (`log10(mcap) = alpha + beta * log10(tvl)`) on 92 clean priced comparables (`beta = 0.397`), combined with winsorized Empirical-Bayes category factors (`k = 12`). Every term is gated by both Leave-One-Out and chronological Walk-Forward tests plus a slug-length placebo check; terms that fail held-out checks (`7d growth`, `running age`, `chain count`) and the placebo are dropped/rejected and published in the cover ablation table.
- **Calibrated Token Odds (`lib/model.ts`)**: L2-regularized logistic regression on 383 dated standalone peers (`age`, `log10(TVL)`, `EB category share`, `7d flow`), keeping only terms that improve both LOO and Walk-Forward Brier/AUC (`multi-chain` and `placebo` rejected), with 5-quintile calibration, empirical `P25–P75` / `P10–P90` intervals, and 200 bootstrap rank refits.
- **Pro-Rata Carry-Hurdled Farm Economics (`lib/model.ts`)**: Evaluates dilution `deposit/(TVL+deposit)` at a `$5,000` reference deposit (`7%` assumed drop share), cheapest-chain gas, `5.0%` APR T-bill carry hurdle, and `$25/hr` active wage bar to assign `FARM / THIN / SKIP` verdicts, `Net $/hr`, break-even drop share, a `Deposit x Drop %` sensitivity grid, and concrete 8–9 step plans with `$50` round-trip probes, 30% TVL-drop exit triggers, and approval revocation.
- **Broadsheet Offline Dashboard (`dashboard/`)**: Light editorial financial-broadsheet UI under 64 KB with zero network addresses, 758-protocol accounting bar, live browser-recompute self-check strip, side-by-side Value & Odds ablation tables, log-log scatter with `P25–P75` band, nearest-peer audit drawer, and actionable `FARM` filter view.

## Run Command

Requires Node 22.18+ / Node 24 (standard library only, zero dependencies):

```bash
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts --input /home/hatch/workspace/makefun/token-radar-01-kit/input/snapshot.json
```

## Bounty Details

- **Bounty**: [https://make.fun/bounty/token-radar-01](https://make.fun/bounty/token-radar-01)
- **Referral Code**: `x941ctam`
- **License**: MIT ([LICENSE](LICENSE))
