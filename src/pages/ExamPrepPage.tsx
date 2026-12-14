import React, { useMemo, useState } from 'react';
import { Clock, FileCheck2, Printer, Sparkles } from 'lucide-react';
import { EXAM_SYLLABI, PRACTICE_BANK } from '../math/learningData.ts';
import { FORMULA_LIBRARY } from '../math/formulas.ts';
import { MathTex } from '../components/MathTex.tsx';
import { useWorkspace } from '../context/WorkspaceContext.tsx';

export const ExamPrepPage: React.FC = () => {
  const { recordExamResult, examRecords, sendToAISolver, notify } = useWorkspace();
  const [syllabusId, setSyllabusId] = useState(EXAM_SYLLABI[0].id);
  const [customTopics, setCustomTopics] = useState('');
  const [mockActive, setMockActive] = useState(false);
  const [mockSubmitted, setMockSubmitted] = useState(false);
  const [mockAnswers, setMockAnswers] = useState<Record<string, string>>({});
  const [showRevisionSheet, setShowRevisionSheet] = useState(false);

  const syllabus = EXAM_SYLLABI.find((s) => s.id === syllabusId) || EXAM_SYLLABI[0];

  const mockQuestions = useMemo(() => PRACTICE_BANK.slice(0, 6), []);
  const maxMarks = useMemo(() => mockQuestions.reduce((s, q) => s + q.marks, 0), [mockQuestions]);

  const revisionFormulas = useMemo(() => {
    const subjKey =
      syllabusId === 'btech-ps'
        ? 'Probability & Statistics'
        : syllabusId === 'discrete-cs'
          ? 'Discrete Mathematics'
          : 'Engineering Mathematics';
    return FORMULA_LIBRARY.filter((f) => f.subject === subjKey || f.subject === 'Calculus').slice(0, 10);
  }, [syllabusId]);

  const handleGradeMock = async () => {
    let earned = 0;
    for (const q of mockQuestions) {
      const ans = (mockAnswers[q.id] || '').trim();
      if (q.type === 'mcq' && ans === q.correctAnswer) earned += q.marks;
      if (q.type === 'numerical') {
        const n = Number(ans);
        if (Number.isFinite(n) && Math.abs(n - Number(q.correctAnswer)) <= (q.numericTolerance ?? 0.05)) {
          earned += q.marks;
        }
      }
    }
    setMockSubmitted(true);
    await recordExamResult({
      subject: syllabus.name,
      title: `${syllabus.program} Timed Mock`,
      score: earned,
      maxMarks,
      durationSec: 420,
    });
    notify(`Mock exam graded: ${earned} / ${maxMarks} marks`, 'success');
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold text-slate-950 dark:text-white">Exam Preparation Mode</h1>
          <p className="text-sm text-slate-600 dark:text-slate-400 mt-0.5">
            Syllabus blueprints, historical topic frequency analysis, marks-formatted mock papers, and printable formula sheets
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => setShowRevisionSheet((v) => !v)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-slate-200 dark:border-[#242D40] bg-white dark:bg-[#10141D] text-xs font-medium text-slate-700 dark:text-slate-200"
          >
            <FileCheck2 className="w-3.5 h-3.5" /> {showRevisionSheet ? 'Hide Formula Sheet' : 'Formula Revision Sheet'}
          </button>
          <button
            type="button"
            onClick={() => {
              setMockActive(true);
              setMockSubmitted(false);
              setMockAnswers({});
            }}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-xs font-semibold text-white"
          >
            <Clock className="w-3.5 h-3.5" /> Start Timed Mock Exam
          </button>
        </div>
      </div>

      {/* Syllabus Selector */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {EXAM_SYLLABI.map((s) => (
          <button
            key={s.id}
            type="button"
            onClick={() => setSyllabusId(s.id)}
            className={`text-left rounded-xl border p-4 transition-colors ${
              syllabusId === s.id
                ? 'border-indigo-500 bg-indigo-50/40 dark:bg-[#141A2C]'
                : 'border-slate-200 dark:border-[#1F2737] bg-white dark:bg-[#10141D] hover:border-indigo-500/40'
            }`}
          >
            <div className="text-[11px] font-medium text-indigo-600 dark:text-indigo-400">{s.program}</div>
            <div className="text-sm font-semibold text-slate-950 dark:text-white mt-1">{s.name}</div>
            <div className="text-xs text-slate-500 mt-1">{s.topics.length} core syllabus units</div>
          </button>
        ))}
      </div>

      {/* Historical Topic Frequency Table (Honest framing) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-7 rounded-xl border border-slate-200 dark:border-[#1F2737] bg-white dark:bg-[#10141D] p-6 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-semibold text-slate-950 dark:text-white">
              Historical Topic Frequency — {syllabus.name}
            </h2>
          </div>

          <div className="space-y-3">
            {syllabus.topics.map((t) => (
              <div key={t.name} className="space-y-1.5">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-medium text-slate-800 dark:text-slate-200">{t.name}</span>
                  <span className="font-mono text-slate-500">
                    ~{t.historicalSharePct}% · Typical {t.typicalMarks}
                  </span>
                </div>
                <div className="h-2 rounded-full bg-slate-100 dark:bg-[#1A2133] overflow-hidden">
                  <div className="h-full bg-indigo-500 rounded-full" style={{ width: `${t.historicalSharePct * 3}%` }} />
                </div>
              </div>
            ))}
          </div>

          <p className="text-[11px] text-slate-500 dark:text-slate-400 pt-2 border-t border-slate-200 dark:border-[#1F2737]">
            Methodology note: {syllabus.note}
          </p>
        </div>

        {/* Custom Exam Answer Generator & Past Scores */}
        <div className="lg:col-span-5 space-y-5">
          <div className="rounded-xl border border-slate-200 dark:border-[#1F2737] bg-white dark:bg-[#10141D] p-5 space-y-3">
            <h3 className="text-sm font-semibold text-slate-950 dark:text-white">Generate Marks-Formatted Practice Question</h3>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Enter syllabus topics or paste a previous-year question to generate an exam-formatted 8-mark model solution (Given, Formula, Substitution, Verification).
            </p>
            <textarea
              rows={2}
              value={customTopics}
              onChange={(e) => setCustomTopics(e.target.value)}
              placeholder="e.g., Cayley-Hamilton theorem for 3x3 matrix or Chi-square goodness of fit"
              className="w-full rounded-lg border border-slate-200 dark:border-[#242D40] bg-slate-50 dark:bg-[#0B0E15] p-3 text-xs"
            />
            <button
              type="button"
              onClick={() =>
                sendToAISolver(
                  `Create and solve a university exam 8-mark problem on: ${customTopics.trim() || syllabus.topics[0].name}. Format with Given, Formula, Step-by-Step Derivation, and Verification.`
                )
              }
              className="w-full inline-flex items-center justify-center gap-1.5 py-2.5 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-xs font-semibold text-white"
            >
              <Sparkles className="w-3.5 h-3.5" /> Generate Model Exam Solution
            </button>
          </div>

          <div className="rounded-xl border border-slate-200 dark:border-[#1F2737] bg-white dark:bg-[#10141D] p-5 space-y-3">
            <h3 className="text-sm font-semibold text-slate-950 dark:text-white">Mock Exam Performance</h3>
            {examRecords.length === 0 ? (
              <p className="text-xs text-slate-500 py-4 text-center">No mock exams submitted yet.</p>
            ) : (
              <ul className="divide-y divide-slate-200 dark:divide-[#1F2737]">
                {examRecords.slice(0, 5).map((r) => (
                  <li key={r.id} className="py-2 flex items-center justify-between text-xs">
                    <div>
                      <div className="font-medium text-slate-900 dark:text-white">{r.subject}</div>
                      <div className="text-slate-500">{new Date(r.createdAt).toLocaleDateString()}</div>
                    </div>
                    <div className="font-mono font-semibold text-indigo-600 dark:text-indigo-300">
                      {r.score} / {r.maxMarks}
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      </div>

      {/* Printable Formula Revision Sheet */}
      {showRevisionSheet && (
        <div className="rounded-xl border border-slate-200 dark:border-[#1F2737] bg-white dark:bg-[#10141D] p-6 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-semibold text-slate-950 dark:text-white">
              Quick Revision Formula Sheet — {syllabus.name}
            </h2>
            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 dark:border-[#242D40] text-xs font-medium no-print"
            >
              <Printer className="w-3.5 h-3.5" /> Print / Save PDF
            </button>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {revisionFormulas.map((f) => (
              <div key={f.id} className="rounded-lg border border-slate-200 dark:border-[#1F2737] bg-slate-50 dark:bg-[#0B0E15] p-3.5 space-y-1.5">
                <div className="text-xs font-semibold text-slate-900 dark:text-white">{f.name}</div>
                <MathTex tex={f.latex} />
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Timed Mock Exam Runner */}
      {mockActive && (
        <div className="rounded-xl border border-indigo-500/40 bg-white dark:bg-[#10141D] p-6 space-y-5">
          <div className="flex items-center justify-between border-b border-slate-200 dark:border-[#1F2737] pb-4">
            <div>
              <h2 className="text-base font-semibold text-slate-950 dark:text-white">
                Mock Examination Paper — {syllabus.name}
              </h2>
              <p className="text-xs text-slate-500">Total Marks: {maxMarks} · Answer all sections</p>
            </div>
            <button
              type="button"
              onClick={() => setMockActive(false)}
              className="text-xs text-slate-500 hover:text-slate-900 dark:hover:text-white"
            >
              Close Paper
            </button>
          </div>

          <div className="space-y-4">
            {mockQuestions.map((q, idx) => (
              <div key={q.id} className="rounded-lg border border-slate-200 dark:border-[#1F2737] bg-slate-50 dark:bg-[#0B0E15] p-4 space-y-2.5">
                <div className="flex items-center justify-between text-xs text-slate-500">
                  <span>Question {idx + 1} ({q.topic})</span>
                  <span className="font-mono font-semibold">[{q.marks} Marks]</span>
                </div>
                <p className="text-sm text-slate-900 dark:text-white">{q.question}</p>
                {q.latex && <MathTex tex={q.latex} block />}
                {q.type === 'mcq' && q.options ? (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    {q.options.map((opt) => (
                      <button
                        key={opt}
                        type="button"
                        disabled={mockSubmitted}
                        onClick={() => setMockAnswers((p) => ({ ...p, [q.id]: opt }))}
                        className={`text-left px-3 py-2 rounded border text-xs font-mono ${
                          mockAnswers[q.id] === opt
                            ? 'border-indigo-500 bg-indigo-50 dark:bg-indigo-950/50'
                            : 'border-slate-200 dark:border-[#242D40] bg-white dark:bg-[#10141D]'
                        }`}
                      >
                        {opt}
                      </button>
                    ))}
                  </div>
                ) : (
                  <input
                    disabled={mockSubmitted}
                    value={mockAnswers[q.id] || ''}
                    onChange={(e) => setMockAnswers((p) => ({ ...p, [q.id]: e.target.value }))}
                    placeholder="Numerical answer..."
                    className="w-60 rounded border border-slate-200 dark:border-[#242D40] bg-white dark:bg-[#10141D] px-3 py-1.5 font-mono text-xs"
                  />
                )}
                {mockSubmitted && (
                  <div className="text-xs text-indigo-600 dark:text-indigo-300 pt-1">
                    Model Answer: <strong>{q.correctAnswer}</strong> — {q.explanation}
                  </div>
                )}
              </div>
            ))}
          </div>

          {!mockSubmitted && (
            <div className="flex justify-end">
              <button
                type="button"
                onClick={handleGradeMock}
                className="px-5 py-2.5 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-xs font-semibold text-white"
              >
                Submit Mock Paper
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
