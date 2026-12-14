import React from 'react';
import {
  ArrowRight,
  BarChart3,
  BookOpen,
  Calculator,
  Camera,
  FileText,
  Grid3X3,
  LineChart,
  Sparkles,
} from 'lucide-react';
import { Bar, BarChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { useWorkspace } from '../context/WorkspaceContext.tsx';
import type { PageId } from '../types.ts';

const QUICK_TOOLS: { id: PageId; title: string; subtitle: string; icon: React.ElementType }[] = [
  { id: 'ai-solver', title: 'AI Math Solver', subtitle: 'Step-by-step derivations & checks', icon: Sparkles },
  { id: 'calculator', title: 'Scientific Calculator', subtitle: 'Complex, fractions, trig & memory', icon: Calculator },
  { id: 'graphing', title: 'Graphing Calculator', subtitle: 'Cartesian, polar, tangents & area', icon: LineChart },
  { id: 'statistics', title: 'Statistics & Probability', subtitle: 'Distributions, regression & tests', icon: BarChart3 },
  { id: 'matrix', title: 'Matrix Calculator', subtitle: 'Inverse, det, RREF & eigenvalues', icon: Grid3X3 },
  { id: 'camera-solver', title: 'Camera / Image OCR', subtitle: 'Scan & verify printed or written math', icon: Camera },
  { id: 'document-solver', title: 'PDF & Document Solver', subtitle: 'Extract & solve numbered papers', icon: FileText },
  { id: 'formulas', title: 'Formula Library', subtitle: '55+ verified KaTeX formulas', icon: BookOpen },
];

export const DashboardPage: React.FC = () => {
  const {
    user,
    setPage,
    setAuthModalOpen,
    history,
    savedSolutions,
    formulaBookmarks,
    practiceAttempts,
    topicMastery,
    setActiveSolution,
    sendToAISolver,
  } = useWorkspace();

  const masteryData = Object.entries(topicMastery).map(([topic, score]) => ({
    topic: topic.length > 16 ? `${topic.slice(0, 15)}…` : topic,
    fullTopic: topic,
    mastery: score,
  }));

  const weakestTopic = Object.entries(topicMastery).sort((a, b) => a[1] - b[1])[0];
  const avgAccuracy =
    practiceAttempts.length > 0
      ? Math.round(practiceAttempts.reduce((s, a) => s + a.accuracy, 0) / practiceAttempts.length)
      : 0;

  return (
    <div className="space-y-8">
      {/* Header Row */}
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-slate-950 dark:text-white">
            {user ? `Welcome back, ${user.name}` : 'Mathematics Workspace'}
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">
            {user
              ? `${user.email} · ${user.plan.toUpperCase()} Plan · Synced Workspace`
              : 'Guest Mode active — local calculator, grapher, and notes saved in this browser.'}
          </p>
        </div>

        <div className="flex items-center gap-3">
          {!user && (
            <button
              type="button"
              onClick={() => setAuthModalOpen(true)}
              className="px-4 py-2 rounded-lg border border-slate-300 dark:border-[#263044] text-xs font-medium text-slate-800 dark:text-slate-200 hover:border-indigo-500/60 transition-colors whitespace-nowrap shrink-0"
            >
              Sign In to Sync
            </button>
          )}
          <button
            type="button"
            onClick={() => setPage('ai-solver')}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-xs font-semibold text-white transition-colors whitespace-nowrap shrink-0"
          >
            New AI Solution
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* KPI Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          { label: 'Calculations Logged', value: String(history.length), sub: 'Across all math engines' },
          { label: 'Saved Solutions', value: String(savedSolutions.length), sub: 'Organized in folders' },
          { label: 'Favorite Formulas', value: String(formulaBookmarks.length), sub: 'Quick revision sheet' },
          {
            label: 'Practice Accuracy',
            value: practiceAttempts.length > 0 ? `${avgAccuracy}%` : '—',
            sub: `${practiceAttempts.length} completed drill${practiceAttempts.length === 1 ? '' : 's'}`,
          },
        ].map((kpi) => (
          <div
            key={kpi.label}
            className="rounded-xl border border-slate-200 dark:border-[#1F2737] bg-white dark:bg-[#10141D] p-5"
          >
            <div className="text-xs text-slate-500 dark:text-slate-400">{kpi.label}</div>
            <div className="mt-2 font-mono text-2xl font-bold tabular-nums text-slate-950 dark:text-white">
              {kpi.value}
            </div>
            <div className="mt-1 text-xs text-slate-500 dark:text-slate-400">{kpi.sub}</div>
          </div>
        ))}
      </div>

      {/* Quick Launch Grid */}
      <div className="space-y-3">
        <h2 className="text-sm font-semibold text-slate-900 dark:text-white">Computing Tools & Labs</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {QUICK_TOOLS.map((tool) => (
            <button
              key={tool.id}
              type="button"
              onClick={() => setPage(tool.id)}
              className="group text-left rounded-xl border border-slate-200 dark:border-[#1F2737] bg-white dark:bg-[#10141D] p-4 hover:border-indigo-500/60 transition-colors space-y-2"
            >
              <div className="flex items-center justify-between">
                <tool.icon className="w-4 h-4 text-indigo-600 dark:text-indigo-400" />
                <ArrowRight className="w-3.5 h-3.5 text-slate-400 group-hover:text-indigo-500 transition-colors" />
              </div>
              <div className="text-sm font-semibold text-slate-900 dark:text-white">{tool.title}</div>
              <div className="text-xs text-slate-500 dark:text-slate-400">{tool.subtitle}</div>
            </button>
          ))}
        </div>
      </div>

      {/* Mastery Analytics & Daily Challenge */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-7 rounded-xl border border-slate-200 dark:border-[#1F2737] bg-white dark:bg-[#10141D] p-6 space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-base font-semibold text-slate-900 dark:text-white">Topic Mastery Overview</h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">Updated automatically as you complete practice drills</p>
            </div>
            <button
              type="button"
              onClick={() => setPage('practice')}
              className="text-xs font-semibold text-indigo-600 dark:text-indigo-400 hover:underline"
            >
              Practice Now
            </button>
          </div>
          <div className="h-56 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={masteryData} margin={{ top: 8, right: 8, left: -18, bottom: 0 }}>
                <XAxis dataKey="topic" tick={{ fontSize: 11, fill: '#94a3b8' }} axisLine={false} tickLine={false} />
                <YAxis domain={[0, 100]} tick={{ fontSize: 11, fill: '#94a3b8' }} axisLine={false} tickLine={false} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#10141D',
                    border: '1px solid #242D40',
                    borderRadius: '8px',
                    fontSize: '12px',
                    color: '#EDF0F7',
                  }}
                />
                <Bar dataKey="mastery" fill="#6366f1" radius={[4, 4, 0, 0]} maxBarSize={40} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="lg:col-span-5 rounded-xl border border-slate-200 dark:border-[#1F2737] bg-white dark:bg-[#10141D] p-6 flex flex-col justify-between space-y-5">
          <div className="space-y-3">
            <div className="text-xs font-medium text-indigo-600 dark:text-indigo-400">Daily Challenge & Focus Area</div>
            <h2 className="text-base font-semibold text-slate-900 dark:text-white">
              Solve the 2nd-Order Laplace IVP
            </h2>
            <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
              Find <span className="font-mono">y(t)</span> satisfying <span className="font-mono">y&apos;&apos; + 4y = cos(2t)</span> with initial conditions <span className="font-mono">y(0) = 0, y&apos;(0) = 1</span>.
            </p>
            {weakestTopic && (
              <div className="rounded-lg border border-slate-200 dark:border-[#1F2737] bg-slate-50 dark:bg-[#0B0E15] p-3 text-xs text-slate-600 dark:text-slate-300">
                Recommended revision topic: <strong className="text-slate-900 dark:text-white">{weakestTopic[0]}</strong> ({weakestTopic[1]}% mastery).
              </div>
            )}
          </div>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => sendToAISolver("Solve the initial value problem y'' + 4y = cos(2t) with y(0) = 0 and y'(0) = 1 using Laplace transforms.")}
              className="flex-1 py-2.5 px-4 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-xs font-semibold text-white transition-colors"
            >
              Solve Daily Challenge
            </button>
            <button
              type="button"
              onClick={() => setPage('exam-prep')}
              className="py-2.5 px-4 rounded-lg border border-slate-200 dark:border-[#242D40] text-xs font-medium text-slate-700 dark:text-slate-200 hover:border-indigo-500/60"
            >
              Exam Prep
            </button>
          </div>
        </div>
      </div>

      {/* Recent Activity & Saved Solutions */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="rounded-xl border border-slate-200 dark:border-[#1F2737] bg-white dark:bg-[#10141D] p-6 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-semibold text-slate-900 dark:text-white">Recent Calculations</h2>
            <button type="button" onClick={() => setPage('history')} className="text-xs text-indigo-600 dark:text-indigo-400 hover:underline">
              View All
            </button>
          </div>
          {history.length === 0 ? (
            <div className="py-8 text-center text-sm text-slate-500 dark:text-slate-400">
              No calculations yet. Open the Scientific Calculator or AI Solver to start logging history.
            </div>
          ) : (
            <ul className="divide-y divide-slate-200 dark:divide-[#1F2737]">
              {history.slice(0, 5).map((item) => (
                <li key={item.id} className="py-3 flex items-center justify-between gap-4">
                  <div className="min-w-0">
                    <div className="font-mono text-xs text-slate-800 dark:text-slate-200 truncate">{item.expression}</div>
                    <div className="text-[11px] text-slate-500 mt-0.5">
                      {item.tool} · {item.subject}
                    </div>
                  </div>
                  <div className="font-mono text-sm font-semibold tabular-nums text-indigo-600 dark:text-indigo-300 shrink-0">
                    = {item.result}
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>

        <div className="rounded-xl border border-slate-200 dark:border-[#1F2737] bg-white dark:bg-[#10141D] p-6 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-semibold text-slate-900 dark:text-white">Saved Solutions</h2>
            <button type="button" onClick={() => setPage('saved')} className="text-xs text-indigo-600 dark:text-indigo-400 hover:underline">
              Manage Library
            </button>
          </div>
          {savedSolutions.length === 0 ? (
            <div className="py-8 text-center text-sm text-slate-500 dark:text-slate-400">
              Save any AI step-by-step derivation to organize notes by subject folder.
            </div>
          ) : (
            <ul className="divide-y divide-slate-200 dark:divide-[#1F2737]">
              {savedSolutions.slice(0, 5).map((sol) => (
                <li key={sol.id} className="py-3 flex items-center justify-between gap-4">
                  <div className="min-w-0">
                    <div className="text-sm font-medium text-slate-900 dark:text-slate-100 truncate">{sol.title}</div>
                    <div className="text-[11px] text-slate-500 mt-0.5">{sol.subject}</div>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setActiveSolution(sol.solution);
                      setPage('solution-viewer');
                    }}
                    className="text-xs font-semibold text-indigo-600 dark:text-indigo-400 hover:underline shrink-0"
                  >
                    Open
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </div>
  );
};
