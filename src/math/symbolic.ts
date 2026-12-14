import { create, all } from 'mathjs';

const math = create(all, { number: 'number', precision: 14 });

export interface StepItem {
  title: string;
  detail: string;
  latex?: string;
}

export interface QuadraticResult {
  a: number;
  b: number;
  c: number;
  discriminant: number;
  nature: string;
  roots: string[];
  vertex: { x: number; y: number };
  steps: StepItem[];
}

export function solveQuadratic(a: number, b: number, c: number): QuadraticResult {
  if (Math.abs(a) < 1e-14) {
    if (Math.abs(b) < 1e-14) {
      return {
        a, b, c, discriminant: 0,
        nature: Math.abs(c) < 1e-14 ? 'Identity (infinite solutions)' : 'No solution (contradiction)',
        roots: [],
        vertex: { x: 0, y: c },
        steps: [{ title: 'Degenerate Equation', detail: 'Coefficient a = 0 and b = 0, not a quadratic equation.' }],
      };
    }
    const root = -c / b;
    return {
      a, b, c, discriminant: 0,
      nature: 'Linear equation (a = 0)',
      roots: [formatNum(root)],
      vertex: { x: root, y: 0 },
      steps: [
        { title: 'Linear Reduction', detail: `Since a = 0, solve ${b}x + (${c}) = 0`, latex: `x = -\\frac{${c}}{${b}} = ${formatNum(root)}` },
      ],
    };
  }

  const d = b * b - 4 * a * c;
  const vx = -b / (2 * a);
  const vy = a * vx * vx + b * vx + c;
  const steps: StepItem[] = [
    {
      title: 'Identify Coefficients',
      detail: `Standard form ax² + bx + c = 0 with a = ${a}, b = ${b}, c = ${c}.`,
      latex: `${a}x^2 + (${b})x + (${c}) = 0`,
    },
    {
      title: 'Compute Discriminant Δ = b² − 4ac',
      detail: `Δ = (${b})² − 4(${a})(${c}) = ${formatNum(d)}.`,
      latex: `\\Delta = (${b})^2 - 4(${a})(${c}) = ${formatNum(d)}`,
    },
  ];

  let nature = '';
  let roots: string[] = [];

  if (d > 1e-12) {
    const sqrtD = Math.sqrt(d);
    const r1 = (-b + sqrtD) / (2 * a);
    const r2 = (-b - sqrtD) / (2 * a);
    nature = 'Two distinct real roots';
    roots = [formatNum(r1), formatNum(r2)];
    steps.push({
      title: 'Apply Quadratic Formula',
      detail: 'Because Δ > 0, the equation has two distinct real roots.',
      latex: `x = \\frac{-(${b}) \\pm \\sqrt{${formatNum(d)}}}{2(${a})} \\implies x_1 = ${roots[0]},\\; x_2 = ${roots[1]}`,
    });
  } else if (Math.abs(d) <= 1e-12) {
    const r = -b / (2 * a);
    nature = 'One repeated real root';
    roots = [formatNum(r)];
    steps.push({
      title: 'Repeated Root',
      detail: 'Because Δ = 0, both roots coincide at the vertex.',
      latex: `x = \\frac{-(${b})}{2(${a})} = ${roots[0]}`,
    });
  } else {
    const realPart = -b / (2 * a);
    const imagPart = Math.sqrt(Math.abs(d)) / (2 * a);
    nature = 'Two complex conjugate roots';
    const r1 = `${formatNum(realPart)} + ${formatNum(Math.abs(imagPart))}i`;
    const r2 = `${formatNum(realPart)} - ${formatNum(Math.abs(imagPart))}i`;
    roots = [r1, r2];
    steps.push({
      title: 'Complex Conjugate Roots',
      detail: 'Because Δ < 0, the square root introduces the imaginary unit i.',
      latex: `x = ${formatNum(realPart)} \\pm ${formatNum(Math.abs(imagPart))}i`,
    });
  }

  return { a, b, c, discriminant: d, nature, roots, vertex: { x: vx, y: vy }, steps };
}

/**
 * Durand-Kerner numerical polynomial root finder for real coefficients [a_n, ..., a_1, a_0]
 */
export function findPolynomialRoots(coeffs: number[]): { roots: string[]; degree: number; error?: string } {
  // Trim leading zeros
  let idx = 0;
  while (idx < coeffs.length - 1 && Math.abs(coeffs[idx]) < 1e-12) idx++;
  const c = coeffs.slice(idx);
  const degree = c.length - 1;
  if (degree < 1) return { roots: [], degree: 0, error: 'Polynomial must have degree ≥ 1.' };

  const lead = c[0];
  const monic = c.map((v) => v / lead);

  if (degree === 1) {
    return { degree: 1, roots: [formatNum(-monic[1])] };
  }
  if (degree === 2) {
    const q = solveQuadratic(monic[0], monic[1], monic[2]);
    return { degree: 2, roots: q.roots };
  }

  // Complex arithmetic helpers
  type C = { re: number; im: number };
  const add = (u: C, v: C): C => ({ re: u.re + v.re, im: u.im + v.im });
  const sub = (u: C, v: C): C => ({ re: u.re - v.re, im: u.im - v.im });
  const mul = (u: C, v: C): C => ({ re: u.re * v.re - u.im * v.im, im: u.re * v.im + u.im * v.re });
  const div = (u: C, v: C): C => {
    const den = v.re * v.re + v.im * v.im || 1e-18;
    return { re: (u.re * v.re + u.im * v.im) / den, im: (u.im * v.re - u.re * v.im) / den };
  };
  const evalPoly = (z: C): C => {
    let acc: C = { re: monic[0], im: 0 };
    for (let i = 1; i < monic.length; i++) {
      acc = add(mul(acc, z), { re: monic[i], im: 0 });
    }
    return acc;
  };

  // Initial distinct complex guesses on a tilted circle
  const roots: C[] = [];
  for (let k = 0; k < degree; k++) {
    const angle = (2 * Math.PI * k) / degree + 0.37;
    const radius = 1 + 0.15 * k;
    roots.push({ re: radius * Math.cos(angle), im: radius * Math.sin(angle) });
  }

  for (let iter = 0; iter < 400; iter++) {
    let maxStep = 0;
    for (let i = 0; i < degree; i++) {
      const val = evalPoly(roots[i]);
      let prod: C = { re: 1, im: 0 };
      for (let j = 0; j < degree; j++) {
        if (i !== j) prod = mul(prod, sub(roots[i], roots[j]));
      }
      const delta = div(val, prod);
      roots[i] = sub(roots[i], delta);
      maxStep = Math.max(maxStep, Math.hypot(delta.re, delta.im));
    }
    if (maxStep < 1e-11) break;
  }

  const formatted = roots.map((r) => {
    const re = Math.abs(r.re) < 1e-7 ? 0 : r.re;
    const im = Math.abs(r.im) < 1e-6 ? 0 : r.im;
    if (im === 0) return formatNum(re);
    const sign = im > 0 ? '+' : '-';
    return `${formatNum(re)} ${sign} ${formatNum(Math.abs(im))}i`;
  });

  return { degree, roots: formatted };
}

export interface SymbolicDerivativeResult {
  originalLatex: string;
  derivativePlain: string;
  derivativeLatex: string;
  secondDerivativePlain: string;
  secondDerivativeLatex: string;
  evaluatedAtX?: number;
  error?: string;
}

export function computeDerivative(expr: string, variable = 'x', evalAt?: number): SymbolicDerivativeResult {
  try {
    const parsed = math.parse(expr);
    const d1 = math.simplify(math.derivative(parsed, variable));
    const d2 = math.simplify(math.derivative(d1, variable));
    let evaluatedAtX: number | undefined;
    if (typeof evalAt === 'number' && Number.isFinite(evalAt)) {
      const val = d1.compile().evaluate({ [variable]: evalAt });
      if (typeof val === 'number' && Number.isFinite(val)) {
        evaluatedAtX = val;
      }
    }
    return {
      originalLatex: parsed.toTex({ parenthesis: 'auto' }),
      derivativePlain: d1.toString(),
      derivativeLatex: d1.toTex({ parenthesis: 'auto' }),
      secondDerivativePlain: d2.toString(),
      secondDerivativeLatex: d2.toTex({ parenthesis: 'auto' }),
      evaluatedAtX,
    };
  } catch (err) {
    return {
      originalLatex: expr,
      derivativePlain: '',
      derivativeLatex: '',
      secondDerivativePlain: '',
      secondDerivativeLatex: '',
      error: err instanceof Error ? err.message : 'Unable to differentiate expression',
    };
  }
}

export function computeDefiniteIntegral(
  expr: string,
  a: number,
  b: number,
  variable = 'x',
  subintervals = 1000
): { value: number; errorEstimate: number; latex: string; error?: string } {
  try {
    const parsed = math.parse(expr);
    const compiled = parsed.compile();
    const f = (t: number) => {
      const v = compiled.evaluate({ [variable]: t });
      return typeof v === 'number' ? v : Number.NaN;
    };

    const n = subintervals % 2 === 0 ? subintervals : subintervals + 1;
    const simpson = (steps: number) => {
      const h = (b - a) / steps;
      let sum = f(a) + f(b);
      for (let i = 1; i < steps; i++) {
        const x = a + i * h;
        const fx = f(x);
        if (!Number.isFinite(fx)) return Number.NaN;
        sum += (i % 2 === 0 ? 2 : 4) * fx;
      }
      return (h / 3) * sum;
    };

    const s1 = simpson(n);
    const s2 = simpson(n / 2);
    if (!Number.isFinite(s1)) {
      return { value: Number.NaN, errorEstimate: Number.NaN, latex: '', error: 'Integrand has a singularity or undefined value on [a, b].' };
    }
    const errEst = Math.abs(s1 - s2) / 15;
    return {
      value: Math.abs(s1) < 1e-12 ? 0 : s1,
      errorEstimate: errEst,
      latex: `\\int_{${a}}^{${b}} \\left(${parsed.toTex({ parenthesis: 'auto' })}\\right)\\,d${variable} \\approx ${formatNum(s1, 8)}`,
    };
  } catch (err) {
    return {
      value: Number.NaN,
      errorEstimate: Number.NaN,
      latex: '',
      error: err instanceof Error ? err.message : 'Integration failed',
    };
  }
}

export function computeNumericalLimit(
  expr: string,
  point: number,
  variable = 'x'
): { leftLimit: number; rightLimit: number; exists: boolean; limitValue: string; latex: string; error?: string } {
  try {
    const parsed = math.parse(expr);
    const compiled = parsed.compile();
    const evalPt = (v: number) => {
      const r = compiled.evaluate({ [variable]: v });
      return typeof r === 'number' ? r : Number.NaN;
    };

    const epsilons = [1e-4, 1e-6, 1e-8];
    const leftVals = epsilons.map((e) => evalPt(point - e));
    const rightVals = epsilons.map((e) => evalPt(point + e));
    const leftLimit = leftVals[leftVals.length - 1];
    const rightLimit = rightVals[rightVals.length - 1];

    const finiteBoth = Number.isFinite(leftLimit) && Number.isFinite(rightLimit);
    const exists = finiteBoth && Math.abs(leftLimit - rightLimit) < 1e-3;
    const avg = exists ? (leftLimit + rightLimit) / 2 : Number.NaN;
    const limitValue = exists
      ? formatNum(Math.abs(avg) < 1e-10 ? 0 : avg, 6)
      : 'Does not exist (one-sided limits differ or diverge)';

    return {
      leftLimit,
      rightLimit,
      exists,
      limitValue,
      latex: `\\lim_{${variable} \\to ${point}} \\left(${parsed.toTex({ parenthesis: 'auto' })}\\right) = ${exists ? limitValue : '\\text{DNE}'}`,
    };
  } catch (err) {
    return {
      leftLimit: Number.NaN,
      rightLimit: Number.NaN,
      exists: false,
      limitValue: 'Error',
      latex: '',
      error: err instanceof Error ? err.message : 'Failed to evaluate limit',
    };
  }
}

export interface LaplaceMatch {
  input: string;
  transformLatex: string;
  roc: string;
  ruleName: string;
  steps: string[];
}

export function computeLaplaceTransform(exprRaw: string): LaplaceMatch {
  const s = exprRaw.replace(/\s+/g, '').toLowerCase();

  // Pattern 1: constant c
  if (/^-?\d+(\.\d+)?$/.test(s)) {
    return {
      input: exprRaw,
      transformLatex: `\\frac{${s}}{s}`,
      roc: 'Re(s) > 0',
      ruleName: 'Constant Function Rule',
      steps: [`L{c} = c / s`, `Substituting c = ${s} gives ${s}/s.`],
    };
  }
  // Pattern 2: t^n
  const tn = s.match(/^t\^(\d+)$/);
  if (tn) {
    const n = Number(tn[1]);
    const fact = factorialInt(n);
    return {
      input: exprRaw,
      transformLatex: `\\frac{${fact}}{s^{${n + 1}}}`,
      roc: 'Re(s) > 0',
      ruleName: 'Power Rule L{t^n} = n! / s^(n+1)',
      steps: [`Here n = ${n}, so n! = ${fact}.`, `L{t^${n}} = ${fact} / s^${n + 1}.`],
    };
  }
  if (s === 't') {
    return {
      input: exprRaw,
      transformLatex: '\\frac{1}{s^2}',
      roc: 'Re(s) > 0',
      ruleName: 'Ramp Function L{t}',
      steps: ['Using L{t^n} = n! / s^(n+1) with n = 1 gives 1 / s^2.'],
    };
  }
  // Pattern 3: e^(a*t)
  const expMatch = s.match(/^e\^\(?(-?\d*\.?\d*)\*?t\)?$/);
  if (expMatch) {
    const aStr = expMatch[1] === '' ? '1' : expMatch[1] === '-' ? '-1' : expMatch[1];
    const a = Number(aStr);
    const denom = a >= 0 ? `s - ${a}` : `s + ${Math.abs(a)}`;
    return {
      input: exprRaw,
      transformLatex: `\\frac{1}{${denom}}`,
      roc: `Re(s) > ${a}`,
      ruleName: 'Exponential Rule L{e^(at)} = 1 / (s - a)',
      steps: [`Identify a = ${a}.`, `Apply L{e^(at)} = 1 / (s - a) = 1 / (${denom}).`],
    };
  }
  // Pattern 4: sin(w*t)
  const sinMatch = s.match(/^sin\((-?\d*\.?\d*)\*?t\)$/);
  if (sinMatch) {
    const wStr = sinMatch[1] === '' ? '1' : sinMatch[1] === '-' ? '-1' : sinMatch[1];
    const w = Number(wStr);
    return {
      input: exprRaw,
      transformLatex: `\\frac{${w}}{s^2 + ${w * w}}`,
      roc: 'Re(s) > 0',
      ruleName: 'Sine Rule L{sin(ωt)} = ω / (s² + ω²)',
      steps: [`Identify ω = ${w}, ω² = ${w * w}.`, `L{sin(${w}t)} = ${w} / (s² + ${w * w}).`],
    };
  }
  // Pattern 5: cos(w*t)
  const cosMatch = s.match(/^cos\((-?\d*\.?\d*)\*?t\)$/);
  if (cosMatch) {
    const wStr = cosMatch[1] === '' ? '1' : cosMatch[1] === '-' ? '-1' : cosMatch[1];
    const w = Number(wStr);
    return {
      input: exprRaw,
      transformLatex: `\\frac{s}{s^2 + ${w * w}}`,
      roc: 'Re(s) > 0',
      ruleName: 'Cosine Rule L{cos(ωt)} = s / (s² + ω²)',
      steps: [`Identify ω = ${w}, ω² = ${w * w}.`, `L{cos(${w}t)} = s / (s² + ${w * w}).`],
    };
  }
  // Pattern 6: sinh(a*t) / cosh(a*t)
  const sinhMatch = s.match(/^sinh\((-?\d*\.?\d*)\*?t\)$/);
  if (sinhMatch) {
    const a = Number(sinhMatch[1] || '1');
    return {
      input: exprRaw,
      transformLatex: `\\frac{${a}}{s^2 - ${a * a}}`,
      roc: `Re(s) > ${Math.abs(a)}`,
      ruleName: 'Hyperbolic Sine Rule',
      steps: [`L{sinh(at)} = a / (s² - a²) with a = ${a}.`],
    };
  }
  const coshMatch = s.match(/^cosh\((-?\d*\.?\d*)\*?t\)$/);
  if (coshMatch) {
    const a = Number(coshMatch[1] || '1');
    return {
      input: exprRaw,
      transformLatex: `\\frac{s}{s^2 - ${a * a}}`,
      roc: `Re(s) > ${Math.abs(a)}`,
      ruleName: 'Hyperbolic Cosine Rule',
      steps: [`L{cosh(at)} = s / (s² - a²) with a = ${a}.`],
    };
  }
  // Pattern 7: e^(at)*sin(wt) first shifting
  const shiftSin = s.match(/^e\^\(?(-?\d*\.?\d*)\*?t\)?\*?sin\((-?\d*\.?\d*)\*?t\)$/);
  if (shiftSin) {
    const a = Number(shiftSin[1] === '' ? '1' : shiftSin[1] === '-' ? '-1' : shiftSin[1]);
    const w = Number(shiftSin[2] === '' ? '1' : shiftSin[2] === '-' ? '-1' : shiftSin[2]);
    const shift = a >= 0 ? `(s - ${a})` : `(s + ${Math.abs(a)})`;
    return {
      input: exprRaw,
      transformLatex: `\\frac{${w}}{${shift}^2 + ${w * w}}`,
      roc: `Re(s) > ${a}`,
      ruleName: 'First Shifting Theorem',
      steps: [
        `Start with L{sin(${w}t)} = ${w} / (s² + ${w * w}).`,
        `Replace s with s - (${a}) = ${shift} via First Shifting Theorem.`,
      ],
    };
  }

  return {
    input: exprRaw,
    transformLatex: `\\mathcal{L}\\{${exprRaw}\\} = \\int_0^{\\infty} e^{-st}\\,(${exprRaw})\\,dt`,
    roc: 'Check convergence',
    ruleName: 'Use AI Solver for General Symbolic Laplace Transform',
    steps: [
      'Direct deterministic table supports c, t^n, e^(at), sin(ωt), cos(ωt), sinh(at), cosh(at), and e^(at)*sin(ωt).',
      'For composite or piecewise functions, click "Solve with AI" for full partial-fraction & convolution steps.',
    ],
  };
}

export function gcd(a: number, b: number): number {
  let x = Math.abs(Math.round(a));
  let y = Math.abs(Math.round(b));
  while (y !== 0) {
    const t = y;
    y = x % y;
    x = t;
  }
  return x;
}

export function lcm(a: number, b: number): number {
  if (a === 0 || b === 0) return 0;
  return Math.abs(Math.round(a) * Math.round(b)) / gcd(a, b);
}

export function factorialInt(n: number): number {
  if (n < 0 || !Number.isInteger(n)) return Number.NaN;
  if (n > 170) return Number.POSITIVE_INFINITY;
  let r = 1;
  for (let i = 2; i <= n; i++) r *= i;
  return r;
}

export function nPr(n: number, r: number): number {
  if (r < 0 || n < 0 || r > n) return Number.NaN;
  let res = 1;
  for (let i = 0; i < r; i++) res *= n - i;
  return res;
}

export function nCr(n: number, r: number): number {
  if (r < 0 || n < 0 || r > n) return Number.NaN;
  const k = Math.min(r, n - r);
  let res = 1;
  for (let i = 1; i <= k; i++) {
    res = (res * (n - k + i)) / i;
  }
  return Math.round(res);
}

export interface UnitCategory {
  id: string;
  label: string;
  units: { id: string; name: string; toBase: (v: number) => number; fromBase: (v: number) => number }[];
}

export const UNIT_CATEGORIES: UnitCategory[] = [
  {
    id: 'length',
    label: 'Length',
    units: [
      { id: 'm', name: 'Meter (m)', toBase: (v) => v, fromBase: (v) => v },
      { id: 'km', name: 'Kilometer (km)', toBase: (v) => v * 1000, fromBase: (v) => v / 1000 },
      { id: 'cm', name: 'Centimeter (cm)', toBase: (v) => v * 0.01, fromBase: (v) => v / 0.01 },
      { id: 'mm', name: 'Millimeter (mm)', toBase: (v) => v * 0.001, fromBase: (v) => v / 0.001 },
      { id: 'mi', name: 'Mile (mi)', toBase: (v) => v * 1609.344, fromBase: (v) => v / 1609.344 },
      { id: 'ft', name: 'Foot (ft)', toBase: (v) => v * 0.3048, fromBase: (v) => v / 0.3048 },
      { id: 'in', name: 'Inch (in)', toBase: (v) => v * 0.0254, fromBase: (v) => v / 0.0254 },
    ],
  },
  {
    id: 'mass',
    label: 'Mass',
    units: [
      { id: 'kg', name: 'Kilogram (kg)', toBase: (v) => v, fromBase: (v) => v },
      { id: 'g', name: 'Gram (g)', toBase: (v) => v * 0.001, fromBase: (v) => v * 1000 },
      { id: 'mg', name: 'Milligram (mg)', toBase: (v) => v * 1e-6, fromBase: (v) => v * 1e6 },
      { id: 'lb', name: 'Pound (lb)', toBase: (v) => v * 0.45359237, fromBase: (v) => v / 0.45359237 },
      { id: 'oz', name: 'Ounce (oz)', toBase: (v) => v * 0.028349523, fromBase: (v) => v / 0.028349523 },
    ],
  },
  {
    id: 'temperature',
    label: 'Temperature',
    units: [
      { id: 'C', name: 'Celsius (°C)', toBase: (v) => v, fromBase: (v) => v },
      { id: 'F', name: 'Fahrenheit (°F)', toBase: (v) => ((v - 32) * 5) / 9, fromBase: (v) => (v * 9) / 5 + 32 },
      { id: 'K', name: 'Kelvin (K)', toBase: (v) => v - 273.15, fromBase: (v) => v + 273.15 },
    ],
  },
  {
    id: 'angle',
    label: 'Angle',
    units: [
      { id: 'deg', name: 'Degree (°)', toBase: (v) => (v * Math.PI) / 180, fromBase: (v) => (v * 180) / Math.PI },
      { id: 'rad', name: 'Radian (rad)', toBase: (v) => v, fromBase: (v) => v },
      { id: 'grad', name: 'Gradian (gon)', toBase: (v) => (v * Math.PI) / 200, fromBase: (v) => (v * 200) / Math.PI },
    ],
  },
  {
    id: 'energy',
    label: 'Energy',
    units: [
      { id: 'J', name: 'Joule (J)', toBase: (v) => v, fromBase: (v) => v },
      { id: 'kJ', name: 'Kilojoule (kJ)', toBase: (v) => v * 1000, fromBase: (v) => v / 1000 },
      { id: 'cal', name: 'Calorie (cal)', toBase: (v) => v * 4.184, fromBase: (v) => v / 4.184 },
      { id: 'kWh', name: 'Kilowatt-hour (kWh)', toBase: (v) => v * 3.6e6, fromBase: (v) => v / 3.6e6 },
      { id: 'eV', name: 'Electronvolt (eV)', toBase: (v) => v * 1.602176634e-19, fromBase: (v) => v / 1.602176634e-19 },
    ],
  },
];

export function convertUnit(categoryId: string, fromId: string, toId: string, value: number): number {
  const cat = UNIT_CATEGORIES.find((c) => c.id === categoryId);
  if (!cat) return Number.NaN;
  const from = cat.units.find((u) => u.id === fromId);
  const to = cat.units.find((u) => u.id === toId);
  if (!from || !to) return Number.NaN;
  return to.fromBase(from.toBase(value));
}

export function formatNum(n: number, maxDecimals = 6): string {
  if (!Number.isFinite(n)) return String(n);
  if (Math.abs(n) < 1e-12) return '0';
  const rounded = Number(n.toFixed(maxDecimals));
  return String(rounded);
}

/**
 * Deterministic verification helper used by the server AI solver before calling Gemini
 */
export function tryDeterministicPrecompute(question: string): string | null {
  const q = question.trim();
  // Pure arithmetic / math expression
  if (/^[\d\s+\-*/^().,%!a-zA-Z]+$/.test(q) && q.length <= 120 && !/\b(find|solve|prove|show|explain|what|if|given|determine)\b/i.test(q)) {
    try {
      const val = math.evaluate(q.replace(/ln\(/g, 'log('));
      if (typeof val === 'number' && Number.isFinite(val)) {
        return `Deterministic math.js evaluation: ${q} = ${math.format(val, { precision: 12 })}`;
      }
    } catch {
      // Not directly evaluable
    }
  }
  // Derivative request: "derivative of <expr>" or "differentiate <expr>"
  const derivMatch = q.match(/(?:derivative of|differentiate|d\/dx)\s+([^\n?]+)/i);
  if (derivMatch) {
    const res = computeDerivative(derivMatch[1].replace(/with respect to x/i, '').trim(), 'x');
    if (!res.error && res.derivativePlain) {
      return `Deterministic symbolic derivative (math.js): d/dx(${derivMatch[1].trim()}) = ${res.derivativePlain}`;
    }
  }
  return null;
}
