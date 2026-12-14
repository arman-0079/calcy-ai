import React, { useRef, useState } from 'react';
import {
  CheckSquare,
  Download,
  ExternalLink,
  FileText,
  Printer,
  RefreshCw,
  Sparkles,
  Square,
  Upload,
} from 'lucide-react';
import type { AISolutionData, ExtractedDocumentQuestion } from '../types.ts';
import { MathTex } from '../components/MathTex.tsx';
import { useWorkspace } from '../context/WorkspaceContext.tsx';

const SAMPLE_EXAM_PAPER = `BTech Engineering Mathematics-II — Midterm Practice Sheet
Q1. (5 marks) Find the eigenvalues and eigenvectors of the matrix A = [[4, 1], [2, 3]].
Q2. (5 marks) Compute the Laplace transform of f(t) = t^2 * e^(3t) + sin(2t).
Q3. (6 marks) Evaluate the definite integral of (3x^2 - 4x + 5) dx from x = 0 to x = 4.
Q4. (6 marks) Solve the quadratic equation 2x^2 - 7x + 3 = 0 and verify the sum and product of roots.
Q5. (8 marks) A random variable X follows a Poisson distribution with mean lambda = 3. Find P(X = 2) and P(X <= 1).`;

export const DocumentSolverPage: React.FC = () => {
  const { preferences, setActiveSolution, setPage, addHistory, notify } = useWorkspace();
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const [fileName, setFileName] = useState('');
  const [pastedText, setPastedText] = useState('');
  const [parsing, setParsing] = useState(false);
  const [revisionSummary, setRevisionSummary] = useState('');
  const [questions, setQuestions] = useState<ExtractedDocumentQuestion[]>([]);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [solvingId, setSolvingId] = useState<string | null>(null);
  const [batchSolving, setBatchSolving] = useState(false);
  const [solvedMap, setSolvedMap] = useState<Record<string, AISolutionData>>({});

  const processDocumentPayload = async (payload: {
    fileName: string;
    mimeType: string;
    textContent?: string;
    base64Data?: string;
  }) => {
    setParsing(true);
    setQuestions([]);
    setSelectedIds([]);
    setSolvedMap({});
    setRevisionSummary('');
    try {
      const res = await fetch('/api/ai/document', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Document parsing failed.');
      const extracted = (data.questions || []) as ExtractedDocumentQuestion[];
      setQuestions(extracted);
      setSelectedIds(extracted.slice(0, 3).map((q) => q.id));
      setRevisionSummary(data.revisionSummary || '');
      notify(`Extracted ${extracted.length} question${extracted.length === 1 ? '' : 's'} from ${payload.fileName}`, 'success');
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Failed to parse document', 'error');
    } finally {
      setParsing(false);
    }
  };

  const handleFileUpload = (file: File | null) => {
    if (!file) return;
    if (file.size > 12 * 1024 * 1024) {
      notify('Document must be under 12 MB.', 'error');
      return;
    }
    setFileName(file.name);
    const isBinary = file.type === 'application/pdf' || file.type.startsWith('image/');
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result !== 'string') return;
      if (isBinary) {
        processDocumentPayload({
          fileName: file.name,
          mimeType: file.type,
          base64Data: reader.result,
        });
      } else {
        setPastedText(reader.result);
        processDocumentPayload({
          fileName: file.name,
          mimeType: file.type || 'text/plain',
          textContent: reader.result,
        });
      }
    };
    if (isBinary) {
      reader.readAsDataURL(file);
    } else {
      reader.readAsText(file);
    }
  };

  const handleParsePasted = () => {
    if (!pastedText.trim()) {
      notify('Paste a question sheet or load the sample paper first.', 'error');
      return;
    }
    const name = fileName || 'Pasted-Question-Sheet.txt';
    setFileName(name);
    processDocumentPayload({
      fileName: name,
      mimeType: 'text/plain',
      textContent: pastedText,
    });
  };

  const toggleSelect = (id: string) => {
    setSelectedIds((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  };

  const solveSingle = async (q: ExtractedDocumentQuestion) => {
    setSolvingId(q.id);
    try {
      const res = await fetch('/api/ai/solve', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          question: q.questionText,
          subjectHint: q.subject,
          mode: 'step-by-step',
          language: preferences.language,
          difficulty: preferences.difficulty,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Solving failed');
      const sol = data.solution as AISolutionData;
      setSolvedMap((prev) => ({ ...prev, [q.id]: sol }));
      addHistory({
        tool: 'Document Solver',
        subject: sol.subject,
        expression: `${q.number}: ${q.questionText.slice(0, 120)}`,
        result: sol.finalAnswerPlain || sol.finalAnswerLatex,
        latex: sol.finalAnswerLatex,
      });
    } catch (err) {
      notify(err instanceof Error ? err.message : `Failed to solve ${q.number}`, 'error');
    } finally {
      setSolvingId(null);
    }
  };

  const solveSelectedBatch = async () => {
    const targets = questions.filter((q) => selectedIds.includes(q.id) && !solvedMap[q.id]);
    if (targets.length === 0) {
      notify('All selected questions are already solved (or none selected).', 'info');
      return;
    }
    setBatchSolving(true);
    for (const q of targets) {
      await solveSingle(q);
    }
    setBatchSolving(false);
    notify(`Completed batch solutions for ${targets.length} question${targets.length === 1 ? '' : 's'}.`, 'success');
  };

  const handleExportAnswerSheet = () => {
    const solvedEntries = questions.filter((q) => solvedMap[q.id]);
    if (solvedEntries.length === 0) {
      notify('Solve at least one question before exporting the answer sheet.', 'info');
      return;
    }
    const lines = [
      `CALCIFY AI — Document Answer Sheet`,
      `Source: ${fileName || 'Question Paper'}`,
      `Revision Summary: ${revisionSummary}`,
      '======================================================',
      '',
    ];
    for (const q of solvedEntries) {
      const sol = solvedMap[q.id];
      lines.push(`${q.number} [Page ${q.page}] (${q.subject}${q.marksHint ? `, ${q.marksHint}` : ''})`);
      lines.push(`Question: ${q.questionText}`);
      lines.push(`Method: ${sol.method}`);
      for (const st of sol.steps) {
        lines.push(`  Step ${st.stepNumber} — ${st.title}: ${st.explanation}`);
        if (st.expressionLatex) lines.push(`    Math: ${st.expressionLatex}`);
      }
      lines.push(`Final Answer: ${sol.finalAnswerPlain || sol.finalAnswerLatex}`);
      lines.push(`Verification: ${sol.verification}`);
      lines.push('------------------------------------------------------');
      lines.push('');
    }
    const blob = new Blob([lines.join('\n')], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `calcify-answer-sheet-${Date.now()}.txt`;
    a.click();
    URL.revokeObjectURL(url);
    notify('Exported complete answer sheet (.txt)', 'success');
  };

  const solvedCount = Object.keys(solvedMap).length;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold text-slate-950 dark:text-white tracking-tight">
            Document &amp; PDF Question Paper Solver
          </h1>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
            Upload a PDF, scanned worksheet, text file, or paste exam questions to extract numbered problems and generate verified answer sheets.
          </p>
        </div>

        {solvedCount > 0 && (
          <div className="flex items-center gap-2 no-print">
            <button
              type="button"
              onClick={handleExportAnswerSheet}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 dark:border-[#242D40] bg-white dark:bg-[#10141D] px-3 py-1.5 text-xs font-medium text-slate-700 dark:text-slate-200 hover:border-indigo-500/60"
            >
              <Download className="w-3.5 h-3.5" />
              Export Answer Sheet ({solvedCount})
            </button>
            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-500 px-3 py-1.5 text-xs font-medium text-white"
            >
              <Printer className="w-3.5 h-3.5" />
              Print / PDF
            </button>
          </div>
        )}
      </div>

      {/* Upload & Paste Section */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 no-print">
        <div className="lg:col-span-5 rounded-xl border border-slate-200 dark:border-[#1F2737] bg-white dark:bg-[#10141D] p-5 space-y-4">
          <h2 className="text-sm font-semibold text-slate-900 dark:text-white">Upload PDF, Image, or Text File</h2>
          <div
            onDragOver={(e) => e.preventDefault()}
            onDrop={(e) => {
              e.preventDefault();
              handleFileUpload(e.dataTransfer.files?.[0] ?? null);
            }}
            onClick={() => fileInputRef.current?.click()}
            role="button"
            tabIndex={0}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') fileInputRef.current?.click();
            }}
            className="rounded-xl border-2 border-dashed border-slate-300 dark:border-[#242D40] bg-slate-50 dark:bg-[#0B0E15] hover:border-indigo-500/60 p-8 text-center cursor-pointer transition-colors"
          >
            <Upload className="w-7 h-7 mx-auto text-slate-400 dark:text-slate-500" />
            <p className="mt-3 text-sm font-medium text-slate-800 dark:text-slate-200">
              {fileName ? `Loaded: ${fileName}` : 'Drop PDF, worksheet image, or TXT/CSV here'}
            </p>
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
              Max 12 MB · Preserves original question numbering and page references
            </p>
          </div>
          <input
            ref={fileInputRef}
            type="file"
            accept=".pdf,.txt,.md,.csv,image/png,image/jpeg,image/webp"
            onChange={(e) => handleFileUpload(e.target.files?.[0] ?? null)}
            className="hidden"
          />
          <button
            type="button"
            onClick={() => {
              setFileName('BTech-Eng-Math-II-Sample.txt');
              setPastedText(SAMPLE_EXAM_PAPER);
            }}
            className="w-full rounded-lg border border-slate-200 dark:border-[#242D40] bg-slate-50 dark:bg-[#161C29] px-3 py-2 text-xs font-medium text-slate-700 dark:text-slate-200 hover:border-indigo-500/60 transition-colors"
          >
            Load Sample BTech Midterm Question Paper
          </button>
        </div>

        <div className="lg:col-span-7 rounded-xl border border-slate-200 dark:border-[#1F2737] bg-white dark:bg-[#10141D] p-5 space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-semibold text-slate-900 dark:text-white">Or Paste Question Sheet Text</h2>
            <span className="text-xs text-slate-500 dark:text-slate-400">{pastedText.length} chars</span>
          </div>
          <textarea
            rows={7}
            value={pastedText}
            onChange={(e) => setPastedText(e.target.value)}
            placeholder="Paste numbered questions from an assignment, syllabus sheet, or exam paper..."
            className="w-full rounded-lg border border-slate-200 dark:border-[#242D40] bg-slate-50 dark:bg-[#0B0E15] px-3.5 py-2.5 text-sm font-mono text-slate-900 dark:text-slate-100 focus:outline-none focus:border-indigo-500"
          />
          <div className="flex justify-end">
            <button
              type="button"
              disabled={parsing || !pastedText.trim()}
              onClick={handleParsePasted}
              className="inline-flex items-center gap-2 rounded-lg bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 px-4 py-2 text-sm font-medium text-white transition-colors"
            >
              {parsing ? (
                <>
                  <RefreshCw className="w-4 h-4 animate-spin" />
                  Extracting Questions...
                </>
              ) : (
                <>
                  <FileText className="w-4 h-4" />
                  Extract Numbered Questions
                </>
              )}
            </button>
          </div>
        </div>
      </div>

      {/* Revision Summary & Batch Controls */}
      {questions.length > 0 && (
        <div className="space-y-4">
          <div className="rounded-xl border border-slate-200 dark:border-[#1F2737] bg-white dark:bg-[#10141D] p-5 flex flex-wrap items-center justify-between gap-4">
            <div className="space-y-1 max-w-3xl">
              <div className="text-xs font-semibold text-indigo-600 dark:text-indigo-400">
                Document Revision Summary · {questions.length} Questions Detected
              </div>
              <p className="text-sm text-slate-700 dark:text-slate-300 leading-relaxed">{revisionSummary}</p>
            </div>
            <div className="flex items-center gap-2 no-print">
              <button
                type="button"
                onClick={() =>
                  setSelectedIds(selectedIds.length === questions.length ? [] : questions.map((q) => q.id))
                }
                className="rounded-lg border border-slate-200 dark:border-[#242D40] bg-slate-50 dark:bg-[#161C29] px-3 py-2 text-xs font-medium text-slate-700 dark:text-slate-200"
              >
                {selectedIds.length === questions.length ? 'Deselect All' : 'Select All'}
              </button>
              <button
                type="button"
                disabled={batchSolving || selectedIds.length === 0}
                onClick={solveSelectedBatch}
                className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 px-4 py-2 text-xs font-medium text-white transition-colors"
              >
                <Sparkles className="w-3.5 h-3.5" />
                {batchSolving ? 'Solving Batch...' : `Solve Selected (${selectedIds.length})`}
              </button>
            </div>
          </div>

          <div className="space-y-4">
            {questions.map((q) => {
              const isSelected = selectedIds.includes(q.id);
              const sol = solvedMap[q.id];
              const isBusy = solvingId === q.id;
              return (
                <div
                  key={q.id}
                  className="rounded-xl border border-slate-200 dark:border-[#1F2737] bg-white dark:bg-[#10141D] p-5 space-y-4"
                >
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="flex items-start gap-3 flex-1 min-w-0">
                      <button
                        type="button"
                        onClick={() => toggleSelect(q.id)}
                        aria-label={`Select ${q.number}`}
                        className="mt-0.5 text-slate-400 hover:text-indigo-500 no-print"
                      >
                        {isSelected ? (
                          <CheckSquare className="w-4 h-4 text-indigo-500" />
                        ) : (
                          <Square className="w-4 h-4" />
                        )}
                      </button>
                      <div className="space-y-1.5 flex-1 min-w-0">
                        <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
                          <span className="font-mono font-semibold text-indigo-600 dark:text-indigo-400">
                            {q.number}
                          </span>
                          <span>·</span>
                          <span>Page {q.page}</span>
                          <span>·</span>
                          <span>{q.subject}</span>
                          {q.marksHint && (
                            <>
                              <span>·</span>
                              <span>{q.marksHint}</span>
                            </>
                          )}
                        </div>
                        <p className="text-sm font-medium text-slate-900 dark:text-slate-100 leading-relaxed">
                          {q.questionText}
                        </p>
                        {q.questionLatex && q.questionLatex !== q.questionText && (
                          <div className="pt-1 text-slate-800 dark:text-slate-200">
                            <MathTex tex={q.questionLatex} />
                          </div>
                        )}
                      </div>
                    </div>

                    <div className="flex items-center gap-2 no-print shrink-0">
                      {sol && (
                        <button
                          type="button"
                          onClick={() => {
                            setActiveSolution(sol);
                            setPage('solution-viewer');
                          }}
                          className="inline-flex items-center gap-1 rounded-lg border border-slate-200 dark:border-[#242D40] bg-slate-50 dark:bg-[#161C29] px-3 py-1.5 text-xs font-medium text-slate-700 dark:text-slate-200 hover:border-indigo-500/60"
                        >
                          <ExternalLink className="w-3.5 h-3.5" />
                          Full Viewer
                        </button>
                      )}
                      <button
                        type="button"
                        disabled={isBusy || batchSolving}
                        onClick={() => solveSingle(q)}
                        className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 px-3 py-1.5 text-xs font-medium text-white transition-colors"
                      >
                        {isBusy ? (
                          <>
                            <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                            Solving...
                          </>
                        ) : sol ? (
                          'Re-Solve'
                        ) : (
                          'Solve Question'
                        )}
                      </button>
                    </div>
                  </div>

                  {sol && (
                    <div className="rounded-lg border border-indigo-500/25 bg-indigo-50/50 dark:bg-[#0B0E15] p-4 space-y-3">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="text-xs font-semibold text-indigo-700 dark:text-indigo-300">
                          Verified Answer ({sol.method})
                        </span>
                        {sol.deterministicCheck && (
                          <span className="text-[11px] font-mono text-emerald-700 dark:text-emerald-400">
                            {sol.deterministicCheck}
                          </span>
                        )}
                      </div>
                      <div className="text-slate-950 dark:text-white">
                        <MathTex tex={sol.finalAnswerLatex || sol.finalAnswerPlain} block />
                      </div>
                      <ol className="space-y-1.5 text-xs text-slate-700 dark:text-slate-300 pt-2 border-t border-slate-200 dark:border-[#1F2737]">
                        {sol.steps.map((st) => (
                          <li key={st.stepNumber}>
                            <span className="font-semibold text-slate-900 dark:text-slate-100">
                              {st.stepNumber}. {st.title}:
                            </span>{' '}
                            {st.explanation}
                          </li>
                        ))}
                      </ol>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
};
