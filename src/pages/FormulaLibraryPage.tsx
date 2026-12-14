import React, { useMemo, useState } from 'react';
import { Copy, Search, Sparkles, Star } from 'lucide-react';
import { FORMULA_LIBRARY, type FormulaEntry } from '../math/formulas.ts';
import { MathTex } from '../components/MathTex.tsx';
import { useWorkspace } from '../context/WorkspaceContext.tsx';

const SUBJECT_FILTERS = [
  'All',
  'Favorites',
  'Engineering Mathematics',
  'Probability & Statistics',
  'Calculus',
  'Algebra',
  'Discrete Mathematics',
];

export const FormulaLibraryPage: React.FC = () => {
  const { formulaBookmarks, toggleFormulaBookmark, recentFormulaIds, markFormulaViewed, sendToAISolver, notify } =
    useWorkspace();

  const [search, setSearch] = useState('');
  const [subject, setSubject] = useState('All');
  const [selected, setSelected] = useState<FormulaEntry>(FORMULA_LIBRARY[0]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return FORMULA_LIBRARY.filter((f) => {
      if (subject === 'Favorites' && !formulaBookmarks.includes(f.id)) return false;
      if (subject !== 'All' && subject !== 'Favorites' && f.subject !== subject) return false;
      if (!q) return true;
      return (
        f.name.toLowerCase().includes(q) ||
        f.topic.toLowerCase().includes(q) ||
        f.subject.toLowerCase().includes(q) ||
        f.derivation.toLowerCase().includes(q)
      );
    });
  }, [search, subject, formulaBookmarks]);

  const selectFormula = (f: FormulaEntry) => {
    setSelected(f);
    markFormulaViewed(f.id);
  };

  const recentItems = recentFormulaIds
    .map((id) => FORMULA_LIBRARY.find((f) => f.id === id))
    .filter((f): f is FormulaEntry => Boolean(f))
    .slice(0, 5);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold text-slate-950 dark:text-white">Formula Library</h1>
          <p className="text-sm text-slate-600 dark:text-slate-400 mt-0.5">
            Verified mathematical identities, theorems, variable definitions, conditions, and worked examples
          </p>
        </div>
        <div className="relative w-full sm:w-80">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search Laplace, Bayes, Taylor, Green..."
            className="w-full rounded-lg border border-slate-200 dark:border-[#242D40] bg-white dark:bg-[#10141D] pl-9 pr-3 py-2 text-xs text-slate-900 dark:text-slate-100 focus:outline-none focus:border-indigo-500"
          />
        </div>
      </div>

      {/* Subject Filter Bar */}
      <div className="flex flex-wrap gap-1.5">
        {SUBJECT_FILTERS.map((s) => (
          <button
            key={s}
            type="button"
            onClick={() => setSubject(s)}
            className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
              subject === s
                ? 'bg-indigo-600 text-white'
                : 'border border-slate-200 dark:border-[#242D40] bg-white dark:bg-[#10141D] text-slate-600 dark:text-slate-300 hover:border-indigo-500/50'
            }`}
          >
            {s}
            {s === 'Favorites' ? ` (${formulaBookmarks.length})` : ''}
          </button>
        ))}
      </div>

      {recentItems.length > 0 && (
        <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
          <span>Recently viewed:</span>
          {recentItems.map((r) => (
            <button
              key={r.id}
              type="button"
              onClick={() => selectFormula(r)}
              className="px-2 py-0.5 rounded border border-slate-200 dark:border-[#242D40] hover:border-indigo-500/60 text-slate-700 dark:text-slate-300"
            >
              {r.name}
            </button>
          ))}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Formula List */}
        <div className="lg:col-span-5 space-y-2 max-h-[640px] overflow-y-auto pr-1">
          {filtered.length === 0 ? (
            <div className="rounded-xl border border-slate-200 dark:border-[#1F2737] bg-white dark:bg-[#10141D] p-8 text-center text-sm text-slate-500">
              No formulas match your filter.
            </div>
          ) : (
            filtered.map((f) => {
              const isBookmarked = formulaBookmarks.includes(f.id);
              const isActive = selected.id === f.id;
              return (
                <div
                  key={f.id}
                  onClick={() => selectFormula(f)}
                  role="button"
                  tabIndex={0}
                  onKeyDown={(e) => e.key === 'Enter' && selectFormula(f)}
                  className={`rounded-xl border p-4 cursor-pointer transition-colors ${
                    isActive
                      ? 'border-indigo-500 bg-indigo-50/40 dark:bg-[#141A2C]'
                      : 'border-slate-200 dark:border-[#1F2737] bg-white dark:bg-[#10141D] hover:border-indigo-500/40'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <div className="text-sm font-semibold text-slate-900 dark:text-white">{f.name}</div>
                      <div className="text-[11px] text-slate-500 mt-0.5">
                        {f.subject} · {f.topic}
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        toggleFormulaBookmark(f.id);
                      }}
                      aria-label="Toggle favorite formula"
                      className="p-1 text-slate-400 hover:text-amber-400"
                    >
                      <Star className={`w-4 h-4 ${isBookmarked ? 'fill-amber-400 text-amber-400' : ''}`} />
                    </button>
                  </div>
                  <div className="mt-2.5 overflow-x-auto text-xs text-slate-800 dark:text-slate-200">
                    <MathTex tex={f.latex} />
                  </div>
                </div>
              );
            })
          )}
        </div>

        {/* Formula Inspector */}
        <div className="lg:col-span-7 rounded-xl border border-slate-200 dark:border-[#1F2737] bg-white dark:bg-[#10141D] p-6 space-y-5">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <div className="text-xs font-medium text-indigo-600 dark:text-indigo-400">
                {selected.subject} · {selected.topic}
              </div>
              <h2 className="text-xl font-bold text-slate-950 dark:text-white mt-1">{selected.name}</h2>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={async () => {
                  await navigator.clipboard.writeText(selected.latex);
                  notify('LaTeX copied', 'success');
                }}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 dark:border-[#242D40] text-xs font-medium text-slate-700 dark:text-slate-200 hover:border-indigo-500/60"
              >
                <Copy className="w-3.5 h-3.5" /> Copy LaTeX
              </button>
              <button
                type="button"
                onClick={() =>
                  sendToAISolver(`Explain and solve an exam-level worked example using ${selected.name} (${selected.latex}).`)
                }
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-xs font-semibold text-white"
              >
                <Sparkles className="w-3.5 h-3.5" /> Practice in AI Solver
              </button>
            </div>
          </div>

          <div className="rounded-xl border border-indigo-500/30 bg-indigo-50/50 dark:bg-[#131829] p-5 text-slate-950 dark:text-white">
            <MathTex tex={selected.latex} block />
          </div>

          <div className="space-y-2">
            <h3 className="text-xs font-semibold text-slate-500 dark:text-slate-400">Variables & Definitions</h3>
            <div className="divide-y divide-slate-200 dark:divide-[#1F2737] rounded-lg border border-slate-200 dark:border-[#1F2737] bg-slate-50 dark:bg-[#0B0E15]">
              {selected.variables.map((v, i) => (
                <div key={i} className="px-3.5 py-2.5 flex items-center gap-4 text-xs">
                  <div className="min-w-[80px] text-indigo-600 dark:text-indigo-300">
                    <MathTex tex={v.symbol} />
                  </div>
                  <div className="text-slate-700 dark:text-slate-300">{v.meaning}</div>
                </div>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
            <div className="rounded-lg border border-slate-200 dark:border-[#1F2737] bg-slate-50 dark:bg-[#0B0E15] p-4 space-y-1">
              <div className="text-xs font-semibold text-slate-500">Conditions of Application</div>
              <p className="text-slate-700 dark:text-slate-300 text-xs leading-relaxed">{selected.conditions}</p>
            </div>
            <div className="rounded-lg border border-slate-200 dark:border-[#1F2737] bg-slate-50 dark:bg-[#0B0E15] p-4 space-y-1">
              <div className="text-xs font-semibold text-slate-500">Derivation & Intuition</div>
              <p className="text-slate-700 dark:text-slate-300 text-xs leading-relaxed">{selected.derivation}</p>
            </div>
          </div>

          <div className="rounded-lg border border-slate-200 dark:border-[#1F2737] bg-slate-50 dark:bg-[#0B0E15] p-4 space-y-1">
            <div className="text-xs font-semibold text-slate-500">Worked Example</div>
            <p className="text-sm font-mono text-slate-800 dark:text-slate-200">{selected.example}</p>
          </div>

          {selected.relatedIds.length > 0 && (
            <div className="pt-2 border-t border-slate-200 dark:border-[#1F2737] flex flex-wrap items-center gap-2 text-xs">
              <span className="text-slate-500">Related formulas:</span>
              {selected.relatedIds.map((rid) => {
                const rel = FORMULA_LIBRARY.find((x) => x.id === rid);
                if (!rel) return null;
                return (
                  <button
                    key={rid}
                    type="button"
                    onClick={() => selectFormula(rel)}
                    className="px-2.5 py-1 rounded border border-slate-200 dark:border-[#242D40] text-indigo-600 dark:text-indigo-400 hover:border-indigo-500/60"
                  >
                    {rel.name}
                  </button>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
