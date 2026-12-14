import { create, all } from 'mathjs';

const math = create(all, { number: 'number', precision: 14 });

export type PlotMode = 'cartesian' | 'polar' | 'parametric';

export interface GraphFunction {
  id: string;
  mode: PlotMode;
  expression: string; // y = f(x) or r = f(theta) or x(t)
  expressionY?: string; // y(t) for parametric
  color: string;
  visible: boolean;
  showDerivative?: boolean;
  label?: string;
}

export interface Point2D {
  x: number;
  y: number;
}

export interface CompiledPlotFn {
  evalCartesian?: (x: number) => number;
  evalPolar?: (theta: number) => number;
  evalParametric?: (t: number) => Point2D;
  error?: string;
}

export function compilePlotFunction(fn: GraphFunction): CompiledPlotFn {
  try {
    if (fn.mode === 'cartesian') {
      const cleaned = fn.expression.replace(/^y\s*=\s*/i, '').replace(/ln\(/g, 'log(').trim();
      if (!cleaned) return { error: 'Empty expression' };
      const code = math.parse(cleaned).compile();
      return {
        evalCartesian: (x: number) => {
          const val = code.evaluate({ x, pi: Math.PI, e: Math.E });
          return typeof val === 'number' && Number.isFinite(val) ? val : Number.NaN;
        },
      };
    }
    if (fn.mode === 'polar') {
      const cleaned = fn.expression.replace(/^r\s*=\s*/i, '').replace(/θ/g, 'theta').replace(/ln\(/g, 'log(').trim();
      if (!cleaned) return { error: 'Empty polar expression' };
      const code = math.parse(cleaned).compile();
      return {
        evalPolar: (theta: number) => {
          const val = code.evaluate({ theta, t: theta, x: theta, pi: Math.PI, e: Math.E });
          return typeof val === 'number' && Number.isFinite(val) ? val : Number.NaN;
        },
      };
    }
    const cleanX = fn.expression.replace(/^x\s*=\s*/i, '').replace(/ln\(/g, 'log(').trim();
    const cleanY = (fn.expressionY || 'sin(t)').replace(/^y\s*=\s*/i, '').replace(/ln\(/g, 'log(').trim();
    const codeX = math.parse(cleanX).compile();
    const codeY = math.parse(cleanY).compile();
    return {
      evalParametric: (t: number) => {
        const xv = codeX.evaluate({ t, pi: Math.PI, e: Math.E });
        const yv = codeY.evaluate({ t, pi: Math.PI, e: Math.E });
        return {
          x: typeof xv === 'number' && Number.isFinite(xv) ? xv : Number.NaN,
          y: typeof yv === 'number' && Number.isFinite(yv) ? yv : Number.NaN,
        };
      },
    };
  } catch (err) {
    return { error: err instanceof Error ? err.message : 'Invalid expression' };
  }
}

export function numericalDerivative(f: (x: number) => number, x: number, h = 1e-5): number {
  const f1 = f(x + h);
  const f2 = f(x - h);
  if (!Number.isFinite(f1) || !Number.isFinite(f2)) return Number.NaN;
  return (f1 - f2) / (2 * h);
}

export function findRootsInRange(f: (x: number) => number, xMin: number, xMax: number, samples = 400): Point2D[] {
  const roots: Point2D[] = [];
  const dx = (xMax - xMin) / samples;
  for (let i = 0; i < samples; i++) {
    const a = xMin + i * dx;
    const b = a + dx;
    const fa = f(a);
    const fb = f(b);
    if (!Number.isFinite(fa) || !Number.isFinite(fb)) continue;
    if (Math.abs(fa) < 1e-9) {
      pushUniquePoint(roots, { x: a, y: 0 });
    } else if (fa * fb < 0 && Math.abs(fb - fa) < 1000) {
      // Bisection refinement
      let lo = a, hi = b, flo = fa;
      for (let k = 0; k < 35; k++) {
        const mid = (lo + hi) / 2;
        const fm = f(mid);
        if (!Number.isFinite(fm)) break;
        if (Math.abs(fm) < 1e-10) { lo = hi = mid; break; }
        if (flo * fm < 0) { hi = mid; } else { lo = mid; flo = fm; }
      }
      const rootX = (lo + hi) / 2;
      if (Math.abs(f(rootX)) < 1e-2) {
        pushUniquePoint(roots, { x: rootX, y: 0 });
      }
    }
  }
  return roots;
}

export function findExtremaInRange(f: (x: number) => number, xMin: number, xMax: number, samples = 320): { point: Point2D; type: 'max' | 'min' }[] {
  const results: { point: Point2D; type: 'max' | 'min' }[] = [];
  const dx = (xMax - xMin) / samples;
  for (let i = 1; i < samples - 1; i++) {
    const x1 = xMin + i * dx;
    const x2 = x1 + dx;
    const d1 = numericalDerivative(f, x1);
    const d2 = numericalDerivative(f, x2);
    if (!Number.isFinite(d1) || !Number.isFinite(d2)) continue;
    if (d1 * d2 < 0) {
      let lo = x1, hi = x2, dlo = d1;
      for (let k = 0; k < 28; k++) {
        const mid = (lo + hi) / 2;
        const dm = numericalDerivative(f, mid);
        if (!Number.isFinite(dm)) break;
        if (dlo * dm < 0) hi = mid;
        else { lo = mid; dlo = dm; }
      }
      const cx = (lo + hi) / 2;
      const cy = f(cx);
      if (Number.isFinite(cy) && !results.some((r) => Math.abs(r.point.x - cx) < dx * 1.5)) {
        results.push({ point: { x: cx, y: cy }, type: d1 > 0 ? 'max' : 'min' });
      }
    }
  }
  return results;
}

export function findIntersections(
  f: (x: number) => number,
  g: (x: number) => number,
  xMin: number,
  xMax: number
): Point2D[] {
  const diff = (x: number) => f(x) - g(x);
  const zeros = findRootsInRange(diff, xMin, xMax, 360);
  return zeros
    .map((z) => ({ x: z.x, y: f(z.x) }))
    .filter((pt) => Number.isFinite(pt.y));
}

export function buildTableOfValues(f: (x: number) => number, start: number, end: number, step: number): Point2D[] {
  const rows: Point2D[] = [];
  if (step <= 0 || end < start) return rows;
  const maxRows = 120;
  let count = 0;
  for (let x = start; x <= end + 1e-9 && count < maxRows; x += step, count++) {
    rows.push({ x: Number(x.toFixed(6)), y: f(x) });
  }
  return rows;
}

function pushUniquePoint(list: Point2D[], pt: Point2D, tol = 1e-3) {
  if (!list.some((p) => Math.hypot(p.x - pt.x, p.y - pt.y) < tol)) {
    list.push(pt);
  }
}
