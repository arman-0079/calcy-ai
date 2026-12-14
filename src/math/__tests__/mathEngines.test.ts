import { describe, expect, it } from 'vitest';
import { decimalToFraction, evaluateScientific } from '../scientific.ts';
import {
  computeDefiniteIntegral,
  computeDerivative,
  computeLaplaceTransform,
  computeNumericalLimit,
  convertUnit,
  findPolynomialRoots,
  gcd,
  lcm,
  nCr,
  nPr,
  solveQuadratic,
} from '../symbolic.ts';
import {
  addMatrices,
  determinantMatrix,
  eigenMatrix,
  inverseMatrix,
  multiplyMatrices,
  rrefMatrix,
  solveLinearSystem,
  traceMatrix,
} from '../matrix.ts';
import {
  binomialPmf,
  computeCorrelationRegression,
  computeDescriptiveStats,
  normalCdf,
  poissonPmf,
  runChiSquareGOF,
  runOneSampleTTest,
  runOneSampleZTest,
  runOneWayAnova,
} from '../statistics.ts';

describe('Scientific Calculator Engine', () => {
  it('evaluates arithmetic with operator precedence and DEG/RAD trig', () => {
    const degRes = evaluateScientific('sin(30) + 2^3', 'DEG', 10);
    expect(degRes.ok).toBe(true);
    expect(degRes.numericValue).toBeCloseTo(8.5, 6);

    const radRes = evaluateScientific('cos(pi)', 'RAD', 10);
    expect(radRes.ok).toBe(true);
    expect(radRes.numericValue).toBeCloseTo(-1, 6);
  });

  it('supports complex numbers, factorials, and exact fractions', () => {
    const complexRes = evaluateScientific('(3 + 4i) * (1 - 2i)', 'RAD', 10);
    expect(complexRes.ok).toBe(true);
    expect(complexRes.isComplex).toBe(true);
    expect(complexRes.formatted.replace(/\s+/g, '')).toBe('11-2i');

    const factRes = evaluateScientific('6!', 'DEG', 10);
    expect(factRes.formatted).toBe('720');
    expect(decimalToFraction(0.375)).toBe('3/8');
  });

  it('safely rejects invalid expressions without eval()', () => {
    const bad = evaluateScientific('2 + * 3', 'DEG', 10);
    expect(bad.ok).toBe(false);
    expect(bad.error).toBeTruthy();
  });
});

describe('Symbolic & Calculus Engine', () => {
  it('solves quadratic equations with real and complex roots', () => {
    const realQ = solveQuadratic(1, -5, 6);
    expect(realQ.discriminant).toBe(1);
    expect(realQ.nature.toLowerCase()).toContain('real');
    expect(realQ.roots).toEqual(['3', '2']);

    const complexQ = solveQuadratic(1, 2, 5);
    expect(complexQ.discriminant).toBe(-16);
    expect(complexQ.nature.toLowerCase()).toContain('complex');
  });

  it('finds cubic polynomial roots via Durand-Kerner', () => {
    // (x - 1)(x - 2)(x - 3) = x^3 - 6x^2 + 11x - 6
    const res = findPolynomialRoots([1, -6, 11, -6]);
    expect(res.error).toBeUndefined();
    expect(res.roots.length).toBe(3);
  });

  it('computes symbolic derivatives, definite integrals, limits, and Laplace transforms', () => {
    const deriv = computeDerivative('x^3 + 2*x', 'x', 2);
    expect(deriv.error).toBeUndefined();
    expect(deriv.evaluatedAtX).toBeCloseTo(14, 5);

    const integral = computeDefiniteIntegral('3*x^2', 0, 2, 'x');
    expect(integral.error).toBeUndefined();
    expect(integral.value).toBeCloseTo(8, 5);

    const lim = computeNumericalLimit('sin(x)/x', 0, 'x');
    expect(lim.exists).toBe(true);
    expect(Number(lim.limitValue)).toBeCloseTo(1, 5);

    const lap = computeLaplaceTransform('e^(3t)');
    expect(lap.transformLatex).toContain('s - 3');
  });

  it('computes number theory helpers and unit conversions', () => {
    expect(gcd(48, 18)).toBe(6);
    expect(lcm(12, 18)).toBe(36);
    expect(nPr(5, 2)).toBe(20);
    expect(nCr(5, 2)).toBe(10);
    expect(convertUnit('temperature', 'C', 'F', 100)).toBeCloseTo(212, 5);
  });
});

describe('Matrix Algebra Engine', () => {
  it('performs matrix addition, multiplication, trace, determinant, inverse, and RREF', () => {
    const A = [
      [4, 7],
      [2, 6],
    ];
    const B = [
      [1, 0],
      [0, 1],
    ];
    expect(addMatrices(A, B, 1).matrix).toEqual([
      [5, 7],
      [2, 7],
    ]);
    expect(multiplyMatrices(A, B).matrix).toEqual(A);
    expect(traceMatrix(A).scalar).toBe(10);
    expect(determinantMatrix(A).scalar).toBeCloseTo(10, 6);

    const inv = inverseMatrix(A);
    expect(inv.error).toBeUndefined();
    expect(inv.matrix?.[0][0]).toBeCloseTo(0.6, 6);
    expect(inv.matrix?.[0][1]).toBeCloseTo(-0.7, 6);

    const rref = rrefMatrix(A);
    expect(rref.rank).toBe(2);
  });

  it('solves linear systems and computes eigenvalues', () => {
    const A = [
      [2, 1],
      [1, 3],
    ];
    const sys = solveLinearSystem(A, [5, 5]);
    expect(sys.error).toBeUndefined();
    expect(sys.vector?.[0]).toBeCloseTo(2, 5);
    expect(sys.vector?.[1]).toBeCloseTo(1, 5);

    const eig = eigenMatrix([
      [4, 1],
      [2, 3],
    ]);
    expect(eig.error).toBeUndefined();
    expect(eig.eigenvalues?.length).toBe(2);
  });
});

describe('Statistics & Probability Engine', () => {
  it('computes descriptive statistics and Karl Pearson / Spearman correlation', () => {
    const desc = computeDescriptiveStats([2, 4, 4, 4, 5, 5, 7, 9]);
    expect(desc.mean).toBeCloseTo(5, 6);
    expect(desc.median).toBeCloseTo(4.5, 6);
    expect(desc.popStdDev).toBeCloseTo(2, 6);

    const reg = computeCorrelationRegression([1, 2, 3, 4, 5], [3, 5, 7, 9, 11]);
    expect(reg.pearsonR).toBeCloseTo(1, 6);
    expect(reg.slope).toBeCloseTo(2, 6);
    expect(reg.intercept).toBeCloseTo(1, 6);
  });

  it('evaluates probability distributions accurately', () => {
    expect(binomialPmf(2, 4, 0.5)).toBeCloseTo(0.375, 6);
    expect(poissonPmf(0, 2)).toBeCloseTo(Math.exp(-2), 6);
    expect(normalCdf(0, 0, 1)).toBeCloseTo(0.5, 5);
    expect(normalCdf(1.96, 0, 1)).toBeCloseTo(0.975, 3);
  });

  it('runs Z-test, t-test, Chi-Square GOF, and One-Way ANOVA', () => {
    const z = runOneSampleZTest(105, 100, 15, 36, 0.05);
    expect(z.statisticValue).toBeCloseTo(2, 5);
    expect(z.pValue).toBeLessThan(0.05);

    const t = runOneSampleTTest([12, 14, 13, 15, 16, 14], 10, 0.05);
    expect(t.pValue).toBeLessThan(0.01);

    const chi = runChiSquareGOF([25, 25, 25, 25], [25, 25, 25, 25], 0.05);
    expect(chi.statisticValue).toBeCloseTo(0, 6);
    expect(chi.rejectH0).toBe(false);

    const anova = runOneWayAnova(
      [
        [10, 11, 12],
        [20, 21, 22],
        [30, 31, 32],
      ],
      0.05
    );
    expect(anova.rejectH0).toBe(true);
    expect(anova.pValue).toBeLessThan(0.001);
  });
});
