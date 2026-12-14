import React, { useMemo, useState } from 'react';
import { Sparkles } from 'lucide-react';
import {
  UNIT_CATEGORIES,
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
} from '../math/symbolic.ts';
import { MathTex } from '../components/MathTex.tsx';
import { useWorkspace } from '../context/WorkspaceContext.tsx';

type ToolTab = 'equations' | 'calculus' | 'laplace' | 'complex' | 'utilities';

export const EquationToolsPage: React.FC = () => {
  const { sendToAISolver, addHistory } = useWorkspace();
  const [tab, setTab] = useState<ToolTab>('equations');

  // Quadratic & Polynomial state
  const [qa, setQa] = useState(1);
  const [qb, setQb] = useState(-5);
  const [qc, setQc] = useState(6);
  const [polyStr, setPolyStr] = useState('1, -6, 11, -6');

  // Calculus state
  const [calcExpr, setCalcExpr] = useState('x^3 * exp(x)');
  const [derivAtX, setDerivAtX] = useState('1');
  const [intExpr, setIntExpr] = useState('sin(x) + x^2');
  const [intA, setIntA] = useState(0);
  const [intB, setIntB] = useState(3.14159265);
  const [limExpr, setLimExpr] = useState('sin(3*x) / x');
  const [limPt, setLimPt] = useState(0);

  // Laplace & ODE state
  const [lapExpr, setLapExpr] = useState('e^(-2*t)*sin(3*t)');
  const [odeExpr, setOdeExpr] = useState("y'' + 4*y' + 4*y = 0, y(0)=1, y'(0)=0");

  // Complex calculator state
  const [z1Re, setZ1Re] = useState(3);
  const [z1Im, setZ1Im] = useState(4);
  const [z2Re, setZ2Re] = useState(1);
  const [z2Im, setZ2Im] = useState(-2);

  // Utilities state
  const [numA, setNumA] = useState(84);
  const [numB, setNumB] = useState(36);
  const [combN, setCombN] = useState(10);
  const [combR, setCombR] = useState(3);
  const [sciVal, setSciVal] = useState(0.0004528);
  const [pctBase, setPctBase] = useState(240);
  const [pctRate, setPctRate] = useState(18);
  const [unitCat, setUnitCat] = useState('length');
  const [unitFrom, setUnitFrom] = useState('km');
  const [unitTo, setUnitTo] = useState('mi');
  const [unitVal, setUnitVal] = useState(10);

  const quadRes = useMemo(() => solveQuadratic(qa, qb, qc), [qa, qb, qc]);
  const polyRes = useMemo(() => {
    const coeffs = polyStr
      .split(/[,\s]+/)
      .map(Number)
      .filter((n) => Number.isFinite(n));
    return findPolynomialRoots(coeffs);
  }, [polyStr]);

  const derivRes = useMemo(
    () => computeDerivative(calcExpr, 'x', derivAtX.trim() === '' ? undefined : Number(derivAtX)),
    [calcExpr, derivAtX]
  );
  const intRes = useMemo(() => computeDefiniteIntegral(intExpr, intA, intB), [intExpr, intA, intB]);
  const limRes = useMemo(() => computeNumericalLimit(limExpr, limPt), [limExpr, limPt]);
  const lapRes = useMemo(() => computeLaplaceTransform(lapExpr), [lapExpr]);

  // Complex operations
  const complexOps = useMemo(() => {
    const add = { re: z1Re + z2Re, im: z1Im + z2Im };
    const sub = { re: z1Re - z2Re, im: z1Im - z2Im };
    const mul = { re: z1Re * z2Re - z1Im * z2Im, im: z1Re * z2Im + z1Im * z2Re };
    const den = z2Re * z2Re + z2Im * z2Im;
    const div = den > 0 ? { re: (z1Re * z2Re + z1Im * z2Im) / den, im: (z1Im * z2Re - z1Re * z2Im) / den } : null;
    const mag1 = Math.hypot(z1Re, z1Im);
    const arg1Deg = (Math.atan2(z1Im, z1Re) * 180) / Math.PI;
    const fmt = (c: { re: number; im: number }) =>
      `${c.re.toFixed(4)} ${c.im >= 0 ? '+' : '−'} ${Math.abs(c.im).toFixed(4)}i`;
    return { add: fmt(add), sub: fmt(sub), mul: fmt(mul), div: div ? fmt(div) : 'Undefined (z₂ = 0)', mag1, arg1Deg };
  }, [z1Re, z1Im, z2Re, z2Im]);

  const activeUnitCat = UNIT_CATEGORIES.find((c) => c.id === unitCat) || UNIT_CATEGORIES[0];
  const convertedUnit = useMemo(() => convertUnit(unitCat, unitFrom, unitTo, unitVal), [unitCat, unitFrom, unitTo, unitVal]);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold text-slate-950 dark:text-white">Equation Solver & Calculus Tools</h1>
          <p className="text-sm text-slate-600 dark:text-slate-400 mt-0.5">
            Quadratic & polynomial roots, derivatives, integrals, limits, Laplace transforms, complex algebra, and converters
          </p>
        </div>

        <div className="flex flex-wrap gap-1 p-1 rounded-lg bg-slate-200/70 dark:bg-[#10141D] border border-slate-200 dark:border-[#1F2737]">
          {[
            { id: 'equations', label: 'Equations & Roots' },
            { id: 'calculus', label: 'Calculus' },
            { id: 'laplace', label: 'Laplace & ODE' },
            { id: 'complex', label: 'Complex' },
            { id: 'utilities', label: 'Converters & Number' },
          ].map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setTab(t.id as ToolTab)}
              className={`px-3 py-1.5 rounded-md text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                tab === t.id
                  ? 'bg-indigo-600 text-white'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>
      </div>

      {/* TAB 1: EQUATIONS & ROOTS */}
      {tab === 'equations' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="rounded-xl border border-slate-200 dark:border-[#1F2737] bg-white dark:bg-[#10141D] p-6 space-y-4">
            <h2 className="text-base font-semibold text-slate-950 dark:text-white">Quadratic Equation Solver (ax² + bx + c = 0)</h2>
            <div className="grid grid-cols-3 gap-3">
              {[
                { label: 'a', val: qa, set: setQa },
                { label: 'b', val: qb, set: setQb },
                { label: 'c', val: qc, set: setQc },
              ].map((item) => (
                <label key={item.label} className="space-y-1 text-xs font-mono text-slate-500">
                  <span>{item.label}</span>
                  <input
                    type="number"
                    step="any"
                    value={item.val}
                    onChange={(e) => item.set(Number(e.target.value))}
                    className="w-full rounded-lg border border-slate-200 dark:border-[#242D40] bg-slate-50 dark:bg-[#0B0E15] px-3 py-2 text-sm text-slate-900 dark:text-white"
                  />
                </label>
              ))}
            </div>

            <div className="rounded-lg border border-indigo-500/30 bg-indigo-50/50 dark:bg-[#131829] p-4 space-y-1">
              <div className="text-xs text-indigo-600 dark:text-indigo-300">{quadRes.nature} · Δ = {quadRes.discriminant}</div>
              <div className="font-mono text-base font-bold text-slate-950 dark:text-white">
                Roots: {quadRes.roots.length > 0 ? quadRes.roots.join(' ,  ') : 'None'}
              </div>
              <div className="text-xs font-mono text-slate-500">
                Vertex: ({quadRes.vertex.x.toFixed(3)}, {quadRes.vertex.y.toFixed(3)})
              </div>
            </div>

            <ol className="space-y-2.5 text-xs">
              {quadRes.steps.map((s, i) => (
                <li key={i} className="rounded-lg border border-slate-200 dark:border-[#1F2737] bg-slate-50 dark:bg-[#0B0E15] p-3 space-y-1">
                  <div className="font-semibold text-slate-900 dark:text-white">{i + 1}. {s.title}</div>
                  <div className="text-slate-600 dark:text-slate-400">{s.detail}</div>
                  {s.latex && <MathTex tex={s.latex} />}
                </li>
              ))}
            </ol>
          </div>

          <div className="rounded-xl border border-slate-200 dark:border-[#1F2737] bg-white dark:bg-[#10141D] p-6 space-y-4">
            <h2 className="text-base font-semibold text-slate-950 dark:text-white">Higher-Degree Polynomial Root Finder</h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Enter coefficients from highest degree to constant separated by commas (e.g., <span className="font-mono">1, -6, 11, -6</span> for x³ − 6x² + 11x − 6 = 0). Uses Durand-Kerner complex root iteration.
            </p>
            <input
              value={polyStr}
              onChange={(e) => setPolyStr(e.target.value)}
              className="w-full rounded-lg border border-slate-200 dark:border-[#242D40] bg-slate-50 dark:bg-[#0B0E15] px-3.5 py-2.5 font-mono text-sm text-slate-900 dark:text-white"
            />
            {polyRes.error ? (
              <p className="text-xs text-rose-500">{polyRes.error}</p>
            ) : (
              <div className="rounded-lg border border-slate-200 dark:border-[#1F2737] bg-slate-50 dark:bg-[#0B0E15] p-4 space-y-2">
                <div className="text-xs text-slate-500">Degree {polyRes.degree} Polynomial Roots (Real & Complex)</div>
                <ul className="space-y-1.5 font-mono text-sm text-indigo-600 dark:text-indigo-300">
                  {polyRes.roots.map((r, i) => (
                    <li key={i}>x_{i + 1} = {r}</li>
                  ))}
                </ul>
              </div>
            )}
            <button
              type="button"
              onClick={() => {
                addHistory({
                  tool: 'Polynomial Root Finder',
                  subject: 'Algebra',
                  expression: `Poly(${polyStr})`,
                  result: polyRes.roots.join(', '),
                });
                sendToAISolver(`Factor and find all roots step-by-step for polynomial with coefficients [${polyStr}]`);
              }}
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-indigo-600 dark:text-indigo-400 hover:underline"
            >
              <Sparkles className="w-3.5 h-3.5" /> Explain Factorization with AI Solver
            </button>
          </div>
        </div>
      )}

      {/* TAB 2: CALCULUS */}
      {tab === 'calculus' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Derivative */}
          <div className="rounded-xl border border-slate-200 dark:border-[#1F2737] bg-white dark:bg-[#10141D] p-5 space-y-4">
            <h2 className="text-base font-semibold text-slate-950 dark:text-white">Symbolic Derivative</h2>
            <div className="space-y-2">
              <input
                value={calcExpr}
                onChange={(e) => setCalcExpr(e.target.value)}
                className="w-full rounded-lg border border-slate-200 dark:border-[#242D40] bg-slate-50 dark:bg-[#0B0E15] px-3 py-2 font-mono text-sm"
                placeholder="f(x)"
              />
              <input
                value={derivAtX}
                onChange={(e) => setDerivAtX(e.target.value)}
                className="w-full rounded-lg border border-slate-200 dark:border-[#242D40] bg-slate-50 dark:bg-[#0B0E15] px-3 py-1.5 font-mono text-xs"
                placeholder="Evaluate f'(x) at x = (optional)"
              />
            </div>
            {derivRes.error ? (
              <p className="text-xs text-rose-500">{derivRes.error}</p>
            ) : (
              <div className="space-y-3 rounded-lg bg-slate-50 dark:bg-[#0B0E15] border border-slate-200 dark:border-[#1F2737] p-4">
                <div>
                  <div className="text-[11px] text-slate-500">First Derivative f&apos;(x)</div>
                  <MathTex tex={derivRes.derivativeLatex} block />
                </div>
                <div className="pt-2 border-t border-slate-200 dark:border-[#1F2737]">
                  <div className="text-[11px] text-slate-500">Second Derivative f&apos;&apos;(x)</div>
                  <MathTex tex={derivRes.secondDerivativeLatex} block />
                </div>
                {derivRes.evaluatedAtX !== undefined && (
                  <div className="text-xs font-mono text-indigo-600 dark:text-indigo-300">
                    f&apos;({derivAtX}) = {derivRes.evaluatedAtX.toFixed(6)}
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Definite Integral */}
          <div className="rounded-xl border border-slate-200 dark:border-[#1F2737] bg-white dark:bg-[#10141D] p-5 space-y-4">
            <h2 className="text-base font-semibold text-slate-950 dark:text-white">Definite Integral (Simpson&apos;s Rule)</h2>
            <input
              value={intExpr}
              onChange={(e) => setIntExpr(e.target.value)}
              className="w-full rounded-lg border border-slate-200 dark:border-[#242D40] bg-slate-50 dark:bg-[#0B0E15] px-3 py-2 font-mono text-sm"
            />
            <div className="grid grid-cols-2 gap-2 text-xs font-mono">
              <label className="space-y-1">
                <span>Lower limit a</span>
                <input type="number" step="any" value={intA} onChange={(e) => setIntA(Number(e.target.value))} className="w-full rounded border border-slate-200 dark:border-[#242D40] bg-slate-50 dark:bg-[#0B0E15] px-2.5 py-1.5" />
              </label>
              <label className="space-y-1">
                <span>Upper limit b</span>
                <input type="number" step="any" value={intB} onChange={(e) => setIntB(Number(e.target.value))} className="w-full rounded border border-slate-200 dark:border-[#242D40] bg-slate-50 dark:bg-[#0B0E15] px-2.5 py-1.5" />
              </label>
            </div>
            {intRes.error ? (
              <p className="text-xs text-rose-500">{intRes.error}</p>
            ) : (
              <div className="rounded-lg bg-slate-50 dark:bg-[#0B0E15] border border-slate-200 dark:border-[#1F2737] p-4 space-y-2">
                <MathTex tex={intRes.latex} block />
                <div className="text-[11px] font-mono text-slate-500">
                  Est. numerical error ≤ {intRes.errorEstimate.toExponential(2)}
                </div>
              </div>
            )}
            <button
              type="button"
              onClick={() => sendToAISolver(`Evaluate the indefinite and definite integral of ${intExpr} from x = ${intA} to x = ${intB} step-by-step.`)}
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-indigo-600 dark:text-indigo-400 hover:underline"
            >
              <Sparkles className="w-3.5 h-3.5" /> Symbolic Antiderivative with AI
            </button>
          </div>

          {/* Numerical Limit */}
          <div className="rounded-xl border border-slate-200 dark:border-[#1F2737] bg-white dark:bg-[#10141D] p-5 space-y-4">
            <h2 className="text-base font-semibold text-slate-950 dark:text-white">Limit Calculator</h2>
            <input
              value={limExpr}
              onChange={(e) => setLimExpr(e.target.value)}
              className="w-full rounded-lg border border-slate-200 dark:border-[#242D40] bg-slate-50 dark:bg-[#0B0E15] px-3 py-2 font-mono text-sm"
            />
            <label className="block text-xs font-mono space-y-1">
              <span>x approaches c =</span>
              <input
                type="number"
                step="any"
                value={limPt}
                onChange={(e) => setLimPt(Number(e.target.value))}
                className="w-full rounded border border-slate-200 dark:border-[#242D40] bg-slate-50 dark:bg-[#0B0E15] px-2.5 py-1.5"
              />
            </label>
            {limRes.error ? (
              <p className="text-xs text-rose-500">{limRes.error}</p>
            ) : (
              <div className="rounded-lg bg-slate-50 dark:bg-[#0B0E15] border border-slate-200 dark:border-[#1F2737] p-4 space-y-2">
                <MathTex tex={limRes.latex} block />
                <div className="text-xs font-mono text-slate-500 space-y-0.5">
                  <div>Left-hand (x → c⁻): {Number.isFinite(limRes.leftLimit) ? limRes.leftLimit.toFixed(6) : 'Diverges'}</div>
                  <div>Right-hand (x → c⁺): {Number.isFinite(limRes.rightLimit) ? limRes.rightLimit.toFixed(6) : 'Diverges'}</div>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* TAB 3: LAPLACE & ODE */}
      {tab === 'laplace' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="rounded-xl border border-slate-200 dark:border-[#1F2737] bg-white dark:bg-[#10141D] p-6 space-y-4">
            <h2 className="text-base font-semibold text-slate-950 dark:text-white">Laplace Transform Calculator</h2>
            <input
              value={lapExpr}
              onChange={(e) => setLapExpr(e.target.value)}
              className="w-full rounded-lg border border-slate-200 dark:border-[#242D40] bg-slate-50 dark:bg-[#0B0E15] px-3.5 py-2.5 font-mono text-sm"
              placeholder="e.g., t^3, e^(-2*t)*sin(3*t), cos(4*t), sinh(2*t)"
            />
            <div className="flex flex-wrap gap-1.5">
              {['t^3', 'e^(4*t)', 'sin(5*t)', 'cos(2*t)', 'e^(-2*t)*sin(3*t)', 'cosh(3*t)'].map((ex) => (
                <button
                  key={ex}
                  type="button"
                  onClick={() => setLapExpr(ex)}
                  className="px-2 py-1 rounded border border-slate-200 dark:border-[#242D40] font-mono text-[11px] text-slate-600 dark:text-slate-300"
                >
                  {ex}
                </button>
              ))}
            </div>
            <div className="rounded-lg border border-indigo-500/30 bg-indigo-50/40 dark:bg-[#131829] p-4 space-y-2">
              <div className="text-xs text-indigo-600 dark:text-indigo-300">{lapRes.ruleName} · ROC: {lapRes.roc}</div>
              <MathTex tex={`\\mathcal{L}\\{${lapRes.input}\\} = ${lapRes.transformLatex}`} block />
            </div>
            <ul className="space-y-1 text-xs text-slate-600 dark:text-slate-300">
              {lapRes.steps.map((s, i) => <li key={i}>• {s}</li>)}
            </ul>
            <button
              type="button"
              onClick={() => sendToAISolver(`Compute the Laplace transform and inverse check for f(t) = ${lapExpr} with full steps.`)}
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-indigo-600 dark:text-indigo-400 hover:underline"
            >
              <Sparkles className="w-3.5 h-3.5" /> Solve General / Inverse Laplace with AI
            </button>
          </div>

          <div className="rounded-xl border border-slate-200 dark:border-[#1F2737] bg-white dark:bg-[#10141D] p-6 space-y-4">
            <h2 className="text-base font-semibold text-slate-950 dark:text-white">Differential Equation (ODE) Workbench</h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Enter 1st or 2nd order linear/separable/exact ODEs with optional initial conditions to derive characteristic roots, particular integrals, and full verification.
            </p>
            <textarea
              rows={3}
              value={odeExpr}
              onChange={(e) => setOdeExpr(e.target.value)}
              className="w-full rounded-lg border border-slate-200 dark:border-[#242D40] bg-slate-50 dark:bg-[#0B0E15] p-3 font-mono text-sm"
            />
            <div className="flex flex-wrap gap-1.5">
              {[
                "y'' + 4*y' + 4*y = 0, y(0)=1, y'(0)=0",
                "dy/dx + 2*y = 6*e^x, y(0)=1",
                "y'' - 5*y' + 6*y = 2*sin(x)",
              ].map((ex) => (
                <button
                  key={ex}
                  type="button"
                  onClick={() => setOdeExpr(ex)}
                  className="px-2 py-1 rounded border border-slate-200 dark:border-[#242D40] font-mono text-[11px] text-slate-600 dark:text-slate-300"
                >
                  {ex}
                </button>
              ))}
            </div>
            <button
              type="button"
              onClick={() => sendToAISolver(`Solve the differential equation step-by-step and verify the solution by substitution: ${odeExpr}`)}
              className="w-full py-2.5 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-xs font-semibold text-white"
            >
              Solve ODE Step-by-Step in AI Solver
            </button>
          </div>
        </div>
      )}

      {/* TAB 4: COMPLEX NUMBERS */}
      {tab === 'complex' && (
        <div className="rounded-xl border border-slate-200 dark:border-[#1F2737] bg-white dark:bg-[#10141D] p-6 space-y-6">
          <h2 className="text-base font-semibold text-slate-950 dark:text-white">Complex Number Calculator</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="space-y-2">
              <div className="text-xs font-semibold text-slate-600 dark:text-slate-300">z₁ = a + bi</div>
              <div className="grid grid-cols-2 gap-2">
                <input type="number" step="any" value={z1Re} onChange={(e) => setZ1Re(Number(e.target.value))} className="rounded-lg border border-slate-200 dark:border-[#242D40] bg-slate-50 dark:bg-[#0B0E15] px-3 py-2 font-mono text-sm" />
                <input type="number" step="any" value={z1Im} onChange={(e) => setZ1Im(Number(e.target.value))} className="rounded-lg border border-slate-200 dark:border-[#242D40] bg-slate-50 dark:bg-[#0B0E15] px-3 py-2 font-mono text-sm" />
              </div>
              <div className="text-xs font-mono text-slate-500">
                Polar form of z₁: |z₁| = {complexOps.mag1.toFixed(4)},  arg(z₁) = {complexOps.arg1Deg.toFixed(2)}°
              </div>
            </div>
            <div className="space-y-2">
              <div className="text-xs font-semibold text-slate-600 dark:text-slate-300">z₂ = c + di</div>
              <div className="grid grid-cols-2 gap-2">
                <input type="number" step="any" value={z2Re} onChange={(e) => setZ2Re(Number(e.target.value))} className="rounded-lg border border-slate-200 dark:border-[#242D40] bg-slate-50 dark:bg-[#0B0E15] px-3 py-2 font-mono text-sm" />
                <input type="number" step="any" value={z2Im} onChange={(e) => setZ2Im(Number(e.target.value))} className="rounded-lg border border-slate-200 dark:border-[#242D40] bg-slate-50 dark:bg-[#0B0E15] px-3 py-2 font-mono text-sm" />
              </div>
              <div className="text-xs font-mono text-slate-500">
                Conjugate z̄₁ = {z1Re} {z1Im >= 0 ? '−' : '+'} {Math.abs(z1Im)}i
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {[
              { label: 'z₁ + z₂', val: complexOps.add },
              { label: 'z₁ − z₂', val: complexOps.sub },
              { label: 'z₁ × z₂', val: complexOps.mul },
              { label: 'z₁ ÷ z₂', val: complexOps.div },
            ].map((item) => (
              <div key={item.label} className="rounded-lg border border-slate-200 dark:border-[#1F2737] bg-slate-50 dark:bg-[#0B0E15] p-4">
                <div className="text-xs text-slate-500">{item.label}</div>
                <div className="mt-1 font-mono text-sm font-semibold text-indigo-600 dark:text-indigo-300">{item.val}</div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* TAB 5: UTILITIES, CONVERTERS & NUMBER THEORY */}
      {tab === 'utilities' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Unit Converter */}
          <div className="rounded-xl border border-slate-200 dark:border-[#1F2737] bg-white dark:bg-[#10141D] p-6 space-y-4">
            <h2 className="text-base font-semibold text-slate-950 dark:text-white">Scientific Unit Converter</h2>
            <div className="flex flex-wrap gap-1.5">
              {UNIT_CATEGORIES.map((c) => (
                <button
                  key={c.id}
                  type="button"
                  onClick={() => {
                    setUnitCat(c.id);
                    setUnitFrom(c.units[0].id);
                    setUnitTo(c.units[1].id);
                  }}
                  className={`px-3 py-1 rounded-md text-xs font-medium ${
                    unitCat === c.id ? 'bg-indigo-600 text-white' : 'border border-slate-200 dark:border-[#242D40] text-slate-600 dark:text-slate-300'
                  }`}
                >
                  {c.label}
                </button>
              ))}
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <input type="number" step="any" value={unitVal} onChange={(e) => setUnitVal(Number(e.target.value))} className="rounded-lg border border-slate-200 dark:border-[#242D40] bg-slate-50 dark:bg-[#0B0E15] px-3 py-2 font-mono text-sm" />
              <select value={unitFrom} onChange={(e) => setUnitFrom(e.target.value)} className="rounded-lg border border-slate-200 dark:border-[#242D40] bg-slate-50 dark:bg-[#0B0E15] px-3 py-2 text-xs">
                {activeUnitCat.units.map((u) => <option key={u.id} value={u.id}>{u.name}</option>)}
              </select>
              <select value={unitTo} onChange={(e) => setUnitTo(e.target.value)} className="rounded-lg border border-slate-200 dark:border-[#242D40] bg-slate-50 dark:bg-[#0B0E15] px-3 py-2 text-xs">
                {activeUnitCat.units.map((u) => <option key={u.id} value={u.id}>{u.name}</option>)}
              </select>
            </div>
            <div className="rounded-lg bg-slate-50 dark:bg-[#0B0E15] border border-slate-200 dark:border-[#1F2737] p-4 font-mono text-lg font-bold text-indigo-600 dark:text-indigo-300 tabular-nums">
              {unitVal} {unitFrom} = {Number.isFinite(convertedUnit) ? Number(convertedUnit.toPrecision(8)) : '—'} {unitTo}
            </div>
          </div>

          {/* GCD/LCM, nPr/nCr, Scientific Notation & Percentage */}
          <div className="rounded-xl border border-slate-200 dark:border-[#1F2737] bg-white dark:bg-[#10141D] p-6 space-y-5">
            <h2 className="text-base font-semibold text-slate-950 dark:text-white">Number Theory, Combinatorics & Notation</h2>

            <div className="grid grid-cols-2 gap-3 text-xs">
              <div className="space-y-1.5">
                <div className="font-medium text-slate-600 dark:text-slate-300">GCD & LCM</div>
                <div className="flex gap-2">
                  <input type="number" value={numA} onChange={(e) => setNumA(Number(e.target.value))} className="w-full rounded border border-slate-200 dark:border-[#242D40] bg-slate-50 dark:bg-[#0B0E15] px-2 py-1.5 font-mono" />
                  <input type="number" value={numB} onChange={(e) => setNumB(Number(e.target.value))} className="w-full rounded border border-slate-200 dark:border-[#242D40] bg-slate-50 dark:bg-[#0B0E15] px-2 py-1.5 font-mono" />
                </div>
                <div className="font-mono text-indigo-600 dark:text-indigo-300">
                  GCD = {gcd(numA, numB)} · LCM = {lcm(numA, numB)}
                </div>
              </div>

              <div className="space-y-1.5">
                <div className="font-medium text-slate-600 dark:text-slate-300">Permutations & Combinations</div>
                <div className="flex gap-2">
                  <input type="number" min={0} max={100} value={combN} onChange={(e) => setCombN(Number(e.target.value))} className="w-full rounded border border-slate-200 dark:border-[#242D40] bg-slate-50 dark:bg-[#0B0E15] px-2 py-1.5 font-mono" />
                  <input type="number" min={0} max={100} value={combR} onChange={(e) => setCombR(Number(e.target.value))} className="w-full rounded border border-slate-200 dark:border-[#242D40] bg-slate-50 dark:bg-[#0B0E15] px-2 py-1.5 font-mono" />
                </div>
                <div className="font-mono text-indigo-600 dark:text-indigo-300">
                  nPr = {nPr(combN, combR)} · nCr = {nCr(combN, combR)}
                </div>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3 text-xs pt-3 border-t border-slate-200 dark:border-[#1F2737]">
              <div className="space-y-1.5">
                <div className="font-medium text-slate-600 dark:text-slate-300">Scientific Notation</div>
                <input type="number" step="any" value={sciVal} onChange={(e) => setSciVal(Number(e.target.value))} className="w-full rounded border border-slate-200 dark:border-[#242D40] bg-slate-50 dark:bg-[#0B0E15] px-2 py-1.5 font-mono" />
                <div className="font-mono text-indigo-600 dark:text-indigo-300">
                  {Number.isFinite(sciVal) ? sciVal.toExponential(4) : '—'}
                </div>
              </div>

              <div className="space-y-1.5">
                <div className="font-medium text-slate-600 dark:text-slate-300">Percentage Calculator</div>
                <div className="flex gap-2">
                  <input type="number" value={pctRate} onChange={(e) => setPctRate(Number(e.target.value))} className="w-full rounded border border-slate-200 dark:border-[#242D40] bg-slate-50 dark:bg-[#0B0E15] px-2 py-1.5 font-mono" placeholder="%" />
                  <input type="number" value={pctBase} onChange={(e) => setPctBase(Number(e.target.value))} className="w-full rounded border border-slate-200 dark:border-[#242D40] bg-slate-50 dark:bg-[#0B0E15] px-2 py-1.5 font-mono" placeholder="of" />
                </div>
                <div className="font-mono text-indigo-600 dark:text-indigo-300">
                  {pctRate}% of {pctBase} = {((pctRate / 100) * pctBase).toFixed(4)}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
