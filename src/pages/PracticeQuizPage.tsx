import React, { useEffect, useMemo, useState } from 'react';
import { CheckCircle2, Clock, RotateCcw, Sparkles, XCircle } from 'lucide-react';
import { PRACTICE_BANK, type PracticeQuestion } from '../math/learningData.ts';
import { MathTex } from '../components/MathTex.tsx';
import { useWorkspace } from '../context/WorkspaceContext.tsx';
import type { DifficultyLevel } from '../types.ts';

export const PracticeQuizPage: React.FC = () => {
  const { recordPracticeAttempt, practiceAttempts, sendToAISolver, notify } = useWorkspace();

  const [subjectFilter, setSubjectFilter] = useState('All');
  const [diffFilter, setDiffFilter] = useState<'All' | DifficultyLevel>('All');
  const [timedMode, setTimedMode] = useState(true);
  const [started, setStarted] = useState(false);
  const [finished, setFinished] = useState(false);

  const [questions, setQuestions] = useState<PracticeQuestion[]>([]);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [elapsedSec, setElapsedSec] = useState(0);

  const pool = useMemo(() => {
    return PRACTICE_BANK.filter((q) => {
      if (subjectFilter !== 'All' && q.subject !== subjectFilter) return false;
      if (diffFilter !== 'All' && q.difficulty !== diffFilter) return false;
      return true;
    });
  }, [subjectFilter, diffFilter]);

  useEffect(() => {
    if (!started || finished || !timedMode) return;
    const id = setInterval(() => setElapsedSec((s) => s + 1), 1000);
    return () => clearInterval(id);
  }, [started, finished, timedMode]);

  const startQuiz = (customList?: PracticeQuestion[]) => {
    const list = customList && customList.length > 0 ? customList : pool;
    if (list.length === 0) {
      notify('No questions match your selected filters.', 'error');
      return;
    }
    setQuestions(list);
    setAnswers({});
    setElapsedSec(0);
    setFinished(false);
    setStarted(true);
  };

  const isCorrect = (q: PracticeQuestion, userAns: string | undefined): boolean => {
    if (!userAns || !userAns.trim()) return false;
    if (q.type === 'mcq') return userAns.trim() === q.correctAnswer;
    const num = Number(userAns.trim());
    const expected = Number(q.correctAnswer);
    return Number.isFinite(num) && Math.abs(num - expected) <= (q.numericTolerance ?? 0.05);
  };

  const handleSubmitQuiz = async () => {
    setFinished(true);
    const correctCount = questions.filter((q) => isCorrect(q, answers[q.id])).length;
    const accuracy = Math.round((correctCount / Math.max(1, questions.length)) * 100);
    await recordPracticeAttempt({
      topic: subjectFilter === 'All' ? questions[0]?.topic || 'Mixed Mathematics' : subjectFilter,
      difficulty: diffFilter === 'All' ? 'Intermediate' : diffFilter,
      score: correctCount,
      total: questions.length,
      accuracy,
      durationSec: elapsedSec,
    });
    notify(`Drill completed: ${correctCount}/${questions.length} (${accuracy}%)`, 'success');
  };

  const incorrectList = finished ? questions.filter((q) => !isCorrect(q, answers[q.id])) : [];
  const scoreCount = finished ? questions.length - incorrectList.length : 0;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold text-slate-950 dark:text-white">Practice & Quiz Center</h1>
          <p className="text-sm text-slate-600 dark:text-slate-400 mt-0.5">
            Timed drills across Engineering Math, Probability & Statistics, Calculus, Algebra, and Discrete Mathematics
          </p>
        </div>
        {started && timedMode && (
          <div className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 dark:border-[#242D40] bg-white dark:bg-[#10141D] px-3 py-1.5 font-mono text-xs tabular-nums">
            <Clock className="w-3.5 h-3.5 text-indigo-500" />
            {Math.floor(elapsedSec / 60)}:{String(elapsedSec % 60).padStart(2, '0')}
          </div>
        )}
      </div>

      {/* Setup Card */}
      {!started && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-7 rounded-xl border border-slate-200 dark:border-[#1F2737] bg-white dark:bg-[#10141D] p-6 space-y-5">
            <h2 className="text-base font-semibold text-slate-950 dark:text-white">Configure Practice Drill</h2>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
              <label className="space-y-1.5">
                <span className="text-slate-500">Subject</span>
                <select
                  value={subjectFilter}
                  onChange={(e) => setSubjectFilter(e.target.value)}
                  className="w-full rounded-lg border border-slate-200 dark:border-[#242D40] bg-slate-50 dark:bg-[#0B0E15] px-3 py-2 text-sm text-slate-900 dark:text-white"
                >
                  <option value="All">All Subjects ({PRACTICE_BANK.length} questions)</option>
                  <option value="Engineering Mathematics">Engineering Mathematics</option>
                  <option value="Probability & Statistics">Probability & Statistics</option>
                  <option value="Calculus">Calculus</option>
                  <option value="Algebra">Algebra</option>
                  <option value="Discrete Mathematics">Discrete Mathematics</option>
                </select>
              </label>

              <label className="space-y-1.5">
                <span className="text-slate-500">Difficulty</span>
                <select
                  value={diffFilter}
                  onChange={(e) => setDiffFilter(e.target.value as 'All' | DifficultyLevel)}
                  className="w-full rounded-lg border border-slate-200 dark:border-[#242D40] bg-slate-50 dark:bg-[#0B0E15] px-3 py-2 text-sm text-slate-900 dark:text-white"
                >
                  <option value="All">All Levels</option>
                  <option value="Beginner">Beginner</option>
                  <option value="Intermediate">Intermediate</option>
                  <option value="Advanced">Advanced</option>
                </select>
              </label>
            </div>

            <label className="flex items-center gap-2 text-xs text-slate-600 dark:text-slate-300 cursor-pointer">
              <input type="checkbox" checked={timedMode} onChange={(e) => setTimedMode(e.target.checked)} />
              Enable live drill timer
            </label>

            <div className="pt-2 flex items-center justify-between">
              <span className="text-xs text-slate-500">{pool.length} questions matched</span>
              <button
                type="button"
                onClick={() => startQuiz()}
                className="px-5 py-2.5 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-xs font-semibold text-white"
              >
                Start Practice Session
              </button>
            </div>
          </div>

          <div className="lg:col-span-5 rounded-xl border border-slate-200 dark:border-[#1F2737] bg-white dark:bg-[#10141D] p-6 space-y-3">
            <h2 className="text-base font-semibold text-slate-950 dark:text-white">Recent Drill History</h2>
            {practiceAttempts.length === 0 ? (
              <p className="text-xs text-slate-500 py-8 text-center">Complete a practice quiz to track accuracy over time.</p>
            ) : (
              <ul className="divide-y divide-slate-200 dark:divide-[#1F2737]">
                {practiceAttempts.slice(0, 6).map((a) => (
                  <li key={a.id} className="py-2.5 flex items-center justify-between text-xs">
                    <div>
                      <div className="font-medium text-slate-900 dark:text-white">{a.topic}</div>
                      <div className="text-slate-500">{a.difficulty} · {a.durationSec}s</div>
                    </div>
                    <div className="font-mono font-semibold text-indigo-600 dark:text-indigo-300">
                      {a.score}/{a.total} ({a.accuracy}%)
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      )}

      {/* Active / Graded Questions */}
      {started && (
        <div className="space-y-5">
          {finished && (
            <div className="rounded-xl border border-indigo-500/40 bg-indigo-50/50 dark:bg-[#131829] p-5 flex flex-wrap items-center justify-between gap-4">
              <div>
                <div className="text-xs text-indigo-600 dark:text-indigo-300 font-medium">Session Results</div>
                <div className="text-2xl font-display font-bold text-slate-950 dark:text-white mt-0.5 tabular-nums">
                  {scoreCount} / {questions.length} Correct ({Math.round((scoreCount / Math.max(1, questions.length)) * 100)}%)
                </div>
              </div>
              <div className="flex flex-wrap gap-2">
                {incorrectList.length > 0 && (
                  <button
                    type="button"
                    onClick={() => startQuiz(incorrectList)}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-xs font-semibold text-white"
                  >
                    <RotateCcw className="w-3.5 h-3.5" /> Retry Incorrect ({incorrectList.length})
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setStarted(false)}
                  className="px-4 py-2 rounded-lg border border-slate-300 dark:border-[#263044] text-xs font-medium text-slate-800 dark:text-slate-200"
                >
                  New Configuration
                </button>
              </div>
            </div>
          )}

          {questions.map((q, idx) => {
            const val = answers[q.id] || '';
            const right = finished && isCorrect(q, val);
            return (
              <div
                key={q.id}
                className="rounded-xl border border-slate-200 dark:border-[#1F2737] bg-white dark:bg-[#10141D] p-5 space-y-3"
              >
                <div className="flex items-center justify-between text-xs text-slate-500">
                  <span>
                    Q{idx + 1} · {q.subject} · {q.topic} ({q.difficulty})
                  </span>
                  <span className="font-mono">{q.marks} Marks</span>
                </div>
                <p className="text-sm font-medium text-slate-900 dark:text-white">{q.question}</p>
                {q.latex && <MathTex tex={q.latex} block />}

                {q.type === 'mcq' && q.options ? (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    {q.options.map((opt) => (
                      <button
                        key={opt}
                        type="button"
                        disabled={finished}
                        onClick={() => setAnswers((prev) => ({ ...prev, [q.id]: opt }))}
                        className={`text-left px-3.5 py-2.5 rounded-lg border text-xs font-mono transition-colors ${
                          val === opt
                            ? 'border-indigo-500 bg-indigo-50 dark:bg-indigo-950/50 text-indigo-800 dark:text-indigo-200'
                            : 'border-slate-200 dark:border-[#242D40] bg-slate-50 dark:bg-[#0B0E15] text-slate-800 dark:text-slate-200 hover:border-indigo-500/40'
                        }`}
                      >
                        {opt}
                      </button>
                    ))}
                  </div>
                ) : (
                  <input
                    disabled={finished}
                    value={val}
                    onChange={(e) => setAnswers((prev) => ({ ...prev, [q.id]: e.target.value }))}
                    placeholder="Enter numerical value..."
                    className="w-full sm:w-64 rounded-lg border border-slate-200 dark:border-[#242D40] bg-slate-50 dark:bg-[#0B0E15] px-3.5 py-2 font-mono text-sm"
                  />
                )}

                {finished && (
                  <div
                    className={`rounded-lg border p-3.5 text-xs space-y-1.5 ${
                      right
                        ? 'border-emerald-500/30 bg-emerald-50/60 dark:bg-emerald-950/20 text-emerald-900 dark:text-emerald-200'
                        : 'border-rose-500/30 bg-rose-50/60 dark:bg-rose-950/20 text-rose-900 dark:text-rose-200'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span className="inline-flex items-center gap-1.5 font-semibold">
                        {right ? <CheckCircle2 className="w-4 h-4" /> : <XCircle className="w-4 h-4" />}
                        {right ? 'Correct' : `Incorrect — Correct Answer: ${q.correctAnswer}`}
                      </span>
                      <button
                        type="button"
                        onClick={() => sendToAISolver(`${q.question} ${q.latex || ''}`)}
                        className="inline-flex items-center gap-1 text-indigo-600 dark:text-indigo-400 hover:underline"
                      >
                        <Sparkles className="w-3 h-3" /> Full AI Derivation
                      </button>
                    </div>
                    <p className="text-slate-700 dark:text-slate-300">{q.explanation}</p>
                  </div>
                )}
              </div>
            );
          })}

          {!finished && (
            <div className="flex justify-end gap-3">
              <button
                type="button"
                onClick={() => setStarted(false)}
                className="px-4 py-2.5 rounded-lg border border-slate-200 dark:border-[#242D40] text-xs font-medium"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleSubmitQuiz}
                className="px-6 py-2.5 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-xs font-semibold text-white"
              >
                Submit & Grade Quiz
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
