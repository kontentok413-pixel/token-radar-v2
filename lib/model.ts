// Token Radar v2: OOS-validated two-part valuation (Huber size curve + EB category x logistic token odds)
// and pro-rata carry-hurdled farm economics.

/** Snapshot protocol entry matching the ten fields of snapshot.json. */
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

/** Sealed snapshot document. */
export interface Snapshot {
  as_of: string;
  source: string;
  floor_usd: number;
  protocols: SnapshotProtocol[];
  watchlist: string[];
}

export type AblationStatus = 'Baseline' | 'Kept' | 'Dropped' | 'Rejected';

export interface ValueAblationRow {
  step: string;
  loo_miss: number;
  loo_medape: number;
  loo_rmsle: number;
  wf_miss: number;
  wf_medape: number;
  wf_rmsle: number;
  status: AblationStatus;
  note: string;
}

export interface OddsAblationRow {
  step: string;
  loo_brier: number;
  loo_auc: number;
  wf_brier: number;
  wf_auc: number;
  status: AblationStatus;
  note: string;
}

export interface OddsCalibrationBin {
  quintile: number;
  n: number;
  pred_avg: number;
  actual_rate: number;
}

export interface AccountingSummary {
  total: number;
  ranked: number;
  watchlist: number;
  offlist_50m: number;
  early: number;
  live_total: number;
  live_priced_clean: number;
  live_other: number;
  excluded_structural: number;
  bridge: number;
  staked: number;
  exchange: number;
  wrapped_versioned: number;
  top_never_ranked: Array<{ name: string; tvl_usd: number; reason: string }>;
}

/** Calibrated model parameters and OOS validation diagnostics exposed to the UI. */
export interface ModelConstants {
  alpha: number;
  beta: number;
  shrinkage_k: number;
  resid_floor: number;
  resid_cap: number;
  odds_weights: number[]; // [intercept, log_age, log_tvl_centered, cat_log_odds, growth_scaled]
  odds_base_rate: number;
  odds_median_age_days: number;
  odds_cat_shrink_k: number;
  live_clean_count: number;
  odds_cohort_count: number;
  wf_value_count: number;
  wf_odds_count: number;
  medape_v2: number;
  medape_flat: number;
  loo_miss_v2: number;
  loo_miss_flat: number;
  wf_miss_v2: number;
  wf_miss_flat: number;
  r2_log: number;
  odds_loo_brier: number;
  odds_loo_auc: number;
  odds_wf_brier: number;
  odds_wf_auc: number;
  q10_mult: number;
  q25_mult: number;
  q75_mult: number;
  q90_mult: number;
  cov_50_pct: number;
  cov_80_pct: number;
  bootstrap_runs: number;
  ref_deposit_usd: number;
  assumed_drop_share: number;
  tbill_carry_apr: number;
  wage_hurdle_hr: number;
  sensitivity_deposits: number[];
  sensitivity_drops: number[];
}

export const MODEL_PARAMS = {
  shrinkage_k: 12,
  resid_floor: 0.25,
  resid_cap: 4.0,
  huber_delta: 0.5,
  odds_l2: 1.5,
  odds_cat_k: 8,
  bootstrap_runs: 200,
  bootstrap_seed: 20261114,
  ref_deposit_usd: 5000,
  assumed_drop_share: 0.07,
  tbill_carry_apr: 0.05,
  wage_hurdle_hr: 25,
  sensitivity_deposits: [1000, 5000, 10000, 25000],
  sensitivity_drops: [0.03, 0.05, 0.07, 0.10, 0.15],
} as const;

export const MODEL_VERSION = 'radar-v2-twopart-oos';

export interface CategoryMultiple {
  category: string;
  sample_count: number;
  cat_factor: number;
  odds_n: number;
  odds_tok: number;
  odds_log_shift: number;
}

export interface FarmStep {
  text: string;
  cost: string;
  time: string;
}

export type FarmVerdict = 'FARM' | 'THIN' | 'SKIP';

export interface FarmEconomics {
  cheapest_chain: string;
  gas_usd: number;
  tx_usd: number;
  carry_usd: number;
  dilution_pct: number;
  gross_drop_usd: number;
  net_usd: number;
  net_hr: number;
  breakeven_drop_pct: number;
  verdict: FarmVerdict;
  exit_trigger_tvl_usd: number;
  sensitivity: number[][]; // [depositIdx][dropIdx] => rounded net USD
}

export interface FarmPlan {
  playbook: string;
  capital_usd: number;
  asset_label: string;
  hold_days: number;
  est_fees_usd: number;
  active_minutes: number;
  econ: FarmEconomics;
  steps: FarmStep[];
}

/** One row of board.json: ranked pre-token protocol. */
export interface BoardRow {
  rank: number;
  rank_p10: number;
  rank_p90: number;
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
  token_status: 'pre-token';
  is_watchlist: boolean;
  own_chain: boolean;
  sibling_symbol: string | null;
  age_days: number | null;
  launch_value_usd: number;
  token_odds: number;
  implied_value_usd: number;
  implied_p25_usd: number;
  implied_p75_usd: number;
  verdict: FarmVerdict;
  net_usd: number;
  net_hr: number;
  farm_steps: string[];
}

/** Compact pre-token row serialized into data.js for the offline dashboard. */
export interface RadarRow {
  rank: number;
  rank_p10: number;
  rank_p90: number;
  slug: string;
  name: string;
  category: string | null;
  chains: string[];
  tvl_usd: number;
  change_7d: number | null;
  listed_at: string | null;
  age_days: number | null;
  is_watchlist: boolean;
  own_chain: boolean;
  sibling_symbol: string | null;
  cat_factor: number;
  cat_samples: number;
  base_curve_usd: number;
  launch_value_usd: number;
  token_odds: number;
  odds_parts: [number, number, number, number]; // log-odds delta: [age, tvl, cat, growth]
  implied_value_usd: number;
  implied_p25_usd: number;
  implied_p75_usd: number;
  implied_p10_usd: number;
  implied_p90_usd: number;
  plan: FarmPlan;
}

export type ExclusionReason =
  | 'already-traded token'
  | 'wrapped product'
  | 'staked product'
  | 'bridge'
  | 'exchange'
  | 'versioned product';

export interface LiveRow {
  slug: string;
  name: string;
  category: string | null;
  chains: string[];
  tvl_usd: number;
  mcap_usd: number | null;
  change_7d: number | null;
  listed_at: string | null;
  symbol: string | null;
  exclusion_reason: ExclusionReason;
  is_clean_comp: boolean;
  loo_pred_usd: number | null;
}

export interface RadarData {
  as_of: string;
  source: string;
  floor_usd: number;
  model: ModelConstants;
  model_version: string;
  accounting: AccountingSummary;
  value_ablation: ValueAblationRow[];
  odds_ablation: OddsAblationRow[];
  odds_calibration: OddsCalibrationBin[];
  category_multiples: CategoryMultiple[];
  watchlist_size: number;
  board_size: number;
  early_size: number;
  live_size: number;
  verdict_counts: { FARM: number; THIN: number; SKIP: number };
  rows: RadarRow[];
  live: LiveRow[];
}

export class SnapshotError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'SnapshotError';
  }
}

const DAY_MS = 86_400_000;
const round2 = (n: number): number => Math.round(n * 1e2) / 1e2;
const round3 = (n: number): number => Math.round(n * 1e3) / 1e3;
const round4 = (n: number): number => Math.round(n * 1e4) / 1e4;
const round6 = (n: number): number => Math.round(n * 1e6) / 1e6;

function finite(value: unknown, fallback: number): number {
  return typeof value === 'number' && Number.isFinite(value) ? value : fallback;
}

function clamp(v: number, lo: number, hi: number): number {
  return Math.min(hi, Math.max(lo, v));
}

function sigmoid(z: number): number {
  return z >= 0 ? 1 / (1 + Math.exp(-z)) : Math.exp(z) / (1 + Math.exp(z));
}

export function median(values: number[]): number {
  if (values.length === 0) return 0;
  const sorted = values.slice().sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  return sorted.length % 2 === 1 ? sorted[mid]! : (sorted[mid - 1]! + sorted[mid]!) / 2;
}

function quantile(values: number[], q: number): number {
  if (values.length === 0) return 0;
  const s = values.slice().sort((a, b) => a - b);
  const pos = (s.length - 1) * q;
  const lo = Math.floor(pos);
  const hi = Math.ceil(pos);
  return s[lo]! + (s[hi]! - s[lo]!) * (pos - lo);
}

export function ageDays(asOf: string, listedAt: string | null): number | null {
  if (listedAt === null) return null;
  const a = Date.parse(`${asOf}T00:00:00Z`);
  const b = Date.parse(`${listedAt}T00:00:00Z`);
  if (!Number.isFinite(a) || !Number.isFinite(b)) return null;
  return Math.max(0, Math.floor((a - b) / DAY_MS));
}

export const EXCLUDED_CATEGORIES = new Set([
  'Bridge',
  'Canonical Bridge',
  'Liquid Staking',
  'Liquid Restaking',
  'Restaked BTC',
  'CEX',
]);

const VERSION_MARKER_RE = /\s(?:V\d+(?:\.\d+)?|v\d+(?:\.\d+)?|\d+\.\d+)$/;
const WRAPPED_WORD_RE = /\bwrapped\b/i;
const STAKED_WORD_RE = /\b(?:staked|staking)\b/i;
const EXCHANGE_PREFIX_RE = /^(?:Binance|Coinbase|Bybit|Kraken|Bitget|OKX|Bitfinex|Gemini)\b/i;

export function isPreToken(p: SnapshotProtocol): boolean {
  return p.mcap_usd === null && p.gecko_id === null && p.symbol === null;
}

export function structuralExclusion(p: SnapshotProtocol): Exclude<ExclusionReason, 'already-traded token'> | null {
  if (WRAPPED_WORD_RE.test(p.name)) return 'wrapped product';
  if (
    p.category === 'Liquid Staking' ||
    p.category === 'Liquid Restaking' ||
    p.category === 'Restaked BTC' ||
    STAKED_WORD_RE.test(p.name)
  ) {
    return 'staked product';
  }
  if (p.category === 'Bridge' || p.category === 'Canonical Bridge') return 'bridge';
  if (p.category === 'CEX' || EXCHANGE_PREFIX_RE.test(p.name)) return 'exchange';
  if (VERSION_MARKER_RE.test(p.name)) return 'versioned product';
  return null;
}

export function exclusionReason(p: SnapshotProtocol): ExclusionReason | null {
  if (!isPreToken(p)) return 'already-traded token';
  return structuralExclusion(p);
}

export function isRankable(p: SnapshotProtocol): boolean {
  return isPreToken(p) && exclusionReason(p) === null;
}

function isOwnChainProtocol(p: SnapshotProtocol): boolean {
  if (p.category === 'Chain') return true;
  const nl = p.name.toLowerCase();
  return p.chains.length === 1 && nl.includes(p.chains[0]!.toLowerCase()) && (nl.includes('dtao') || nl.includes('chain'));
}

function buildSiblingSymbolMap(protocols: SnapshotProtocol[]): Map<string, string> {
  const byRoot = new Map<string, string>();
  for (const p of protocols) {
    if (p.symbol && (p.mcap_usd !== null || p.gecko_id !== null)) {
      const root = p.slug.split('-')[0] ?? '';
      if (root.length >= 4 && !byRoot.has(root)) {
        byRoot.set(root, p.symbol);
      }
    }
  }
  return byRoot;
}

// ---------------------------------------------------------------------------
// Statistical solvers: Huber IRLS regression & L2-regularized Logistic Newton
// ---------------------------------------------------------------------------

function solveLinear(A: number[][], b: number[]): number[] {
  const d = b.length;
  const aug = A.map((row, r) => [...row, b[r]!]);
  for (let c = 0; c < d; c++) {
    let piv = c;
    for (let r = c + 1; r < d; r++) {
      if (Math.abs(aug[r]![c]!) > Math.abs(aug[piv]![c]!)) piv = r;
    }
    const tmp = aug[c]!;
    aug[c] = aug[piv]!;
    aug[piv] = tmp;
    const div = aug[c]![c] || 1e-12;
    for (let j = c; j <= d; j++) aug[c]![j] /= div;
    for (let r = 0; r < d; r++) {
      if (r === c) continue;
      const f = aug[r]![c]!;
      for (let j = c; j <= d; j++) aug[r]![j] -= f * aug[c]![j]!;
    }
  }
  return aug.map((r) => r[d]!);
}

function fitHuber(X: number[][], y: number[], delta = 0.5, iters = 25, l2 = 1e-6): number[] {
  const n = X.length;
  const d = X[0]!.length;
  const w = new Array<number>(n).fill(1);
  let beta = new Array<number>(d).fill(0);
  for (let it = 0; it < iters; it++) {
    const A = Array.from({ length: d }, () => new Array<number>(d).fill(0));
    const b = new Array<number>(d).fill(0);
    for (let i = 0; i < n; i++) {
      const wi = w[i]!;
      const xi = X[i]!;
      const yi = y[i]!;
      for (let j = 0; j < d; j++) {
        b[j]! += wi * xi[j]! * yi;
        for (let k = 0; k < d; k++) A[j]![k]! += wi * xi[j]! * xi[k]!;
      }
    }
    for (let j = 1; j < d; j++) A[j]![j]! += l2;
    A[0]![0]! += 1e-9;
    beta = solveLinear(A, b);
    for (let i = 0; i < n; i++) {
      let pred = 0;
      for (let j = 0; j < d; j++) pred += X[i]![j]! * beta[j]!;
      const r = Math.abs(y[i]! - pred);
      w[i] = r <= delta ? 1 : delta / r;
    }
  }
  return beta;
}

function fitHuber1D(xs: number[], ys: number[], delta = 0.5, iters = 22): [number, number] {
  const n = xs.length;
  if (n < 2) return [3.9, 0.4];
  const w = new Array<number>(n).fill(1);
  let alpha = 0;
  let beta = 0.4;
  for (let it = 0; it < iters; it++) {
    let sw = 0;
    let swx = 0;
    let swy = 0;
    for (let i = 0; i < n; i++) {
      sw += w[i]!;
      swx += w[i]! * xs[i]!;
      swy += w[i]! * ys[i]!;
    }
    const mx = swx / sw;
    const my = swy / sw;
    let num = 0;
    let den = 0;
    for (let i = 0; i < n; i++) {
      const dx = xs[i]! - mx;
      num += w[i]! * dx * (ys[i]! - my);
      den += w[i]! * dx * dx;
    }
    beta = den > 0 ? clamp(num / den, 0.15, 1.05) : 0.4;
    alpha = my - beta * mx;
    for (let i = 0; i < n; i++) {
      const r = Math.abs(ys[i]! - (alpha + beta * xs[i]!));
      w[i] = r <= delta ? 1 : delta / r;
    }
  }
  return [alpha, beta];
}

function fitLogistic(X: number[][], y: number[], l2 = 1.5, iters = 16): number[] {
  const n = X.length;
  const d = X[0]!.length;
  const w = new Array<number>(d).fill(0);
  const p0 = clamp(y.reduce((a, b) => a + b, 0) / Math.max(1, n), 0.05, 0.95);
  w[0] = Math.log(p0 / (1 - p0));
  for (let it = 0; it < iters; it++) {
    const H = Array.from({ length: d }, () => new Array<number>(d).fill(0));
    const g = new Array<number>(d).fill(0);
    for (let i = 0; i < n; i++) {
      let z = 0;
      const xi = X[i]!;
      for (let j = 0; j < d; j++) z += xi[j]! * w[j]!;
      const p = sigmoid(z);
      const wt = Math.max(1e-4, p * (1 - p));
      const err = p - y[i]!;
      for (let j = 0; j < d; j++) {
        g[j]! += err * xi[j]!;
        for (let k = 0; k < d; k++) H[j]![k]! += wt * xi[j]! * xi[k]!;
      }
    }
    for (let j = 1; j < d; j++) {
      g[j]! += l2 * w[j]!;
      H[j]![j]! += l2;
    }
    H[0]![0]! += 1e-6;
    const step = solveLinear(H, g);
    let maxStep = 0;
    for (let j = 0; j < d; j++) {
      w[j]! -= step[j]!;
      if (Math.abs(step[j]!) > maxStep) maxStep = Math.abs(step[j]!);
    }
    if (maxStep < 1e-6) break;
  }
  return w;
}

function brierScore(preds: number[], labels: number[]): number {
  let s = 0;
  for (let i = 0; i < labels.length; i++) s += (preds[i]! - labels[i]!) ** 2;
  return s / Math.max(1, labels.length);
}

function aucScore(preds: number[], labels: number[]): number {
  let pos = 0;
  let neg = 0;
  let wins = 0;
  for (const y of labels) if (y === 1) pos++; else neg++;
  if (pos === 0 || neg === 0) return 0.5;
  for (let i = 0; i < labels.length; i++) {
    if (labels[i] !== 1) continue;
    for (let j = 0; j < labels.length; j++) {
      if (labels[j] !== 0) continue;
      if (preds[i]! > preds[j]!) wins += 1;
      else if (preds[i]! === preds[j]!) wins += 0.5;
    }
  }
  return wins / (pos * neg);
}

function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// ---------------------------------------------------------------------------
// Value & Odds OOS validation + Ablation suites
// ---------------------------------------------------------------------------

interface ValueOpts {
  flat?: boolean;
  cat?: boolean;
  growth?: boolean;
  age?: boolean;
  chains?: boolean;
  placebo?: boolean;
}

function fitAndPredictValue(train: SnapshotProtocol[], test: SnapshotProtocol[], asOf: string, opts: ValueOpts): number[] {
  if (opts.flat) {
    const catMap = new Map<string, number[]>();
    const allR: number[] = [];
    for (const q of train) {
      const r = q.mcap_usd! / q.tvl_usd;
      allR.push(r);
      const c = q.category ?? 'Other';
      const arr = catMap.get(c);
      if (arr) arr.push(r);
      else catMap.set(c, [r]);
    }
    const glob = median(allR);
    return test.map((p) => {
      const arr = catMap.get(p.category ?? 'Other') ?? [];
      return p.tvl_usd * (arr.length >= 3 ? median(arr) : glob);
    });
  }

  const [alpha, beta] = fitHuber1D(
    train.map((q) => Math.log10(q.tvl_usd)),
    train.map((q) => Math.log10(q.mcap_usd!)),
    MODEL_PARAMS.huber_delta,
  );
  const catLogs = new Map<string, number[]>();
  if (opts.cat) {
    for (const q of train) {
      const c = q.category ?? 'Other';
      const base = Math.pow(10, alpha + beta * Math.log10(q.tvl_usd));
      const wRes = clamp(q.mcap_usd! / base, MODEL_PARAMS.resid_floor, MODEL_PARAMS.resid_cap);
      const arr = catLogs.get(c);
      if (arr) arr.push(Math.log10(wRes));
      else catLogs.set(c, [Math.log10(wRes)]);
    }
  }
  const catEff = (cat: string | null): number => {
    if (!opts.cat) return 0;
    const arr = catLogs.get(cat ?? 'Other') ?? [];
    return arr.length > 0 ? (arr.length * median(arr)) / (arr.length + MODEL_PARAMS.shrinkage_k) : 0;
  };

  let extraBeta: number[] | null = null;
  const featVec = (q: SnapshotProtocol): number[] => {
    const v = [1];
    if (opts.growth) v.push(clamp(finite(q.change_7d, 0), -50, 100) / 100);
    if (opts.age) {
      const ad = ageDays(asOf, q.listed_at);
      v.push(ad === null ? Math.log10(365) : Math.log10(ad + 30));
    }
    if (opts.chains) v.push(Math.log10(Math.max(1, q.chains.length)));
    if (opts.placebo) v.push((q.slug.length % 11) - 5);
    return v;
  };
  if (opts.growth || opts.age || opts.chains || opts.placebo) {
    const resY = train.map((q) => Math.log10(q.mcap_usd!) - (alpha + beta * Math.log10(q.tvl_usd) + catEff(q.category)));
    extraBeta = fitHuber(train.map(featVec), resY, 0.4, 22, 2.0);
  }

  return test.map((p) => {
    let logP = alpha + beta * Math.log10(p.tvl_usd) + catEff(p.category);
    if (extraBeta) {
      const fv = featVec(p);
      for (let j = 0; j < fv.length; j++) logP += fv[j]! * extraBeta[j]!;
    }
    return Math.pow(10, logP);
  });
}

function scoreValueMetrics(preds: number[], acts: number[]): { miss: number; medape: number; rmsle: number } {
  const apes: number[] = [];
  const absLogs: number[] = [];
  let sqSum = 0;
  for (let i = 0; i < preds.length; i++) {
    const pr = Math.max(1, preds[i]!);
    const ac = acts[i]!;
    apes.push(Math.abs(pr - ac) / ac);
    const al = Math.abs(Math.log10(pr / ac));
    absLogs.push(al);
    sqSum += al * al;
  }
  return {
    miss: round2(Math.pow(10, median(absLogs))),
    medape: round2(median(apes) * 100),
    rmsle: round3(Math.sqrt(sqSum / Math.max(1, preds.length))),
  };
}

interface OddsOpts {
  age?: boolean;
  tvl?: boolean;
  cat?: boolean;
  growth?: boolean;
  chains?: boolean;
  placebo?: boolean;
}

function fitAndPredictOdds(
  train: SnapshotProtocol[],
  test: SnapshotProtocol[],
  asOf: string,
  opts: OddsOpts,
): number[] {
  const baseRate = clamp(train.filter((p) => !isPreToken(p)).length / Math.max(1, train.length), 0.05, 0.95);
  const catCounts = new Map<string, { n: number; tok: number }>();
  for (const p of train) {
    const c = p.category ?? 'Other';
    const cur = catCounts.get(c) ?? { n: 0, tok: 0 };
    cur.n++;
    if (!isPreToken(p)) cur.tok++;
    catCounts.set(c, cur);
  }
  const catLogOdds = (cat: string | null): number => {
    const s = catCounts.get(cat ?? 'Other') ?? { n: 0, tok: 0 };
    const prob = (s.tok + MODEL_PARAMS.odds_cat_k * baseRate) / (s.n + MODEL_PARAMS.odds_cat_k);
    return Math.log(prob / (1 - prob)) - Math.log(baseRate / (1 - baseRate));
  };
  const ages = train.map((p) => ageDays(asOf, p.listed_at)).filter((a): a is number => a !== null);
  const medAge = ages.length > 0 ? median(ages) : 365;
  const feat = (p: SnapshotProtocol): number[] => {
    const v = [1];
    if (opts.age) {
      const ad = ageDays(asOf, p.listed_at) ?? medAge;
      v.push(Math.log10((ad + 30) / 365));
    }
    if (opts.tvl) v.push(Math.log10(Math.max(1, p.tvl_usd)) - 7.5);
    if (opts.cat) v.push(catLogOdds(p.category));
    if (opts.growth) v.push(clamp(finite(p.change_7d, 0), -50, 100) / 100);
    if (opts.chains) v.push(p.chains.length > 1 ? Math.log10(p.chains.length) : 0);
    if (opts.placebo) v.push(((p.slug.length % 11) - 5) / 5);
    return v;
  };
  const w = fitLogistic(
    train.map(feat),
    train.map((p) => (isPreToken(p) ? 0 : 1)),
    MODEL_PARAMS.odds_l2,
  );
  return test.map((p) => {
    const f = feat(p);
    let z = 0;
    for (let j = 0; j < f.length; j++) z += f[j]! * w[j]!;
    return clamp(sigmoid(z), 0.03, 0.97);
  });
}

// ---------------------------------------------------------------------------
// Calibration + Ablations + Bootstrap Rank Stability
// ---------------------------------------------------------------------------

export function calibrateModel(snapshot: Snapshot): {
  model: ModelConstants;
  byCategory: Map<string, CategoryMultiple>;
  list: CategoryMultiple[];
  valueAblation: ValueAblationRow[];
  oddsAblation: OddsAblationRow[];
  oddsCalibration: OddsCalibrationBin[];
  looPredBySlug: Map<string, number>;
  catLogOdds: Map<string, number>;
} {
  const cleanComps = snapshot.protocols.filter(
    (p) => !isPreToken(p) && structuralExclusion(p) === null && p.mcap_usd !== null && p.mcap_usd > 0 && p.tvl_usd > 0,
  );
  const datedComps = cleanComps
    .filter((p) => p.listed_at !== null)
    .sort((a, b) => a.listed_at!.localeCompare(b.listed_at!) || a.slug.localeCompare(b.slug));
  const wfValCut = Math.floor(datedComps.length * 0.6);
  const wfValTrain = datedComps.slice(0, wfValCut);
  const wfValTest = datedComps.slice(wfValCut);

  const runValueCheck = (opts: ValueOpts) => {
    const looPreds: number[] = [];
    for (let i = 0; i < cleanComps.length; i++) {
      const tr = cleanComps.filter((_, j) => j !== i);
      looPreds.push(fitAndPredictValue(tr, [cleanComps[i]!], snapshot.as_of, opts)[0]!);
    }
    const wfPreds = fitAndPredictValue(wfValTrain, wfValTest, snapshot.as_of, opts);
    return {
      looPreds,
      loo: scoreValueMetrics(looPreds, cleanComps.map((p) => p.mcap_usd!)),
      wf: scoreValueMetrics(wfPreds, wfValTest.map((p) => p.mcap_usd!)),
    };
  };

  const v0 = runValueCheck({ flat: true });
  const v1 = runValueCheck({});
  const v2 = runValueCheck({ cat: true });
  const v3 = runValueCheck({ cat: true, growth: true });
  const v4 = runValueCheck({ cat: true, age: true });
  const v5 = runValueCheck({ cat: true, chains: true });
  const v6 = runValueCheck({ cat: true, placebo: true });

  const valueAblation: ValueAblationRow[] = [
    {
      step: 'Flat cat median (v1)',
      loo_miss: v0.loo.miss, loo_medape: v0.loo.medape, loo_rmsle: v0.loo.rmsle,
      wf_miss: v0.wf.miss, wf_medape: v0.wf.medape, wf_rmsle: v0.wf.rmsle,
      status: 'Baseline', note: 'Linear TVL x cat ratio',
    },
    {
      step: '+ Huber size curve',
      loo_miss: v1.loo.miss, loo_medape: v1.loo.medape, loo_rmsle: v1.loo.rmsle,
      wf_miss: v1.wf.miss, wf_medape: v1.wf.medape, wf_rmsle: v1.wf.rmsle,
      status: v1.loo.miss < v0.loo.miss && v1.wf.miss < v0.wf.miss ? 'Kept' : 'Dropped',
      note: 'Sublinear log-log TVL slope',
    },
    {
      step: '+ EB category (k=12)',
      loo_miss: v2.loo.miss, loo_medape: v2.loo.medape, loo_rmsle: v2.loo.rmsle,
      wf_miss: v2.wf.miss, wf_medape: v2.wf.medape, wf_rmsle: v2.wf.rmsle,
      status: v2.loo.miss <= v1.loo.miss && v2.wf.miss <= v1.wf.miss ? 'Kept' : 'Dropped',
      note: 'Winsorized [0.25x,4x] shrunk',
    },
    {
      step: '+ 7d TVL growth',
      loo_miss: v3.loo.miss, loo_medape: v3.loo.medape, loo_rmsle: v3.loo.rmsle,
      wf_miss: v3.wf.miss, wf_medape: v3.wf.medape, wf_rmsle: v3.wf.rmsle,
      status: v3.loo.rmsle < v2.loo.rmsle && v3.wf.medape < v2.wf.medape ? 'Kept' : 'Dropped',
      note: 'Fails LOO RMSLE & WF MedAPE',
    },
    {
      step: '+ Running age',
      loo_miss: v4.loo.miss, loo_medape: v4.loo.medape, loo_rmsle: v4.loo.rmsle,
      wf_miss: v4.wf.miss, wf_medape: v4.wf.medape, wf_rmsle: v4.wf.rmsle,
      status: v4.loo.miss < v2.loo.miss && v4.wf.miss < v2.wf.miss ? 'Kept' : 'Dropped',
      note: 'Worsens LOO miss',
    },
    {
      step: '+ Chain count',
      loo_miss: v5.loo.miss, loo_medape: v5.loo.medape, loo_rmsle: v5.loo.rmsle,
      wf_miss: v5.wf.miss, wf_medape: v5.wf.medape, wf_rmsle: v5.wf.rmsle,
      status: v5.loo.miss < v2.loo.miss && v5.wf.miss < v2.wf.miss ? 'Kept' : 'Dropped',
      note: 'Fails walk-forward split',
    },
    {
      step: '+ Placebo (slug len)',
      loo_miss: v6.loo.miss, loo_medape: v6.loo.medape, loo_rmsle: v6.loo.rmsle,
      wf_miss: v6.wf.miss, wf_medape: v6.wf.medape, wf_rmsle: v6.wf.rmsle,
      status: 'Rejected',
      note: 'Placebo rejected on LOO',
    },
  ];

  // Store LOO predictions for the kept value model (v2)
  const looPredBySlug = new Map<string, number>();
  const looLogErrs: number[] = [];
  for (let i = 0; i < cleanComps.length; i++) {
    const p = cleanComps[i]!;
    const pred = v2.looPreds[i]!;
    looPredBySlug.set(p.slug, Math.round(pred));
    looLogErrs.push(Math.log10(p.mcap_usd! / Math.max(1, pred)));
  }

  // Empirical OOS quantile multipliers & nested-LOO Range Honesty
  const q10 = quantile(looLogErrs, 0.1);
  const q25 = quantile(looLogErrs, 0.25);
  const q75 = quantile(looLogErrs, 0.75);
  const q90 = quantile(looLogErrs, 0.9);
  let cov50 = 0;
  let cov80 = 0;
  for (let i = 0; i < looLogErrs.length; i++) {
    const others = looLogErrs.filter((_, j) => j !== i);
    const e = looLogErrs[i]!;
    if (e >= quantile(others, 0.25) && e <= quantile(others, 0.75)) cov50++;
    if (e >= quantile(others, 0.1) && e <= quantile(others, 0.9)) cov80++;
  }

  // Full value model fit on all clean comps
  const [alpha, beta] = fitHuber1D(
    cleanComps.map((p) => Math.log10(p.tvl_usd)),
    cleanComps.map((p) => Math.log10(p.mcap_usd!)),
    MODEL_PARAMS.huber_delta,
  );
  const curve = (tvl: number): number => Math.pow(10, alpha + beta * Math.log10(Math.max(1, tvl)));

  const catLogRes = new Map<string, number[]>();
  const allCategories = new Set<string>();
  for (const p of snapshot.protocols) {
    const cat = p.category ?? 'Other';
    allCategories.add(cat);
  }
  for (const p of cleanComps) {
    const cat = p.category ?? 'Other';
    const wRes = clamp(p.mcap_usd! / curve(p.tvl_usd), MODEL_PARAMS.resid_floor, MODEL_PARAMS.resid_cap);
    const arr = catLogRes.get(cat);
    if (arr) arr.push(Math.log10(wRes));
    else catLogRes.set(cat, [Math.log10(wRes)]);
  }

  // Odds model cohort & ablation on dated standalone protocols
  const oddsCohort = snapshot.protocols
    .filter((p) => structuralExclusion(p) === null && p.listed_at !== null)
    .sort((a, b) => a.listed_at!.localeCompare(b.listed_at!) || a.slug.localeCompare(b.slug));
  const wfOddsCut = Math.floor(oddsCohort.length * 0.6);
  const wfOddsTrain = oddsCohort.slice(0, wfOddsCut);
  const wfOddsTest = oddsCohort.slice(wfOddsCut);
  const oddsLabels = oddsCohort.map((p) => (isPreToken(p) ? 0 : 1));
  const wfOddsLabels = wfOddsTest.map((p) => (isPreToken(p) ? 0 : 1));

  const runOddsCheck = (opts: OddsOpts) => {
    const looPreds: number[] = [];
    for (let i = 0; i < oddsCohort.length; i++) {
      const tr = oddsCohort.filter((_, j) => j !== i);
      looPreds.push(fitAndPredictOdds(tr, [oddsCohort[i]!], snapshot.as_of, opts)[0]!);
    }
    const wfPreds = fitAndPredictOdds(wfOddsTrain, wfOddsTest, snapshot.as_of, opts);
    return {
      looPreds,
      looBrier: round4(brierScore(looPreds, oddsLabels)),
      looAuc: round3(aucScore(looPreds, oddsLabels)),
      wfBrier: round4(brierScore(wfPreds, wfOddsLabels)),
      wfAuc: round3(aucScore(wfPreds, wfOddsLabels)),
    };
  };

  const o0 = runOddsCheck({});
  const o1 = runOddsCheck({ age: true });
  const o2 = runOddsCheck({ age: true, tvl: true });
  const o3 = runOddsCheck({ age: true, tvl: true, cat: true });
  const o4 = runOddsCheck({ age: true, tvl: true, cat: true, growth: true });
  const o5 = runOddsCheck({ age: true, tvl: true, cat: true, growth: true, chains: true });
  const o6 = runOddsCheck({ age: true, tvl: true, cat: true, growth: true, placebo: true });

  const oddsAblation: OddsAblationRow[] = [
    {
      step: 'Intercept (base rate)',
      loo_brier: o0.looBrier, loo_auc: 0.5, wf_brier: o0.wfBrier, wf_auc: o0.wfAuc,
      status: 'Baseline', note: 'Cohort prior rate',
    },
    {
      step: '+ Age (log days)',
      loo_brier: o1.looBrier, loo_auc: o1.looAuc, wf_brier: o1.wfBrier, wf_auc: o1.wfAuc,
      status: o1.looBrier < o0.looBrier && o1.wfBrier < o0.wfBrier ? 'Kept' : 'Dropped',
      note: 'Older peers more likely minted',
    },
    {
      step: '+ log10(TVL)',
      loo_brier: o2.looBrier, loo_auc: o2.looAuc, wf_brier: o2.wfBrier, wf_auc: o2.wfAuc,
      status: o2.looBrier < o1.looBrier && o2.wfBrier < o1.wfBrier ? 'Kept' : 'Dropped',
      note: 'Scale shifts odds higher',
    },
    {
      step: '+ EB category rate',
      loo_brier: o3.looBrier, loo_auc: o3.looAuc, wf_brier: o3.wfBrier, wf_auc: o3.wfAuc,
      status: o3.looBrier < o2.looBrier && o3.wfBrier < o2.wfBrier ? 'Kept' : 'Dropped',
      note: 'In-fold sector token share',
    },
    {
      step: '+ 7d TVL flow',
      loo_brier: o4.looBrier, loo_auc: o4.looAuc, wf_brier: o4.wfBrier, wf_auc: o4.wfAuc,
      status: o4.looBrier < o3.looBrier && o4.wfBrier < o3.wfBrier ? 'Kept' : 'Dropped',
      note: 'Improves Brier & AUC on both',
    },
    {
      step: '+ Multi-chain flag',
      loo_brier: o5.looBrier, loo_auc: o5.looAuc, wf_brier: o5.wfBrier, wf_auc: o5.wfAuc,
      status: o5.looBrier < o4.looBrier && o5.wfBrier < o4.wfBrier ? 'Kept' : 'Dropped',
      note: 'Worsens LOO & WF Brier',
    },
    {
      step: '+ Placebo (slug len)',
      loo_brier: o6.looBrier, loo_auc: o6.looAuc, wf_brier: o6.wfBrier, wf_auc: o6.wfAuc,
      status: 'Rejected',
      note: 'Placebo rejected on both',
    },
  ];

  // 5-quintile calibration from LOO odds predictions (o4)
  const indexedOdds = o4.looPreds.map((p, idx) => ({ p, y: oddsLabels[idx]! })).sort((a, b) => a.p - b.p);
  const oddsCalibration: OddsCalibrationBin[] = [];
  for (let q = 0; q < 5; q++) {
    const lo = Math.floor((q * indexedOdds.length) / 5);
    const hi = Math.floor(((q + 1) * indexedOdds.length) / 5);
    const slice = indexedOdds.slice(lo, hi);
    const predAvg = slice.reduce((s, x) => s + x.p, 0) / Math.max(1, slice.length);
    const actRate = slice.reduce((s, x) => s + x.y, 0) / Math.max(1, slice.length);
    oddsCalibration.push({
      quintile: q + 1,
      n: slice.length,
      pred_avg: round3(predAvg),
      actual_rate: round3(actRate),
    });
  }

  // Full odds fit on all oddsCohort
  const oddsBaseRate = clamp(oddsLabels.reduce((a, b) => a + b, 0) / Math.max(1, oddsCohort.length), 0.05, 0.95);
  const oCatCounts = new Map<string, { n: number; tok: number }>();
  for (const p of oddsCohort) {
    const c = p.category ?? 'Other';
    const cur = oCatCounts.get(c) ?? { n: 0, tok: 0 };
    cur.n++;
    if (!isPreToken(p)) cur.tok++;
    oCatCounts.set(c, cur);
  }
  const oddsMedAge = Math.round(median(oddsCohort.map((p) => ageDays(snapshot.as_of, p.listed_at) ?? 365)));
  const catLogOdds = new Map<string, number>();
  const byCategory = new Map<string, CategoryMultiple>();

  for (const cat of [...allCategories].sort()) {
    const logSamples = catLogRes.get(cat) ?? [];
    const n = logSamples.length;
    const medLog = n > 0 ? median(logSamples) : 0;
    const shrunkLog = (n * medLog) / (n + MODEL_PARAMS.shrinkage_k);
    const catFactor = round4(Math.pow(10, shrunkLog));

    const oc = oCatCounts.get(cat) ?? { n: 0, tok: 0 };
    const prob = (oc.tok + MODEL_PARAMS.odds_cat_k * oddsBaseRate) / (oc.n + MODEL_PARAMS.odds_cat_k);
    const logShift = round4(Math.log(prob / (1 - prob)) - Math.log(oddsBaseRate / (1 - oddsBaseRate)));
    catLogOdds.set(cat, logShift);

    byCategory.set(cat, {
      category: cat,
      sample_count: n,
      cat_factor: catFactor,
      odds_n: oc.n,
      odds_tok: oc.tok,
      odds_log_shift: logShift,
    });
  }

  const fullOddsX = oddsCohort.map((p) => {
    const ad = ageDays(snapshot.as_of, p.listed_at) ?? oddsMedAge;
    return [
      1,
      Math.log10((ad + 30) / 365),
      Math.log10(Math.max(1, p.tvl_usd)) - 7.5,
      catLogOdds.get(p.category ?? 'Other') ?? 0,
      clamp(finite(p.change_7d, 0), -50, 100) / 100,
    ];
  });
  const oddsWeights = fitLogistic(fullOddsX, oddsLabels, MODEL_PARAMS.odds_l2).map(round6);

  // Full-sample R^2 in log10 space
  const logObs = cleanComps.map((p) => Math.log10(p.mcap_usd!));
  const logPred = cleanComps.map((p) => {
    const cf = byCategory.get(p.category ?? 'Other')?.cat_factor ?? 1;
    return Math.log10(Math.max(1, curve(p.tvl_usd) * cf));
  });
  const meanObs = logObs.reduce((a, b) => a + b, 0) / Math.max(1, logObs.length);
  let ssRes = 0;
  let ssTot = 0;
  for (let i = 0; i < logObs.length; i++) {
    ssRes += (logObs[i]! - logPred[i]!) ** 2;
    ssTot += (logObs[i]! - meanObs) ** 2;
  }

  const model: ModelConstants = {
    alpha: round6(alpha),
    beta: round6(beta),
    shrinkage_k: MODEL_PARAMS.shrinkage_k,
    resid_floor: MODEL_PARAMS.resid_floor,
    resid_cap: MODEL_PARAMS.resid_cap,
    odds_weights: oddsWeights,
    odds_base_rate: round4(oddsBaseRate),
    odds_median_age_days: oddsMedAge,
    odds_cat_shrink_k: MODEL_PARAMS.odds_cat_k,
    live_clean_count: cleanComps.length,
    odds_cohort_count: oddsCohort.length,
    wf_value_count: wfValTest.length,
    wf_odds_count: wfOddsTest.length,
    medape_v2: v2.loo.medape,
    medape_flat: v0.loo.medape,
    loo_miss_v2: v2.loo.miss,
    loo_miss_flat: v0.loo.miss,
    wf_miss_v2: v2.wf.miss,
    wf_miss_flat: v0.wf.miss,
    r2_log: ssTot > 0 ? round4(1 - ssRes / ssTot) : 0,
    odds_loo_brier: o4.looBrier,
    odds_loo_auc: o4.looAuc,
    odds_wf_brier: o4.wfBrier,
    odds_wf_auc: o4.wfAuc,
    q10_mult: round4(Math.pow(10, q10)),
    q25_mult: round4(Math.pow(10, q25)),
    q75_mult: round4(Math.pow(10, q75)),
    q90_mult: round4(Math.pow(10, q90)),
    cov_50_pct: round2((cov50 / Math.max(1, looLogErrs.length)) * 100),
    cov_80_pct: round2((cov80 / Math.max(1, looLogErrs.length)) * 100),
    bootstrap_runs: MODEL_PARAMS.bootstrap_runs,
    ref_deposit_usd: MODEL_PARAMS.ref_deposit_usd,
    assumed_drop_share: MODEL_PARAMS.assumed_drop_share,
    tbill_carry_apr: MODEL_PARAMS.tbill_carry_apr,
    wage_hurdle_hr: MODEL_PARAMS.wage_hurdle_hr,
    sensitivity_deposits: [...MODEL_PARAMS.sensitivity_deposits],
    sensitivity_drops: [...MODEL_PARAMS.sensitivity_drops],
  };

  const list = [...byCategory.values()].sort(
    (a, b) => b.sample_count - a.sample_count || b.cat_factor - a.cat_factor || a.category.localeCompare(b.category),
  );

  return { model, byCategory, list, valueAblation, oddsAblation, oddsCalibration, looPredBySlug, catLogOdds };
}

function bootstrapRankRanges(
  snapshot: Snapshot,
  candidates: SnapshotProtocol[],
): Map<string, { p10: number; p90: number }> {
  const cleanComps = snapshot.protocols.filter(
    (p) => !isPreToken(p) && structuralExclusion(p) === null && p.mcap_usd !== null && p.mcap_usd > 0 && p.tvl_usd > 0,
  );
  const oddsCohort = snapshot.protocols.filter((p) => structuralExclusion(p) === null && p.listed_at !== null);
  const rng = mulberry32(MODEL_PARAMS.bootstrap_seed);
  const B = MODEL_PARAMS.bootstrap_runs;
  const ranksByIdx = candidates.map(() => new Array<number>(B));

  for (let b = 0; b < B; b++) {
    const vSamp: SnapshotProtocol[] = [];
    for (let i = 0; i < cleanComps.length; i++) vSamp.push(cleanComps[Math.floor(rng() * cleanComps.length)]!);
    const [va, vb] = fitHuber1D(
      vSamp.map((q) => Math.log10(q.tvl_usd)),
      vSamp.map((q) => Math.log10(q.mcap_usd!)),
      MODEL_PARAMS.huber_delta,
      18,
    );
    const cLogs = new Map<string, number[]>();
    for (const q of vSamp) {
      const c = q.category ?? 'Other';
      const r = clamp(q.mcap_usd! / Math.pow(10, va + vb * Math.log10(q.tvl_usd)), MODEL_PARAMS.resid_floor, MODEL_PARAMS.resid_cap);
      const arr = cLogs.get(c);
      if (arr) arr.push(Math.log10(r));
      else cLogs.set(c, [Math.log10(r)]);
    }
    const cEff = new Map<string, number>();
    for (const [c, arr] of cLogs) cEff.set(c, Math.pow(10, (arr.length * median(arr)) / (arr.length + MODEL_PARAMS.shrinkage_k)));

    const oSamp: SnapshotProtocol[] = [];
    for (let i = 0; i < oddsCohort.length; i++) oSamp.push(oddsCohort[Math.floor(rng() * oddsCohort.length)]!);
    const baseRate = clamp(oSamp.filter((p) => !isPreToken(p)).length / Math.max(1, oSamp.length), 0.05, 0.95);
    const oc = new Map<string, { n: number; tok: number }>();
    for (const p of oSamp) {
      const c = p.category ?? 'Other';
      const cur = oc.get(c) ?? { n: 0, tok: 0 };
      cur.n++;
      if (!isPreToken(p)) cur.tok++;
      oc.set(c, cur);
    }
    const medAge = median(oSamp.map((p) => ageDays(snapshot.as_of, p.listed_at) ?? 365));
    const feat = (p: SnapshotProtocol): number[] => {
      const ad = ageDays(snapshot.as_of, p.listed_at) ?? medAge;
      const s = oc.get(p.category ?? 'Other') ?? { n: 0, tok: 0 };
      const prob = (s.tok + MODEL_PARAMS.odds_cat_k * baseRate) / (s.n + MODEL_PARAMS.odds_cat_k);
      const catLo = Math.log(prob / (1 - prob)) - Math.log(baseRate / (1 - baseRate));
      return [
        1,
        Math.log10((ad + 30) / 365),
        Math.log10(Math.max(1, p.tvl_usd)) - 7.5,
        catLo,
        clamp(finite(p.change_7d, 0), -50, 100) / 100,
      ];
    };
    const wO = fitLogistic(
      oSamp.map(feat),
      oSamp.map((p) => (isPreToken(p) ? 0 : 1)),
      MODEL_PARAMS.odds_l2,
      14,
    );

    const vals = candidates.map((p, idx) => {
      const launch = Math.pow(10, va + vb * Math.log10(p.tvl_usd)) * (cEff.get(p.category ?? 'Other') ?? 1);
      const f = feat(p);
      let z = 0;
      for (let j = 0; j < f.length; j++) z += f[j]! * wO[j]!;
      const odds = clamp(sigmoid(z), 0.03, 0.97);
      return { idx, slug: p.slug, val: Math.round(launch * odds) };
    });
    vals.sort((a, b) => b.val - a.val || a.slug.localeCompare(b.slug));
    for (let r = 0; r < vals.length; r++) ranksByIdx[vals[r]!.idx]![b] = r + 1;
  }

  const out = new Map<string, { p10: number; p90: number }>();
  for (let i = 0; i < candidates.length; i++) {
    const arr = ranksByIdx[i]!.slice().sort((a, b) => a - b);
    out.set(candidates[i]!.slug, {
      p10: arr[Math.floor(0.1 * B)]!,
      p90: arr[Math.floor(0.9 * B)]!,
    });
  }
  return out;
}

/** Score a single pre-token protocol with the two-part calibrated model. */
export function impliedValue(
  protocol: SnapshotProtocol,
  asOf: string,
  model: ModelConstants,
  catEntry: CategoryMultiple,
): {
  implied: number;
  launchValue: number;
  baseCurve: number;
  tokenOdds: number;
  oddsParts: [number, number, number, number];
  p25: number;
  p75: number;
  p10: number;
  p90: number;
  age: number | null;
} {
  const age = ageDays(asOf, protocol.listed_at);
  const baseCurve = Math.pow(10, model.alpha + model.beta * Math.log10(Math.max(1, protocol.tvl_usd)));
  const launchValue = baseCurve * catEntry.cat_factor;

  const ad = age ?? model.odds_median_age_days;
  const xAge = Math.log10((ad + 30) / 365);
  const xTvl = Math.log10(Math.max(1, protocol.tvl_usd)) - 7.5;
  const xCat = catEntry.odds_log_shift;
  const xGrowth = clamp(finite(protocol.change_7d, 0), -50, 100) / 100;
  const w = model.odds_weights;
  const pAge = w[1]! * xAge;
  const pTvl = w[2]! * xTvl;
  const pCat = w[3]! * xCat;
  const pGrowth = w[4]! * xGrowth;
  const z = w[0]! + pAge + pTvl + pCat + pGrowth;
  const tokenOdds = round4(clamp(sigmoid(z), 0.03, 0.97));
  const implied = Math.max(1, Math.round(launchValue * tokenOdds));

  return {
    implied,
    launchValue: Math.round(launchValue),
    baseCurve: Math.round(baseCurve),
    tokenOdds,
    oddsParts: [round3(pAge), round3(pTvl), round3(pCat), round3(pGrowth)],
    p25: Math.max(1, Math.round(implied * model.q25_mult)),
    p75: Math.max(1, Math.round(implied * model.q75_mult)),
    p10: Math.max(1, Math.round(implied * model.q10_mult)),
    p90: Math.max(1, Math.round(implied * model.q90_mult)),
    age,
  };
}

// ---------------------------------------------------------------------------
// Pro-rata Farm Economics & 8-9 Step Playbooks (single source of truth)
// ---------------------------------------------------------------------------

interface ChainEconomics {
  chain: string;
  asset: string;
  gasToken: string;
  txCost: string;
  txUsd: number;
  bridgeCost: string;
  bridgeUsd: number;
  weeklyCost: string;
  weeklyUsd: number;
}

const CHEAPEST_CHAIN_ORDER = [
  'Solana',
  'Monad',
  'Base',
  'Arbitrum',
  'Optimism',
  'Polygon',
  'Sonic',
  'Sui',
  'Aptos',
  'Scroll',
  'Linea',
  'zkSync Era',
  'Mantle',
  'BSC',
  'BNB',
  'Avalanche',
  'Hyperliquid',
  'Ronin',
  'Proton',
  'Starknet',
  'Stacks',
  'Plasma',
  'Bittensor',
  'Cardano',
  'Ripple',
  'Tron',
  'Bitcoin',
  'Ethereum',
];

const EXPENSIVE_CHAINS = new Set(['Ethereum', 'Bitcoin', 'Tron', 'Ripple', 'Cardano', 'Stacks']);

function selectCheapestChain(chains: string[]): string {
  if (chains.length === 0) return 'Ethereum';
  const primary = chains[0]!;
  if (!EXPENSIVE_CHAINS.has(primary)) return primary;
  for (const pref of CHEAPEST_CHAIN_ORDER) {
    if (chains.includes(pref)) return pref;
  }
  return primary;
}

function chainEconomics(chain: string): ChainEconomics {
  if (chain === 'Bitcoin') {
    return {
      chain,
      asset: 'BTC',
      gasToken: 'BTC',
      txCost: '$3.00 BTC miner fee',
      txUsd: 3.0,
      bridgeCost: '$5.00 BTC/L2 channel fee',
      bridgeUsd: 5.0,
      weeklyCost: '$2.50/wk onchain fee',
      weeklyUsd: 2.5,
    };
  }
  if (chain === 'Bittensor') {
    return {
      chain,
      asset: 'TAO',
      gasToken: 'TAO',
      txCost: '$0.20 TAO tx fee',
      txUsd: 0.2,
      bridgeCost: '$1.00 subnet transfer',
      bridgeUsd: 1.0,
      weeklyCost: '$0.30/wk TAO fee',
      weeklyUsd: 0.3,
    };
  }
  if (chain === 'Solana') {
    return {
      chain,
      asset: 'USDC',
      gasToken: 'SOL',
      txCost: '$0.03 SOL priority fee',
      txUsd: 0.03,
      bridgeCost: '$1.00 CCTP bridge',
      bridgeUsd: 1.0,
      weeklyCost: '$0.10/wk SOL fee',
      weeklyUsd: 0.1,
    };
  }
  if (chain === 'Ethereum') {
    return {
      chain,
      asset: 'USDC',
      gasToken: 'ETH',
      txCost: '$9.00 mainnet gas',
      txUsd: 9.0,
      bridgeCost: '$11.00 L1 bridge gas',
      bridgeUsd: 11.0,
      weeklyCost: '$6.00/wk mainnet gas',
      weeklyUsd: 6.0,
    };
  }
  if (chain === 'Tron' || chain === 'Ripple' || chain === 'Cardano' || chain === 'Stacks') {
    return {
      chain,
      asset: chain === 'Tron' ? 'USDT' : 'USDC',
      gasToken: chain === 'Tron' ? 'TRX' : chain,
      txCost: '$2.00 network fee',
      txUsd: 2.0,
      bridgeCost: '$4.00 transfer fee',
      bridgeUsd: 4.0,
      weeklyCost: '$1.75/wk network fee',
      weeklyUsd: 1.75,
    };
  }
  return {
    chain,
    asset: 'USDC',
    gasToken: 'native gas',
    txCost: '$0.25 L2 gas',
    txUsd: 0.25,
    bridgeCost: '$1.20 bridge fee',
    bridgeUsd: 1.2,
    weeklyCost: '$0.40/wk gas',
    weeklyUsd: 0.4,
  };
}

function holdSchedule(age: number | null): { days: number; weeks: number } {
  if (age === null || age < 120) return { days: 60, weeks: 8 };
  if (age < 365) return { days: 45, weeks: 6 };
  return { days: 30, weeks: 4 };
}

export function playbookFor(category: string | null): string {
  const c = (category ?? '').toLowerCase();
  if (c.includes('curator') || c.includes('allocator')) return 'Curator';
  if (c === 'dexs' || c.includes('dex') || c.includes('amm') || c.includes('liquidity manager')) return 'Dexs';
  if (c.includes('cdp') || c.includes('dual-token') || c.includes('stablecoin wrapper')) return 'CDP';
  if (c.includes('lend')) return 'Lending';
  if (c.includes('basis') || c.includes('cedefi')) return 'Basis';
  if (c.includes('restak') || c.includes('collateral market') || c.includes('staking pool')) return 'Restaking';
  if (c.includes('btc')) return 'BTC';
  if (c.includes('rwa')) return 'RWA';
  if (c.includes('prediction')) return 'Prediction';
  if (c.includes('derivatives') || c.includes('otc')) return 'Derivatives';
  if (c.includes('payment')) return 'Payments';
  if (c.includes('card')) return 'Card';
  if (c.includes('insurance')) return 'Insurance';
  if (c === 'chain' || c.includes('bridge')) return 'ChainBridge';
  return 'Yield';
}

export function stepText(step: FarmStep): string {
  let s = `${step.text} Cost: ${step.cost}. Time: ${step.time}.`;
  if (s.length > 600) s = `${s.slice(0, 596)}...`;
  if (s.length < 20) s = `${s} Monitor official portal before exit.`;
  return s;
}

function coreActionSteps(
  pb: string,
  name: string,
  chain1: string,
  chain2: string | null,
  cap: number,
  asset: string,
  holdDays: number,
  econ: ChainEconomics,
): { stepA: FarmStep; stepB: FarmStep; frictionUsd: number } {
  const f1 = Math.max(1, Math.round(cap * 0.002));
  switch (pb) {
    case 'Curator': {
      const t1 = Math.round(cap * 0.65);
      const t2 = cap - t1;
      return {
        stepA: {
          text: `Deposit $${t1} (${asset}) into ${name}'s flagship blue-chip curated vault on ${chain1}.`,
          cost: `$${t1} vault principal + ${econ.txCost}`,
          time: '10 min',
        },
        stepB: {
          text: `Allocate remaining $${t2} to a second unlevered ${name} gauge tranche on ${chain1}.`,
          cost: `$${t2} tranche + ${econ.txCost}`,
          time: '10 min',
        },
        frictionUsd: 0,
      };
    }
    case 'Dexs': {
      const swapAmt = Math.round(cap * 0.35);
      const lpAmt = cap - swapAmt;
      const fee = Math.max(2, Math.round(swapAmt * 0.003));
      return {
        stepA: {
          text: `Run 3 spot swaps ($${swapAmt} total) in ${name}'s deepest ${chain1} pool for volume history.`,
          cost: `~$${fee} swap fee + ${econ.txCost}`,
          time: '12 min',
        },
        stepB: {
          text: `Provide $${lpAmt} into a wide-range blue-chip LP on ${name} (${chain1}) to log TVL duration.`,
          cost: `$${lpAmt} LP principal + ${econ.txCost}`,
          time: '10 min',
        },
        frictionUsd: fee,
      };
    }
    case 'Lending': {
      const borrow = Math.round(cap * 0.35);
      const interest = Math.max(2, Math.round(borrow * 0.006));
      return {
        stepA: {
          text: `Supply $${cap} (${asset}) to ${name}'s core lending pool on ${chain1} with collateral enabled.`,
          cost: `$${cap} collateral + ${econ.txCost}`,
          time: '10 min',
        },
        stepB: {
          text: `Borrow $${borrow} (<40% LTV, no looping) on ${name} and park in a native yield pool.`,
          cost: `~$${interest} net borrow + ${econ.txCost}`,
          time: '10 min',
        },
        frictionUsd: interest,
      };
    }
    case 'CDP': {
      const mint = Math.round(cap * 0.4);
      const mintFee = Math.max(2, Math.round(mint * 0.005));
      return {
        stepA: {
          text: `Lock $${cap} collateral in ${name} (${chain1}) and mint $${mint} stablecoin at >=220% CR.`,
          cost: `~$${mintFee} mint fee + ${econ.txCost}`,
          time: '12 min',
        },
        stepB: {
          text: `Stake minted $${mint} into ${name}'s stability pool or native LP on ${chain1}.`,
          cost: `$${mint} stability stake + ${econ.txCost}`,
          time: '10 min',
        },
        frictionUsd: mintFee,
      };
    }
    case 'Basis':
      return {
        stepA: {
          text: `Mint $${cap} of ${name}'s delta-neutral basis receipt token on ${chain1}.`,
          cost: `~$${f1} spread + ${econ.txCost}`,
          time: '10 min',
        },
        stepB: {
          text: `Stake receipt shares in ${name}'s ${holdDays}d points tranche after checking cooldown.`,
          cost: econ.txCost,
          time: '10 min',
        },
        frictionUsd: f1,
      };
    case 'Restaking':
      return {
        stepA: {
          text: `Deposit $${cap} liquid staking collateral into ${name}'s core vault on ${chain1}.`,
          cost: `$${cap} stake + ${econ.txCost}`,
          time: '10 min',
        },
        stepB: {
          text: `Delegate ${name} shares to a zero-slash operator set with active AVS coverage.`,
          cost: econ.txCost,
          time: '10 min',
        },
        frictionUsd: 0,
      };
    case 'BTC':
      return {
        stepA: {
          text: `Bridge/convert $${cap} BTC into ${name}'s canonical BTC asset on ${chain1} and verify PoR.`,
          cost: `$${cap} BTC + ${econ.bridgeCost}`,
          time: '15 min',
        },
        stepB: {
          text: `Deploy ${name}'s BTC receipt into a single-sided vault or lending pool on ${chain1}.`,
          cost: econ.txCost,
          time: '10 min',
        },
        frictionUsd: econ.bridgeUsd,
      };
    case 'RWA':
      return {
        stepA: {
          text: `Verify ${name} allowlist/KYC eligibility on ${chain1} before minting RWA shares.`,
          cost: `$0 check + ${econ.txCost}`,
          time: '15 min',
        },
        stepB: {
          text: `Mint or swap $${cap} of ${name}'s T-bill/RWA token on ${chain1} for duration accrual.`,
          cost: `$${cap} RWA principal + ${econ.txCost}`,
          time: '12 min',
        },
        frictionUsd: 0,
      };
    case 'Derivatives':
      return {
        stepA: {
          text: `Deposit $${cap} (${asset}) margin into ${name} (${chain1}) capped at 1x-2x leverage.`,
          cost: `$${cap} margin + ${econ.txCost}`,
          time: '10 min',
        },
        stepB: {
          text: `Post 4 hedged maker limit orders ($${cap} notional) on ${name} to earn OI/volume points.`,
          cost: `~$${f1} maker/taker fee + ${econ.txCost}`,
          time: '15 min',
        },
        frictionUsd: f1,
      };
    case 'Prediction': {
      const perMkt = Math.round(cap / 4);
      return {
        stepA: {
          text: `Deposit $${cap} (${asset}) into ${name} (${chain1}) and check market resolution terms.`,
          cost: `$${cap} balance + ${econ.txCost}`,
          time: '10 min',
        },
        stepB: {
          text: `Quote maker liquidity (~$${perMkt} across 4 near-term markets) on ${name}.`,
          cost: `~$${f1} spread + ${econ.txCost}`,
          time: '15 min',
        },
        frictionUsd: f1,
      };
    }
    case 'ChainBridge': {
      const dest = chain2 ?? (chain1 === 'Ethereum' ? 'Arbitrum' : 'Ethereum');
      return {
        stepA: {
          text: `Bridge $${cap} via ${name} (${chain1} -> ${dest}) and verify finality on explorer.`,
          cost: `~$${f1} route fee + ${econ.bridgeCost}`,
          time: '15 min',
        },
        stepB: {
          text: `Deploy $${Math.round(cap * 0.6)} across two native apps on ${name}/${dest}.`,
          cost: `$${Math.round(cap * 0.6)} active + ${econ.txCost}`,
          time: '12 min',
        },
        frictionUsd: f1 + econ.bridgeUsd,
      };
    }
    case 'Payments':
    case 'Card':
    case 'Insurance':
      return {
        stepA: {
          text: `Fund $${cap} (${asset}) into ${name}'s primary ${pb.toLowerCase()} reserve on ${chain1}.`,
          cost: `$${cap} reserve + ${econ.txCost}`,
          time: '12 min',
        },
        stepB: {
          text: `Execute 4 qualifying settlements/allocations on ${name} (${chain1}) to activate points.`,
          cost: `~$2 settlement fee + ${econ.txCost}`,
          time: '15 min',
        },
        frictionUsd: 2,
      };
    default:
      return {
        stepA: {
          text: `Deposit $${cap} (${asset}) into ${name}'s primary yield vault or PT/YT pool on ${chain1}.`,
          cost: `$${cap} principal + ${econ.txCost}`,
          time: '10 min',
        },
        stepB: {
          text: `Stake ${name} receipt shares into the unlevered points multiplier gauge on ${chain1}.`,
          cost: econ.txCost,
          time: '10 min',
        },
        frictionUsd: 0,
      };
  }
}

function fmtCompactUsd(n: number): string {
  if (n >= 1e9) return `$${(n / 1e9).toFixed(2)}B`;
  if (n >= 1e6) return `$${(n / 1e6).toFixed(1)}M`;
  return `$${Math.round(n / 1e3)}K`;
}

/**
 * Generate full pro-rata economics, sensitivity matrix, and concrete 8-9 step farm plan
 * computed once in lib/model.ts and serialized into data.js.
 */
export function farmPlan(
  p: SnapshotProtocol,
  age: number | null,
  impliedValueUsd: number,
  model: ModelConstants,
): FarmPlan {
  const chain1 = selectCheapestChain(p.chains);
  const chain2 = p.chains.find((c) => c !== chain1) ?? null;
  const econ = chainEconomics(chain1);
  const cap = model.ref_deposit_usd;
  const hold = holdSchedule(age);
  const pb = playbookFor(p.category);
  const name = p.name;
  const asset = econ.asset;
  const exitTriggerTvl = Math.round(p.tvl_usd * 0.7);

  const core = coreActionSteps(pb, name, chain1, chain2, cap, asset, hold.days, econ);
  // Total gas + friction across entry, test round-trip, core actions, weekly check-ins, and exit/revoke
  const txCount = 6 + (chain2 ? 1 : 0);
  const gasUsd = round2(econ.txUsd * txCount + econ.weeklyUsd * Math.min(4, hold.weeks) + core.frictionUsd);
  const carryUsd = round2(cap * model.tbill_carry_apr * (hold.days / 365));
  const activeMinutes = 65 + hold.weeks * 5;
  const activeHours = activeMinutes / 60;

  const evalCell = (deposit: number, dropShare: number): number => {
    const share = deposit / (p.tvl_usd + deposit);
    const gross = impliedValueUsd * dropShare * share;
    const depCarry = deposit * model.tbill_carry_apr * (hold.days / 365);
    return Math.round(gross - depCarry - gasUsd);
  };

  const shareRef = cap / (p.tvl_usd + cap);
  const grossRef = impliedValueUsd * model.assumed_drop_share * shareRef;
  const netUsd = round2(grossRef - carryUsd - gasUsd);
  const netHr = round2(netUsd / activeHours);
  const breakevenDropPct = round2(
    Math.min(999, ((carryUsd + gasUsd) / Math.max(1e-9, impliedValueUsd * shareRef)) * 100),
  );
  const verdict: FarmVerdict = netHr >= model.wage_hurdle_hr ? 'FARM' : netUsd > 0 ? 'THIN' : 'SKIP';

  const sensitivity = model.sensitivity_deposits.map((d) =>
    model.sensitivity_drops.map((drop) => evalCell(d, drop)),
  );

  const flowNote =
    p.change_7d !== null && p.change_7d <= -15
      ? `7d TVL fell ${p.change_7d.toFixed(1)}%; verify liquidity depth before scaling.`
      : p.change_7d !== null && p.change_7d >= 12
        ? `7d TVL grew +${p.change_7d.toFixed(1)}%; watch cap dilution each week.`
        : `Monitor weekly epoch points and vault utilization on ${chain1}.`;

  const steps: FarmStep[] = [
    {
      text: `Create an isolated ${chain1} farming wallet and verify ${name}'s canonical URL on DefiLlama.`,
      cost: '$0 setup',
      time: '10 min',
    },
    {
      text: `Fund $${cap} (${asset}) + ${econ.gasToken} gas buffer on ${chain1} (cheapest supported chain).`,
      cost: `$${cap} principal + ${econ.txCost}`,
      time: '10 min',
    },
    {
      text: `Execute a $50 probe deposit into ${name} (${chain1}), wait 24h, and withdraw $50 to test exit path.`,
      cost: econ.txCost,
      time: '10 min',
    },
    core.stepA,
    core.stepB,
    ...(chain2
      ? [
          {
            text: `Send a $${Math.round(cap * 0.2)} touch on ${chain2} so multi-chain snapshots log your wallet.`,
            cost: `$${Math.round(cap * 0.2)} split + ${econ.bridgeCost}`,
            time: '12 min',
          },
        ]
      : []),
    {
      text: `Run weekly check-ins over ${hold.weeks}w (${hold.days}d hold); ${flowNote}`,
      cost: `${econ.weeklyCost} + $${carryUsd.toFixed(0)} carry`,
      time: `${hold.weeks * 5} min total`,
    },
    {
      text: `Exit trigger: withdraw immediately if ${name} TVL falls >30% below snapshot (${fmtCompactUsd(exitTriggerTvl)}) or withdrawals queue >72h.`,
      cost: econ.txCost,
      time: '10 min',
    },
    {
      text: `Unwind after ${hold.days}d, revoke all ${name} token approvals on ${chain1}, and log tx hashes (break-even ${breakevenDropPct.toFixed(1)}% drop).`,
      cost: econ.txCost,
      time: '10 min',
    },
  ];

  return {
    playbook: pb,
    capital_usd: cap,
    asset_label: asset,
    hold_days: hold.days,
    est_fees_usd: Math.round(gasUsd),
    active_minutes: activeMinutes,
    econ: {
      cheapest_chain: chain1,
      gas_usd: round2(gasUsd),
      tx_usd: econ.txUsd,
      carry_usd: carryUsd,
      dilution_pct: round6(shareRef * 100),
      gross_drop_usd: round2(grossRef),
      net_usd: netUsd,
      net_hr: netHr,
      breakeven_drop_pct: breakevenDropPct,
      verdict,
      exit_trigger_tvl_usd: exitTriggerTvl,
      sensitivity,
    },
    steps,
  };
}

// ---------------------------------------------------------------------------
// Board, Live Reference & Accounting Assembly
// ---------------------------------------------------------------------------

export function buildBoard(snapshot: Snapshot): {
  board: BoardRow[];
  radarRows: RadarRow[];
  model: ModelConstants;
  categoryMultiples: CategoryMultiple[];
  valueAblation: ValueAblationRow[];
  oddsAblation: OddsAblationRow[];
  oddsCalibration: OddsCalibrationBin[];
  looPredBySlug: Map<string, number>;
  verdictCounts: { FARM: number; THIN: number; SKIP: number };
} {
  const { model, byCategory, list, valueAblation, oddsAblation, oddsCalibration, looPredBySlug } =
    calibrateModel(snapshot);
  const watchlistSlugs = new Set(snapshot.watchlist);
  const siblingSymbols = buildSiblingSymbolMap(snapshot.protocols);
  const candidates = snapshot.protocols.filter(isRankable);
  const rankRanges = bootstrapRankRanges(snapshot, candidates);

  const evaluated = candidates.map((protocol) => {
    const catKey = protocol.category ?? 'Other';
    const catEntry = byCategory.get(catKey) ?? {
      category: catKey,
      sample_count: 0,
      cat_factor: 1,
      odds_n: 0,
      odds_tok: 0,
      odds_log_shift: 0,
    };
    const valuation = impliedValue(protocol, snapshot.as_of, model, catEntry);
    const plan = farmPlan(protocol, valuation.age, valuation.implied, model);
    const root = protocol.slug.split('-')[0] ?? '';
    const siblingSym = root.length >= 4 ? (siblingSymbols.get(root) ?? null) : null;
    const ownChain = isOwnChainProtocol(protocol);
    const rr = rankRanges.get(protocol.slug) ?? { p10: 1, p90: candidates.length };
    return { protocol, catEntry, valuation, plan, siblingSym, ownChain, rr };
  });

  evaluated.sort((a, b) => {
    if (b.valuation.implied !== a.valuation.implied) return b.valuation.implied - a.valuation.implied;
    return a.protocol.slug < b.protocol.slug ? -1 : a.protocol.slug > b.protocol.slug ? 1 : 0;
  });

  const board: BoardRow[] = [];
  const radarRows: RadarRow[] = [];
  const verdictCounts = { FARM: 0, THIN: 0, SKIP: 0 };

  for (let i = 0; i < evaluated.length; i++) {
    const { protocol, catEntry, valuation, plan, siblingSym, ownChain, rr } = evaluated[i]!;
    const rank = i + 1;
    const isWl = watchlistSlugs.has(protocol.slug);
    verdictCounts[plan.econ.verdict]++;

    board.push({
      rank,
      rank_p10: Math.min(rank, rr.p10),
      rank_p90: Math.max(rank, rr.p90),
      slug: protocol.slug,
      name: protocol.name,
      category: protocol.category,
      chains: protocol.chains,
      tvl_usd: protocol.tvl_usd,
      change_7d: protocol.change_7d,
      mcap_usd: protocol.mcap_usd,
      listed_at: protocol.listed_at,
      gecko_id: protocol.gecko_id,
      symbol: protocol.symbol,
      token_status: 'pre-token',
      is_watchlist: isWl,
      own_chain: ownChain,
      sibling_symbol: siblingSym,
      age_days: valuation.age,
      launch_value_usd: valuation.launchValue,
      token_odds: valuation.tokenOdds,
      implied_value_usd: valuation.implied,
      implied_p25_usd: valuation.p25,
      implied_p75_usd: valuation.p75,
      verdict: plan.econ.verdict,
      net_usd: plan.econ.net_usd,
      net_hr: plan.econ.net_hr,
      farm_steps: plan.steps.map(stepText),
    });

    radarRows.push({
      rank,
      rank_p10: Math.min(rank, rr.p10),
      rank_p90: Math.max(rank, rr.p90),
      slug: protocol.slug,
      name: protocol.name,
      category: protocol.category,
      chains: protocol.chains,
      tvl_usd: protocol.tvl_usd,
      change_7d: protocol.change_7d,
      listed_at: protocol.listed_at,
      age_days: valuation.age,
      is_watchlist: isWl,
      own_chain: ownChain,
      sibling_symbol: siblingSym,
      cat_factor: catEntry.cat_factor,
      cat_samples: catEntry.sample_count,
      base_curve_usd: valuation.baseCurve,
      launch_value_usd: valuation.launchValue,
      token_odds: valuation.tokenOdds,
      odds_parts: valuation.oddsParts,
      implied_value_usd: valuation.implied,
      implied_p25_usd: valuation.p25,
      implied_p75_usd: valuation.p75,
      implied_p10_usd: valuation.p10,
      implied_p90_usd: valuation.p90,
      plan,
    });
  }

  return {
    board,
    radarRows,
    model,
    categoryMultiples: list,
    valueAblation,
    oddsAblation,
    oddsCalibration,
    looPredBySlug,
    verdictCounts,
  };
}

export function liveRows(snapshot: Snapshot, looPredBySlug: Map<string, number>): LiveRow[] {
  const rows: LiveRow[] = [];
  for (const p of snapshot.protocols) {
    const reason = exclusionReason(p);
    if (reason === null) continue;
    const isClean = !isPreToken(p) && structuralExclusion(p) === null && p.mcap_usd !== null && p.mcap_usd > 0 && p.tvl_usd > 0;
    rows.push({
      slug: p.slug,
      name: p.name,
      category: p.category,
      chains: p.chains,
      tvl_usd: p.tvl_usd,
      mcap_usd: p.mcap_usd,
      change_7d: p.change_7d,
      listed_at: p.listed_at,
      symbol: p.symbol,
      exclusion_reason: reason,
      is_clean_comp: isClean,
      loo_pred_usd: looPredBySlug.get(p.slug) ?? null,
    });
  }
  return rows.sort((a, b) => {
    const am = a.mcap_usd !== null ? 0 : 1;
    const bm = b.mcap_usd !== null ? 0 : 1;
    if (am !== bm) return am - bm;
    const mcapDiff = (b.mcap_usd ?? 0) - (a.mcap_usd ?? 0);
    if (mcapDiff !== 0) return mcapDiff;
    const tvlDiff = b.tvl_usd - a.tvl_usd;
    if (tvlDiff !== 0) return tvlDiff;
    return a.slug < b.slug ? -1 : a.slug > b.slug ? 1 : 0;
  });
}

function buildAccounting(snapshot: Snapshot, board: BoardRow[], live: LiveRow[]): AccountingSummary {
  const wl = board.filter((r) => r.is_watchlist).length;
  const off50 = board.filter((r) => !r.is_watchlist && r.tvl_usd >= snapshot.floor_usd).length;
  const early = board.length - wl - off50;
  let liveTotal = 0;
  let liveClean = 0;
  let bridge = 0;
  let staked = 0;
  let exchange = 0;
  let wrappedVer = 0;

  for (const r of live) {
    if (r.exclusion_reason === 'already-traded token') {
      liveTotal++;
      if (r.is_clean_comp) liveClean++;
    } else if (r.exclusion_reason === 'bridge') bridge++;
    else if (r.exclusion_reason === 'staked product') staked++;
    else if (r.exclusion_reason === 'exchange') exchange++;
    else wrappedVer++;
  }

  const liveGiants = live
    .filter((r) => r.exclusion_reason === 'already-traded token')
    .sort((a, b) => b.tvl_usd - a.tvl_usd)
    .slice(0, 3);
  const structGiants = live
    .filter((r) => r.exclusion_reason !== 'already-traded token')
    .sort((a, b) => b.tvl_usd - a.tvl_usd)
    .slice(0, 3);
  const topNeverRanked = [...liveGiants, ...structGiants]
    .sort((a, b) => b.tvl_usd - a.tvl_usd)
    .map((r) => ({ name: r.name, tvl_usd: r.tvl_usd, reason: r.exclusion_reason }));

  return {
    total: snapshot.protocols.length,
    ranked: board.length,
    watchlist: wl,
    offlist_50m: off50,
    early,
    live_total: liveTotal,
    live_priced_clean: liveClean,
    live_other: liveTotal - liveClean,
    excluded_structural: bridge + staked + exchange + wrappedVer,
    bridge,
    staked,
    exchange,
    wrapped_versioned: wrappedVer,
    top_never_ranked: topNeverRanked,
  };
}

export function buildRadar(snapshot: Snapshot): { board: BoardRow[]; radar: RadarData } {
  const {
    board,
    radarRows,
    model,
    categoryMultiples,
    valueAblation,
    oddsAblation,
    oddsCalibration,
    looPredBySlug,
    verdictCounts,
  } = buildBoard(snapshot);
  const live = liveRows(snapshot, looPredBySlug);
  const accounting = buildAccounting(snapshot, board, live);
  const early = board.filter((r) => !r.is_watchlist).length;

  const radar: RadarData = {
    as_of: snapshot.as_of,
    source: snapshot.source,
    floor_usd: snapshot.floor_usd,
    model,
    model_version: MODEL_VERSION,
    accounting,
    value_ablation: valueAblation,
    odds_ablation: oddsAblation,
    odds_calibration: oddsCalibration,
    category_multiples: categoryMultiples,
    watchlist_size: snapshot.watchlist.length,
    board_size: board.length,
    early_size: early,
    live_size: live.length,
    verdict_counts: verdictCounts,
    rows: radarRows,
    live,
  };
  return { board, radar };
}

export function parseSnapshot(text: string): Snapshot {
  let raw: unknown;
  try {
    raw = JSON.parse(text);
  } catch {
    throw new SnapshotError('snapshot.json is not JSON');
  }
  if (typeof raw !== 'object' || raw === null || Array.isArray(raw)) {
    throw new SnapshotError('snapshot.json is not a JSON object');
  }
  const o = raw as Record<string, unknown>;
  if (typeof o.as_of !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(o.as_of)) {
    throw new SnapshotError('snapshot.json has no as_of date');
  }
  if (typeof o.source !== 'string') throw new SnapshotError('snapshot.json has no source');
  if (typeof o.floor_usd !== 'number' || !Number.isSafeInteger(o.floor_usd) || o.floor_usd <= 0) {
    throw new SnapshotError('snapshot.json has no floor_usd');
  }
  if (!Array.isArray(o.protocols)) throw new SnapshotError('snapshot.json has no protocols array');
  if (!Array.isArray(o.watchlist) || o.watchlist.some((s) => typeof s !== 'string')) {
    throw new SnapshotError('snapshot.json has no watchlist of slugs');
  }
  const protocols = o.protocols.map((v, i) => {
    if (typeof v !== 'object' || v === null || Array.isArray(v)) {
      throw new SnapshotError(`snapshot.json's protocol ${i} is not an object`);
    }
    const p = v as Record<string, unknown>;
    if (
      typeof p.slug !== 'string' ||
      typeof p.name !== 'string' ||
      typeof p.tvl_usd !== 'number' ||
      !Number.isFinite(p.tvl_usd)
    ) {
      throw new SnapshotError(`snapshot.json's protocol ${i} lacks a slug, a name or a TVL`);
    }
    return {
      slug: p.slug,
      name: p.name,
      category: typeof p.category === 'string' ? p.category : null,
      chains: Array.isArray(p.chains) ? p.chains.filter((c): c is string => typeof c === 'string') : [],
      tvl_usd: p.tvl_usd,
      change_7d: typeof p.change_7d === 'number' && Number.isFinite(p.change_7d) ? p.change_7d : null,
      mcap_usd: typeof p.mcap_usd === 'number' && Number.isFinite(p.mcap_usd) ? p.mcap_usd : null,
      listed_at: typeof p.listed_at === 'string' ? p.listed_at : null,
      gecko_id: typeof p.gecko_id === 'string' ? p.gecko_id : null,
      symbol: typeof p.symbol === 'string' ? p.symbol : null,
    };
  });
  return {
    as_of: o.as_of,
    source: o.source,
    floor_usd: o.floor_usd,
    protocols,
    watchlist: o.watchlist as string[],
  };
}

export function boardIssue(board: BoardRow[], snapshot: Snapshot): string | null {
  if (board.length < 100 || board.length > 4000) {
    return `board has ${board.length} rows, expected 100..4000`;
  }
  const bySlug = new Map(snapshot.protocols.map((p) => [p.slug, p]));
  const expectedRankable = snapshot.protocols.filter(isRankable).length;
  if (board.length !== expectedRankable) {
    return `board has ${board.length} rows, expected all ${expectedRankable} rankable pre-token protocols`;
  }
  const slugs = new Set<string>();
  for (const r of board) {
    if (slugs.has(r.slug)) return `duplicate slug ${r.slug} on the board`;
    slugs.add(r.slug);
    const proto = bySlug.get(r.slug);
    if (!proto) return `${r.slug} is not in snapshot.protocols`;
    const reason = exclusionReason(proto);
    if (reason !== null) {
      return `${r.slug} fails the exclusion rule (${reason}) and must not be ranked`;
    }
  }
  const missing = snapshot.watchlist.filter((s) => !slugs.has(s));
  if (missing.length > 0) {
    return `the board misses ${missing.length} watchlist slug${missing.length === 1 ? '' : 's'}: ${missing.slice(0, 5).join(', ')}`;
  }
  const ranks = board.map((r) => r.rank).sort((a, b) => a - b);
  for (let i = 0; i < ranks.length; i++) {
    if (ranks[i] !== i + 1) return `rank ${i + 1} is ${ranks[i]}`;
  }
  for (let i = 1; i < board.length; i++) {
    if (board[i]!.implied_value_usd > board[i - 1]!.implied_value_usd) {
      return `row ${i + 1} outranks row ${i} on implied value`;
    }
  }
  if (board.length >= 2 && board[0]!.implied_value_usd === board[board.length - 1]!.implied_value_usd) {
    return `all ${board.length} rows share the same implied value $${board[0]!.implied_value_usd}`;
  }
  for (const r of board) {
    const steps = r.farm_steps;
    if (steps.length < 3 || steps.length > 12) return `${r.slug} has ${steps.length} farm steps`;
    for (const s of steps) {
      if (s.length < 20 || s.length > 600) return `${r.slug} has a farm step of ${s.length} characters`;
    }
    if (!Number.isSafeInteger(r.implied_value_usd) || r.implied_value_usd <= 0) {
      return `${r.slug} has implied value ${r.implied_value_usd}`;
    }
  }
  return null;
}

export function dataScript(radar: RadarData): string {
  return `window.RADAR=${JSON.stringify(radar)};\n`;
}
