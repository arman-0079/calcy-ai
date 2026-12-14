import React, { useEffect, useState } from 'react';
import { Loader2, Sparkles } from 'lucide-react';
import { MathEditor } from '../components/MathEditor.tsx';
import { SolutionViewer } from '../components/SolutionViewer.tsx';
import { useWorkspace } from '../context/WorkspaceContext.tsx';
import type { AISolutionData, DifficultyLevel, ExplanationMode, SolverLanguage } from '../types.ts';

const SUBJECT_HINTS = [
  'Auto-Detect',
  'Engineering Mathematics',
  'Probability & Statistics',
  'Calculus',
  'Algebra',
  'Discrete Mathematics',
];

const SAMPLE_PROBLEMS = [
  {
    label: 'Laplace IVP',
    subject: 'Engineering Mathematics',
    text: "Solve the differential equation y'' + 3y' + 2y = e^(-t) with y(0) = 0, y'(0) = 1 using Laplace transforms.",
  },
  {
    label: 'Bayes Theorem',
    subject: 'Probability & Statistics',
    text: 'A factory has Machine A producing 60% of items (2% defective) and Machine B producing 40% (5% defective). If a randomly selected item is defective, find the probability it came from Machine B.',
  },
  {
    label: 'Definite Integral',
    subject: 'Calculus',
    text: 'Evaluate the definite integral \\int_{0}^{\\pi} x \\sin(x)\\,dx using integration by parts and verify the result.',
  },
  {
    label: 'Eigenvalues 2×2',
    subject: 'Engineering Mathematics',
    text: 'Find the eigenvalues and normalized eigenvectors of the matrix A = [[4, 2], [1, 3]].',
  },
  {
    label: 'Recurrence Relation',
    subject: 'Discrete Mathematics',
    text: 'Solve the linear recurrence relation a_n = 5a_{n-1} - 6a_{n-2} with a_0 = 1 and a_1 = 4.',
  },
];

export const AISolverPage: React.FC = () => {
  const {
    preferences,
    authToken,
    activeSolution,
    setActiveSolution,
    pendingSolverPrompt,
    clearPendingSolverPrompt,
    addHistory,
    notify,
  } = useWorkspace();

  const [question, setQuestion] = useState(
    "Solve the differential equation y'' + 3y' + 2y = e^(-t) with y(0) = 0, y'(0) = 1 using Laplace transforms."
  );
  const [subjectHint, setSubjectHint] = useState('Auto-Detect');
  const [mode, setMode] = useState<ExplanationMode>('step-by-step');
  const [language, setLanguage] = useState<SolverLanguage>(preferences.language);
  const [difficulty, setDifficulty] = useState<DifficultyLevel>(preferences.difficulty);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (pendingSolverPrompt) {
      setQuestion(pendingSolverPrompt);
      clearPendingSolverPrompt();
    }
  }, [pendingSolverPrompt, clearPendingSolverPrompt]);

  const runSolve = async (methodPreference?: string) => {
    const q = question.trim();
    if (!q || loading) return;
    setLoading(true);
    setError('');
    try {
      const headers: Record<string, string> = { 'Content-Type': 'application/json' };
      if (authToken) headers.Authorization = `Bearer ${authToken}`;
      const res = await fetch('/api/ai/solve', {
        method: 'POST',
        headers,
        body: JSON.stringify({
          question: q,
          subjectHint: subjectHint === 'Auto-Detect' ? undefined : subjectHint,
          mode,
          language,
          difficulty,
          methodPreference,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Solver request failed');

      const sol = data.solution as AISolutionData;
      setActiveSolution(sol);
      await addHistory({
        tool: 'AI Math Solver',
        subject: sol.subject,
        expression: q.slice(0, 140),
        result: sol.finalAnswerPlain || sol.finalAnswerLatex,
        latex: sol.finalAnswerLatex,
      });
      notify('Solution generated and verified', 'success');
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Unable to solve problem';
      setError(msg);
      notify(msg, 'error');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-bold text-slate-950 dark:text-white">AI Math Problem Solver</h1>
        <p className="text-sm text-slate-600 dark:text-slate-400 mt-0.5">
          Structured mathematical derivations with deterministic verification, multiple explanation modes, and Hindi/Hinglish support
        </p>
      </div>

      {/* Input & Configuration Panel */}
      <div className="rounded-xl border border-slate-200 dark:border-[#1F2737] bg-white dark:bg-[#10141D] p-5 space-y-4">
        <MathEditor
          value={question}
          onChange={setQuestion}
          onSubmit={() => runSolve()}
          rows={3}
          label="Ctrl/Cmd + Enter to solve"
        />

        {/* Quick Sample Problems */}
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs text-slate-500 dark:text-slate-400">Examples:</span>
          {SAMPLE_PROBLEMS.map((s) => (
            <button
              key={s.label}
              type="button"
              onClick={() => {
                setQuestion(s.text);
                setSubjectHint(s.subject);
              }}
              className="px-2.5 py-1 rounded-md border border-slate-200 dark:border-[#242D40] bg-slate-50 dark:bg-[#141A26] text-xs text-slate-700 dark:text-slate-300 hover:border-indigo-500/60 transition-colors"
            >
              {s.label}
            </button>
          ))}
        </div>

        {/* Mode / Language / Difficulty / Subject Controls */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 pt-2 border-t border-slate-200 dark:border-[#1F2737]">
          <div>
            <label className="block text-[11px] font-medium text-slate-500 dark:text-slate-400 mb-1">
              Explanation Mode
            </label>
            <select
              value={mode}
              onChange={(e) => setMode(e.target.value as ExplanationMode)}
              className="w-full rounded-lg border border-slate-200 dark:border-[#242D40] bg-slate-50 dark:bg-[#0B0E15] px-3 py-2 text-xs text-slate-900 dark:text-slate-100"
            >
              <option value="quick">Quick Answer</option>
              <option value="step-by-step">Step-by-Step</option>
              <option value="learn">Learn Mode (Conceptual)</option>
              <option value="exam">Exam Answer Mode</option>
            </select>
          </div>

          <div>
            <label className="block text-[11px] font-medium text-slate-500 dark:text-slate-400 mb-1">Language</label>
            <select
              value={language}
              onChange={(e) => setLanguage(e.target.value as SolverLanguage)}
              className="w-full rounded-lg border border-slate-200 dark:border-[#242D40] bg-slate-50 dark:bg-[#0B0E15] px-3 py-2 text-xs text-slate-900 dark:text-slate-100"
            >
              <option value="English">English</option>
              <option value="Hindi">Hindi (हिन्दी)</option>
              <option value="Hinglish">Hinglish</option>
            </select>
          </div>

          <div>
            <label className="block text-[11px] font-medium text-slate-500 dark:text-slate-400 mb-1">Difficulty</label>
            <select
              value={difficulty}
              onChange={(e) => setDifficulty(e.target.value as DifficultyLevel)}
              className="w-full rounded-lg border border-slate-200 dark:border-[#242D40] bg-slate-50 dark:bg-[#0B0E15] px-3 py-2 text-xs text-slate-900 dark:text-slate-100"
            >
              <option value="Beginner">Beginner</option>
              <option value="Intermediate">Intermediate</option>
              <option value="Advanced">Advanced</option>
            </select>
          </div>

          <div>
            <label className="block text-[11px] font-medium text-slate-500 dark:text-slate-400 mb-1">Subject</label>
            <select
              value={subjectHint}
              onChange={(e) => setSubjectHint(e.target.value)}
              className="w-full rounded-lg border border-slate-200 dark:border-[#242D40] bg-slate-50 dark:bg-[#0B0E15] px-3 py-2 text-xs text-slate-900 dark:text-slate-100"
            >
              {SUBJECT_HINTS.map((h) => (
                <option key={h} value={h}>
                  {h}
                </option>
              ))}
            </select>
          </div>
        </div>

        {error && (
          <div className="rounded-lg border border-rose-500/40 bg-rose-50 dark:bg-rose-950/30 px-4 py-2.5 text-xs text-rose-700 dark:text-rose-300">
            {error}
          </div>
        )}

        <div className="flex justify-end">
          <button
            type="button"
            disabled={loading || !question.trim()}
            onClick={() => runSolve()}
            className="inline-flex items-center gap-2 rounded-lg bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 px-5 py-2.5 text-sm font-semibold text-white transition-colors"
          >
            {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Sparkles className="w-4 h-4" />}
            {loading ? 'Solving & Verifying...' : 'Solve Step-by-Step'}
          </button>
        </div>
      </div>

      {/* Active Solution Output */}
      {activeSolution && (
        <SolutionViewer
          solution={activeSolution}
          onRegenerateAlternative={(methodPref) => runSolve(methodPref)}
          isRegenerating={loading}
        />
      )}
    </div>
  );
};
