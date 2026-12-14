/**
 * Deterministic Probability & Statistics Engine
 * Provides verified numerical computation for descriptive statistics, moments,
 * correlation, regression, curve fitting, probability distributions, and hypothesis tests.
 */

export interface DescriptiveStats {
  count: number;
  sum: number;
  mean: number;
  median: number;
  modes: number[];
  min: number;
  max: number;
  range: number;
  q1: number;
  q3: number;
  iqr: number;
  popVariance: number;
  sampleVariance: number;
  popStdDev: number;
  sampleStdDev: number;
  coeffOfVariation: number;
  moments: { m1: number; m2: number; m3: number; m4: number };
  skewness: number;
  excessKurtosis: number;
}

function quantileSorted(sorted: number[], p: number): number {
  if (sorted.length === 0) return 0;
  const idx = (sorted.length - 1) * p;
  const lo = Math.floor(idx);
  const hi = Math.ceil(idx);
  if (lo === hi) return sorted[lo];
  return sorted[lo] + (sorted[hi] - sorted[lo]) * (idx - lo);
}

export function computeDescriptiveStats(data: number[]): DescriptiveStats {
  const clean = data.filter((v) => typeof v === 'number' && Number.isFinite(v));
  const n = clean.length;
  if (n === 0) {
    throw new Error('Dataset must contain at least one valid numeric value.');
  }
  const sorted = [...clean].sort((a, b) => a - b);
  const sum = clean.reduce((acc, v) => acc + v, 0);
  const mean = sum / n;
  const median = quantileSorted(sorted, 0.5);
  const q1 = quantileSorted(sorted, 0.25);
  const q3 = quantileSorted(sorted, 0.75);
  const iqr = q3 - q1;

  // Mode calculation
  const freq = new Map<number, number>();
  let maxFreq = 0;
  for (const v of clean) {
    const f = (freq.get(v) || 0) + 1;
    freq.set(v, f);
    if (f > maxFreq) maxFreq = f;
  }
  const modes =
    maxFreq > 1
      ? Array.from(freq.entries())
          .filter(([, f]) => f === maxFreq)
          .map(([v]) => v)
          .sort((a, b) => a - b)
      : [];

  let m2Sum = 0;
  let m3Sum = 0;
  let m4Sum = 0;
  for (const v of clean) {
    const d = v - mean;
    m2Sum += d * d;
    m3Sum += d * d * d;
    m4Sum += d * d * d * d;
  }

  const m2 = m2Sum / n;
  const m3 = m3Sum / n;
  const m4 = m4Sum / n;
  const sampleVariance = n > 1 ? m2Sum / (n - 1) : 0;
  const popStdDev = Math.sqrt(m2);
  const sampleStdDev = Math.sqrt(sampleVariance);
  const coeffOfVariation = mean !== 0 ? (sampleStdDev / Math.abs(mean)) * 100 : 0;
  const skewness = popStdDev > 0 ? m3 / Math.pow(popStdDev, 3) : 0;
  const excessKurtosis = m2 > 0 ? m4 / (m2 * m2) - 3 : 0;

  return {
    count: n,
    sum,
    mean,
    median,
    modes,
    min: sorted[0],
    max: sorted[n - 1],
    range: sorted[n - 1] - sorted[0],
    q1,
    q3,
    iqr,
    popVariance: m2,
    sampleVariance,
    popStdDev,
    sampleStdDev,
    coeffOfVariation,
    moments: { m1: 0, m2, m3, m4 },
    skewness,
    excessKurtosis,
  };
}

export interface GroupedClass {
  midpoint: number;
  frequency: number;
}

export function computeGroupedStats(classes: GroupedClass[]): {
  totalFrequency: number;
  mean: number;
  variance: number;
  stdDev: number;
  cv: number;
} {
  const valid = classes.filter((c) => Number.isFinite(c.midpoint) && c.frequency > 0);
  const N = valid.reduce((acc, c) => acc + c.frequency, 0);
  if (N <= 0) throw new Error('Total frequency must be greater than zero.');
  const mean = valid.reduce((acc, c) => acc + c.midpoint * c.frequency, 0) / N;
  const variance = valid.reduce((acc, c) => acc + c.frequency * Math.pow(c.midpoint - mean, 2), 0) / N;
  const stdDev = Math.sqrt(variance);
  const cv = mean !== 0 ? (stdDev / Math.abs(mean)) * 100 : 0;
  return { totalFrequency: N, mean, variance, stdDev, cv };
}

// ==========================================
// CORRELATION, REGRESSION & CURVE FITTING
// ==========================================
export interface BivariateResult {
  n: number;
  meanX: number;
  meanY: number;
  covariance: number;
  pearsonR: number;
  rSquared: number;
  spearmanRho: number;
  slope: number;
  intercept: number;
  equation: string;
  quadraticCoeffs?: { c0: number; c1: number; c2: number };
  residuals: number[];
  standardError: number;
}

function averageRanks(values: number[]): number[] {
  const indexed = values.map((v, i) => ({ v, i })).sort((a, b) => a.v - b.v);
  const ranks = new Array<number>(values.length);
  let i = 0;
  while (i < indexed.length) {
    let j = i;
    while (j + 1 < indexed.length && indexed[j + 1].v === indexed[i].v) j++;
    const avgRank = (i + j) / 2 + 1;
    for (let k = i; k <= j; k++) ranks[indexed[k].i] = avgRank;
    i = j + 1;
  }
  return ranks;
}

export function computeCorrelationAndRegression(x: number[], y: number[]): BivariateResult {
  if (x.length !== y.length || x.length < 2) {
    throw new Error('Provide paired X and Y arrays with at least 2 observations.');
  }
  const n = x.length;
  const meanX = x.reduce((a, b) => a + b, 0) / n;
  const meanY = y.reduce((a, b) => a + b, 0) / n;

  let sxx = 0;
  let syy = 0;
  let sxy = 0;
  for (let i = 0; i < n; i++) {
    const dx = x[i] - meanX;
    const dy = y[i] - meanY;
    sxx += dx * dx;
    syy += dy * dy;
    sxy += dx * dy;
  }

  const covariance = sxy / (n - 1);
  const pearsonR = sxx > 0 && syy > 0 ? sxy / Math.sqrt(sxx * syy) : 0;
  const rSquared = pearsonR * pearsonR;
  const slope = sxx > 0 ? sxy / sxx : 0;
  const intercept = meanY - slope * meanX;

  const residuals = y.map((yi, i) => yi - (intercept + slope * x[i]));
  const sse = residuals.reduce((acc, r) => acc + r * r, 0);
  const standardError = n > 2 ? Math.sqrt(sse / (n - 2)) : 0;

  // Spearman rank correlation (Pearson correlation of average ranks)
  const rx = averageRanks(x);
  const ry = averageRanks(y);
  const mRx = rx.reduce((a, b) => a + b, 0) / n;
  const mRy = ry.reduce((a, b) => a + b, 0) / n;
  let rNum = 0;
  let rDx = 0;
  let rDy = 0;
  for (let i = 0; i < n; i++) {
    const a = rx[i] - mRx;
    const b = ry[i] - mRy;
    rNum += a * b;
    rDx += a * a;
    rDy += b * b;
  }
  const spearmanRho = rDx > 0 && rDy > 0 ? rNum / Math.sqrt(rDx * rDy) : 0;

  // Quadratic least-squares fit (if n >= 3) via 3x3 normal equations
  let quadraticCoeffs: { c0: number; c1: number; c2: number } | undefined;
  if (n >= 3) {
    let sx = 0, sx2 = 0, sx3 = 0, sx4 = 0, sy = 0, sxy2 = 0, sx2y = 0;
    for (let i = 0; i < n; i++) {
      const xi = x[i];
      const yi = y[i];
      const x2 = xi * xi;
      sx += xi;
      sx2 += x2;
      sx3 += x2 * xi;
      sx4 += x2 * x2;
      sy += yi;
      sxy2 += xi * yi;
      sx2y += x2 * yi;
    }
    const M = [
      [n, sx, sx2],
      [sx, sx2, sx3],
      [sx2, sx3, sx4],
    ];
    const B = [sy, sxy2, sx2y];
    const det3 = (m: number[][]) =>
      m[0][0] * (m[1][1] * m[2][2] - m[1][2] * m[2][1]) -
      m[0][1] * (m[1][0] * m[2][2] - m[1][2] * m[2][0]) +
      m[0][2] * (m[1][0] * m[2][1] - m[1][1] * m[2][0]);
    const D = det3(M);
    if (Math.abs(D) > 1e-10) {
      const replaceCol = (col: number) => M.map((row, r) => row.map((v, c) => (c === col ? B[r] : v)));
      quadraticCoeffs = {
        c0: det3(replaceCol(0)) / D,
        c1: det3(replaceCol(1)) / D,
        c2: det3(replaceCol(2)) / D,
      };
    }
  }

  return {
    n,
    meanX,
    meanY,
    covariance,
    pearsonR,
    rSquared,
    spearmanRho,
    slope,
    intercept,
    equation: `y = ${intercept.toFixed(4)} ${slope >= 0 ? '+' : '-'} ${Math.abs(slope).toFixed(4)}x`,
    quadraticCoeffs,
    residuals,
    standardError,
  };
}

// ==========================================
// SPECIAL FUNCTIONS & PROBABILITY DISTRIBUTIONS
// ==========================================
export function erf(x: number): number {
  const sign = x < 0 ? -1 : 1;
  const ax = Math.abs(x);
  const t = 1 / (1 + 0.3275911 * ax);
  const y =
    1 -
    (((((1.061405429 * t - 1.453152027) * t + 1.421413741) * t - 0.284496736) * t + 0.254829592) * t) *
      Math.exp(-ax * ax);
  return sign * y;
}

export function logGamma(z: number): number {
  const g = 7;
  const p = [
    0.99999999999980993, 676.5203681218851, -1259.1392167224028, 771.32342877765313,
    -176.61502916214059, 12.507343278686905, -0.13857109526572012, 9.9843695780195716e-6,
    1.5056327351493116e-7,
  ];
  if (z < 0.5) {
    return Math.log(Math.PI / Math.sin(Math.PI * z)) - logGamma(1 - z);
  }
  const zm = z - 1;
  let x = p[0];
  for (let i = 1; i < g + 2; i++) x += p[i] / (zm + i);
  const t = zm + g + 0.5;
  return 0.5 * Math.log(2 * Math.PI) + (zm + 0.5) * Math.log(t) - t + Math.log(x);
}

export function gammaFn(z: number): number {
  return Math.exp(logGamma(z));
}

function logFactorial(n: number): number {
  if (n <= 1) return 0;
  return logGamma(n + 1);
}

export function normalPDF(x: number, mean = 0, stdDev = 1): number {
  if (stdDev <= 0) throw new Error('Standard deviation must be positive.');
  const z = (x - mean) / stdDev;
  return Math.exp(-0.5 * z * z) / (stdDev * Math.sqrt(2 * Math.PI));
}

export function normalCDF(x: number, mean = 0, stdDev = 1): number {
  if (stdDev <= 0) throw new Error('Standard deviation must be positive.');
  return 0.5 * (1 + erf((x - mean) / (stdDev * Math.SQRT2)));
}

/**
 * Acklam's inverse normal CDF approximation (probit function)
 */
export function normalQuantile(p: number): number {
  if (p <= 0 || p >= 1) throw new Error('Probability p must lie strictly between 0 and 1.');
  const a = [-39.69683028665376, 220.9460984245205, -275.9285104469687, 138.357751867269, -30.66479806614716, 2.506628277459239];
  const b = [-54.47609879822406, 161.5858368580409, -155.6989798598866, 66.80131188771972, -13.28068155288572];
  const c = [-0.007784894002430293, -0.3223964580411365, -2.400758277161838, -2.549732539343734, 4.374664141464968, 2.938163982698783];
  const d = [0.007784695709041462, 0.3224671290700398, 2.445134137142996, 3.754408661907416];
  const pLow = 0.02425;
  const pHigh = 1 - pLow;
  if (p < pLow) {
    const q = Math.sqrt(-2 * Math.log(p));
    return (((((c[0] * q + c[1]) * q + c[2]) * q + c[3]) * q + c[4]) * q + c[5]) /
      ((((d[0] * q + d[1]) * q + d[2]) * q + d[3]) * q + 1);
  }
  if (p <= pHigh) {
    const q = p - 0.5;
    const r = q * q;
    return (((((a[0] * r + a[1]) * r + a[2]) * r + a[3]) * r + a[4]) * r + a[5]) * q /
      (((((b[0] * r + b[1]) * r + b[2]) * r + b[3]) * r + b[4]) * r + 1);
  }
  const q = Math.sqrt(-2 * Math.log(1 - p));
  return -(((((c[0] * q + c[1]) * q + c[2]) * q + c[3]) * q + c[4]) * q + c[5]) /
    ((((d[0] * q + d[1]) * q + d[2]) * q + d[3]) * q + 1);
}

export function binomialPMF(k: number, n: number, p: number): number {
  if (k < 0 || k > n || !Number.isInteger(k) || !Number.isInteger(n)) return 0;
  if (p === 0) return k === 0 ? 1 : 0;
  if (p === 1) return k === n ? 1 : 0;
  const logCoeff = logFactorial(n) - logFactorial(k) - logFactorial(n - k);
  return Math.exp(logCoeff + k * Math.log(p) + (n - k) * Math.log(1 - p));
}

export function binomialCDF(k: number, n: number, p: number): number {
  let sum = 0;
  const maxK = Math.min(Math.floor(k), n);
  for (let i = 0; i <= maxK; i++) sum += binomialPMF(i, n, p);
  return Math.min(1, sum);
}

export function poissonPMF(k: number, lambda: number): number {
  if (k < 0 || !Number.isInteger(k) || lambda <= 0) return 0;
  return Math.exp(k * Math.log(lambda) - lambda - logFactorial(k));
}

export function poissonCDF(k: number, lambda: number): number {
  let sum = 0;
  const maxK = Math.floor(k);
  for (let i = 0; i <= maxK; i++) sum += poissonPMF(i, lambda);
  return Math.min(1, sum);
}

export function exponentialPDF(x: number, lambda: number): number {
  if (x < 0 || lambda <= 0) return 0;
  return lambda * Math.exp(-lambda * x);
}

export function exponentialCDF(x: number, lambda: number): number {
  if (x < 0 || lambda <= 0) return 0;
  return 1 - Math.exp(-lambda * x);
}

export function gammaPDF(x: number, shape: number, scale: number): number {
  if (x <= 0 || shape <= 0 || scale <= 0) return 0;
  return Math.exp((shape - 1) * Math.log(x) - x / scale - shape * Math.log(scale) - logGamma(shape));
}

// Regularized lower incomplete gamma P(a, x) for Chi-square and Gamma CDF
export function regularizedLowerGamma(a: number, x: number): number {
  if (x <= 0) return 0;
  if (x < a + 1) {
    let ap = a;
    let sum = 1 / a;
    let del = sum;
    for (let n = 1; n <= 200; n++) {
      ap += 1;
      del *= x / ap;
      sum += del;
      if (Math.abs(del) < Math.abs(sum) * 1e-12) break;
    }
    return Math.min(1, sum * Math.exp(-x + a * Math.log(x) - logGamma(a)));
  } else {
    let b = x + 1 - a;
    let c = 1 / 1e-30;
    let d = 1 / b;
    let h = d;
    for (let i = 1; i <= 200; i++) {
      const an = -i * (i - a);
      b += 2;
      d = an * d + b;
      if (Math.abs(d) < 1e-30) d = 1e-30;
      c = b + an / c;
      if (Math.abs(c) < 1e-30) c = 1e-30;
      d = 1 / d;
      const del = d * c;
      h *= del;
      if (Math.abs(del - 1) < 1e-12) break;
    }
    const upper = Math.exp(-x + a * Math.log(x) - logGamma(a)) * h;
    return Math.max(0, Math.min(1, 1 - upper));
  }
}

export function chiSquareCDF(x: number, df: number): number {
  if (x <= 0 || df <= 0) return 0;
  return regularizedLowerGamma(df / 2, x / 2);
}

// Regularized incomplete beta I_x(a, b) via Lentz's continued fraction for exact Student's t CDF
function betacf(a: number, b: number, x: number): number {
  const MAXIT = 200;
  const EPS = 3e-12;
  const FPMIN = 1e-30;
  const qab = a + b;
  const qap = a + 1;
  const qam = a - 1;
  let c = 1;
  let d = 1 - (qab * x) / qap;
  if (Math.abs(d) < FPMIN) d = FPMIN;
  d = 1 / d;
  let h = d;
  for (let m = 1; m <= MAXIT; m++) {
    const m2 = 2 * m;
    let aa = (m * (b - m) * x) / ((qam + m2) * (a + m2));
    d = 1 + aa * d;
    if (Math.abs(d) < FPMIN) d = FPMIN;
    c = 1 + aa / c;
    if (Math.abs(c) < FPMIN) c = FPMIN;
    d = 1 / d;
    h *= d * c;
    aa = (-(a + m) * (qab + m) * x) / ((a + m2) * (qap + m2));
    d = 1 + aa * d;
    if (Math.abs(d) < FPMIN) d = FPMIN;
    c = 1 + aa / c;
    if (Math.abs(c) < FPMIN) c = FPMIN;
    d = 1 / d;
    const del = d * c;
    h *= del;
    if (Math.abs(del - 1) < EPS) break;
  }
  return h;
}

export function regularizedIncompleteBeta(a: number, b: number, x: number): number {
  if (x <= 0) return 0;
  if (x >= 1) return 1;
  const bt = Math.exp(logGamma(a + b) - logGamma(a) - logGamma(b) + a * Math.log(x) + b * Math.log(1 - x));
  if (x < (a + 1) / (a + b + 2)) {
    return (bt * betacf(a, b, x)) / a;
  }
  return 1 - (bt * betacf(b, a, 1 - x)) / b;
}

export function studentTCDF(t: number, df: number): number {
  const x = df / (df + t * t);
  const ib = regularizedIncompleteBeta(df / 2, 0.5, x);
  return t >= 0 ? 1 - 0.5 * ib : 0.5 * ib;
}

// ==========================================
// HYPOTHESIS TESTING
// ==========================================
export type TailType = 'two-tailed' | 'left-tailed' | 'right-tailed';

export interface HypothesisTestResult {
  testName: string;
  nullHypothesis: string;
  altHypothesis: string;
  assumptions: string[];
  statisticLabel: string;
  statistic: number;
  df?: number;
  pValue: number;
  alpha: number;
  criticalValueLabel: string;
  rejectNull: boolean;
  confidenceInterval?: [number, number];
  decision: string;
  conclusion: string;
  steps: string[];
}

export function oneSampleZTest(
  sampleMean: number,
  popMean: number,
  popStdDev: number,
  n: number,
  alpha = 0.05,
  tail: TailType = 'two-tailed'
): HypothesisTestResult {
  if (popStdDev <= 0 || n < 1) throw new Error('Standard deviation and sample size must be positive.');
  const se = popStdDev / Math.sqrt(n);
  const z = (sampleMean - popMean) / se;
  let pValue: number;
  let zCrit: number;

  if (tail === 'two-tailed') {
    pValue = 2 * (1 - normalCDF(Math.abs(z)));
    zCrit = normalQuantile(1 - alpha / 2);
  } else if (tail === 'right-tailed') {
    pValue = 1 - normalCDF(z);
    zCrit = normalQuantile(1 - alpha);
  } else {
    pValue = normalCDF(z);
    zCrit = normalQuantile(alpha);
  }

  const zHalf = normalQuantile(1 - alpha / 2);
  const ci: [number, number] = [sampleMean - zHalf * se, sampleMean + zHalf * se];
  const rejectNull = pValue < alpha;

  return {
    testName: 'One-Sample Z-Test',
    nullHypothesis: `H₀: μ = ${popMean}`,
    altHypothesis:
      tail === 'two-tailed' ? `H₁: μ ≠ ${popMean}` : tail === 'right-tailed' ? `H₁: μ > ${popMean}` : `H₁: μ < ${popMean}`,
    assumptions: [
      'Random independent sample from the population.',
      'Known population standard deviation (σ).',
      'Normal population distribution or sufficiently large sample size (n ≥ 30 by CLT).',
    ],
    statisticLabel: 'Z',
    statistic: z,
    pValue,
    alpha,
    criticalValueLabel: tail === 'two-tailed' ? `±${zCrit.toFixed(4)}` : zCrit.toFixed(4),
    rejectNull,
    confidenceInterval: ci,
    decision: rejectNull ? 'Reject H₀' : 'Fail to reject H₀',
    conclusion: rejectNull
      ? `At α = ${alpha}, there is statistically significant evidence to reject H₀ (p = ${pValue.toFixed(5)} < ${alpha}).`
      : `At α = ${alpha}, there is insufficient statistical evidence to reject H₀ (p = ${pValue.toFixed(5)} ≥ ${alpha}).`,
    steps: [
      `Standard error: SE = σ / √n = ${popStdDev} / √${n} = ${se.toFixed(6)}.`,
      `Test statistic: Z = (x̄ − μ₀) / SE = (${sampleMean} − ${popMean}) / ${se.toFixed(6)} = ${z.toFixed(4)}.`,
      `${Math.round((1 - alpha) * 100)}% Confidence Interval: [${ci[0].toFixed(4)}, ${ci[1].toFixed(4)}].`,
      `Computed p-value = ${pValue.toFixed(6)} compared against α = ${alpha}.`,
    ],
  };
}

export function oneSampleTTest(
  sample: number[],
  popMean: number,
  alpha = 0.05,
  tail: TailType = 'two-tailed'
): HypothesisTestResult {
  if (sample.length < 2) throw new Error('One-sample t-test requires at least 2 observations.');
  const stats = computeDescriptiveStats(sample);
  const df = stats.count - 1;
  const se = stats.sampleStdDev / Math.sqrt(stats.count);
  const t = se > 0 ? (stats.mean - popMean) / se : 0;

  let pValue: number;
  if (tail === 'two-tailed') {
    pValue = 2 * (1 - studentTCDF(Math.abs(t), df));
  } else if (tail === 'right-tailed') {
    pValue = 1 - studentTCDF(t, df);
  } else {
    pValue = studentTCDF(t, df);
  }

  const rejectNull = pValue < alpha;
  return {
    testName: 'One-Sample Student t-Test',
    nullHypothesis: `H₀: μ = ${popMean}`,
    altHypothesis:
      tail === 'two-tailed' ? `H₁: μ ≠ ${popMean}` : tail === 'right-tailed' ? `H₁: μ > ${popMean}` : `H₁: μ < ${popMean}`,
    assumptions: [
      'Independent random observations.',
      'Population standard deviation σ is unknown (estimated using sample s).',
      'Underlying distribution is approximately normal.',
    ],
    statisticLabel: 't',
    statistic: t,
    df,
    pValue,
    alpha,
    criticalValueLabel: `df = ${df}, α = ${alpha}`,
    rejectNull,
    decision: rejectNull ? 'Reject H₀' : 'Fail to reject H₀',
    conclusion: rejectNull
      ? `At α = ${alpha} (df = ${df}), reject H₀: sample mean (${stats.mean.toFixed(4)}) differs significantly from ${popMean} (p = ${pValue.toFixed(5)}).`
      : `At α = ${alpha} (df = ${df}), fail to reject H₀: no significant evidence that μ differs from ${popMean} (p = ${pValue.toFixed(5)}).`,
    steps: [
      `Sample statistics: n = ${stats.count}, x̄ = ${stats.mean.toFixed(4)}, s = ${stats.sampleStdDev.toFixed(4)}.`,
      `Standard error: SE = s / √n = ${se.toFixed(6)}.`,
      `Test statistic: t = (x̄ − μ₀) / SE = ${t.toFixed(4)} with df = ${df}.`,
      `Exact p-value = ${pValue.toFixed(6)} vs α = ${alpha}.`,
    ],
  };
}

export function twoSampleWelchTTest(
  sampleA: number[],
  sampleB: number[],
  alpha = 0.05,
  tail: TailType = 'two-tailed'
): HypothesisTestResult {
  if (sampleA.length < 2 || sampleB.length < 2) {
    throw new Error('Each sample must have at least 2 observations.');
  }
  const sA = computeDescriptiveStats(sampleA);
  const sB = computeDescriptiveStats(sampleB);
  const vA = sA.sampleVariance / sA.count;
  const vB = sB.sampleVariance / sB.count;
  const se = Math.sqrt(vA + vB);
  const t = se > 0 ? (sA.mean - sB.mean) / se : 0;
  const df =
    vA + vB > 0
      ? Math.pow(vA + vB, 2) /
        ((vA * vA) / (sA.count - 1) + (vB * vB) / (sB.count - 1))
      : sA.count + sB.count - 2;

  let pValue: number;
  if (tail === 'two-tailed') pValue = 2 * (1 - studentTCDF(Math.abs(t), df));
  else if (tail === 'right-tailed') pValue = 1 - studentTCDF(t, df);
  else pValue = studentTCDF(t, df);

  const rejectNull = pValue < alpha;
  return {
    testName: "Two-Sample Welch's t-Test",
    nullHypothesis: 'H₀: μ₁ − μ₂ = 0',
    altHypothesis:
      tail === 'two-tailed' ? 'H₁: μ₁ ≠ μ₂' : tail === 'right-tailed' ? 'H₁: μ₁ > μ₂' : 'H₁: μ₁ < μ₂',
    assumptions: [
      'Two independent random samples.',
      'Does not assume equal population variances (Welch-Satterthwaite degrees of freedom).',
      'Approximately normal distributions within each group.',
    ],
    statisticLabel: 't',
    statistic: t,
    df: Number(df.toFixed(2)),
    pValue,
    alpha,
    criticalValueLabel: `df ≈ ${df.toFixed(2)}, α = ${alpha}`,
    rejectNull,
    decision: rejectNull ? 'Reject H₀' : 'Fail to reject H₀',
    conclusion: rejectNull
      ? `At α = ${alpha}, reject H₀: there is a statistically significant difference between group means (p = ${pValue.toFixed(5)}).`
      : `At α = ${alpha}, fail to reject H₀: no statistically significant difference between group means (p = ${pValue.toFixed(5)}).`,
    steps: [
      `Group A: n₁ = ${sA.count}, x̄₁ = ${sA.mean.toFixed(4)}, s₁² = ${sA.sampleVariance.toFixed(4)}.`,
      `Group B: n₂ = ${sB.count}, x̄₂ = ${sB.mean.toFixed(4)}, s₂² = ${sB.sampleVariance.toFixed(4)}.`,
      `Standard error: SE = √(s₁²/n₁ + s₂²/n₂) = ${se.toFixed(6)}, Welch df ≈ ${df.toFixed(2)}.`,
      `Test statistic: t = ${t.toFixed(4)}, p-value = ${pValue.toFixed(6)}.`,
    ],
  };
}

export function chiSquareGoodnessOfFit(
  observed: number[],
  expected: number[],
  alpha = 0.05
): HypothesisTestResult {
  if (observed.length !== expected.length || observed.length < 2) {
    throw new Error('Observed and expected arrays must match and have at least 2 categories.');
  }
  if (expected.some((e) => e <= 0)) {
    throw new Error('All expected frequencies must be strictly positive.');
  }
  const df = observed.length - 1;
  let chi2 = 0;
  for (let i = 0; i < observed.length; i++) {
    chi2 += Math.pow(observed[i] - expected[i], 2) / expected[i];
  }
  const pValue = Math.max(0, 1 - chiSquareCDF(chi2, df));
  const rejectNull = pValue < alpha;

  return {
    testName: 'Chi-Square Goodness-of-Fit Test',
    nullHypothesis: 'H₀: Observed frequencies follow the expected distribution',
    altHypothesis: 'H₁: Observed frequencies differ significantly from expected distribution',
    assumptions: [
      'Categorical count data from independent observations.',
      'Expected frequency in each cell is generally ≥ 5.',
    ],
    statisticLabel: 'χ²',
    statistic: chi2,
    df,
    pValue,
    alpha,
    criticalValueLabel: `df = ${df}, α = ${alpha}`,
    rejectNull,
    decision: rejectNull ? 'Reject H₀' : 'Fail to reject H₀',
    conclusion: rejectNull
      ? `At α = ${alpha}, reject H₀: observed distribution differs significantly from expected (χ² = ${chi2.toFixed(4)}, p = ${pValue.toFixed(5)}).`
      : `At α = ${alpha}, fail to reject H₀: observed data is consistent with the expected distribution (χ² = ${chi2.toFixed(4)}, p = ${pValue.toFixed(5)}).`,
    steps: [
      `Formula: χ² = Σ (Oᵢ − Eᵢ)² / Eᵢ over k = ${observed.length} categories.`,
      `Degrees of freedom: df = k − 1 = ${df}.`,
      `Computed χ² = ${chi2.toFixed(4)}, right-tail p-value = ${pValue.toFixed(6)}.`,
    ],
  };
}

export function parseNumericCSV(csvText: string): { headers: string[]; columns: Record<string, number[]> } {
  const lines = csvText
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);
  if (lines.length === 0) return { headers: [], columns: {} };

  const firstCells = lines[0].split(',').map((c) => c.trim());
  const hasHeader = firstCells.some((c) => Number.isNaN(Number(c)));
  const headers = hasHeader ? firstCells : firstCells.map((_, i) => `Column ${i + 1}`);
  const dataLines = hasHeader ? lines.slice(1) : lines;

  const columns: Record<string, number[]> = {};
  headers.forEach((h) => {
    columns[h] = [];
  });

  for (const line of dataLines) {
    const parts = line.split(',').map((c) => c.trim());
    headers.forEach((h, idx) => {
      const val = Number(parts[idx]);
      if (parts[idx] !== undefined && parts[idx] !== '' && Number.isFinite(val)) {
        columns[h].push(val);
      }
    });
  }
  return { headers, columns };
}
