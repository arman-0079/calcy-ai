import React, { useEffect, useMemo, useState } from 'react';
import { Copy, Delete, Download, RotateCcw, Sparkles } from 'lucide-react';
import { evaluateScientific } from '../math/scientific.ts';
import { MathTex } from '../components/MathTex.tsx';
import { useWorkspace } from '../context/WorkspaceContext.tsx';
import type { AngleMode } from '../types.ts';

interface KeyDef {
  label: string;
  insert: string;
  kind?: 'num' | 'op' | 'fn' | 'action' | 'eq';
}

const SCIENTIFIC_KEYS: KeyDef[] = [
  { label: 'sin', insert: 'sin(', kind: 'fn' },
  { label: 'cos', insert: 'cos(', kind: 'fn' },
  { label: 'tan', insert: 'tan(', kind: 'fn' },
  { label: 'ln', insert: 'ln(', kind: 'fn' },
  { label: 'log₁₀', insert: 'log10(', kind: 'fn' },
  { label: 'asin', insert: 'asin(', kind: 'fn' },
  { label: 'acos', insert: 'acos(', kind: 'fn' },
  { label: 'atan', insert: 'atan(', kind: 'fn' },
  { label: 'sinh', insert: 'sinh(', kind: 'fn' },
  { label: 'cosh', insert: 'cosh(', kind: 'fn' },
  { label: 'tanh', insert: 'tanh(', kind: 'fn' },
  { label: 'x²', insert: '^2', kind: 'fn' },
  { label: 'x³', insert: '^3', kind: 'fn' },
  { label: 'xʸ', insert: '^', kind: 'fn' },
  { label: '√x', insert: 'sqrt(', kind: 'fn' },
  { label: 'n!', insert: '!', kind: 'fn' },
  { label: '|x|', insert: 'abs(', kind: 'fn' },
  { label: 'mod', insert: ' mod ', kind: 'fn' },
  { label: 'π', insert: 'pi', kind: 'fn' },
  { label: 'e', insert: 'e', kind: 'fn' },
  { label: 'i', insert: 'i', kind: 'fn' },
  { label: 'nCr', insert: 'nCr(', kind: 'fn' },
  { label: 'nPr', insert: 'nPr(', kind: 'fn' },
  { label: '(', insert: '(', kind: 'op' },
  { label: ')', insert: ')', kind: 'op' },
];

const MAIN_KEYPAD: KeyDef[] = [
  { label: '7', insert: '7', kind: 'num' },
  { label: '8', insert: '8', kind: 'num' },
  { label: '9', insert: '9', kind: 'num' },
  { label: '÷', insert: '/', kind: 'op' },
  { label: '4', insert: '4', kind: 'num' },
  { label: '5', insert: '5', kind: 'num' },
  { label: '6', insert: '6', kind: 'num' },
  { label: '×', insert: '*', kind: 'op' },
  { label: '1', insert: '1', kind: 'num' },
  { label: '2', insert: '2', kind: 'num' },
  { label: '3', insert: '3', kind: 'num' },
  { label: '−', insert: '-', kind: 'op' },
  { label: '0', insert: '0', kind: 'num' },
  { label: '.', insert: '.', kind: 'num' },
  { label: '%', insert: '%', kind: 'op' },
  { label: '+', insert: '+', kind: 'op' },
];

export const ScientificCalculatorPage: React.FC = () => {
  const {
    preferences,
    updatePreferences,
    history,
    addHistory,
    notify,
    pendingCalcExpression,
    clearPendingCalcExpression,
    sendToAISolver,
  } = useWorkspace();

  const [expr, setExpr] = useState('sin(30) + cos(60) + sqrt(81)');
  const [angleMode, setAngleMode] = useState<AngleMode>(preferences.angleMode);
  const [ans, setAns] = useState<number>(0);
  const [memory, setMemory] = useState<number>(0);
  const [showFraction, setShowFraction] = useState(false);
  const [showSci, setShowSci] = useState(false);
  const [committedResult, setCommittedResult] = useState<string | null>(null);

  useEffect(() => {
    if (pendingCalcExpression) {
      setExpr(pendingCalcExpression);
      clearPendingCalcExpression();
    }
  }, [pendingCalcExpression, clearPendingCalcExpression]);

  const liveEval = useMemo(
    () => evaluateScientific(expr, angleMode, preferences.precision, ans, memory),
    [expr, angleMode, preferences.precision, ans, memory]
  );

  const handleEvaluate = async () => {
    const res = evaluateScientific(expr, angleMode, preferences.precision, ans, memory);
    if (!res.ok) {
      notify(res.error || 'Invalid expression', 'error');
      return;
    }
    setCommittedResult(res.formatted);
    if (typeof res.numericValue === 'number' && Number.isFinite(res.numericValue)) {
      setAns(res.numericValue);
    }
    await addHistory({
      tool: 'Scientific Calculator',
      subject: res.isComplex ? 'Complex Numbers' : 'Scientific Computing',
      expression: expr,
      result: res.formatted,
      latex: `${res.latexInput} = ${res.latexResult}`,
    });
  };

  // Keyboard support when not focused on another page modal
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.tagName === 'SELECT')) {
        return;
      }
      if (e.key === 'Enter' || e.key === '=') {
        e.preventDefault();
        handleEvaluate();
      } else if (e.key === 'Backspace') {
        setExpr((s) => s.slice(0, -1));
      } else if (e.key === 'Escape') {
        setExpr('');
        setCommittedResult(null);
      } else if (/^[0-9+\-*/().^%!]$/.test(e.key)) {
        setExpr((s) => s + e.key);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });

  const handleToggleAngle = (mode: AngleMode) => {
    setAngleMode(mode);
    updatePreferences({ angleMode: mode });
  };

  const handleMemory = (op: 'MC' | 'MR' | 'M+' | 'M-' | 'MS') => {
    const currentVal = liveEval.ok && typeof liveEval.numericValue === 'number' ? liveEval.numericValue : ans;
    if (op === 'MC') {
      setMemory(0);
      notify('Memory cleared', 'info');
    } else if (op === 'MR') {
      setExpr((s) => (s ? `${s}${memory}` : String(memory)));
    } else if (op === 'MS') {
      setMemory(currentVal);
      notify(`Stored ${currentVal} in M`, 'success');
    } else if (op === 'M+') {
      setMemory((m) => m + currentVal);
      notify(`Added ${currentVal} to M`, 'success');
    } else if (op === 'M-') {
      setMemory((m) => m - currentVal);
      notify(`Subtracted ${currentVal} from M`, 'success');
    }
  };

  const handleCopyResult = async () => {
    const val = committedResult ?? liveEval.formatted;
    if (!val) return;
    try {
      await navigator.clipboard.writeText(val);
      notify('Result copied to clipboard', 'success');
    } catch {
      notify('Clipboard unavailable', 'error');
    }
  };

  const handleExportHistory = () => {
    const calcItems = history.filter((h) => h.tool === 'Scientific Calculator');
    const txt = calcItems.map((h) => `${h.expression} = ${h.result}  (${h.createdAt})`).join('\n');
    const blob = new Blob([txt || `${expr} = ${liveEval.formatted}`], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `calcify-calculations-${Date.now()}.txt`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const calcHistory = history.filter((h) => h.tool === 'Scientific Calculator').slice(0, 14);
  const displayedPrimary =
    liveEval.ok
      ? showFraction && liveEval.fraction
        ? liveEval.fraction
        : showSci && liveEval.scientific
          ? liveEval.scientific
          : liveEval.formatted
      : committedResult || '—';

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold text-slate-950 dark:text-white">Scientific Calculator</h1>
          <p className="text-sm text-slate-600 dark:text-slate-400 mt-0.5">
            Deterministic math.js expression engine · Complex numbers, fractions, trigonometry, logs & keyboard input
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center p-1 rounded-lg bg-slate-200/70 dark:bg-[#10141D] border border-slate-200 dark:border-[#1F2737]">
            {(['DEG', 'RAD'] as AngleMode[]).map((m) => (
              <button
                key={m}
                type="button"
                onClick={() => handleToggleAngle(m)}
                className={`px-3 py-1 rounded-md text-xs font-mono font-semibold transition-colors ${
                  angleMode === m
                    ? 'bg-indigo-600 text-white'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                {m}
              </button>
            ))}
          </div>
          <button
            type="button"
            onClick={() => setShowFraction((v) => !v)}
            className={`px-3 py-1.5 rounded-lg border text-xs font-medium transition-colors ${
              showFraction
                ? 'border-indigo-500 bg-indigo-50 dark:bg-indigo-950/40 text-indigo-700 dark:text-indigo-300'
                : 'border-slate-200 dark:border-[#242D40] text-slate-600 dark:text-slate-300'
            }`}
          >
            a/b Fraction
          </button>
          <button
            type="button"
            onClick={() => setShowSci((v) => !v)}
            className={`px-3 py-1.5 rounded-lg border text-xs font-medium transition-colors ${
              showSci
                ? 'border-indigo-500 bg-indigo-50 dark:bg-indigo-950/40 text-indigo-700 dark:text-indigo-300'
                : 'border-slate-200 dark:border-[#242D40] text-slate-600 dark:text-slate-300'
            }`}
          >
            Sci Notation
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Main Calculator Body */}
        <div className="lg:col-span-8 rounded-xl border border-slate-200 dark:border-[#1F2737] bg-white dark:bg-[#10141D] p-5 space-y-5">
          {/* Display Panel */}
          <div className="rounded-xl border border-slate-200 dark:border-[#1F2737] bg-slate-50 dark:bg-[#090B10] p-4 space-y-3">
            <div className="flex items-center justify-between text-[11px] font-mono text-slate-500 dark:text-slate-400">
              <span>
                MODE: {angleMode} · M = {Number(memory.toFixed(4))} · Ans = {Number(ans.toFixed(4))}
              </span>
              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={handleCopyResult}
                  className="inline-flex items-center gap-1 hover:text-indigo-500"
                >
                  <Copy className="w-3 h-3" /> Copy
                </button>
                <button
                  type="button"
                  onClick={() => sendToAISolver(`Evaluate and explain step by step: ${expr}`)}
                  className="inline-flex items-center gap-1 text-indigo-600 dark:text-indigo-400 hover:underline"
                >
                  <Sparkles className="w-3 h-3" /> Explain Steps
                </button>
              </div>
            </div>

            {liveEval.latexInput && (
              <div className="min-h-7 text-right text-slate-600 dark:text-slate-400 overflow-x-auto">
                <MathTex tex={liveEval.latexInput} />
              </div>
            )}

            <input
              value={expr}
              onChange={(e) => setExpr(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.preventDefault();
                  handleEvaluate();
                }
              }}
              aria-label="Mathematical expression"
              placeholder="Type expression, e.g., (3+4i)*(2-i), 5! / nCr(5,2), sin(45)^2"
              className="w-full bg-transparent text-right font-mono text-lg text-slate-900 dark:text-slate-100 placeholder-slate-400 focus:outline-none"
            />

            <div className="pt-2 border-t border-slate-200 dark:border-[#1B2231] flex items-baseline justify-between gap-4">
              <span className="text-xs text-slate-500">
                {liveEval.ok ? (liveEval.isComplex ? 'Complex Result' : 'Live Result') : 'Error'}
              </span>
              {liveEval.ok ? (
                <div className="text-right">
                  <div className="font-mono text-3xl font-bold tabular-nums text-slate-950 dark:text-white break-all">
                    {displayedPrimary}
                  </div>
                  <div className="flex justify-end gap-4 mt-1 text-[11px] font-mono text-slate-500 dark:text-slate-400">
                    {liveEval.fraction && <span>Fraction: {liveEval.fraction}</span>}
                    {liveEval.scientific && <span>Sci: {liveEval.scientific}</span>}
                  </div>
                </div>
              ) : (
                <span className="text-xs text-rose-500 font-mono">{liveEval.error}</span>
              )}
            </div>
          </div>

          {/* Memory & Action Bar */}
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap gap-1.5">
              {(['MC', 'MR', 'M+', 'M-', 'MS'] as const).map((op) => (
                <button
                  key={op}
                  type="button"
                  onClick={() => handleMemory(op)}
                  className="px-3 py-1.5 rounded-lg border border-slate-200 dark:border-[#242D40] bg-slate-50 dark:bg-[#141A26] font-mono text-xs font-medium text-slate-700 dark:text-slate-300 hover:border-indigo-500/60"
                >
                  {op}
                </button>
              ))}
              <button
                type="button"
                onClick={() => setExpr((s) => `${s}Ans`)}
                className="px-3 py-1.5 rounded-lg border border-slate-200 dark:border-[#242D40] bg-slate-50 dark:bg-[#141A26] font-mono text-xs font-medium text-slate-700 dark:text-slate-300 hover:border-indigo-500/60"
              >
                Ans
              </button>
            </div>

            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => setExpr((s) => s.slice(0, -1))}
                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-slate-200 dark:border-[#242D40] text-xs font-medium text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-[#161C29]"
              >
                <Delete className="w-3.5 h-3.5" /> Back
              </button>
              <button
                type="button"
                onClick={() => { setExpr(''); setCommittedResult(null); }}
                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-rose-500/30 text-xs font-medium text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/30"
              >
                <RotateCcw className="w-3.5 h-3.5" /> Clear
              </button>
            </div>
          </div>

          {/* Scientific Functions Grid */}
          <div className="grid grid-cols-5 gap-2">
            {SCIENTIFIC_KEYS.map((k) => (
              <button
                key={k.label}
                type="button"
                onClick={() => setExpr((s) => s + k.insert)}
                className="py-2.5 px-2 rounded-lg border border-slate-200 dark:border-[#212A3C] bg-slate-50 dark:bg-[#141A26] hover:border-indigo-500/60 font-mono text-xs font-medium text-slate-800 dark:text-slate-200 transition-colors"
              >
                {k.label}
              </button>
            ))}
          </div>

          {/* Numeric & Primary Operators Grid */}
          <div className="grid grid-cols-4 gap-2">
            {MAIN_KEYPAD.map((k) => (
              <button
                key={k.label}
                type="button"
                onClick={() => setExpr((s) => s + k.insert)}
                className={`py-3.5 rounded-lg font-mono text-base font-semibold transition-colors ${
                  k.kind === 'op'
                    ? 'bg-indigo-50 dark:bg-[#182038] border border-indigo-200 dark:border-indigo-500/30 text-indigo-700 dark:text-indigo-300 hover:bg-indigo-100 dark:hover:bg-[#1E2846]'
                    : 'bg-white dark:bg-[#161C29] border border-slate-200 dark:border-[#242D40] text-slate-900 dark:text-white hover:border-indigo-500/50'
                }`}
              >
                {k.label}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={handleEvaluate}
            className="w-full py-3.5 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-sm font-semibold text-white transition-colors"
          >
            Evaluate (=)
          </button>
        </div>

        {/* History & Quick Presets Column */}
        <div className="lg:col-span-4 space-y-5">
          <div className="rounded-xl border border-slate-200 dark:border-[#1F2737] bg-white dark:bg-[#10141D] p-5 space-y-3">
            <h2 className="text-sm font-semibold text-slate-900 dark:text-white">Quick Engineering Expressions</h2>
            <div className="space-y-1.5">
              {[
                { label: 'Complex multiplication', expr: '(3 + 4i) * (2 - 5i)' },
                { label: 'Combinatorics nCr', expr: 'nCr(10, 3) / 2^10' },
                { label: 'Hyperbolic identity', expr: 'cosh(2)^2 - sinh(2)^2' },
                { label: 'Logarithm & Euler e', expr: 'ln(e^5) + log10(1000)' },
                { label: 'Factorial ratio', expr: '8! / (5! * 3!)' },
              ].map((p) => (
                <button
                  key={p.label}
                  type="button"
                  onClick={() => setExpr(p.expr)}
                  className="w-full flex items-center justify-between px-3 py-2 rounded-lg border border-slate-200 dark:border-[#1F2737] hover:border-indigo-500/50 text-left transition-colors"
                >
                  <span className="text-xs text-slate-700 dark:text-slate-300">{p.label}</span>
                  <span className="font-mono text-[11px] text-indigo-600 dark:text-indigo-400 truncate max-w-[140px]">
                    {p.expr}
                  </span>
                </button>
              ))}
            </div>
          </div>

          <div className="rounded-xl border border-slate-200 dark:border-[#1F2737] bg-white dark:bg-[#10141D] p-5 space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-semibold text-slate-900 dark:text-white">Recent Tape</h2>
              <button
                type="button"
                onClick={handleExportHistory}
                className="inline-flex items-center gap-1 text-xs text-indigo-600 dark:text-indigo-400 hover:underline"
              >
                <Download className="w-3.5 h-3.5" /> Export
              </button>
            </div>
            {calcHistory.length === 0 ? (
              <p className="text-xs text-slate-500 py-4 text-center">Press Evaluate (=) to log calculations here.</p>
            ) : (
              <ul className="divide-y divide-slate-200 dark:divide-[#1F2737] max-h-72 overflow-y-auto">
                {calcHistory.map((item) => (
                  <li key={item.id}>
                    <button
                      type="button"
                      onClick={() => setExpr(item.expression)}
                      className="w-full py-2.5 text-left hover:bg-slate-50 dark:hover:bg-[#161C29] px-1 rounded transition-colors"
                    >
                      <div className="font-mono text-xs text-slate-500 truncate">{item.expression}</div>
                      <div className="font-mono text-sm font-semibold text-slate-900 dark:text-white tabular-nums">
                        = {item.result}
                      </div>
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
