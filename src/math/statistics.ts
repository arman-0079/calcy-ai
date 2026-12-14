export interface DescriptiveStats {
  n: number;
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
  cv: number; // Coefficient of variation %
  moments: { m1: number; m2: number; m3: number; m4: number };
  skewness: number;
  kurtosisExcess: number;
  chebyshev2Sigma: { lower: number; upper: number; minPercent: number };
  chebyshev3Sigma: { lower: number; upper: number; minPercent: number };
}

export function computeDescriptiveStats(values: number[]): DescriptiveStats {
  const clean = values.filter((v) => Number.isFinite(v));
  const n = clean.length;
  if (n === 0) {
    throw new Error('Dataset must contain at least one valid number.');
  }
  const sorted = [...clean].sort((a, b) => a - b);
  const sum = sorted.reduce((acc, v) => acc + v, 0);
  const mean = sum / n;

  const percentile = (p: number) => {
    const pos = (p / 100) * (n - 1);
    const lo = Math.floor(pos);
    const hi = Math.ceil(pos);
    return lo === hi ? sorted[lo] : sorted[lo] + (pos - lo) * (sorted[hi] - sorted[lo]);
  };

  const median = percentile(50);
  const q1 = percentile(25);
  const q3 = percentile(75);
  const iqr = q3 - q1;

  // Mode(s)
  const freq = new Map<number, number>();
  let maxFreq = 0;
  for (const v of sorted) {
    const f = (freq.get(v) || 0) + 1;
    freq.set(v, f);
    if (f > maxFreq) maxFreq = f;
  }
  const modes = maxFreq > 1 ? [...freq.entries()].filter(([, f]) => f === maxFreq).map(([v]) => v) : [];

  let sumSq = 0;
  let sumCube = 0;
  let sumQuad = 0;
  for (const v of sorted) {
    const d = v - mean;
    const d2 = d * d;
    sumSq += d2;
    sumCube += d2 * d;
    sumQuad += d2 * d2;
  }

  const m2 = sumSq / n;
  const m3 = sumCube / n;
  const m4 = sumQuad / n;
  const popVariance = m2;
  const sampleVariance = n > 1 ? sumSq / (n - 1) : 0;
  const popStdDev = Math.sqrt(popVariance);
  const sampleStdDev = Math.sqrt(sampleVariance);
  const cv = mean !== 0 ? (sampleStdDev / Math.abs(mean)) * 100 : 0;
  const skewness = popStdDev > 0 ? m3 / Math.pow(popStdDev, 3) : 0;
  const kurtosisExcess = popVariance > 0 ? m4 / (popVariance * popVariance) - 3 : 0;

  return {
    n,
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
    popVariance,
    sampleVariance,
    popStdDev,
    sampleStdDev,
    cv,
    moments: { m1: 0, m2, m3, m4 },
    skewness,
    kurtosisExcess,
    chebyshev2Sigma: { lower: mean - 2 * popStdDev, upper: mean + 2 * popStdDev, minPercent: 75 },
    chebyshev3Sigma: { lower: mean - 3 * popStdDev, upper: mean + 3 * popStdDev, minPercent: 88.89 },
  };
}

export interface GroupedRow {
  lower: number;
  upper: number;
  freq: number;
}

export function computeGroupedStats(rows: GroupedRow[]) {
  const valid = rows.filter((r) => Number.isFinite(r.lower) && Number.isFinite(r.upper) && r.freq > 0);
  if (valid.length === 0) throw new Error('Provide at least one class interval with positive frequency.');
  const N = valid.reduce((s, r) => s + r.freq, 0);
  const midpoints = valid.map((r) => (r.lower + r.upper) / 2);
  const mean = valid.reduce((s, r, i) => s + r.freq * midpoints[i], 0) / N;
  const variance = valid.reduce((s, r, i) => s + r.freq * Math.pow(midpoints[i] - mean, 2), 0) / N;
  const stdDev = Math.sqrt(variance);

  // Median class
  let cum = 0;
  let median = mean;
  for (let i = 0; i < valid.length; i++) {
    const prevCum = cum;
    cum += valid[i].freq;
    if (cum >= N / 2) {
      const h = valid[i].upper - valid[i].lower;
      median = valid[i].lower + ((N / 2 - prevCum) / valid[i].freq) * h;
      break;
    }
  }

  // Modal class
  let modalIdx = 0;
  for (let i = 1; i < valid.length; i++) {
    if (valid[i].freq > valid[modalIdx].freq) modalIdx = i;
  }
  const f1 = valid[modalIdx].freq;
  const f0 = modalIdx > 0 ? valid[modalIdx - 1].freq : 0;
  const f2 = modalIdx < valid.length - 1 ? valid[modalIdx + 1].freq : 0;
  const h = valid[modalIdx].upper - valid[modalIdx].lower;
  const denom = 2 * f1 - f0 - f2;
  const mode = denom !== 0 ? valid[modalIdx].lower + ((f1 - f0) / denom) * h : midpoints[modalIdx];

  return { N, mean, median, mode, variance, stdDev, midpoints };
}

export interface CorrelationRegressionResult {
  n: number;
  meanX: number;
  meanY: number;
  pearsonR: number;
  spearmanRho: number;
  rSquared: number;
  slope: number;
  intercept: number;
  equation: string;
  quadCoeffs?: { a: number; b: number; c: number; equation: string };
  interpretation: string;
}

function getRanks(arr: number[]): number[] {
  const indexed = arr.map((v, i) => ({ v, i })).sort((a, b) => a.v - b.v);
  const ranks = new Array<number>(arr.length);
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

export function computeCorrelationRegression(x: number[], y: number[]): CorrelationRegressionResult {
  const n = Math.min(x.length, y.length);
  if (n < 2) throw new Error('At least 2 (x, y) pairs are required.');
  const xs = x.slice(0, n);
  const ys = y.slice(0, n);

  const meanX = xs.reduce((a, b) => a + b, 0) / n;
  const meanY = ys.reduce((a, b) => a + b, 0) / n;

  let sxx = 0, syy = 0, sxy = 0;
  for (let i = 0; i < n; i++) {
    const dx = xs[i] - meanX;
    const dy = ys[i] - meanY;
    sxx += dx * dx;
    syy += dy * dy;
    sxy += dx * dy;
  }

  const pearsonR = sxx > 0 && syy > 0 ? sxy / Math.sqrt(sxx * syy) : 0;
  const slope = sxx > 0 ? sxy / sxx : 0;
  const intercept = meanY - slope * meanX;
  const rSquared = pearsonR * pearsonR;

  // Spearman rank correlation (Pearson on ranks)
  const rx = getRanks(xs);
  const ry = getRanks(ys);
  const mRx = rx.reduce((a, b) => a + b, 0) / n;
  const mRy = ry.reduce((a, b) => a + b, 0) / n;
  let srxx = 0, sryy = 0, srxy = 0;
  for (let i = 0; i < n; i++) {
    srxx += (rx[i] - mRx) ** 2;
    sryy += (ry[i] - mRy) ** 2;
    srxy += (rx[i] - mRx) * (ry[i] - mRy);
  }
  const spearmanRho = srxx > 0 && sryy > 0 ? srxy / Math.sqrt(srxx * sryy) : 0;

  // Quadratic least-squares fit y = a*x^2 + b*x + c when n >= 3
  let quadCoeffs: CorrelationRegressionResult['quadCoeffs'];
  if (n >= 3) {
    let sx = 0, sx2 = 0, sx3 = 0, sx4 = 0, sy = 0, sxy1 = 0, sx2y = 0;
    for (let i = 0; i < n; i++) {
      const xi = xs[i], yi = ys[i], xi2 = xi * xi;
      sx += xi; sx2 += xi2; sx3 += xi2 * xi; sx4 += xi2 * xi2;
      sy += yi; sxy1 += xi * yi; sx2y += xi2 * yi;
    }
    // Solve 3x3 normal equations [n sx sx2; sx sx2 sx3; sx2 sx3 sx4] [c b a]^T = [sy sxy1 sx2y]^T
    const M = [
      [n, sx, sx2, sy],
      [sx, sx2, sx3, sxy1],
      [sx2, sx3, sx4, sx2y],
    ];
    for (let col = 0; col < 3; col++) {
      let piv = col;
      for (let r = col + 1; r < 3; r++) if (Math.abs(M[r][col]) > Math.abs(M[piv][col])) piv = r;
      if (Math.abs(M[piv][col]) < 1e-12) { piv = -1; break; }
      [M[col], M[piv]] = [M[piv], M[col]];
      const div = M[col][col];
      for (let k = col; k <= 3; k++) M[col][k] /= div;
      for (let r = 0; r < 3; r++) {
        if (r === col) continue;
        const f = M[r][col];
        for (let k = col; k <= 3; k++) M[r][k] -= f * M[col][k];
      }
    }
    const c = M[0][3], b = M[1][3], a = M[2][3];
    if (Number.isFinite(a) && Number.isFinite(b) && Number.isFinite(c)) {
      quadCoeffs = {
        a, b, c,
        equation: `y = ${a.toFixed(4)}x² ${b >= 0 ? '+' : '−'} ${Math.abs(b).toFixed(4)}x ${c >= 0 ? '+' : '−'} ${Math.abs(c).toFixed(4)}`,
      };
    }
  }

  const strength = Math.abs(pearsonR) >= 0.8 ? 'strong' : Math.abs(pearsonR) >= 0.5 ? 'moderate' : Math.abs(pearsonR) >= 0.3 ? 'weak' : 'negligible';
  const dir = pearsonR >= 0 ? 'positive' : 'negative';

  return {
    n,
    meanX,
    meanY,
    pearsonR,
    spearmanRho,
    rSquared,
    slope,
    intercept,
    equation: `ŷ = ${intercept.toFixed(4)} ${slope >= 0 ? '+' : '−'} ${Math.abs(slope).toFixed(4)}x`,
    quadCoeffs,
    interpretation: `${strength.charAt(0).toUpperCase() + strength.slice(1)} ${dir} linear correlation (r = ${pearsonR.toFixed(4)}); ${(rSquared * 100).toFixed(1)}% of variance in Y is explained by X.`,
  };
}

// Special functions for exact distributions & p-values
export function erf(x: number): number {
  const sign = x >= 0 ? 1 : -1;
  const ax = Math.abs(x);
  const t = 1 / (1 + 0.3275911 * ax);
  const y = 1 - (((((1.061405429 * t - 1.453152027) * t + 1.421413741) * t - 0.284496736) * t + 0.254829592) * t) * Math.exp(-ax * ax);
  return sign * y;
}

export function normalPdf(x: number, mean = 0, sd = 1): number {
  const z = (x - mean) / sd;
  return Math.exp(-0.5 * z * z) / (sd * Math.sqrt(2 * Math.PI));
}

export function normalCdf(x: number, mean = 0, sd = 1): number {
  return 0.5 * (1 + erf((x - mean) / (sd * Math.SQRT2)));
}

export function logGamma(z: number): number {
  const g = 7;
  const p = [
    0.99999999999980993, 676.5203681218851, -1259.1392167224028,
    771.32342877765313, -176.61502916214059, 12.507343278686905,
    -0.13857109526572012, 9.9843695780195716e-6, 1.5056327351493116e-7,
  ];
  if (z < 0.5) return Math.log(Math.PI / Math.sin(Math.PI * z)) - logGamma(1 - z);
  z -= 1;
  let x = p[0];
  for (let i = 1; i < g + 2; i++) x += p[i] / (z + i);
  const t = z + g + 0.5;
  return 0.5 * Math.log(2 * Math.PI) + (z + 0.5) * Math.log(t) - t + Math.log(x);
}

export function gammaFn(z: number): number {
  return Math.exp(logGamma(z));
}

export function binomialPmf(k: number, n: number, p: number): number {
  if (k < 0 || k > n || !Number.isInteger(k)) return 0;
  const logComb = logGamma(n + 1) - logGamma(k + 1) - logGamma(n - k + 1);
  if (p === 0) return k === 0 ? 1 : 0;
  if (p === 1) return k === n ? 1 : 0;
  return Math.exp(logComb + k * Math.log(p) + (n - k) * Math.log(1 - p));
}

export function binomialCdf(k: number, n: number, p: number): number {
  let sum = 0;
  for (let i = 0; i <= Math.floor(k); i++) sum += binomialPmf(i, n, p);
  return Math.min(1, sum);
}

export function poissonPmf(k: number, lambda: number): number {
  if (k < 0 || !Number.isInteger(k) || lambda <= 0) return 0;
  return Math.exp(k * Math.log(lambda) - lambda - logGamma(k + 1));
}

export function poissonCdf(k: number, lambda: number): number {
  let sum = 0;
  for (let i = 0; i <= Math.floor(k); i++) sum += poissonPmf(i, lambda);
  return Math.min(1, sum);
}

export function exponentialPdf(x: number, lambda: number): number {
  if (x < 0 || lambda <= 0) return 0;
  return lambda * Math.exp(-lambda * x);
}

export function exponentialCdf(x: number, lambda: number): number {
  if (x < 0 || lambda <= 0) return 0;
  return 1 - Math.exp(-lambda * x);
}

export function gammaPdf(x: number, alpha: number, beta: number): number {
  if (x <= 0 || alpha <= 0 || beta <= 0) return 0;
  return Math.exp(alpha * Math.log(beta) + (alpha - 1) * Math.log(x) - beta * x - logGamma(alpha));
}

// Regularized incomplete gamma (lower) via series / continued fraction for chi-square p-values
function lowerRegGamma(a: number, x: number): number {
  if (x <= 0) return 0;
  if (x < a + 1) {
    let ap = a, sum = 1 / a, del = sum;
    for (let n = 1; n <= 200; n++) {
      ap += 1;
      del *= x / ap;
      sum += del;
      if (Math.abs(del) < Math.abs(sum) * 1e-12) break;
    }
    return sum * Math.exp(-x + a * Math.log(x) - logGamma(a));
  }
  let b = x + 1 - a, c = 1 / 1e-30, d = 1 / b, h = d;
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
  return 1 - Math.exp(-x + a * Math.log(x) - logGamma(a)) * h;
}

export function chiSquarePValue(chi2: number, df: number): number {
  if (chi2 <= 0 || df <= 0) return 1;
  return Math.max(0, Math.min(1, 1 - lowerRegGamma(df / 2, chi2 / 2)));
}

// Regularized incomplete beta for exact t-test and F-test (ANOVA) p-values
function betacf(a: number, b: number, x: number): number {
  const MAXIT = 200;
  const EPS = 3e-12;
  const FPMIN = 1e-30;
  let qab = a + b, qap = a + 1, qam = a - 1;
  let c = 1, d = 1 - (qab * x) / qap;
  if (Math.abs(d) < FPMIN) d = FPMIN;
  d = 1 / d;
  let h = d;
  for (let m = 1; m <= MAXIT; m++) {
    const m2 = 2 * m;
    let aa = (m * (b - m) * x) / ((qam + m2) * (a + m2));
    d = 1 + aa * d; if (Math.abs(d) < FPMIN) d = FPMIN;
    c = 1 + aa / c; if (Math.abs(c) < FPMIN) c = FPMIN;
    d = 1 / d; h *= d * c;
    aa = (-(a + m) * (qab + m) * x) / ((a + m2) * (qap + m2));
    d = 1 + aa * d; if (Math.abs(d) < FPMIN) d = FPMIN;
    c = 1 + aa / c; if (Math.abs(c) < FPMIN) c = FPMIN;
    d = 1 / d;
    const del = d * c;
    h *= del;
    if (Math.abs(del - 1) < EPS) break;
  }
  return h;
}

function regIncompleteBeta(x: number, a: number, b: number): number {
  if (x <= 0) return 0;
  if (x >= 1) return 1;
  const bt = Math.exp(logGamma(a + b) - logGamma(a) - logGamma(b) + a * Math.log(x) + b * Math.log(1 - x));
  if (x < (a + 1) / (a + b + 2)) return (bt * betacf(a, b, x)) / a;
  return 1 - (bt * betacf(b, a, 1 - x)) / b;
}

export function tTwoTailedPValue(tStat: number, df: number): number {
  const x = df / (df + tStat * tStat);
  return Math.max(0, Math.min(1, regIncompleteBeta(x, df / 2, 0.5)));
}

export function fUpperPValue(fStat: number, df1: number, df2: number): number {
  if (fStat <= 0) return 1;
  const x = df2 / (df2 + df1 * fStat);
  return Math.max(0, Math.min(1, regIncompleteBeta(x, df2 / 2, df1 / 2)));
}

export interface HypothesisTestResult {
  testName: string;
  assumptions: string[];
  h0: string;
  h1: string;
  statisticLabel: string;
  statisticValue: number;
  df?: string;
  alpha: number;
  pValue: number;
  confidenceInterval?: [number, number];
  rejectH0: boolean;
  decision: string;
  conclusion: string;
  formulaLatex: string;
}

export function runOneSampleZTest(
  sampleMean: number,
  popMean: number,
  popStdDev: number,
  n: number,
  alpha = 0.05,
  tail: 'two' | 'right' | 'left' = 'two'
): HypothesisTestResult {
  const se = popStdDev / Math.sqrt(n);
  const z = (sampleMean - popMean) / se;
  const pValue =
    tail === 'two' ? 2 * (1 - normalCdf(Math.abs(z))) : tail === 'right' ? 1 - normalCdf(z) : normalCdf(z);
  const zCrit = alpha <= 0.01 ? 2.5758 : alpha <= 0.05 ? 1.96 : 1.6449;
  const ci: [number, number] = [sampleMean - zCrit * se, sampleMean + zCrit * se];
  const rejectH0 = pValue < alpha;

  return {
    testName: 'One-Sample Z-Test',
    assumptions: [
      'Random independent sample from the population.',
      'Known population standard deviation σ.',
      'Either population is normal or n ≥ 30 (Central Limit Theorem).',
    ],
    h0: `μ = ${popMean}`,
    h1: tail === 'two' ? `μ ≠ ${popMean}` : tail === 'right' ? `μ > ${popMean}` : `μ < ${popMean}`,
    statisticLabel: 'Z',
    statisticValue: z,
    alpha,
    pValue,
    confidenceInterval: ci,
    rejectH0,
    decision: rejectH0 ? `Reject H₀ (p = ${pValue.toFixed(5)} < α = ${alpha})` : `Fail to reject H₀ (p = ${pValue.toFixed(5)} ≥ α = ${alpha})`,
    conclusion: rejectH0
      ? `There is statistically significant evidence at α = ${alpha} to reject μ = ${popMean}.`
      : `There is insufficient evidence at α = ${alpha} to conclude that the population mean differs from ${popMean}.`,
    formulaLatex: `Z = \\frac{\\bar{x} - \\mu_0}{\\sigma / \\sqrt{n}} = \\frac{${sampleMean} - ${popMean}}{${popStdDev} / \\sqrt{${n}}} = ${z.toFixed(4)}`,
  };
}

export function runOneSampleTTest(
  data: number[],
  popMean: number,
  alpha = 0.05,
  tail: 'two' | 'right' | 'left' = 'two'
): HypothesisTestResult {
  const stats = computeDescriptiveStats(data);
  if (stats.n < 2) throw new Error('One-sample t-test requires at least 2 observations.');
  const df = stats.n - 1;
  const se = stats.sampleStdDev / Math.sqrt(stats.n);
  const t = se > 0 ? (stats.mean - popMean) / se : 0;
  const twoP = tTwoTailedPValue(t, df);
  const pValue = tail === 'two' ? twoP : tail === 'right' ? (t >= 0 ? twoP / 2 : 1 - twoP / 2) : (t <= 0 ? twoP / 2 : 1 - twoP / 2);
  const rejectH0 = pValue < alpha;

  return {
    testName: 'One-Sample t-Test',
    assumptions: [
      'Observations are independent and randomly sampled.',
      'Population standard deviation σ is unknown (estimated by s).',
      'Data is approximately normally distributed (or n ≥ 30).',
    ],
    h0: `μ = ${popMean}`,
    h1: tail === 'two' ? `μ ≠ ${popMean}` : tail === 'right' ? `μ > ${popMean}` : `μ < ${popMean}`,
    statisticLabel: 't',
    statisticValue: t,
    df: String(df),
    alpha,
    pValue,
    rejectH0,
    decision: rejectH0 ? `Reject H₀ (p = ${pValue.toFixed(5)} < α = ${alpha})` : `Fail to reject H₀ (p = ${pValue.toFixed(5)} ≥ α = ${alpha})`,
    conclusion: rejectH0
      ? `At significance level α = ${alpha}, sample mean ${stats.mean.toFixed(4)} provides significant evidence against μ = ${popMean}.`
      : `At significance level α = ${alpha}, sample mean ${stats.mean.toFixed(4)} does not provide enough evidence to reject μ = ${popMean}.`,
    formulaLatex: `t = \\frac{\\bar{x} - \\mu_0}{s / \\sqrt{n}} = \\frac{${stats.mean.toFixed(4)} - ${popMean}}{${stats.sampleStdDev.toFixed(4)} / \\sqrt{${stats.n}}} = ${t.toFixed(4)}`,
  };
}

export function runTwoSampleTTest(sampleA: number[], sampleB: number[], alpha = 0.05): HypothesisTestResult {
  const sA = computeDescriptiveStats(sampleA);
  const sB = computeDescriptiveStats(sampleB);
  if (sA.n < 2 || sB.n < 2) throw new Error('Both samples must have at least 2 observations.');
  const vA = sA.sampleVariance / sA.n;
  const vB = sB.sampleVariance / sB.n;
  const se = Math.sqrt(vA + vB);
  const t = se > 0 ? (sA.mean - sB.mean) / se : 0;
  const dfNum = (vA + vB) ** 2;
  const dfDen = (vA * vA) / (sA.n - 1) + (vB * vB) / (sB.n - 1);
  const df = dfDen > 0 ? dfNum / dfDen : sA.n + sB.n - 2;
  const pValue = tTwoTailedPValue(t, df);
  const rejectH0 = pValue < alpha;

  return {
    testName: "Two-Sample Welch's t-Test",
    assumptions: [
      'Two independent random samples.',
      'Does not assume equal population variances (Welch-Satterthwaite df).',
      'Approximate normality within each group.',
    ],
    h0: 'μ₁ = μ₂',
    h1: 'μ₁ ≠ μ₂',
    statisticLabel: 't',
    statisticValue: t,
    df: df.toFixed(2),
    alpha,
    pValue,
    rejectH0,
    decision: rejectH0 ? `Reject H₀ (p = ${pValue.toFixed(5)} < α = ${alpha})` : `Fail to reject H₀ (p = ${pValue.toFixed(5)} ≥ α = ${alpha})`,
    conclusion: rejectH0
      ? `Significant difference detected between Sample 1 (mean ${sA.mean.toFixed(3)}) and Sample 2 (mean ${sB.mean.toFixed(3)}).`
      : `No statistically significant difference between Sample 1 (mean ${sA.mean.toFixed(3)}) and Sample 2 (mean ${sB.mean.toFixed(3)}).`,
    formulaLatex: `t = \\frac{\\bar{x}_1 - \\bar{x}_2}{\\sqrt{\\frac{s_1^2}{n_1} + \\frac{s_2^2}{n_2}}} = ${t.toFixed(4)}`,
  };
}

export function runChiSquareGOF(observed: number[], expected: number[], alpha = 0.05): HypothesisTestResult {
  const k = Math.min(observed.length, expected.length);
  if (k < 2) throw new Error('Chi-square test requires at least 2 categories.');
  let chi2 = 0;
  for (let i = 0; i < k; i++) {
    if (expected[i] <= 0) throw new Error('Expected frequencies must be strictly positive.');
    chi2 += ((observed[i] - expected[i]) ** 2) / expected[i];
  }
  const df = k - 1;
  const pValue = chiSquarePValue(chi2, df);
  const rejectH0 = pValue < alpha;

  return {
    testName: 'Chi-Square Goodness-of-Fit Test',
    assumptions: [
      'Categorical count observations are independent.',
      'Expected frequency in each cell is generally ≥ 5.',
    ],
    h0: 'Observed counts follow the expected distribution.',
    h1: 'Observed counts deviate significantly from the expected distribution.',
    statisticLabel: 'χ²',
    statisticValue: chi2,
    df: String(df),
    alpha,
    pValue,
    rejectH0,
    decision: rejectH0 ? `Reject H₀ (p = ${pValue.toFixed(5)} < α = ${alpha})` : `Fail to reject H₀ (p = ${pValue.toFixed(5)} ≥ α = ${alpha})`,
    conclusion: rejectH0
      ? `Observed frequencies differ significantly from the expected distribution at α = ${alpha}.`
      : `Observed frequencies are consistent with the expected distribution at α = ${alpha}.`,
    formulaLatex: `\\chi^2 = \\sum_{i=1}^{${k}} \\frac{(O_i - E_i)^2}{E_i} = ${chi2.toFixed(4)}`,
  };
}

export function runOneWayAnova(groups: number[][], alpha = 0.05): HypothesisTestResult {
  const validGroups = groups.filter((g) => g.length > 0);
  const k = validGroups.length;
  const N = validGroups.reduce((s, g) => s + g.length, 0);
  if (k < 2 || N <= k) throw new Error('ANOVA requires at least 2 groups and more total observations than groups.');

  const allValues = validGroups.flat();
  const grandMean = allValues.reduce((a, b) => a + b, 0) / N;

  let ssb = 0;
  let ssw = 0;
  for (const g of validGroups) {
    const gm = g.reduce((a, b) => a + b, 0) / g.length;
    ssb += g.length * (gm - grandMean) ** 2;
    for (const v of g) ssw += (v - gm) ** 2;
  }

  const df1 = k - 1;
  const df2 = N - k;
  const msb = ssb / df1;
  const msw = ssw / df2;
  const fStat = msw > 0 ? msb / msw : 0;
  const pValue = fUpperPValue(fStat, df1, df2);
  const rejectH0 = pValue < alpha;

  return {
    testName: 'One-Way ANOVA (F-Test)',
    assumptions: [
      'Independent random samples across groups.',
      'Observations within each group are approximately normal.',
      'Homogeneity of variances across groups.',
    ],
    h0: 'μ₁ = μ₂ = … = μ_k (all group means are equal)',
    h1: 'At least one group mean differs significantly',
    statisticLabel: 'F',
    statisticValue: fStat,
    df: `(${df1}, ${df2})`,
    alpha,
    pValue,
    rejectH0,
    decision: rejectH0 ? `Reject H₀ (p = ${pValue.toFixed(5)} < α = ${alpha})` : `Fail to reject H₀ (p = ${pValue.toFixed(5)} ≥ α = ${alpha})`,
    conclusion: rejectH0
      ? `Significant difference exists among the ${k} group means (MSB = ${msb.toFixed(3)}, MSW = ${msw.toFixed(3)}).`
      : `No statistically significant difference among the ${k} group means (MSB = ${msb.toFixed(3)}, MSW = ${msw.toFixed(3)}).`,
    formulaLatex: `F = \\frac{MSB}{MSW} = \\frac{${msb.toFixed(3)}}{${msw.toFixed(3)}} = ${fStat.toFixed(4)}`,
  };
}

export function parseCsvNumbers(csvText: string): { headers: string[]; columns: number[][] } {
  const lines = csvText
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);
  if (lines.length === 0) return { headers: [], columns: [] };
  const firstParts = lines[0].split(/[,\t;]+/).map((p) => p.trim());
  const hasHeader = firstParts.some((p) => Number.isNaN(Number(p)));
  const headers = hasHeader ? firstParts : firstParts.map((_, i) => `Col ${i + 1}`);
  const dataLines = hasHeader ? lines.slice(1) : lines;
  const columns: number[][] = headers.map(() => []);

  for (const line of dataLines) {
    const parts = line.split(/[,\t;]+/).map((p) => Number(p.trim()));
    parts.forEach((num, idx) => {
      if (idx < columns.length && Number.isFinite(num)) {
        columns[idx].push(num);
      }
    });
  }
  return { headers, columns };
}
