import React, { useMemo, useState } from 'react';
import { Download, Upload } from 'lucide-react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  ComposedChart,
  Line,
  ResponsiveContainer,
  Scatter,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  binomialCdf,
  binomialPmf,
  computeCorrelationRegression,
  computeDescriptiveStats,
  computeGroupedStats,
  exponentialCdf,
  exponentialPdf,
  gammaPdf,
  normalCdf,
  normalPdf,
  parseCsvNumbers,
  poissonCdf,
  poissonPmf,
  runChiSquareGOF,
  runOneSampleTTest,
  runOneSampleZTest,
  runOneWayAnova,
  runTwoSampleTTest,
  type GroupedRow,
  type HypothesisTestResult,
} from '../math/statistics.ts';
import { MathTex } from '../components/MathTex.tsx';
import { useWorkspace } from '../context/WorkspaceContext.tsx';

type StatTab = 'descriptive' | 'regression' | 'distributions' | 'hypothesis';
type DistType = 'binomial' | 'poisson' | 'normal' | 'exponential' | 'gamma';
type TestType = 'z-one' | 't-one' | 't-two' | 'chi2' | 'anova';

function parseList(str: string): number[] {
  return str
    .split(/[,\s;]+/)
    .map((s) => Number(s.trim()))
    .filter((n) => Number.isFinite(n));
}

export const StatisticsLabPage: React.FC = () => {
  const { notify } = useWorkspace();
  const [tab, setTab] = useState<StatTab>('descriptive');

  // Descriptive state
  const [dataMode, setDataMode] = useState<'ungrouped' | 'grouped'>('ungrouped');
  const [rawData, setRawData] = useState('42, 48, 51, 53, 55, 55, 58, 61, 63, 66, 70, 74');
  const [groupedRows, setGroupedRows] = useState<GroupedRow[]>([
    { lower: 0, upper: 10, freq: 5 },
    { lower: 10, upper: 20, freq: 12 },
    { lower: 20, upper: 30, freq: 18 },
    { lower: 30, upper: 40, freq: 10 },
    { lower: 40, upper: 50, freq: 5 },
  ]);

  // Correlation & Regression state
  const [xInput, setXInput] = useState('1, 2, 3, 4, 5, 6, 7, 8');
  const [yInput, setYInput] = useState('2.4, 4.1, 5.8, 8.2, 10.1, 12.6, 14.3, 16.5');

  // Probability Distributions state
  const [dist, setDist] = useState<DistType>('binomial');
  const [binN, setBinN] = useState(12);
  const [binP, setBinP] = useState(0.4);
  const [binK, setBinK] = useState(5);
  const [poisLam, setPoisLam] = useState(4);
  const [poisK, setPoisK] = useState(3);
  const [normMu, setNormMu] = useState(100);
  const [normSig, setNormSig] = useState(15);
  const [normX, setNormX] = useState(115);
  const [expLam, setExpLam] = useState(0.5);
  const [expX, setExpX] = useState(2);
  const [gamAlpha, setGamAlpha] = useState(3);
  const [gamBeta, setGamBeta] = useState(1);
  const [gamX, setGamX] = useState(2.5);

  // Hypothesis Testing state
  const [testType, setTestType] = useState<TestType>('t-one');
  const [alpha, setAlpha] = useState(0.05);
  const [tail, setTail] = useState<'two' | 'right' | 'left'>('two');
  const [zSampleMean, setZSampleMean] = useState(104.5);
  const [zPopMean, setZPopMean] = useState(100);
  const [zPopSd, setZPopSd] = useState(12);
  const [zN, setZN] = useState(36);
  const [tSample1, setTSample1] = useState('10.2, 9.8, 10.5, 10.1, 10.6, 9.9, 10.4, 10.3');
  const [tMu0, setTMu0] = useState(10.0);
  const [tSample2, setTSample2] = useState('9.5, 9.7, 9.3, 9.9, 9.6, 9.4, 9.8, 9.2');
  const [chiObs, setChiObs] = useState('22, 17, 20, 14, 25, 22');
  const [chiExp, setChiExp] = useState('20, 20, 20, 20, 20, 20');
  const [anovaG1, setAnovaG1] = useState('82, 85, 88, 84, 86');
  const [anovaG2, setAnovaG2] = useState('76, 79, 81, 78, 75');
  const [anovaG3, setAnovaG3] = useState('90, 92, 89, 94, 91');

  // Computations
  const descStats = useMemo(() => {
    try {
      return { data: computeDescriptiveStats(parseList(rawData)), error: '' };
    } catch (e) {
      return { data: null, error: e instanceof Error ? e.message : 'Invalid data' };
    }
  }, [rawData]);

  const groupedStats = useMemo(() => {
    try {
      return { data: computeGroupedStats(groupedRows), error: '' };
    } catch (e) {
      return { data: null, error: e instanceof Error ? e.message : 'Invalid grouped data' };
    }
  }, [groupedRows]);

  const histogramData = useMemo(() => {
    if (dataMode === 'grouped') {
      return groupedRows.map((r) => ({ bin: `${r.lower}-${r.upper}`, count: r.freq }));
    }
    const vals = parseList(rawData);
    if (vals.length === 0) return [];
    const min = Math.min(...vals);
    const max = Math.max(...vals);
    const bins = Math.min(8, Math.max(4, Math.ceil(Math.sqrt(vals.length))));
    const width = max === min ? 1 : (max - min) / bins;
    return Array.from({ length: bins }, (_, i) => {
      const lo = min + i * width;
      const hi = lo + width;
      const count = vals.filter((v) => (i === bins - 1 ? v >= lo && v <= hi : v >= lo && v < hi)).length;
      return { bin: `${lo.toFixed(1)}–${hi.toFixed(1)}`, count };
    });
  }, [dataMode, rawData, groupedRows]);

  const regStats = useMemo(() => {
    try {
      const xs = parseList(xInput);
      const ys = parseList(yInput);
      const res = computeCorrelationRegression(xs, ys);
      const chart = xs
        .slice(0, res.n)
        .map((x, i) => ({
          x,
          y: ys[i],
          linearFit: Number((res.intercept + res.slope * x).toFixed(4)),
          quadFit: res.quadCoeffs
            ? Number((res.quadCoeffs.a * x * x + res.quadCoeffs.b * x + res.quadCoeffs.c).toFixed(4))
            : undefined,
        }))
        .sort((a, b) => a.x - b.x);
      return { res, chart, error: '' };
    } catch (e) {
      return { res: null, chart: [], error: e instanceof Error ? e.message : 'Invalid paired data' };
    }
  }, [xInput, yInput]);

  const distChart = useMemo(() => {
    if (dist === 'binomial') {
      const pts = Array.from({ length: Math.min(binN + 1, 40) }, (_, k) => ({
        x: String(k),
        p: Number(binomialPmf(k, binN, binP).toFixed(5)),
      }));
      return {
        points: pts,
        exactLabel: `P(X = ${binK})`,
        exactVal: binomialPmf(binK, binN, binP),
        cdfLabel: `P(X ≤ ${binK})`,
        cdfVal: binomialCdf(binK, binN, binP),
        mean: binN * binP,
        variance: binN * binP * (1 - binP),
      };
    }
    if (dist === 'poisson') {
      const maxK = Math.max(12, Math.ceil(poisLam * 3));
      const pts = Array.from({ length: Math.min(maxK, 35) }, (_, k) => ({
        x: String(k),
        p: Number(poissonPmf(k, poisLam).toFixed(5)),
      }));
      return {
        points: pts,
        exactLabel: `P(X = ${poisK})`,
        exactVal: poissonPmf(poisK, poisLam),
        cdfLabel: `P(X ≤ ${poisK})`,
        cdfVal: poissonCdf(poisK, poisLam),
        mean: poisLam,
        variance: poisLam,
      };
    }
    if (dist === 'normal') {
      const sig = Math.max(0.01, normSig);
      const pts = Array.from({ length: 49 }, (_, i) => {
        const xv = normMu - 4 * sig + (8 * sig * i) / 48;
        return { x: xv.toFixed(1), p: Number(normalPdf(xv, normMu, sig).toFixed(5)) };
      });
      return {
        points: pts,
        exactLabel: `f(${normX})`,
        exactVal: normalPdf(normX, normMu, sig),
        cdfLabel: `P(X ≤ ${normX})`,
        cdfVal: normalCdf(normX, normMu, sig),
        mean: normMu,
        variance: sig * sig,
      };
    }
    if (dist === 'exponential') {
      const lam = Math.max(0.01, expLam);
      const maxX = 6 / lam;
      const pts = Array.from({ length: 40 }, (_, i) => {
        const xv = (maxX * i) / 39;
        return { x: xv.toFixed(2), p: Number(exponentialPdf(xv, lam).toFixed(5)) };
      });
      return {
        points: pts,
        exactLabel: `f(${expX})`,
        exactVal: exponentialPdf(expX, lam),
        cdfLabel: `P(X ≤ ${expX})`,
        cdfVal: exponentialCdf(expX, lam),
        mean: 1 / lam,
        variance: 1 / (lam * lam),
      };
    }
    const a = Math.max(0.1, gamAlpha);
    const b = Math.max(0.1, gamBeta);
    const maxX = Math.max(8, (a / b) * 3.5);
    const pts = Array.from({ length: 40 }, (_, i) => {
      const xv = Math.max(0.05, (maxX * i) / 39);
      return { x: xv.toFixed(2), p: Number(gammaPdf(xv, a, b).toFixed(5)) };
    });
    return {
      points: pts,
      exactLabel: `f(${gamX})`,
      exactVal: gammaPdf(gamX, a, b),
      cdfLabel: `Shape α / Rate β`,
      cdfVal: a / b,
      mean: a / b,
      variance: a / (b * b),
    };
  }, [dist, binN, binP, binK, poisLam, poisK, normMu, normSig, normX, expLam, expX, gamAlpha, gamBeta, gamX]);

  const hypResult: { res: HypothesisTestResult | null; error: string } = useMemo(() => {
    try {
      if (testType === 'z-one') {
        return { res: runOneSampleZTest(zSampleMean, zPopMean, Math.max(1e-6, zPopSd), Math.max(1, zN), alpha, tail), error: '' };
      }
      if (testType === 't-one') {
        return { res: runOneSampleTTest(parseList(tSample1), tMu0, alpha, tail), error: '' };
      }
      if (testType === 't-two') {
        return { res: runTwoSampleTTest(parseList(tSample1), parseList(tSample2), alpha), error: '' };
      }
      if (testType === 'chi2') {
        return { res: runChiSquareGOF(parseList(chiObs), parseList(chiExp), alpha), error: '' };
      }
      return { res: runOneWayAnova([parseList(anovaG1), parseList(anovaG2), parseList(anovaG3)], alpha), error: '' };
    } catch (e) {
      return { res: null, error: e instanceof Error ? e.message : 'Hypothesis test error' };
    }
  }, [testType, alpha, tail, zSampleMean, zPopMean, zPopSd, zN, tSample1, tMu0, tSample2, chiObs, chiExp, anovaG1, anovaG2, anovaG3]);

  const handleCsvUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const text = String(reader.result || '');
      const parsed = parseCsvNumbers(text);
      if (parsed.columns.length === 0 || parsed.columns[0].length === 0) {
        notify('No numeric columns found in CSV.', 'error');
        return;
      }
      setRawData(parsed.columns[0].join(', '));
      if (parsed.columns.length >= 2 && parsed.columns[1].length >= 2) {
        setXInput(parsed.columns[0].join(', '));
        setYInput(parsed.columns[1].join(', '));
      }
      notify(`Loaded ${parsed.columns[0].length} rows from ${file.name}`, 'success');
    };
    reader.readAsText(file);
  };

  const handleExportReport = () => {
    const lines = ['CALCIFY AI — Statistics Lab Report', '========================================'];
    if (descStats.data) {
      const d = descStats.data;
      lines.push(
        `N = ${d.n}, Mean = ${d.mean.toFixed(4)}, Median = ${d.median.toFixed(4)}`,
        `Sample Std Dev = ${d.sampleStdDev.toFixed(4)}, Sample Var = ${d.sampleVariance.toFixed(4)}`,
        `Skewness = ${d.skewness.toFixed(4)}, Excess Kurtosis = ${d.kurtosisExcess.toFixed(4)}`,
        `CV = ${d.cv.toFixed(2)}%`
      );
    }
    if (regStats.res) {
      lines.push('', `Regression: ${regStats.res.equation}`, `Pearson r = ${regStats.res.pearsonR.toFixed(4)}, Spearman rho = ${regStats.res.spearmanRho.toFixed(4)}, R^2 = ${regStats.res.rSquared.toFixed(4)}`);
    }
    if (hypResult.res) {
      lines.push('', `${hypResult.res.testName}`, `H0: ${hypResult.res.h0} | H1: ${hypResult.res.h1}`, `${hypResult.res.statisticLabel} = ${hypResult.res.statisticValue.toFixed(4)}, p = ${hypResult.res.pValue.toFixed(5)}`, `Decision: ${hypResult.res.decision}`);
    }
    const blob = new Blob([lines.join('\n')], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `calcify-statistics-report-${Date.now()}.txt`;
    a.click();
    URL.revokeObjectURL(url);
    notify('Statistics report exported', 'success');
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold text-slate-950 dark:text-white">Probability & Statistics Lab</h1>
          <p className="text-sm text-slate-600 dark:text-slate-400 mt-0.5">
            Ungrouped & grouped descriptive analytics, correlation, least-squares regression, distributions, and hypothesis testing
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <label className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 dark:border-[#242D40] bg-white dark:bg-[#10141D] text-xs font-medium text-slate-700 dark:text-slate-200 cursor-pointer hover:border-indigo-500/60">
            <Upload className="w-3.5 h-3.5" /> Import CSV
            <input type="file" accept=".csv,.txt" onChange={handleCsvUpload} className="hidden" />
          </label>
          <button
            type="button"
            onClick={handleExportReport}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-xs font-semibold text-white"
          >
            <Download className="w-3.5 h-3.5" /> Export Report
          </button>
        </div>
      </div>

      {/* Lab Mode Tabs */}
      <div className="flex flex-wrap gap-1 p-1 rounded-lg bg-slate-200/70 dark:bg-[#10141D] border border-slate-200 dark:border-[#1F2737] w-fit">
        {[
          { id: 'descriptive', label: 'Descriptive & Moments' },
          { id: 'regression', label: 'Correlation & Regression' },
          { id: 'distributions', label: 'Distributions' },
          { id: 'hypothesis', label: 'Hypothesis Testing' },
        ].map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setTab(t.id as StatTab)}
            className={`px-3.5 py-1.5 rounded-md text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
              tab === t.id
                ? 'bg-indigo-600 text-white'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {/* TAB 1: DESCRIPTIVE */}
      {tab === 'descriptive' && (
        <div className="space-y-6">
          <div className="rounded-xl border border-slate-200 dark:border-[#1F2737] bg-white dark:bg-[#10141D] p-5 space-y-4">
            <div className="flex items-center justify-between">
              <span className="text-sm font-semibold text-slate-900 dark:text-white">Dataset Input</span>
              <div className="flex gap-1 p-0.5 rounded-lg bg-slate-100 dark:bg-[#0B0E15]">
                {(['ungrouped', 'grouped'] as const).map((m) => (
                  <button
                    key={m}
                    type="button"
                    onClick={() => setDataMode(m)}
                    className={`px-3 py-1 rounded text-xs font-medium capitalize ${
                      dataMode === m ? 'bg-indigo-600 text-white' : 'text-slate-500'
                    }`}
                  >
                    {m}
                  </button>
                ))}
              </div>
            </div>

            {dataMode === 'ungrouped' ? (
              <textarea
                rows={2}
                value={rawData}
                onChange={(e) => setRawData(e.target.value)}
                placeholder="Enter comma or space separated numbers..."
                className="w-full rounded-lg border border-slate-200 dark:border-[#242D40] bg-slate-50 dark:bg-[#0B0E15] p-3 font-mono text-sm text-slate-900 dark:text-white"
              />
            ) : (
              <div className="space-y-2">
                <div className="grid grid-cols-4 gap-2 text-[11px] font-medium text-slate-500">
                  <span>Lower Bound</span>
                  <span>Upper Bound</span>
                  <span>Frequency (f)</span>
                  <span />
                </div>
                {groupedRows.map((row, idx) => (
                  <div key={idx} className="grid grid-cols-4 gap-2">
                    <input
                      type="number"
                      value={row.lower}
                      onChange={(e) => setGroupedRows((r) => r.map((it, i) => (i === idx ? { ...it, lower: Number(e.target.value) } : it)))}
                      className="rounded border border-slate-200 dark:border-[#242D40] bg-slate-50 dark:bg-[#0B0E15] px-2.5 py-1.5 font-mono text-xs"
                    />
                    <input
                      type="number"
                      value={row.upper}
                      onChange={(e) => setGroupedRows((r) => r.map((it, i) => (i === idx ? { ...it, upper: Number(e.target.value) } : it)))}
                      className="rounded border border-slate-200 dark:border-[#242D40] bg-slate-50 dark:bg-[#0B0E15] px-2.5 py-1.5 font-mono text-xs"
                    />
                    <input
                      type="number"
                      min={0}
                      value={row.freq}
                      onChange={(e) => setGroupedRows((r) => r.map((it, i) => (i === idx ? { ...it, freq: Number(e.target.value) } : it)))}
                      className="rounded border border-slate-200 dark:border-[#242D40] bg-slate-50 dark:bg-[#0B0E15] px-2.5 py-1.5 font-mono text-xs"
                    />
                    <button
                      type="button"
                      onClick={() => setGroupedRows((r) => r.filter((_, i) => i !== idx))}
                      className="text-xs text-rose-500 hover:underline text-left"
                    >
                      Remove
                    </button>
                  </div>
                ))}
                <button
                  type="button"
                  onClick={() => {
                    const last = groupedRows[groupedRows.length - 1];
                    const step = last ? last.upper - last.lower : 10;
                    setGroupedRows((r) => [...r, { lower: last ? last.upper : 0, upper: last ? last.upper + step : 10, freq: 4 }]);
                  }}
                  className="text-xs font-medium text-indigo-600 dark:text-indigo-400 hover:underline"
                >
                  + Add Class Interval
                </button>
              </div>
            )}
          </div>

          {dataMode === 'ungrouped' && descStats.data && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
              <div className="lg:col-span-7 grid grid-cols-2 sm:grid-cols-3 gap-3">
                {[
                  { k: 'Count (n)', v: String(descStats.data.n) },
                  { k: 'Mean (x̄)', v: descStats.data.mean.toFixed(4) },
                  { k: 'Median', v: descStats.data.median.toFixed(4) },
                  { k: 'Mode', v: descStats.data.modes.length ? descStats.data.modes.join(', ') : 'None' },
                  { k: 'Sample Std Dev (s)', v: descStats.data.sampleStdDev.toFixed(4) },
                  { k: 'Pop Std Dev (σ)', v: descStats.data.popStdDev.toFixed(4) },
                  { k: 'Sample Variance (s²)', v: descStats.data.sampleVariance.toFixed(4) },
                  { k: 'IQR (Q3 − Q1)', v: descStats.data.iqr.toFixed(4) },
                  { k: 'Coeff. of Variation', v: `${descStats.data.cv.toFixed(2)}%` },
                  { k: 'Skewness (γ₁)', v: descStats.data.skewness.toFixed(4) },
                  { k: 'Excess Kurtosis (γ₂)', v: descStats.data.kurtosisExcess.toFixed(4) },
                  { k: 'Range', v: descStats.data.range.toFixed(4) },
                ].map((m) => (
                  <div key={m.k} className="rounded-xl border border-slate-200 dark:border-[#1F2737] bg-white dark:bg-[#10141D] p-3.5">
                    <div className="text-[11px] text-slate-500">{m.k}</div>
                    <div className="mt-1 font-mono text-base font-bold tabular-nums text-slate-950 dark:text-white">
                      {m.v}
                    </div>
                  </div>
                ))}
                <div className="col-span-2 sm:col-span-3 rounded-xl border border-slate-200 dark:border-[#1F2737] bg-white dark:bg-[#10141D] p-4 text-xs font-mono text-slate-600 dark:text-slate-300 space-y-1">
                  <div>
                    Central Moments: μ₂ = {descStats.data.moments.m2.toFixed(3)}, μ₃ = {descStats.data.moments.m3.toFixed(3)}, μ₄ = {descStats.data.moments.m4.toFixed(3)}
                  </div>
                  <div>
                    Chebyshev (k=2, ≥75%): [{descStats.data.chebyshev2Sigma.lower.toFixed(2)}, {descStats.data.chebyshev2Sigma.upper.toFixed(2)}]
                  </div>
                </div>
              </div>

              <div className="lg:col-span-5 rounded-xl border border-slate-200 dark:border-[#1F2737] bg-white dark:bg-[#10141D] p-5 space-y-3">
                <div className="text-sm font-semibold text-slate-900 dark:text-white">Frequency Histogram</div>
                <div className="h-64 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={histogramData}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#334155" opacity={0.2} />
                      <XAxis dataKey="bin" tick={{ fontSize: 10, fill: '#94a3b8' }} />
                      <YAxis allowDecimals={false} tick={{ fontSize: 10, fill: '#94a3b8' }} />
                      <Tooltip contentStyle={{ backgroundColor: '#10141D', border: '1px solid #242D40', borderRadius: 8, fontSize: 12 }} />
                      <Bar dataKey="count" fill="#6366f1" radius={[4, 4, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </div>
            </div>
          )}

          {dataMode === 'grouped' && groupedStats.data && (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <div className="grid grid-cols-2 gap-3">
                {[
                  { k: 'Total Frequency (N)', v: String(groupedStats.data.N) },
                  { k: 'Grouped Mean', v: groupedStats.data.mean.toFixed(4) },
                  { k: 'Grouped Median', v: groupedStats.data.median.toFixed(4) },
                  { k: 'Grouped Mode', v: groupedStats.data.mode.toFixed(4) },
                  { k: 'Variance', v: groupedStats.data.variance.toFixed(4) },
                  { k: 'Std Deviation', v: groupedStats.data.stdDev.toFixed(4) },
                ].map((m) => (
                  <div key={m.k} className="rounded-xl border border-slate-200 dark:border-[#1F2737] bg-white dark:bg-[#10141D] p-4">
                    <div className="text-xs text-slate-500">{m.k}</div>
                    <div className="mt-1 font-mono text-lg font-bold tabular-nums text-slate-950 dark:text-white">{m.v}</div>
                  </div>
                ))}
              </div>
              <div className="rounded-xl border border-slate-200 dark:border-[#1F2737] bg-white dark:bg-[#10141D] p-5 h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={histogramData}>
                    <XAxis dataKey="bin" tick={{ fontSize: 11, fill: '#94a3b8' }} />
                    <YAxis tick={{ fontSize: 11, fill: '#94a3b8' }} />
                    <Tooltip contentStyle={{ backgroundColor: '#10141D', border: '1px solid #242D40', borderRadius: 8, fontSize: 12 }} />
                    <Bar dataKey="count" fill="#8b5cf6" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>
          )}
        </div>
      )}

      {/* TAB 2: CORRELATION & REGRESSION */}
      {tab === 'regression' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-5 rounded-xl border border-slate-200 dark:border-[#1F2737] bg-white dark:bg-[#10141D] p-5 space-y-4">
            <h2 className="text-base font-semibold text-slate-950 dark:text-white">Paired Observations (X, Y)</h2>
            <label className="block space-y-1 text-xs">
              <span className="text-slate-500">X values</span>
              <input value={xInput} onChange={(e) => setXInput(e.target.value)} className="w-full rounded-lg border border-slate-200 dark:border-[#242D40] bg-slate-50 dark:bg-[#0B0E15] px-3 py-2 font-mono text-sm" />
            </label>
            <label className="block space-y-1 text-xs">
              <span className="text-slate-500">Y values</span>
              <input value={yInput} onChange={(e) => setYInput(e.target.value)} className="w-full rounded-lg border border-slate-200 dark:border-[#242D40] bg-slate-50 dark:bg-[#0B0E15] px-3 py-2 font-mono text-sm" />
            </label>

            {regStats.error ? (
              <p className="text-xs text-rose-500">{regStats.error}</p>
            ) : (
              regStats.res && (
                <div className="space-y-3 pt-2 border-t border-slate-200 dark:border-[#1F2737] text-xs">
                  <div className="grid grid-cols-2 gap-3">
                    <div className="rounded-lg bg-slate-50 dark:bg-[#0B0E15] p-3">
                      <div className="text-slate-500">Karl Pearson r</div>
                      <div className="font-mono text-lg font-bold text-indigo-600 dark:text-indigo-300">
                        {regStats.res.pearsonR.toFixed(4)}
                      </div>
                    </div>
                    <div className="rounded-lg bg-slate-50 dark:bg-[#0B0E15] p-3">
                      <div className="text-slate-500">Spearman Rank ρ</div>
                      <div className="font-mono text-lg font-bold text-violet-600 dark:text-violet-300">
                        {regStats.res.spearmanRho.toFixed(4)}
                      </div>
                    </div>
                  </div>
                  <div className="rounded-lg bg-slate-50 dark:bg-[#0B0E15] p-3.5 space-y-1 font-mono">
                    <div className="text-slate-900 dark:text-white font-semibold">Linear Fit: {regStats.res.equation}</div>
                    <div className="text-slate-500">R² = {regStats.res.rSquared.toFixed(4)} (n = {regStats.res.n})</div>
                    {regStats.res.quadCoeffs && (
                      <div className="text-indigo-600 dark:text-indigo-300 pt-1">
                        Quadratic Fit: {regStats.res.quadCoeffs.equation}
                      </div>
                    )}
                  </div>
                  <p className="text-slate-600 dark:text-slate-400 leading-relaxed">{regStats.res.interpretation}</p>
                </div>
              )
            )}
          </div>

          <div className="lg:col-span-7 rounded-xl border border-slate-200 dark:border-[#1F2737] bg-white dark:bg-[#10141D] p-5 space-y-3">
            <h3 className="text-sm font-semibold text-slate-900 dark:text-white">Scatter Plot & Least-Squares Regression Line</h3>
            <div className="h-80 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <ComposedChart data={regStats.chart} margin={{ top: 10, right: 20, left: 0, bottom: 10 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#334155" opacity={0.2} />
                  <XAxis dataKey="x" type="number" domain={['auto', 'auto']} tick={{ fontSize: 11, fill: '#94a3b8' }} />
                  <YAxis tick={{ fontSize: 11, fill: '#94a3b8' }} />
                  <Tooltip contentStyle={{ backgroundColor: '#10141D', border: '1px solid #242D40', borderRadius: 8, fontSize: 12 }} />
                  <Scatter name="Observed Y" dataKey="y" fill="#10b981" />
                  <Line type="monotone" name="Linear Fit" dataKey="linearFit" stroke="#6366f1" strokeWidth={2} dot={false} />
                  <Line type="monotone" name="Quadratic Fit" dataKey="quadFit" stroke="#a855f7" strokeDasharray="5 5" strokeWidth={1.5} dot={false} />
                </ComposedChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>
      )}

      {/* TAB 3: DISTRIBUTIONS */}
      {tab === 'distributions' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-4 rounded-xl border border-slate-200 dark:border-[#1F2737] bg-white dark:bg-[#10141D] p-5 space-y-4">
            <h2 className="text-base font-semibold text-slate-950 dark:text-white">Distribution Parameters</h2>
            <div className="flex flex-wrap gap-1.5">
              {(['binomial', 'poisson', 'normal', 'exponential', 'gamma'] as DistType[]).map((d) => (
                <button
                  key={d}
                  type="button"
                  onClick={() => setDist(d)}
                  className={`px-3 py-1.5 rounded-md text-xs font-medium capitalize ${
                    dist === d ? 'bg-indigo-600 text-white' : 'border border-slate-200 dark:border-[#242D40] text-slate-600 dark:text-slate-300'
                  }`}
                >
                  {d}
                </button>
              ))}
            </div>

            {dist === 'binomial' && (
              <div className="space-y-2.5 text-xs font-mono">
                <label className="block">n (trials): <input type="number" min={1} max={100} value={binN} onChange={(e) => setBinN(Number(e.target.value))} className="mt-1 w-full rounded border border-slate-200 dark:border-[#242D40] bg-slate-50 dark:bg-[#0B0E15] px-3 py-1.5" /></label>
                <label className="block">p (0–1): <input type="number" step="0.05" min={0} max={1} value={binP} onChange={(e) => setBinP(Number(e.target.value))} className="mt-1 w-full rounded border border-slate-200 dark:border-[#242D40] bg-slate-50 dark:bg-[#0B0E15] px-3 py-1.5" /></label>
                <label className="block">k (successes): <input type="number" min={0} max={binN} value={binK} onChange={(e) => setBinK(Number(e.target.value))} className="mt-1 w-full rounded border border-slate-200 dark:border-[#242D40] bg-slate-50 dark:bg-[#0B0E15] px-3 py-1.5" /></label>
              </div>
            )}
            {dist === 'poisson' && (
              <div className="space-y-2.5 text-xs font-mono">
                <label className="block">λ (rate): <input type="number" step="0.5" min={0.1} value={poisLam} onChange={(e) => setPoisLam(Number(e.target.value))} className="mt-1 w-full rounded border border-slate-200 dark:border-[#242D40] bg-slate-50 dark:bg-[#0B0E15] px-3 py-1.5" /></label>
                <label className="block">k (count): <input type="number" min={0} value={poisK} onChange={(e) => setPoisK(Number(e.target.value))} className="mt-1 w-full rounded border border-slate-200 dark:border-[#242D40] bg-slate-50 dark:bg-[#0B0E15] px-3 py-1.5" /></label>
              </div>
            )}
            {dist === 'normal' && (
              <div className="space-y-2.5 text-xs font-mono">
                <label className="block">Mean μ: <input type="number" step="any" value={normMu} onChange={(e) => setNormMu(Number(e.target.value))} className="mt-1 w-full rounded border border-slate-200 dark:border-[#242D40] bg-slate-50 dark:bg-[#0B0E15] px-3 py-1.5" /></label>
                <label className="block">Std Dev σ: <input type="number" step="any" min={0.01} value={normSig} onChange={(e) => setNormSig(Number(e.target.value))} className="mt-1 w-full rounded border border-slate-200 dark:border-[#242D40] bg-slate-50 dark:bg-[#0B0E15] px-3 py-1.5" /></label>
                <label className="block">Query x: <input type="number" step="any" value={normX} onChange={(e) => setNormX(Number(e.target.value))} className="mt-1 w-full rounded border border-slate-200 dark:border-[#242D40] bg-slate-50 dark:bg-[#0B0E15] px-3 py-1.5" /></label>
              </div>
            )}
            {dist === 'exponential' && (
              <div className="space-y-2.5 text-xs font-mono">
                <label className="block">Rate λ: <input type="number" step="0.1" min={0.01} value={expLam} onChange={(e) => setExpLam(Number(e.target.value))} className="mt-1 w-full rounded border border-slate-200 dark:border-[#242D40] bg-slate-50 dark:bg-[#0B0E15] px-3 py-1.5" /></label>
                <label className="block">Time x: <input type="number" step="0.5" min={0} value={expX} onChange={(e) => setExpX(Number(e.target.value))} className="mt-1 w-full rounded border border-slate-200 dark:border-[#242D40] bg-slate-50 dark:bg-[#0B0E15] px-3 py-1.5" /></label>
              </div>
            )}
            {dist === 'gamma' && (
              <div className="space-y-2.5 text-xs font-mono">
                <label className="block">Shape α: <input type="number" step="0.5" min={0.5} value={gamAlpha} onChange={(e) => setGamAlpha(Number(e.target.value))} className="mt-1 w-full rounded border border-slate-200 dark:border-[#242D40] bg-slate-50 dark:bg-[#0B0E15] px-3 py-1.5" /></label>
                <label className="block">Rate β: <input type="number" step="0.5" min={0.1} value={gamBeta} onChange={(e) => setGamBeta(Number(e.target.value))} className="mt-1 w-full rounded border border-slate-200 dark:border-[#242D40] bg-slate-50 dark:bg-[#0B0E15] px-3 py-1.5" /></label>
                <label className="block">Value x: <input type="number" step="0.5" min={0.1} value={gamX} onChange={(e) => setGamX(Number(e.target.value))} className="mt-1 w-full rounded border border-slate-200 dark:border-[#242D40] bg-slate-50 dark:bg-[#0B0E15] px-3 py-1.5" /></label>
              </div>
            )}

            <div className="pt-3 border-t border-slate-200 dark:border-[#1F2737] grid grid-cols-2 gap-2.5 text-xs font-mono">
              <div className="rounded-lg bg-slate-50 dark:bg-[#0B0E15] p-3">
                <div className="text-slate-500">{distChart.exactLabel}</div>
                <div className="font-bold text-indigo-600 dark:text-indigo-300 mt-0.5">{distChart.exactVal.toFixed(5)}</div>
              </div>
              <div className="rounded-lg bg-slate-50 dark:bg-[#0B0E15] p-3">
                <div className="text-slate-500">{distChart.cdfLabel}</div>
                <div className="font-bold text-indigo-600 dark:text-indigo-300 mt-0.5">{distChart.cdfVal.toFixed(5)}</div>
              </div>
              <div className="rounded-lg bg-slate-50 dark:bg-[#0B0E15] p-3">
                <div className="text-slate-500">Mean μ</div>
                <div className="font-bold text-slate-900 dark:text-white mt-0.5">{distChart.mean.toFixed(4)}</div>
              </div>
              <div className="rounded-lg bg-slate-50 dark:bg-[#0B0E15] p-3">
                <div className="text-slate-500">Variance σ²</div>
                <div className="font-bold text-slate-900 dark:text-white mt-0.5">{distChart.variance.toFixed(4)}</div>
              </div>
            </div>
          </div>

          <div className="lg:col-span-8 rounded-xl border border-slate-200 dark:border-[#1F2737] bg-white dark:bg-[#10141D] p-5 space-y-3">
            <h3 className="text-sm font-semibold text-slate-900 dark:text-white capitalize">
              {dist} Probability {dist === 'binomial' || dist === 'poisson' ? 'Mass Function (PMF)' : 'Density Function (PDF)'}
            </h3>
            <div className="h-80 w-full">
              <ResponsiveContainer width="100%" height="100%">
                {dist === 'binomial' || dist === 'poisson' ? (
                  <BarChart data={distChart.points}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#334155" opacity={0.2} />
                    <XAxis dataKey="x" tick={{ fontSize: 11, fill: '#94a3b8' }} />
                    <YAxis tick={{ fontSize: 11, fill: '#94a3b8' }} />
                    <Tooltip contentStyle={{ backgroundColor: '#10141D', border: '1px solid #242D40', borderRadius: 8, fontSize: 12 }} />
                    <Bar dataKey="p" fill="#6366f1" radius={[3, 3, 0, 0]} />
                  </BarChart>
                ) : (
                  <AreaChart data={distChart.points}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#334155" opacity={0.2} />
                    <XAxis dataKey="x" tick={{ fontSize: 11, fill: '#94a3b8' }} />
                    <YAxis tick={{ fontSize: 11, fill: '#94a3b8' }} />
                    <Tooltip contentStyle={{ backgroundColor: '#10141D', border: '1px solid #242D40', borderRadius: 8, fontSize: 12 }} />
                    <Area type="monotone" dataKey="p" stroke="#6366f1" fill="#6366f1" fillOpacity={0.22} strokeWidth={2} />
                  </AreaChart>
                )}
              </ResponsiveContainer>
            </div>
          </div>
        </div>
      )}

      {/* TAB 4: HYPOTHESIS TESTING */}
      {tab === 'hypothesis' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-5 rounded-xl border border-slate-200 dark:border-[#1F2737] bg-white dark:bg-[#10141D] p-5 space-y-4">
            <h2 className="text-base font-semibold text-slate-950 dark:text-white">Configure Statistical Test</h2>
            <div className="flex flex-wrap gap-1.5">
              {[
                { id: 'z-one', label: 'Z-Test' },
                { id: 't-one', label: '1-Sample t' },
                { id: 't-two', label: '2-Sample t' },
                { id: 'chi2', label: 'Chi-Square' },
                { id: 'anova', label: 'One-Way ANOVA' },
              ].map((t) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setTestType(t.id as TestType)}
                  className={`px-3 py-1.5 rounded-md text-xs font-medium ${
                    testType === t.id ? 'bg-indigo-600 text-white' : 'border border-slate-200 dark:border-[#242D40] text-slate-600 dark:text-slate-300'
                  }`}
                >
                  {t.label}
                </button>
              ))}
            </div>

            <div className="grid grid-cols-2 gap-3 text-xs">
              <label className="space-y-1">
                <span className="text-slate-500">Significance Level α</span>
                <select value={alpha} onChange={(e) => setAlpha(Number(e.target.value))} className="w-full rounded border border-slate-200 dark:border-[#242D40] bg-slate-50 dark:bg-[#0B0E15] px-2.5 py-1.5 font-mono">
                  <option value={0.01}>0.01 (99% CI)</option>
                  <option value={0.05}>0.05 (95% CI)</option>
                  <option value={0.1}>0.10 (90% CI)</option>
                </select>
              </label>
              {(testType === 'z-one' || testType === 't-one') && (
                <label className="space-y-1">
                  <span className="text-slate-500">Alternative Tail</span>
                  <select value={tail} onChange={(e) => setTail(e.target.value as 'two' | 'right' | 'left')} className="w-full rounded border border-slate-200 dark:border-[#242D40] bg-slate-50 dark:bg-[#0B0E15] px-2.5 py-1.5">
                    <option value="two">Two-Tailed (≠)</option>
                    <option value="right">Right-Tailed (&gt;)</option>
                    <option value="left">Left-Tailed (&lt;)</option>
                  </select>
                </label>
              )}
            </div>

            {testType === 'z-one' && (
              <div className="grid grid-cols-2 gap-3 text-xs font-mono">
                <label>Sample Mean x̄<input type="number" step="any" value={zSampleMean} onChange={(e) => setZSampleMean(Number(e.target.value))} className="mt-1 w-full rounded border border-slate-200 dark:border-[#242D40] bg-slate-50 dark:bg-[#0B0E15] px-2.5 py-1.5" /></label>
                <label>Null Mean μ₀<input type="number" step="any" value={zPopMean} onChange={(e) => setZPopMean(Number(e.target.value))} className="mt-1 w-full rounded border border-slate-200 dark:border-[#242D40] bg-slate-50 dark:bg-[#0B0E15] px-2.5 py-1.5" /></label>
                <label>Known σ<input type="number" step="any" value={zPopSd} onChange={(e) => setZPopSd(Number(e.target.value))} className="mt-1 w-full rounded border border-slate-200 dark:border-[#242D40] bg-slate-50 dark:bg-[#0B0E15] px-2.5 py-1.5" /></label>
                <label>Sample Size n<input type="number" min={1} value={zN} onChange={(e) => setZN(Number(e.target.value))} className="mt-1 w-full rounded border border-slate-200 dark:border-[#242D40] bg-slate-50 dark:bg-[#0B0E15] px-2.5 py-1.5" /></label>
              </div>
            )}

            {testType === 't-one' && (
              <div className="space-y-3 text-xs font-mono">
                <label className="block">Sample Data<textarea rows={2} value={tSample1} onChange={(e) => setTSample1(e.target.value)} className="mt-1 w-full rounded border border-slate-200 dark:border-[#242D40] bg-slate-50 dark:bg-[#0B0E15] p-2.5" /></label>
                <label className="block">Hypothesized Mean μ₀<input type="number" step="any" value={tMu0} onChange={(e) => setTMu0(Number(e.target.value))} className="mt-1 w-full rounded border border-slate-200 dark:border-[#242D40] bg-slate-50 dark:bg-[#0B0E15] px-2.5 py-1.5" /></label>
              </div>
            )}

            {testType === 't-two' && (
              <div className="space-y-3 text-xs font-mono">
                <label className="block">Sample 1<textarea rows={2} value={tSample1} onChange={(e) => setTSample1(e.target.value)} className="mt-1 w-full rounded border border-slate-200 dark:border-[#242D40] bg-slate-50 dark:bg-[#0B0E15] p-2.5" /></label>
                <label className="block">Sample 2<textarea rows={2} value={tSample2} onChange={(e) => setTSample2(e.target.value)} className="mt-1 w-full rounded border border-slate-200 dark:border-[#242D40] bg-slate-50 dark:bg-[#0B0E15] p-2.5" /></label>
              </div>
            )}

            {testType === 'chi2' && (
              <div className="space-y-3 text-xs font-mono">
                <label className="block">Observed Counts (O)<input value={chiObs} onChange={(e) => setChiObs(e.target.value)} className="mt-1 w-full rounded border border-slate-200 dark:border-[#242D40] bg-slate-50 dark:bg-[#0B0E15] px-2.5 py-1.5" /></label>
                <label className="block">Expected Counts (E)<input value={chiExp} onChange={(e) => setChiExp(e.target.value)} className="mt-1 w-full rounded border border-slate-200 dark:border-[#242D40] bg-slate-50 dark:bg-[#0B0E15] px-2.5 py-1.5" /></label>
              </div>
            )}

            {testType === 'anova' && (
              <div className="space-y-2.5 text-xs font-mono">
                <label className="block">Group 1<input value={anovaG1} onChange={(e) => setAnovaG1(e.target.value)} className="mt-1 w-full rounded border border-slate-200 dark:border-[#242D40] bg-slate-50 dark:bg-[#0B0E15] px-2.5 py-1.5" /></label>
                <label className="block">Group 2<input value={anovaG2} onChange={(e) => setAnovaG2(e.target.value)} className="mt-1 w-full rounded border border-slate-200 dark:border-[#242D40] bg-slate-50 dark:bg-[#0B0E15] px-2.5 py-1.5" /></label>
                <label className="block">Group 3<input value={anovaG3} onChange={(e) => setAnovaG3(e.target.value)} className="mt-1 w-full rounded border border-slate-200 dark:border-[#242D40] bg-slate-50 dark:bg-[#0B0E15] px-2.5 py-1.5" /></label>
              </div>
            )}
          </div>

          <div className="lg:col-span-7 rounded-xl border border-slate-200 dark:border-[#1F2737] bg-white dark:bg-[#10141D] p-6 space-y-5">
            {hypResult.error ? (
              <p className="text-sm text-rose-500">{hypResult.error}</p>
            ) : (
              hypResult.res && (
                <>
                  <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-slate-200 dark:border-[#1F2737]">
                    <h3 className="text-base font-semibold text-slate-950 dark:text-white">{hypResult.res.testName}</h3>
                    <span
                      className={`text-xs font-semibold ${
                        hypResult.res.rejectH0 ? 'text-rose-600 dark:text-rose-400' : 'text-emerald-600 dark:text-emerald-400'
                      }`}
                    >
                      {hypResult.res.rejectH0 ? 'Statistically Significant · Reject H₀' : 'Not Significant · Fail to Reject H₀'}
                    </span>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
                    <div className="rounded-lg bg-slate-50 dark:bg-[#0B0E15] border border-slate-200 dark:border-[#1F2737] p-3.5 space-y-1">
                      <div className="text-slate-500">Hypotheses</div>
                      <div className="font-mono text-slate-900 dark:text-white">H₀: {hypResult.res.h0}</div>
                      <div className="font-mono text-indigo-600 dark:text-indigo-300">H₁: {hypResult.res.h1}</div>
                    </div>
                    <div className="rounded-lg bg-slate-50 dark:bg-[#0B0E15] border border-slate-200 dark:border-[#1F2737] p-3.5 space-y-1 font-mono">
                      <div className="text-slate-500 font-sans">Test Statistic & p-Value</div>
                      <div className="text-slate-900 dark:text-white">
                        {hypResult.res.statisticLabel} = {hypResult.res.statisticValue.toFixed(4)}
                        {hypResult.res.df ? `  (df = ${hypResult.res.df})` : ''}
                      </div>
                      <div className="text-indigo-600 dark:text-indigo-300">p-value = {hypResult.res.pValue.toFixed(6)}</div>
                    </div>
                  </div>

                  <div className="rounded-lg bg-slate-50 dark:bg-[#0B0E15] border border-slate-200 dark:border-[#1F2737] p-4">
                    <MathTex tex={hypResult.res.formulaLatex} block />
                  </div>

                  {hypResult.res.confidenceInterval && (
                    <div className="text-xs font-mono text-slate-700 dark:text-slate-300">
                      {(100 * (1 - hypResult.res.alpha)).toFixed(0)}% Confidence Interval: [
                      {hypResult.res.confidenceInterval[0].toFixed(4)}, {hypResult.res.confidenceInterval[1].toFixed(4)}]
                    </div>
                  )}

                  <div className="space-y-1 text-xs">
                    <div className="font-semibold text-slate-900 dark:text-white">Assumptions Verified</div>
                    <ul className="space-y-0.5 text-slate-600 dark:text-slate-400">
                      {hypResult.res.assumptions.map((a, i) => <li key={i}>• {a}</li>)}
                    </ul>
                  </div>

                  <div className="pt-3 border-t border-slate-200 dark:border-[#1F2737] space-y-1">
                    <div className="text-xs font-semibold text-slate-900 dark:text-white">Decision & Engineering Conclusion</div>
                    <p className="text-sm font-medium text-indigo-700 dark:text-indigo-300">{hypResult.res.decision}</p>
                    <p className="text-sm text-slate-600 dark:text-slate-300">{hypResult.res.conclusion}</p>
                  </div>
                </>
              )
            )}
          </div>
        </div>
      )}
    </div>
  );
};
