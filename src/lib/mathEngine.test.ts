import { describe, expect, it } from 'vitest';
import {
  computeCombinatorics,
  computeGcdLcm,
  convertUnits,
  definiteIntegral,
  estimateLimit,
  evaluateExpression,
  findPolynomialRoots,
  matrixAdd,
  matrixDeterminant,
  matrixEigenvalues,
  matrixInverse,
  matrixMultiply,
  matrixRank,
  matrixSubtract,
  matrixTranspose,
  solveLinearSystem,
  solveOdeRK4,
  solveQuadratic,
  symbolicDerivative,
} from './mathEngine';

describe('CALCIFY AI Deterministic Math Engine', () => {
  it('evaluates arithmetic, operator precedence, factorials, and DEG/RAD trigonometry', () => {
    const r1 = evaluateExpression('2 + 3 * 4^2', 'DEG', 8);
    expect(r1.ok).toBe(true);
    expect(Number(r1.formatted)).toBeCloseTo(50, 8);

    const degSin = evaluateExpression('sin(30) + cos(60)', 'DEG', 8);
    expect(degSin.ok).toBe(true);
    expect(Number(degSin.formatted)).toBeCloseTo(1, 6);

    const radSin = evaluateExpression('sin(pi / 2)', 'RAD', 8);
    expect(radSin.ok).toBe(true);
    expect(Number(radSin.formatted)).toBeCloseTo(1, 8);

    const fact = evaluateExpression('5! / (2! * 3!)', 'RAD', 8);
    expect(fact.ok).toBe(true);
    expect(Number(fact.formatted)).toBeCloseTo(10, 8);
  });

  it('supports complex numbers and exact fractions without eval()', () => {
    const cpx = evaluateExpression('(3 + 4i) * (2 - i)', 'RAD', 8);
    expect(cpx.ok).toBe(true);
    expect(cpx.formatted.replace(/\s+/g, '')).toContain('10+5i');

    const frac = evaluateExpression('1/3 + 1/6', 'RAD', 8);
    expect(frac.ok).toBe(true);
    expect(frac.fraction).toBe('1/2');
  });

  it('computes matrix algebra: add, subtract, multiply, transpose, determinant, inverse, rank, eigenvalues', () => {
    const A = [
      [4, 1],
      [2, 3],
    ];
    const B = [
      [1, 2],
      [0, 1],
    ];

    expect(matrixAdd(A, B).matrix).toEqual([
      [5, 3],
      [2, 4],
    ]);
    expect(matrixSubtract(A, B).matrix).toEqual([
      [3, -1],
      [2, 2],
    ]);
    expect(matrixMultiply(A, B).matrix).toEqual([
      [4, 9],
      [2, 7],
    ]);
    expect(matrixTranspose(A).matrix).toEqual([
      [4, 2],
      [1, 3],
    ]);

    const det = matrixDeterminant(A);
    expect(det.ok).toBe(true);
    expect(det.scalar).toBeCloseTo(10, 8);

    const inv = matrixInverse(A);
    expect(inv.ok).toBe(true);
    expect(inv.matrix?.[0][0]).toBeCloseTo(0.3, 6);
    expect(inv.matrix?.[0][1]).toBeCloseTo(-0.1, 6);

    const eig = matrixEigenvalues(A);
    expect(eig.ok).toBe(true);
    const eigText = (eig.eigenvalues || []).join(' ');
    expect(eigText).toContain('5');
    expect(eigText).toContain('2');

    expect(
      matrixRank([
        [1, 2, 3],
        [2, 4, 6],
        [1, 1, 1],
      ])
    ).toBe(2);
  });

  it('solves quadratic, linear systems, and higher-degree polynomials', () => {
    const qReal = solveQuadratic(1, -5, 6);
    expect(qReal.discriminant).toBe(1);
    expect(qReal.roots).toEqual(['3', '2']);

    const qComplex = solveQuadratic(1, 2, 5);
    expect(qComplex.discriminant).toBe(-16);
    expect(qComplex.nature.toLowerCase()).toContain('complex');

    const lin = solveLinearSystem(
      [
        [2, 1],
        [1, -1],
      ],
      [5, 1]
    );
    expect(lin.ok).toBe(true);
    expect(lin.solution?.[0]).toBeCloseTo(2, 6);
    expect(lin.solution?.[1]).toBeCloseTo(1, 6);

    const poly = findPolynomialRoots([1, -6, 11, -6]); // (x-1)(x-2)(x-3)
    expect(poly.roots.length).toBe(3);
  });

  it('computes symbolic derivatives, Simpson definite integrals, two-sided limits, and RK4 ODEs', () => {
    const deriv = symbolicDerivative('x^3 + 2*x^2', 'x', 2);
    expect(deriv.ok).toBe(true);
    expect(deriv.valueAtPoint).toBeCloseTo(20, 6);

    const integral = definiteIntegral('3*x^2 + 2*x', 0, 2, 200);
    expect(integral.ok).toBe(true);
    expect(integral.value).toBeCloseTo(12, 5);

    const lim = estimateLimit('sin(5*x) / (2*x)', 0);
    expect(lim.exists).toBe(true);
    expect(lim.limitValue).toBeCloseTo(2.5, 4);

    // dy/dx = y, y(0) = 1 => y(1) = e ≈ 2.71828
    const ode = solveOdeRK4('y', 0, 1, 1, 40);
    expect(ode.ok).toBe(true);
    expect(ode.points[ode.points.length - 1].y).toBeCloseTo(Math.E, 4);
  });

  it('computes combinatorics, GCD/LCM, and unit conversions', () => {
    const comb = computeCombinatorics(10, 3);
    expect(comb.ok).toBe(true);
    expect(comb.nPr).toBe(720);
    expect(comb.nCr).toBe(120);

    const gcdLcm = computeGcdLcm(48, 18);
    expect(gcdLcm.gcd).toBe(6);
    expect(gcdLcm.lcm).toBe(144);

    expect(convertUnits('length', 'km', 'm', 2.5)).toBeCloseTo(2500, 6);
    expect(convertUnits('temperature', 'C', 'F', 100)).toBeCloseTo(212, 6);
  });
});
