import React, { useState } from 'react';
import {
  addMatrices,
  determinantMatrix,
  eigenMatrix,
  inverseMatrix,
  matrixToLatex,
  multiplyMatrices,
  rrefMatrix,
  scalarMultiply,
  solveLinearSystem,
  traceMatrix,
  transposeMatrix,
  type Matrix,
  type MatrixResult,
} from '../math/matrix.ts';
import { MathTex } from '../components/MathTex.tsx';
import { useWorkspace } from '../context/WorkspaceContext.tsx';

function resizeMatrix(M: Matrix, rows: number, cols: number): Matrix {
  return Array.from({ length: rows }, (_, i) =>
    Array.from({ length: cols }, (_, j) => (M[i]?.[j] !== undefined ? M[i][j] : i === j ? 1 : 0))
  );
}

export const MatrixCalculatorPage: React.FC = () => {
  const { addHistory, notify } = useWorkspace();

  const [rowsA, setRowsA] = useState(3);
  const [colsA, setColsA] = useState(3);
  const [matA, setMatA] = useState<Matrix>([
    [4, 1, 2],
    [1, 3, 0],
    [2, 0, 5],
  ]);

  const [rowsB, setRowsB] = useState(3);
  const [colsB, setColsB] = useState(3);
  const [matB, setMatB] = useState<Matrix>([
    [1, 0, 2],
    [0, 2, 1],
    [1, 1, 1],
  ]);

  const [vecB, setVecB] = useState<number[]>([7, 4, 9]);
  const [scalar, setScalar] = useState(2);
  const [opTitle, setOpTitle] = useState('');
  const [result, setResult] = useState<MatrixResult | null>(null);
  const [rrefRank, setRrefRank] = useState<number | null>(null);

  const handleSizeA = (r: number, c: number) => {
    setRowsA(r);
    setColsA(c);
    setMatA((prev) => resizeMatrix(prev, r, c));
    setVecB((prev) => Array.from({ length: r }, (_, i) => prev[i] ?? 1));
  };

  const handleSizeB = (r: number, c: number) => {
    setRowsB(r);
    setColsB(c);
    setMatB((prev) => resizeMatrix(prev, r, c));
  };

  const runOp = async (label: string, fn: () => MatrixResult, rankVal?: number) => {
    const res = fn();
    setOpTitle(label);
    setResult(res);
    setRrefRank(rankVal ?? null);
    if (!res.ok) {
      notify(res.error || 'Matrix operation failed', 'error');
      return;
    }
    const summary =
      res.scalar !== undefined
        ? String(Number(res.scalar.toFixed(4)))
        : res.eigenvalues
          ? `λ = [${res.eigenvalues.join(', ')}]`
          : res.vector
            ? `x = [${res.vector.map((v) => v.toFixed(3)).join(', ')}]`
            : `${res.matrix?.length}×${res.matrix?.[0]?.length} matrix`;
    await addHistory({
      tool: 'Matrix Calculator',
      subject: 'Linear Algebra',
      expression: `${label} (${rowsA}×${colsA})`,
      result: summary,
      latex: res.latex,
    });
  };

  const updateCell = (which: 'A' | 'B', r: number, c: number, val: string) => {
    const num = val === '' || val === '-' ? 0 : Number(val);
    if (!Number.isFinite(num)) return;
    const setter = which === 'A' ? setMatA : setMatB;
    setter((prev) => prev.map((row, ri) => (ri === r ? row.map((v, ci) => (ci === c ? num : v)) : row)));
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-bold text-slate-950 dark:text-white">Matrix & Linear Algebra Calculator</h1>
        <p className="text-sm text-slate-600 dark:text-slate-400 mt-0.5">
          Determinants, Gauss-Jordan inverses, RREF & rank, eigenvalues/eigenvectors, and linear systems Ax = b
        </p>
      </div>

      {/* Matrix Editors */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Matrix A */}
        <div className="rounded-xl border border-slate-200 dark:border-[#1F2737] bg-white dark:bg-[#10141D] p-5 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-semibold text-slate-900 dark:text-white">Matrix A</h2>
            <div className="flex items-center gap-2 text-xs font-mono">
              <select
                value={rowsA}
                onChange={(e) => handleSizeA(Number(e.target.value), colsA)}
                className="rounded border border-slate-200 dark:border-[#242D40] bg-slate-50 dark:bg-[#0B0E15] px-2 py-1"
              >
                {[2, 3, 4, 5].map((n) => (
                  <option key={n} value={n}>{n} rows</option>
                ))}
              </select>
              <span>×</span>
              <select
                value={colsA}
                onChange={(e) => handleSizeA(rowsA, Number(e.target.value))}
                className="rounded border border-slate-200 dark:border-[#242D40] bg-slate-50 dark:bg-[#0B0E15] px-2 py-1"
              >
                {[2, 3, 4, 5].map((n) => (
                  <option key={n} value={n}>{n} cols</option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid gap-2" style={{ gridTemplateColumns: `repeat(${colsA}, minmax(0, 1fr))` }}>
            {matA.map((row, r) =>
              row.map((val, c) => (
                <input
                  key={`a-${r}-${c}`}
                  type="number"
                  step="any"
                  value={val}
                  onChange={(e) => updateCell('A', r, c, e.target.value)}
                  className="w-full rounded-lg border border-slate-200 dark:border-[#242D40] bg-slate-50 dark:bg-[#0B0E15] px-2 py-2 text-center font-mono text-sm tabular-nums text-slate-900 dark:text-white focus:outline-none focus:border-indigo-500"
                />
              ))
            )}
          </div>

          <div className="pt-2 border-t border-slate-200 dark:border-[#1F2737] flex flex-wrap gap-2">
            <button type="button" onClick={() => runOp('det(A)', () => determinantMatrix(matA))} className="px-3 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-xs font-medium text-white">
              Determinant
            </button>
            <button type="button" onClick={() => runOp('A⁻¹ (Inverse)', () => inverseMatrix(matA))} className="px-3 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-xs font-medium text-white">
              Inverse A⁻¹
            </button>
            <button type="button" onClick={() => runOp('Eigenvalues & Eigenvectors', () => eigenMatrix(matA))} className="px-3 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-xs font-medium text-white">
              Eigenvalues
            </button>
            <button
              type="button"
              onClick={() => {
                const rr = rrefMatrix(matA);
                runOp('RREF & Rank(A)', () => ({ ok: true, matrix: rr.rref, steps: rr.steps, latex: rr.latex }), rr.rank);
              }}
              className="px-3 py-1.5 rounded-lg border border-slate-200 dark:border-[#242D40] text-xs font-medium text-slate-700 dark:text-slate-200 hover:border-indigo-500/60"
            >
              RREF / Rank
            </button>
            <button type="button" onClick={() => runOp('Aᵀ (Transpose)', () => transposeMatrix(matA))} className="px-3 py-1.5 rounded-lg border border-slate-200 dark:border-[#242D40] text-xs font-medium text-slate-700 dark:text-slate-200 hover:border-indigo-500/60">
              Transpose
            </button>
            <button type="button" onClick={() => runOp('tr(A)', () => traceMatrix(matA))} className="px-3 py-1.5 rounded-lg border border-slate-200 dark:border-[#242D40] text-xs font-medium text-slate-700 dark:text-slate-200 hover:border-indigo-500/60">
              Trace
            </button>
          </div>
        </div>

        {/* Matrix B & Linear System Vector b */}
        <div className="rounded-xl border border-slate-200 dark:border-[#1F2737] bg-white dark:bg-[#10141D] p-5 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-semibold text-slate-900 dark:text-white">Matrix B & Binary Operations</h2>
            <div className="flex items-center gap-2 text-xs font-mono">
              <select
                value={rowsB}
                onChange={(e) => handleSizeB(Number(e.target.value), colsB)}
                className="rounded border border-slate-200 dark:border-[#242D40] bg-slate-50 dark:bg-[#0B0E15] px-2 py-1"
              >
                {[2, 3, 4, 5].map((n) => (
                  <option key={n} value={n}>{n} rows</option>
                ))}
              </select>
              <span>×</span>
              <select
                value={colsB}
                onChange={(e) => handleSizeB(rowsB, Number(e.target.value))}
                className="rounded border border-slate-200 dark:border-[#242D40] bg-slate-50 dark:bg-[#0B0E15] px-2 py-1"
              >
                {[2, 3, 4, 5].map((n) => (
                  <option key={n} value={n}>{n} cols</option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid gap-2" style={{ gridTemplateColumns: `repeat(${colsB}, minmax(0, 1fr))` }}>
            {matB.map((row, r) =>
              row.map((val, c) => (
                <input
                  key={`b-${r}-${c}`}
                  type="number"
                  step="any"
                  value={val}
                  onChange={(e) => updateCell('B', r, c, e.target.value)}
                  className="w-full rounded-lg border border-slate-200 dark:border-[#242D40] bg-slate-50 dark:bg-[#0B0E15] px-2 py-2 text-center font-mono text-sm tabular-nums text-slate-900 dark:text-white focus:outline-none focus:border-indigo-500"
                />
              ))
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-slate-200 dark:border-[#1F2737]">
            <button type="button" onClick={() => runOp('A + B', () => addMatrices(matA, matB, 1))} className="px-3 py-1.5 rounded-lg border border-slate-200 dark:border-[#242D40] text-xs font-medium text-slate-700 dark:text-slate-200 hover:border-indigo-500/60">
              A + B
            </button>
            <button type="button" onClick={() => runOp('A − B', () => addMatrices(matA, matB, -1))} className="px-3 py-1.5 rounded-lg border border-slate-200 dark:border-[#242D40] text-xs font-medium text-slate-700 dark:text-slate-200 hover:border-indigo-500/60">
              A − B
            </button>
            <button type="button" onClick={() => runOp('A × B', () => multiplyMatrices(matA, matB))} className="px-3 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-xs font-medium text-white">
              A × B
            </button>
            <div className="flex items-center gap-1 ml-auto">
              <input
                type="number"
                value={scalar}
                onChange={(e) => setScalar(Number(e.target.value))}
                className="w-16 rounded border border-slate-200 dark:border-[#242D40] bg-slate-50 dark:bg-[#0B0E15] px-2 py-1 text-center font-mono text-xs"
              />
              <button type="button" onClick={() => runOp(`${scalar} · A`, () => scalarMultiply(matA, scalar))} className="px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-[#242D40] text-xs font-medium">
                k·A
              </button>
            </div>
          </div>

          {/* Linear System Ax = b */}
          <div className="pt-3 border-t border-slate-200 dark:border-[#1F2737] space-y-2">
            <div className="flex items-center justify-between text-xs">
              <span className="font-medium text-slate-700 dark:text-slate-300">Solve Linear System Ax = b (Vector b)</span>
              <button
                type="button"
                onClick={() => runOp('Solve Ax = b', () => solveLinearSystem(matA, vecB))}
                className="px-3 py-1 rounded bg-slate-900 dark:bg-indigo-600 text-white text-xs font-medium"
              >
                Solve Ax = b
              </button>
            </div>
            <div className="flex gap-2">
              {vecB.map((val, i) => (
                <input
                  key={i}
                  type="number"
                  step="any"
                  value={val}
                  onChange={(e) => setVecB((prev) => prev.map((v, idx) => (idx === i ? Number(e.target.value) : v)))}
                  aria-label={`b_${i + 1}`}
                  className="w-full rounded-lg border border-slate-200 dark:border-[#242D40] bg-slate-50 dark:bg-[#0B0E15] px-2 py-1.5 text-center font-mono text-xs"
                />
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Result Output */}
      {result && (
        <div className="rounded-xl border border-slate-200 dark:border-[#1F2737] bg-white dark:bg-[#10141D] p-6 space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-base font-semibold text-slate-950 dark:text-white">Result: {opTitle}</h3>
            {rrefRank !== null && (
              <span className="font-mono text-xs text-indigo-600 dark:text-indigo-400">rank(A) = {rrefRank}</span>
            )}
          </div>

          {result.ok ? (
            <>
              <div className="rounded-xl border border-indigo-500/30 bg-indigo-50/50 dark:bg-[#131829] p-5 overflow-x-auto text-slate-950 dark:text-white">
                <MathTex tex={result.latex} block />
              </div>

              {result.eigenvectors && (
                <div className="space-y-1 text-xs font-mono text-slate-700 dark:text-slate-300">
                  <div className="font-semibold text-slate-900 dark:text-white font-sans">Normalized Eigenvectors:</div>
                  {result.eigenvectors.map((vec, i) => (
                    <div key={i}>
                      v_{i + 1} (for λ_{i + 1} = {result.eigenvalues?.[i]}): [{vec.join(', ')}]ᵀ
                    </div>
                  ))}
                </div>
              )}

              <div className="space-y-1.5 pt-2 border-t border-slate-200 dark:border-[#1F2737]">
                <div className="text-xs font-semibold text-slate-500 dark:text-slate-400">Step-by-Step Operations</div>
                <ol className="space-y-1 text-xs font-mono text-slate-700 dark:text-slate-300">
                  {result.steps.map((s, idx) => (
                    <li key={idx}>
                      {idx + 1}. {s}
                    </li>
                  ))}
                </ol>
              </div>
            </>
          ) : (
            <p className="text-sm text-rose-600 dark:text-rose-400">{result.error}</p>
          )}
        </div>
      )}

      {/* Current Matrix LaTeX Preview */}
      <div className="rounded-xl border border-slate-200 dark:border-[#1F2737] bg-white dark:bg-[#10141D] p-4 flex flex-wrap items-center gap-8 text-xs text-slate-500">
        <div>
          <span className="mr-2">A =</span>
          <MathTex tex={matrixToLatex(matA)} />
        </div>
        <div>
          <span className="mr-2">B =</span>
          <MathTex tex={matrixToLatex(matB)} />
        </div>
      </div>
    </div>
  );
};
