import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Download, Eye, EyeOff, Plus, RotateCcw, Table2, Trash2, ZoomIn, ZoomOut } from 'lucide-react';
import {
  buildTableOfValues,
  compilePlotFunction,
  findExtremaInRange,
  findIntersections,
  findRootsInRange,
  numericalDerivative,
  type GraphFunction,
  type PlotMode,
} from '../math/graphing.ts';
import { computeDefiniteIntegral } from '../math/symbolic.ts';
import { useWorkspace } from '../context/WorkspaceContext.tsx';

const PALETTE = ['#6366f1', '#10b981', '#f59e0b', '#ec4899', '#38bdf8', '#a855f7'];

const INITIAL_FNS: GraphFunction[] = [
  { id: 'fn-1', mode: 'cartesian', expression: 'x^3 - 3*x', color: '#6366f1', visible: true, showDerivative: false },
  { id: 'fn-2', mode: 'cartesian', expression: 'sin(x)', color: '#10b981', visible: true, showDerivative: false },
];

export const GraphingCalculatorPage: React.FC = () => {
  const { preferences, notify } = useWorkspace();
  const canvasRef = useRef<HTMLCanvasElement>(null);

  const [functions, setFunctions] = useState<GraphFunction[]>(INITIAL_FNS);
  const [xMin, setXMin] = useState(-8);
  const [xMax, setXMax] = useState(8);
  const [yMin, setYMin] = useState(-5);
  const [yMax, setYMax] = useState(5);

  const [showKeyPoints, setShowKeyPoints] = useState(true);
  const [showTangent, setShowTangent] = useState(false);
  const [tangentX, setTangentX] = useState(1);
  const [showIntegral, setShowIntegral] = useState(false);
  const [intA, setIntA] = useState(-1);
  const [intB, setIntB] = useState(2);
  const [showTable, setShowTable] = useState(false);

  const [cursorCoords, setCursorCoords] = useState<{ x: number; y: number } | null>(null);
  const dragRef = useRef<{ active: boolean; startX: number; startY: number; xMin: number; xMax: number; yMin: number; yMax: number }>({
    active: false, startX: 0, startY: 0, xMin: -8, xMax: 8, yMin: -5, yMax: 5,
  });

  const compiledList = useMemo(
    () => functions.map((fn) => ({ fn, compiled: compilePlotFunction(fn) })),
    [functions]
  );

  const primaryCartesian = compiledList.find((c) => c.fn.visible && c.fn.mode === 'cartesian' && c.compiled.evalCartesian);

  // Key points analysis
  const analysis = useMemo(() => {
    const roots: { x: number; y: number; color: string }[] = [];
    const extrema: { x: number; y: number; type: 'max' | 'min'; color: string }[] = [];
    const intersections: { x: number; y: number }[] = [];

    const visibleCart = compiledList.filter((c) => c.fn.visible && c.fn.mode === 'cartesian' && c.compiled.evalCartesian);
    for (const item of visibleCart) {
      const f = item.compiled.evalCartesian!;
      findRootsInRange(f, xMin, xMax).slice(0, 12).forEach((p) => roots.push({ ...p, color: item.fn.color }));
      findExtremaInRange(f, xMin, xMax).slice(0, 10).forEach((e) => extrema.push({ ...e.point, type: e.type, color: item.fn.color }));
    }
    if (visibleCart.length >= 2) {
      const f = visibleCart[0].compiled.evalCartesian!;
      const g = visibleCart[1].compiled.evalCartesian!;
      findIntersections(f, g, xMin, xMax).slice(0, 12).forEach((p) => intersections.push(p));
    }
    return { roots, extrema, intersections };
  }, [compiledList, xMin, xMax]);

  const integralEval = useMemo(() => {
    if (!showIntegral || !primaryCartesian) return null;
    return computeDefiniteIntegral(primaryCartesian.fn.expression, intA, intB);
  }, [showIntegral, primaryCartesian, intA, intB]);

  const tableRows = useMemo(() => {
    if (!showTable || !primaryCartesian?.compiled.evalCartesian) return [];
    const step = (xMax - xMin) / 20;
    return buildTableOfValues(primaryCartesian.compiled.evalCartesian, Math.ceil(xMin), Math.floor(xMax), Math.max(0.5, Number(step.toFixed(1))));
  }, [showTable, primaryCartesian, xMin, xMax]);

  // Render high-DPI canvas
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const dpr = window.devicePixelRatio || 1;
    const rect = canvas.getBoundingClientRect();
    const width = Math.max(300, rect.width);
    const height = Math.max(300, rect.height);
    canvas.width = Math.round(width * dpr);
    canvas.height = Math.round(height * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    const isDark = preferences.theme === 'dark';
    ctx.fillStyle = isDark ? '#0B0E15' : '#ffffff';
    ctx.fillRect(0, 0, width, height);

    const toPxX = (x: number) => ((x - xMin) / (xMax - xMin)) * width;
    const toPxY = (y: number) => height - ((y - yMin) / (yMax - yMin)) * height;

    // Adaptive grid spacing
    const niceStep = (span: number) => {
      const raw = span / 10;
      const pow = Math.pow(10, Math.floor(Math.log10(raw)));
      const norm = raw / pow;
      if (norm < 1.5) return pow;
      if (norm < 3.5) return 2 * pow;
      if (norm < 7.5) return 5 * pow;
      return 10 * pow;
    };

    const stepX = niceStep(xMax - xMin);
    const stepY = niceStep(yMax - yMin);

    // Gridlines
    ctx.strokeStyle = isDark ? 'rgba(148, 163, 184, 0.12)' : 'rgba(15, 23, 42, 0.08)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    for (let x = Math.ceil(xMin / stepX) * stepX; x <= xMax; x += stepX) {
      const px = toPxX(x);
      ctx.moveTo(px, 0);
      ctx.lineTo(px, height);
    }
    for (let y = Math.ceil(yMin / stepY) * stepY; y <= yMax; y += stepY) {
      const py = toPxY(y);
      ctx.moveTo(0, py);
      ctx.lineTo(width, py);
    }
    ctx.stroke();

    // Axes
    ctx.strokeStyle = isDark ? 'rgba(226, 232, 240, 0.35)' : 'rgba(15, 23, 42, 0.4)';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    if (yMin <= 0 && yMax >= 0) {
      const py0 = toPxY(0);
      ctx.moveTo(0, py0);
      ctx.lineTo(width, py0);
    }
    if (xMin <= 0 && xMax >= 0) {
      const px0 = toPxX(0);
      ctx.moveTo(px0, 0);
      ctx.lineTo(px0, height);
    }
    ctx.stroke();

    // Axis tick labels
    ctx.fillStyle = isDark ? '#94a3b8' : '#475569';
    ctx.font = '11px "JetBrains Mono", monospace';
    const axisY = yMin <= 0 && yMax >= 0 ? Math.min(height - 16, Math.max(14, toPxY(0) + 14)) : height - 8;
    const axisX = xMin <= 0 && xMax >= 0 ? Math.min(width - 36, Math.max(6, toPxX(0) + 6)) : 6;
    for (let x = Math.ceil(xMin / stepX) * stepX; x <= xMax; x += stepX) {
      if (Math.abs(x) < 1e-9) continue;
      ctx.fillText(String(Number(x.toFixed(3))), toPxX(x) + 2, axisY);
    }
    for (let y = Math.ceil(yMin / stepY) * stepY; y <= yMax; y += stepY) {
      if (Math.abs(y) < 1e-9) continue;
      ctx.fillText(String(Number(y.toFixed(3))), axisX, toPxY(y) - 3);
    }

    // Integral shaded region for primary cartesian function
    if (showIntegral && primaryCartesian?.compiled.evalCartesian && intB > intA) {
      const f = primaryCartesian.compiled.evalCartesian;
      ctx.fillStyle = 'rgba(99, 102, 241, 0.22)';
      ctx.beginPath();
      ctx.moveTo(toPxX(intA), toPxY(0));
      const N = 160;
      for (let i = 0; i <= N; i++) {
        const xv = intA + ((intB - intA) * i) / N;
        const yv = f(xv);
        if (Number.isFinite(yv)) ctx.lineTo(toPxX(xv), toPxY(yv));
      }
      ctx.lineTo(toPxX(intB), toPxY(0));
      ctx.closePath();
      ctx.fill();
    }

    // Plot all functions
    for (const { fn, compiled } of compiledList) {
      if (!fn.visible || compiled.error) continue;

      if (fn.mode === 'cartesian' && compiled.evalCartesian) {
        const f = compiled.evalCartesian;
        ctx.strokeStyle = fn.color;
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        let started = false;
        let prevY = 0;
        const steps = Math.round(width * 1.5);
        for (let i = 0; i <= steps; i++) {
          const xv = xMin + ((xMax - xMin) * i) / steps;
          const yv = f(xv);
          if (!Number.isFinite(yv) || Math.abs(yv) > 1e5) {
            started = false;
            continue;
          }
          const px = toPxX(xv);
          const py = toPxY(yv);
          if (!started || Math.abs(py - prevY) > height * 0.85) {
            ctx.moveTo(px, py);
            started = true;
          } else {
            ctx.lineTo(px, py);
          }
          prevY = py;
        }
        ctx.stroke();

        // Optional Derivative curve
        if (fn.showDerivative) {
          ctx.save();
          ctx.setLineDash([6, 4]);
          ctx.strokeStyle = fn.color;
          ctx.globalAlpha = 0.72;
          ctx.lineWidth = 1.6;
          ctx.beginPath();
          let dStart = false;
          for (let i = 0; i <= width; i += 2) {
            const xv = xMin + ((xMax - xMin) * i) / width;
            const dy = numericalDerivative(f, xv);
            if (!Number.isFinite(dy) || Math.abs(dy) > 1e4) {
              dStart = false;
              continue;
            }
            const px = toPxX(xv);
            const py = toPxY(dy);
            if (!dStart) { ctx.moveTo(px, py); dStart = true; }
            else ctx.lineTo(px, py);
          }
          ctx.stroke();
          ctx.restore();
        }
      }

      if (fn.mode === 'polar' && compiled.evalPolar) {
        const f = compiled.evalPolar;
        ctx.strokeStyle = fn.color;
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        let started = false;
        const steps = 900;
        for (let i = 0; i <= steps; i++) {
          const theta = (4 * Math.PI * i) / steps;
          const r = f(theta);
          if (!Number.isFinite(r)) { started = false; continue; }
          const px = toPxX(r * Math.cos(theta));
          const py = toPxY(r * Math.sin(theta));
          if (!started) { ctx.moveTo(px, py); started = true; } else ctx.lineTo(px, py);
        }
        ctx.stroke();
      }

      if (fn.mode === 'parametric' && compiled.evalParametric) {
        const f = compiled.evalParametric;
        ctx.strokeStyle = fn.color;
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        let started = false;
        const steps = 700;
        for (let i = 0; i <= steps; i++) {
          const t = (4 * Math.PI * i) / steps - 2 * Math.PI;
          const pt = f(t);
          if (!Number.isFinite(pt.x) || !Number.isFinite(pt.y)) { started = false; continue; }
          const px = toPxX(pt.x);
          const py = toPxY(pt.y);
          if (!started) { ctx.moveTo(px, py); started = true; } else ctx.lineTo(px, py);
        }
        ctx.stroke();
      }
    }

    // Tangent line on primary function
    if (showTangent && primaryCartesian?.compiled.evalCartesian) {
      const f = primaryCartesian.compiled.evalCartesian;
      const y0 = f(tangentX);
      const slope = numericalDerivative(f, tangentX);
      if (Number.isFinite(y0) && Number.isFinite(slope)) {
        ctx.save();
        ctx.strokeStyle = '#f59e0b';
        ctx.lineWidth = 1.6;
        ctx.setLineDash([5, 4]);
        ctx.beginPath();
        ctx.moveTo(toPxX(xMin), toPxY(y0 + slope * (xMin - tangentX)));
        ctx.lineTo(toPxX(xMax), toPxY(y0 + slope * (xMax - tangentX)));
        ctx.stroke();
        ctx.restore();

        ctx.fillStyle = '#f59e0b';
        ctx.beginPath();
        ctx.arc(toPxX(tangentX), toPxY(y0), 4.5, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // Key points (roots, extrema, intersections)
    if (showKeyPoints) {
      for (const r of analysis.roots) {
        ctx.fillStyle = '#10b981';
        ctx.beginPath();
        ctx.arc(toPxX(r.x), toPxY(0), 4, 0, Math.PI * 2);
        ctx.fill();
      }
      for (const e of analysis.extrema) {
        ctx.fillStyle = '#a855f7';
        ctx.beginPath();
        ctx.arc(toPxX(e.x), toPxY(e.y), 4, 0, Math.PI * 2);
        ctx.fill();
      }
      for (const p of analysis.intersections) {
        ctx.fillStyle = '#f43f5e';
        ctx.beginPath();
        ctx.arc(toPxX(p.x), toPxY(p.y), 4.5, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }, [compiledList, xMin, xMax, yMin, yMax, preferences.theme, showKeyPoints, analysis, showTangent, tangentX, showIntegral, intA, intB, primaryCartesian]);

  const zoom = (factor: number) => {
    const cx = (xMin + xMax) / 2;
    const cy = (yMin + yMax) / 2;
    const hx = ((xMax - xMin) / 2) * factor;
    const hy = ((yMax - yMin) / 2) * factor;
    setXMin(cx - hx);
    setXMax(cx + hx);
    setYMin(cy - hy);
    setYMax(cy + hy);
  };

  const resetView = () => {
    setXMin(-8); setXMax(8); setYMin(-5); setYMax(5);
  };

  const addFunction = (mode: PlotMode = 'cartesian') => {
    const color = PALETTE[functions.length % PALETTE.length];
    const preset =
      mode === 'polar'
        ? { expression: '2 * cos(3 * theta)' }
        : mode === 'parametric'
          ? { expression: '3 * cos(t)', expressionY: '2 * sin(t)' }
          : { expression: 'cos(x) + 0.5*x' };
    setFunctions((prev) => [
      ...prev,
      { id: `fn-${Date.now()}`, mode, color, visible: true, showDerivative: false, ...preset },
    ]);
  };

  const exportPng = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const a = document.createElement('a');
    a.href = canvas.toDataURL('image/png');
    a.download = `calcify-graph-${Date.now()}.png`;
    a.click();
    notify('Graph exported as PNG', 'success');
  };

  const tangentStats = useMemo(() => {
    if (!showTangent || !primaryCartesian?.compiled.evalCartesian) return null;
    const y0 = primaryCartesian.compiled.evalCartesian(tangentX);
    const m = numericalDerivative(primaryCartesian.compiled.evalCartesian, tangentX);
    if (!Number.isFinite(y0) || !Number.isFinite(m)) return null;
    return { y0, m, b: y0 - m * tangentX };
  }, [showTangent, primaryCartesian, tangentX]);

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold text-slate-950 dark:text-white">Interactive Graphing Calculator</h1>
          <p className="text-sm text-slate-600 dark:text-slate-400 mt-0.5">
            Cartesian, polar, and parametric plotting · Drag to pan, scroll to zoom, inspect roots, extrema, tangents & area
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => zoom(0.75)}
            className="p-2 rounded-lg border border-slate-200 dark:border-[#242D40] bg-white dark:bg-[#10141D] text-slate-700 dark:text-slate-200 hover:border-indigo-500/60"
            title="Zoom in"
          >
            <ZoomIn className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => zoom(1.33)}
            className="p-2 rounded-lg border border-slate-200 dark:border-[#242D40] bg-white dark:bg-[#10141D] text-slate-700 dark:text-slate-200 hover:border-indigo-500/60"
            title="Zoom out"
          >
            <ZoomOut className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={resetView}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-slate-200 dark:border-[#242D40] bg-white dark:bg-[#10141D] text-xs font-medium text-slate-700 dark:text-slate-200"
          >
            <RotateCcw className="w-3.5 h-3.5" /> Reset
          </button>
          <button
            type="button"
            onClick={() => setShowTable((v) => !v)}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-slate-200 dark:border-[#242D40] bg-white dark:bg-[#10141D] text-xs font-medium text-slate-700 dark:text-slate-200"
          >
            <Table2 className="w-3.5 h-3.5" /> {showTable ? 'Hide Table' : 'Table'}
          </button>
          <button
            type="button"
            onClick={exportPng}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-xs font-semibold text-white"
          >
            <Download className="w-3.5 h-3.5" /> PNG
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* Left Expression & Analysis Panel */}
        <div className="lg:col-span-4 space-y-4">
          <div className="rounded-xl border border-slate-200 dark:border-[#1F2737] bg-white dark:bg-[#10141D] p-4 space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-slate-700 dark:text-slate-200">Expressions</span>
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={() => addFunction('cartesian')}
                  className="inline-flex items-center gap-1 px-2 py-1 rounded bg-indigo-600 hover:bg-indigo-500 text-[11px] font-medium text-white"
                >
                  <Plus className="w-3 h-3" /> y(x)
                </button>
                <button
                  type="button"
                  onClick={() => addFunction('polar')}
                  className="px-2 py-1 rounded border border-slate-200 dark:border-[#242D40] text-[11px] text-slate-600 dark:text-slate-300"
                >
                  r(θ)
                </button>
                <button
                  type="button"
                  onClick={() => addFunction('parametric')}
                  className="px-2 py-1 rounded border border-slate-200 dark:border-[#242D40] text-[11px] text-slate-600 dark:text-slate-300"
                >
                  (x(t),y(t))
                </button>
              </div>
            </div>

            <div className="space-y-2.5">
              {compiledList.map(({ fn, compiled }) => (
                <div key={fn.id} className="rounded-lg border border-slate-200 dark:border-[#242D40] bg-slate-50 dark:bg-[#0B0E15] p-2.5 space-y-2">
                  <div className="flex items-center gap-2">
                    <span className="w-2.5 h-2.5 rounded-full shrink-0" style={{ backgroundColor: fn.color }} />
                    <span className="text-[11px] font-mono text-slate-500 shrink-0">
                      {fn.mode === 'cartesian' ? 'y =' : fn.mode === 'polar' ? 'r =' : 'x(t) ='}
                    </span>
                    <input
                      value={fn.expression}
                      onChange={(e) =>
                        setFunctions((prev) =>
                          prev.map((item) => (item.id === fn.id ? { ...item, expression: e.target.value } : item))
                        )
                      }
                      className="flex-1 min-w-0 bg-transparent font-mono text-xs text-slate-900 dark:text-slate-100 focus:outline-none"
                    />
                    <button
                      type="button"
                      onClick={() =>
                        setFunctions((prev) =>
                          prev.map((item) => (item.id === fn.id ? { ...item, visible: !item.visible } : item))
                        )
                      }
                      className="p-1 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200"
                      aria-label="Toggle visibility"
                    >
                      {fn.visible ? <Eye className="w-3.5 h-3.5" /> : <EyeOff className="w-3.5 h-3.5" />}
                    </button>
                    <button
                      type="button"
                      onClick={() => setFunctions((prev) => prev.filter((item) => item.id !== fn.id))}
                      className="p-1 text-slate-400 hover:text-rose-500"
                      aria-label="Delete curve"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>

                  {fn.mode === 'parametric' && (
                    <div className="flex items-center gap-2 pl-4">
                      <span className="text-[11px] font-mono text-slate-500">y(t) =</span>
                      <input
                        value={fn.expressionY || ''}
                        onChange={(e) =>
                          setFunctions((prev) =>
                            prev.map((item) => (item.id === fn.id ? { ...item, expressionY: e.target.value } : item))
                          )
                        }
                        className="flex-1 min-w-0 bg-transparent font-mono text-xs text-slate-900 dark:text-slate-100 focus:outline-none"
                      />
                    </div>
                  )}

                  {fn.mode === 'cartesian' && (
                    <div className="flex items-center justify-between text-[11px]">
                      <label className="inline-flex items-center gap-1.5 text-slate-500 dark:text-slate-400 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={Boolean(fn.showDerivative)}
                          onChange={(e) =>
                            setFunctions((prev) =>
                              prev.map((item) => (item.id === fn.id ? { ...item, showDerivative: e.target.checked } : item))
                            )
                          }
                        />
                        Plot derivative f&apos;(x)
                      </label>
                      {compiled.error && <span className="text-rose-500 truncate max-w-[140px]">{compiled.error}</span>}
                    </div>
                  )}
                </div>
              ))}
            </div>

            {/* Quick Example Presets */}
            <div className="pt-2 border-t border-slate-200 dark:border-[#1F2737] flex flex-wrap gap-1.5">
              {[
                { label: 'y = x²', mode: 'cartesian' as PlotMode, expr: 'x^2' },
                { label: 'y = e^x', mode: 'cartesian' as PlotMode, expr: 'exp(x)' },
                { label: 'y = log(x)', mode: 'cartesian' as PlotMode, expr: 'log10(x)' },
                { label: 'Rose r=3cos(4θ)', mode: 'polar' as PlotMode, expr: '3*cos(4*theta)' },
              ].map((p) => (
                <button
                  key={p.label}
                  type="button"
                  onClick={() =>
                    setFunctions((prev) => [
                      ...prev,
                      { id: `fn-${Date.now()}`, mode: p.mode, expression: p.expr, color: PALETTE[prev.length % PALETTE.length], visible: true },
                    ])
                  }
                  className="px-2 py-1 rounded border border-slate-200 dark:border-[#242D40] text-[11px] font-mono text-slate-600 dark:text-slate-300 hover:border-indigo-500/60"
                >
                  + {p.label}
                </button>
              ))}
            </div>
          </div>

          {/* Calculus Overlays */}
          <div className="rounded-xl border border-slate-200 dark:border-[#1F2737] bg-white dark:bg-[#10141D] p-4 space-y-3 text-xs">
            <div className="font-semibold text-slate-900 dark:text-white">Inspection & Calculus Overlays</div>
            <label className="flex items-center gap-2 text-slate-700 dark:text-slate-300 cursor-pointer">
              <input type="checkbox" checked={showKeyPoints} onChange={(e) => setShowKeyPoints(e.target.checked)} />
              Highlight roots (green), extrema (purple), intersections (rose)
            </label>

            <div className="pt-2 border-t border-slate-200 dark:border-[#1F2737] space-y-2">
              <label className="flex items-center gap-2 text-slate-700 dark:text-slate-300 cursor-pointer">
                <input type="checkbox" checked={showTangent} onChange={(e) => setShowTangent(e.target.checked)} />
                Tangent line at x₀ = <span className="font-mono font-semibold">{tangentX.toFixed(2)}</span>
              </label>
              {showTangent && (
                <>
                  <input
                    type="range"
                    min={xMin}
                    max={xMax}
                    step={0.1}
                    value={tangentX}
                    onChange={(e) => setTangentX(Number(e.target.value))}
                    className="w-full accent-indigo-500"
                  />
                  {tangentStats && (
                    <div className="font-mono text-[11px] text-amber-600 dark:text-amber-400">
                      y = {tangentStats.m.toFixed(3)}x {tangentStats.b >= 0 ? '+' : '−'} {Math.abs(tangentStats.b).toFixed(3)} (slope = {tangentStats.m.toFixed(3)})
                    </div>
                  )}
                </>
              )}
            </div>

            <div className="pt-2 border-t border-slate-200 dark:border-[#1F2737] space-y-2">
              <label className="flex items-center gap-2 text-slate-700 dark:text-slate-300 cursor-pointer">
                <input type="checkbox" checked={showIntegral} onChange={(e) => setShowIntegral(e.target.checked)} />
                Shade Definite Integral ∫[a, b] f(x) dx
              </label>
              {showIntegral && (
                <div className="space-y-2">
                  <div className="grid grid-cols-2 gap-2">
                    <label className="flex items-center gap-1.5 font-mono">
                      a:
                      <input
                        type="number"
                        step="0.5"
                        value={intA}
                        onChange={(e) => setIntA(Number(e.target.value))}
                        className="w-full rounded border border-slate-200 dark:border-[#242D40] bg-slate-50 dark:bg-[#0B0E15] px-2 py-1"
                      />
                    </label>
                    <label className="flex items-center gap-1.5 font-mono">
                      b:
                      <input
                        type="number"
                        step="0.5"
                        value={intB}
                        onChange={(e) => setIntB(Number(e.target.value))}
                        className="w-full rounded border border-slate-200 dark:border-[#242D40] bg-slate-50 dark:bg-[#0B0E15] px-2 py-1"
                      />
                    </label>
                  </div>
                  {integralEval && !integralEval.error && (
                    <div className="font-mono text-indigo-600 dark:text-indigo-300">
                      Area ≈ {integralEval.value.toFixed(6)}
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Right Graph Viewport */}
        <div className="lg:col-span-8 space-y-4">
          <div className="relative rounded-xl border border-slate-200 dark:border-[#1F2737] bg-white dark:bg-[#0B0E15] overflow-hidden">
            <canvas
              ref={canvasRef}
              className="w-full h-[470px] block cursor-crosshair touch-none"
              onWheel={(e) => {
                e.preventDefault();
                zoom(e.deltaY > 0 ? 1.12 : 0.89);
              }}
              onMouseDown={(e) => {
                dragRef.current = { active: true, startX: e.clientX, startY: e.clientY, xMin, xMax, yMin, yMax };
              }}
              onMouseMove={(e) => {
                const rect = e.currentTarget.getBoundingClientRect();
                const mx = xMin + ((e.clientX - rect.left) / rect.width) * (xMax - xMin);
                const my = yMax - ((e.clientY - rect.top) / rect.height) * (yMax - yMin);
                setCursorCoords({ x: mx, y: my });
                if (dragRef.current.active) {
                  const dx = ((e.clientX - dragRef.current.startX) / rect.width) * (dragRef.current.xMax - dragRef.current.xMin);
                  const dy = ((e.clientY - dragRef.current.startY) / rect.height) * (dragRef.current.yMax - dragRef.current.yMin);
                  setXMin(dragRef.current.xMin - dx);
                  setXMax(dragRef.current.xMax - dx);
                  setYMin(dragRef.current.yMin + dy);
                  setYMax(dragRef.current.yMax + dy);
                }
              }}
              onMouseUp={() => { dragRef.current.active = false; }}
              onMouseLeave={() => { dragRef.current.active = false; setCursorCoords(null); }}
            />

            {cursorCoords && (
              <div className="absolute bottom-3 right-3 rounded-md border border-slate-200 dark:border-[#242D40] bg-white/90 dark:bg-[#10141D]/90 px-2.5 py-1 font-mono text-[11px] tabular-nums text-slate-700 dark:text-slate-200">
                ({cursorCoords.x.toFixed(3)}, {cursorCoords.y.toFixed(3)})
              </div>
            )}
          </div>

          {/* Detected Key Points Summary */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-xs">
            <div className="rounded-xl border border-slate-200 dark:border-[#1F2737] bg-white dark:bg-[#10141D] p-3.5">
              <div className="font-semibold text-emerald-600 dark:text-emerald-400">Roots / Zeros</div>
              <div className="mt-1.5 font-mono text-[11px] text-slate-600 dark:text-slate-300 space-y-0.5">
                {analysis.roots.length === 0
                  ? 'None in view'
                  : analysis.roots.slice(0, 5).map((r, i) => <div key={i}>x ≈ {r.x.toFixed(4)}</div>)}
              </div>
            </div>
            <div className="rounded-xl border border-slate-200 dark:border-[#1F2737] bg-white dark:bg-[#10141D] p-3.5">
              <div className="font-semibold text-purple-600 dark:text-purple-400">Local Extrema</div>
              <div className="mt-1.5 font-mono text-[11px] text-slate-600 dark:text-slate-300 space-y-0.5">
                {analysis.extrema.length === 0
                  ? 'None in view'
                  : analysis.extrema.slice(0, 4).map((e, i) => (
                      <div key={i}>
                        {e.type === 'max' ? 'Max' : 'Min'} ({e.x.toFixed(2)}, {e.y.toFixed(2)})
                      </div>
                    ))}
              </div>
            </div>
            <div className="rounded-xl border border-slate-200 dark:border-[#1F2737] bg-white dark:bg-[#10141D] p-3.5">
              <div className="font-semibold text-rose-600 dark:text-rose-400">Intersections (f₁ ∩ f₂)</div>
              <div className="mt-1.5 font-mono text-[11px] text-slate-600 dark:text-slate-300 space-y-0.5">
                {analysis.intersections.length === 0
                  ? 'None in view'
                  : analysis.intersections.slice(0, 4).map((p, i) => (
                      <div key={i}>
                        ({p.x.toFixed(3)}, {p.y.toFixed(3)})
                      </div>
                    ))}
              </div>
            </div>
          </div>

          {showTable && tableRows.length > 0 && (
            <div className="rounded-xl border border-slate-200 dark:border-[#1F2737] bg-white dark:bg-[#10141D] p-4">
              <div className="text-xs font-semibold text-slate-900 dark:text-white mb-2">
                Table of Values — y = {primaryCartesian?.fn.expression}
              </div>
              <div className="overflow-x-auto max-h-52">
                <table className="w-full text-xs font-mono tabular-nums">
                  <thead>
                    <tr className="border-b border-slate-200 dark:border-[#1F2737] text-slate-500">
                      <th className="py-1.5 text-left">x</th>
                      <th className="py-1.5 text-right">f(x)</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-[#181F2E]">
                    {tableRows.map((row, i) => (
                      <tr key={i}>
                        <td className="py-1 text-slate-700 dark:text-slate-300">{row.x.toFixed(2)}</td>
                        <td className="py-1 text-right text-indigo-600 dark:text-indigo-300">
                          {Number.isFinite(row.y) ? row.y.toFixed(5) : 'Undefined'}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
