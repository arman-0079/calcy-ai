import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Search, ArrowRight, X } from 'lucide-react';
import { useWorkspace } from '../context/WorkspaceContext.tsx';
import { FORMULA_LIBRARY } from '../math/formulas.ts';
import type { PageId } from '../types.ts';

const NAV_COMMANDS: { id: PageId; title: string; group: string; keywords: string }[] = [
  { id: 'dashboard', title: 'Workspace Dashboard', group: 'Workspace', keywords: 'home overview progress stats' },
  { id: 'calculator', title: 'Scientific Calculator', group: 'Core Tools', keywords: 'calc trig log complex fraction' },
  { id: 'ai-solver', title: 'AI Math Solver', group: 'Core Tools', keywords: 'solve step by step gemini explain' },
  { id: 'solution-viewer', title: 'Step-by-Step Solution Viewer', group: 'Core Tools', keywords: 'viewer steps verification' },
  { id: 'graphing', title: 'Interactive Graphing Calculator', group: 'Core Tools', keywords: 'plot graph polar parametric derivative integral' },
  { id: 'matrix', title: 'Matrix Calculator', group: 'Advanced Labs', keywords: 'determinant inverse eigenvalue rref linear system' },
  { id: 'equations', title: 'Equation & Calculus Tools', group: 'Advanced Labs', keywords: 'quadratic polynomial derivative integral limit laplace unit converter' },
  { id: 'statistics', title: 'Probability & Statistics Lab', group: 'Advanced Labs', keywords: 'mean median variance correlation regression binomial normal z-test t-test chi-square anova' },
  { id: 'camera-solver', title: 'Camera / Image Question Solver', group: 'Capture & Docs', keywords: 'ocr photo scan handwriting camera' },
  { id: 'document-solver', title: 'Document / PDF Solver', group: 'Capture & Docs', keywords: 'pdf docx csv extract questions paper' },
  { id: 'formulas', title: 'Formula Library', group: 'Learn & Prepare', keywords: 'identities theorems equations reference' },
  { id: 'learning', title: 'Learning Center & AI Tutor', group: 'Learn & Prepare', keywords: 'lessons tutor concepts hinglish' },
  { id: 'practice', title: 'Practice & Quiz Center', group: 'Learn & Prepare', keywords: 'mcq quiz test drill' },
  { id: 'exam-prep', title: 'Exam Preparation Mode', group: 'Learn & Prepare', keywords: 'btech mock exam syllabus previous year' },
  { id: 'history', title: 'Calculation History', group: 'Library', keywords: 'past calculations log' },
  { id: 'saved', title: 'Saved Solutions & Folders', group: 'Library', keywords: 'bookmarks folders notes share' },
  { id: 'profile', title: 'User Profile', group: 'Account', keywords: 'account user stats' },
  { id: 'settings', title: 'Settings & Shortcuts', group: 'Account', keywords: 'theme dark light language precision pwa' },
  { id: 'pricing', title: 'Pricing & Subscription', group: 'Account', keywords: 'plans free pro premium' },
  { id: 'help', title: 'Help & Documentation', group: 'Account', keywords: 'docs guide faq syntax' },
  { id: 'landing', title: 'Landing Page', group: 'General', keywords: 'marketing overview intro' },
];

export const CommandPalette: React.FC = () => {
  const { commandOpen, setCommandOpen, setPage, sendToAISolver } = useWorkspace();
  const [query, setQuery] = useState('');
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (commandOpen) {
      setQuery('');
      requestAnimationFrame(() => inputRef.current?.focus());
    }
  }, [commandOpen]);

  const filteredNav = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return NAV_COMMANDS.slice(0, 10);
    return NAV_COMMANDS.filter(
      (c) => c.title.toLowerCase().includes(q) || c.keywords.includes(q) || c.group.toLowerCase().includes(q)
    ).slice(0, 8);
  }, [query]);

  const filteredFormulas = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return [];
    return FORMULA_LIBRARY.filter(
      (f) => f.name.toLowerCase().includes(q) || f.topic.toLowerCase().includes(q) || f.subject.toLowerCase().includes(q)
    ).slice(0, 5);
  }, [query]);

  if (!commandOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center bg-black/65 pt-20 px-4"
      onClick={() => setCommandOpen(false)}
    >
      <div
        className="w-full max-w-xl rounded-xl border border-slate-200 dark:border-[#242E42] bg-white dark:bg-[#10141D] shadow-2xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center gap-3 px-4 py-3 border-b border-slate-200 dark:border-[#1F2737]">
          <Search className="w-4 h-4 text-slate-400 shrink-0" />
          <input
            ref={inputRef}
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Escape') setCommandOpen(false);
              if (e.key === 'Enter' && query.trim() && filteredNav.length === 0) {
                sendToAISolver(query.trim());
                setCommandOpen(false);
              }
            }}
            placeholder="Jump to a tool, search a formula, or press Enter to solve with AI..."
            className="flex-1 bg-transparent text-sm text-slate-900 dark:text-slate-100 placeholder-slate-400 focus:outline-none"
          />
          <button
            type="button"
            onClick={() => setCommandOpen(false)}
            className="p-1 rounded text-slate-400 hover:text-slate-700 dark:hover:text-slate-200"
            aria-label="Close search palette"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="max-h-96 overflow-y-auto p-2 space-y-3">
          {query.trim().length > 2 && (
            <button
              type="button"
              onClick={() => {
                sendToAISolver(query.trim());
                setCommandOpen(false);
              }}
              className="w-full flex items-center justify-between px-3 py-2.5 rounded-lg bg-indigo-50 dark:bg-indigo-950/50 text-left text-sm text-indigo-700 dark:text-indigo-200 hover:bg-indigo-100 dark:hover:bg-indigo-900/50 transition-colors"
            >
              <span className="truncate">Solve &ldquo;{query.trim()}&rdquo; with AI Math Solver</span>
              <ArrowRight className="w-4 h-4 shrink-0" />
            </button>
          )}

          {filteredNav.length > 0 && (
            <div>
              <div className="px-3 py-1 text-xs font-medium text-slate-400">Workspace Tools</div>
              {filteredNav.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    setPage(item.id);
                    setCommandOpen(false);
                  }}
                  className="w-full flex items-center justify-between px-3 py-2 rounded-lg text-sm text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-[#161C29] transition-colors"
                >
                  <span>{item.title}</span>
                  <span className="text-xs text-slate-400">{item.group}</span>
                </button>
              ))}
            </div>
          )}

          {filteredFormulas.length > 0 && (
            <div>
              <div className="px-3 py-1 text-xs font-medium text-slate-400">Formulas</div>
              {filteredFormulas.map((f) => (
                <button
                  key={f.id}
                  type="button"
                  onClick={() => {
                    setPage('formulas');
                    setCommandOpen(false);
                  }}
                  className="w-full flex items-center justify-between px-3 py-2 rounded-lg text-sm text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-[#161C29] transition-colors"
                >
                  <span>{f.name}</span>
                  <span className="text-xs text-slate-400">{f.subject}</span>
                </button>
              ))}
            </div>
          )}
        </div>

        <div className="px-4 py-2 border-t border-slate-200 dark:border-[#1F2737] flex items-center justify-between text-xs text-slate-400">
          <span>Shortcut: Ctrl/Cmd + K</span>
          <span>Esc to close</span>
        </div>
      </div>
    </div>
  );
};
