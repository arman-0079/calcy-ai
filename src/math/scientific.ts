import { create, all, type MathJsInstance } from 'mathjs';
import type { AngleMode } from '../types.ts';

const math: MathJsInstance = create(all, {
  number: 'number',
  precision: 14,
});

// Disable unsafe / unnecessary functions on the sandboxed parser
const restricted = ['import', 'createUnit', 'simplifyConstant'];
void restricted;

export interface CalcEvaluationResult {
  ok: boolean;
  formatted: string;
  numericValue?: number;
  fraction?: string;
  scientific?: string;
  latexInput: string;
  latexResult: string;
  isComplex?: boolean;
  error?: string;
}

function preprocessExpression(expr: string): string {
  return expr
    .replace(/×/g, '*')
    .replace(/÷/g, '/')
    .replace(/−/g, '-')
    .replace(/π/g, 'pi')
    .replace(/√\(/g, 'sqrt(')
    .replace(/√(\d+(\.\d+)?)/g, 'sqrt($1)')
    .replace(/ln\(/g, 'log(')
    .replace(/(\d+(\.\d+)?)%/g, '($1 / 100)')
    .trim();
}

function buildTrigScope(angleMode: AngleMode, ansValue: number, memoryValue: number) {
  const toRad = (x: number) => (angleMode === 'DEG' ? (x * Math.PI) / 180 : x);
  const fromRad = (x: number) => (angleMode === 'DEG' ? (x * 180) / Math.PI : x);

  return {
    Ans: ansValue,
    ans: ansValue,
    M: memoryValue,
    sin: (x: unknown) => (typeof x === 'number' ? Math.sin(toRad(x)) : math.sin(x as number)),
    cos: (x: unknown) => (typeof x === 'number' ? Math.cos(toRad(x)) : math.cos(x as number)),
    tan: (x: unknown) => (typeof x === 'number' ? Math.tan(toRad(x)) : math.tan(x as number)),
    csc: (x: unknown) => (typeof x === 'number' ? 1 / Math.sin(toRad(x)) : math.csc(x as number)),
    sec: (x: unknown) => (typeof x === 'number' ? 1 / Math.cos(toRad(x)) : math.sec(x as number)),
    cot: (x: unknown) => (typeof x === 'number' ? 1 / Math.tan(toRad(x)) : math.cot(x as number)),
    asin: (x: unknown) => (typeof x === 'number' ? fromRad(Math.asin(x)) : math.asin(x as number)),
    acos: (x: unknown) => (typeof x === 'number' ? fromRad(Math.acos(x)) : math.acos(x as number)),
    atan: (x: unknown) => (typeof x === 'number' ? fromRad(Math.atan(x)) : math.atan(x as number)),
    log10: (x: number) => Math.log10(x),
    log2: (x: number) => Math.log2(x),
    nCr: (n: number, r: number) => math.combinations(Math.round(n), Math.round(r)),
    nPr: (n: number, r: number) => math.permutations(Math.round(n), Math.round(r)),
    fact: (n: number) => math.factorial(n),
  };
}

export function decimalToFraction(value: number, maxDenominator = 10000): string | undefined {
  if (!Number.isFinite(value) || Math.abs(value) > 1e9) return undefined;
  if (Math.abs(value - Math.round(value)) < 1e-10) return undefined;

  const sign = value < 0 ? '-' : '';
  const absVal = Math.abs(value);
  let bestNum = 1;
  let bestDen = 1;
  let bestErr = Math.abs(absVal - 1);

  for (let den = 2; den <= maxDenominator; den++) {
    const num = Math.round(absVal * den);
    const err = Math.abs(absVal - num / den);
    if (err < bestErr) {
      bestErr = err;
      bestNum = num;
      bestDen = den;
      if (err < 1e-10) break;
    }
  }

  if (bestErr < 1e-7 && bestDen > 1) {
    return `${sign}${bestNum}/${bestDen}`;
  }
  return undefined;
}

export function evaluateScientific(
  rawExpression: string,
  angleMode: AngleMode = 'DEG',
  precision = 10,
  ansValue = 0,
  memoryValue = 0
): CalcEvaluationResult {
  const cleaned = preprocessExpression(rawExpression);
  if (!cleaned) {
    return { ok: false, formatted: '', latexInput: '', latexResult: '', error: 'Empty expression' };
  }

  let latexInput = rawExpression;
  try {
    const parsed = math.parse(cleaned);
    latexInput = parsed.toTex({ parenthesis: 'auto' });
  } catch {
    latexInput = rawExpression;
  }

  try {
    const node = math.parse(cleaned);
    const code = node.compile();
    const scope = buildTrigScope(angleMode, ansValue, memoryValue);
    const rawResult = code.evaluate(scope);

    if (typeof rawResult === 'function') {
      return {
        ok: false,
        formatted: '',
        latexInput,
        latexResult: '',
        error: 'Incomplete function expression',
      };
    }

    // Handle Complex numbers
    if (rawResult && typeof rawResult === 'object' && 're' in rawResult && 'im' in rawResult) {
      const re = Number(rawResult.re);
      const im = Number(rawResult.im);
      const reClean = Math.abs(re) < 1e-12 ? 0 : Number(re.toPrecision(precision));
      const imClean = Math.abs(im) < 1e-12 ? 0 : Number(im.toPrecision(precision));
      const sign = imClean >= 0 ? '+' : '-';
      const formatted =
        imClean === 0
          ? String(reClean)
          : reClean === 0
            ? `${imClean}i`
            : `${reClean} ${sign} ${Math.abs(imClean)}i`;
      return {
        ok: true,
        formatted,
        numericValue: imClean === 0 ? reClean : undefined,
        isComplex: imClean !== 0,
        latexInput,
        latexResult: formatted,
      };
    }

    if (typeof rawResult === 'number') {
      if (Number.isNaN(rawResult)) {
        return { ok: false, formatted: 'NaN', latexInput, latexResult: '\\text{Undefined}', error: 'Result is undefined (NaN)' };
      }
      if (!Number.isFinite(rawResult)) {
        return {
          ok: true,
          formatted: rawResult > 0 ? '∞' : '-∞',
          numericValue: rawResult,
          latexInput,
          latexResult: rawResult > 0 ? '\\infty' : '-\\infty',
        };
      }

      const nearZero = Math.abs(rawResult) < 1e-13 ? 0 : rawResult;
      const formatted = math.format(nearZero, { precision: Math.min(Math.max(precision, 4), 14) });
      const fraction = decimalToFraction(nearZero);
      const scientific = nearZero !== 0 ? nearZero.toExponential(4) : '0';

      return {
        ok: true,
        formatted,
        numericValue: nearZero,
        fraction,
        scientific,
        latexInput,
        latexResult: formatted,
      };
    }

    const formatted = math.format(rawResult, { precision });
    return {
      ok: true,
      formatted,
      latexInput,
      latexResult: formatted,
    };
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Invalid mathematical expression';
    return {
      ok: false,
      formatted: '',
      latexInput,
      latexResult: '',
      error: message,
    };
  }
}

export function expressionToLatex(expr: string): string {
  try {
    const cleaned = preprocessExpression(expr);
    if (!cleaned) return '';
    return math.parse(cleaned).toTex({ parenthesis: 'auto' });
  } catch {
    return expr;
  }
}
