import { describe, expect, it } from 'vitest';
import {
  binomialCDF,
  binomialPMF,
  chiSquareGoodnessOfFit,
  computeCorrelationAndRegression,
  computeDescriptiveStats,
  computeGroupedStats,
  exponentialCDF,
  normalCDF,
  normalPDF,
  oneSampleTTest,
  oneSampleZTest,
  parseNumericCSV,
  poissonPMF,
  twoSampleWelchTTest,
} from './statsEngine';

describe('CALCIFY AI Deterministic Statistics & Probability Engine', () => {
  it('computes ungrouped descriptive statistics accurately', () => {
    const stats = computeDescriptiveStats([2, 4, 4, 4, 5, 5, 7, 9]);
    expect(stats.count).toBe(8);
    expect(stats.mean).toBeCloseTo(5, 6);
    expect(stats.median).toBeCloseTo(4.5, 6);
    expect(stats.modes).toEqual([4]);
    expect(stats.popVariance).toBeCloseTo(4, 6);
    expect(stats.popStdDev).toBeCloseTo(2, 6);
    expect(stats.range).toBe(7);
  });

  it('computes grouped frequency table statistics', () => {
    const grouped = computeGroupedStats([
      { midpoint: 5, frequency: 5 },
      { midpoint: 15, frequency: 15 },
      { midpoint: 25, frequency: 10 },
    ]);
    expect(grouped.totalFrequency).toBe(30);
    expect(grouped.mean).toBeCloseTo(500 / 30, 4);
  });

  it('computes Pearson/Spearman correlation and linear/quadratic regression', () => {
    const x = [1, 2, 3, 4, 5];
    const y = [3, 5, 7, 9, 11]; // Exact line y = 2x + 1
    const reg = computeCorrelationAndRegression(x, y);
    expect(reg.pearsonR).toBeCloseTo(1, 6);
    expect(reg.spearmanRho).toBeCloseTo(1, 6);
    expect(reg.rSquared).toBeCloseTo(1, 6);
    expect(reg.slope).toBeCloseTo(2, 6);
    expect(reg.intercept).toBeCloseTo(1, 6);
  });

  it('computes Normal, Binomial, Poisson, and Exponential distributions accurately', () => {
    expect(normalPDF(0, 0, 1)).toBeCloseTo(0.398942, 5);
    expect(normalCDF(0, 0, 1)).toBeCloseTo(0.5, 6);
    expect(normalCDF(1.96, 0, 1)).toBeCloseTo(0.975, 3);

    expect(binomialPMF(2, 5, 0.5)).toBeCloseTo(0.3125, 6);
    expect(binomialCDF(2, 5, 0.5)).toBeCloseTo(0.5, 6);

    expect(poissonPMF(0, 3)).toBeCloseTo(Math.exp(-3), 6);

    expect(exponentialCDF(1, 2)).toBeCloseTo(1 - Math.exp(-2), 6);
  });

  it('runs Z-test, 1-sample t-test, 2-sample Welch t-test, and Chi-square goodness-of-fit', () => {
    const zRes = oneSampleZTest(48.2, 50, 4, 25, 0.05, 'two-tailed');
    expect(zRes.statistic).toBeCloseTo(-2.25, 4);
    expect(zRes.pValue).toBeCloseTo(0.02445, 3);
    expect(zRes.rejectNull).toBe(true);

    const tRes = oneSampleTTest([10.2, 10.5, 9.8, 10.1, 10.4], 10.0, 0.05, 'two-tailed');
    expect(tRes.df).toBe(4);
    expect(tRes.rejectNull).toBe(false);

    const welch = twoSampleWelchTTest([20, 21, 22, 19, 23], [10, 11, 12, 9, 13], 0.05, 'two-tailed');
    expect(welch.rejectNull).toBe(true);
    expect(welch.pValue).toBeLessThan(0.001);

    const chi = chiSquareGoodnessOfFit([18, 22, 19, 21, 20, 20], [20, 20, 20, 20, 20, 20], 0.05);
    expect(chi.statistic).toBeCloseTo(0.5, 6);
    expect(chi.rejectNull).toBe(false);
  });

  it('parses numeric CSV columns cleanly', () => {
    const parsed = parseNumericCSV('x,y\n1,10\n2,20\n3,30');
    expect(parsed.headers).toEqual(['x', 'y']);
    expect(parsed.columns.x).toEqual([1, 2, 3]);
    expect(parsed.columns.y).toEqual([10, 20, 30]);
  });
});
