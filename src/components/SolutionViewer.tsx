import React, { useState } from 'react';
import {
  Bookmark,
  CheckCircle2,
  Copy,
  Download,
  MessageSquare,
  Printer,
  RefreshCw,
  Send,
  Share2,
} from 'lucide-react';
import type { AISolutionData } from '../types.ts';
import { MathTex } from './MathTex.tsx';
import { useWorkspace } from '../context/WorkspaceContext.tsx';

interface SolutionViewerProps {
  solution: AISolutionData;
  onRegenerateAlternative?: (methodPrompt: string) => void;
  isRegenerating?: boolean;
}

export const SolutionViewer: React.FC<SolutionViewerProps> = ({
  solution,
  onRegenerateAlternative,
  isRegenerating = false,
}) => {
  const { folders, saveSolution, updateSolution, user, notify } = useWorkspace();
  const [selectedFolder, setSelectedFolder] = useState<string>(folders[0]?.id || '');
  const [savedId, setSavedId] = useState<string | null>(null);
  const [shareUrl, setShareUrl] = useState<string | null>(null);
  const [showAlt, setShowAlt] = useState(false);

  // Follow-up Q&A state
  const [followUpInput, setFollowUpInput] = useState('');
  const [followUpLoading, setFollowUpLoading] = useState(false);
  const [followUps, setFollowUps] = useState<{ q: string; answer: string; latex?: string }[]>([]);

  const handleCopyLatex = async () => {
    const tex = [
      `% Question: ${solution.originalQuestion}`,
      solution.formulaLatex ? `Formula: ${solution.formulaLatex}` : '',
      ...solution.steps.map((s) => `% Step ${s.stepNumber}: ${s.title}\n${s.expressionLatex}`),
      `% Final Answer:\n${solution.finalAnswerLatex}`,
    ]
      .filter(Boolean)
      .join('\n\n');
    try {
      await navigator.clipboard.writeText(tex);
      notify('Copied solution as LaTeX', 'success');
    } catch {
      notify('Could not access clipboard', 'error');
    }
  };

  const handleExportTxt = () => {
    const lines = [
      'CALCIFY AI — Solution Sheet',
      '========================================',
      `Subject: ${solution.subject} · ${solution.problemType}`,
      `Mode: ${solution.mode} · Language: ${solution.language}`,
      '',
      `Question: ${solution.originalQuestion}`,
      '',
      'Given:',
      ...solution.given.map((g) => `  - ${g}`),
      `Required: ${solution.required}`,
      `Method: ${solution.method}`,
      `Formula: ${solution.formulaLatex}`,
      '',
      'Step-by-Step Derivation:',
      ...solution.steps.map(
        (s) => `  ${s.stepNumber}. ${s.title}\n     ${s.explanation}\n     Math: ${s.expressionLatex}`
      ),
      '',
      `Final Answer: ${solution.finalAnswerPlain || solution.finalAnswerLatex}`,
      `Verification: ${solution.verification}`,
      solution.deterministicCheck ? `Engine Check: ${solution.deterministicCheck}` : '',
    ];
    const blob = new Blob([lines.join('\n')], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `calcify-solution-${Date.now()}.txt`;
    a.click();
    URL.revokeObjectURL(url);
    notify('Exported solution as TXT', 'success');
  };

  const handleSave = async () => {
    const saved = await saveSolution({
      folderId: selectedFolder || null,
      title: `${solution.problemType}: ${solution.originalQuestion.slice(0, 52)}`,
      subject: solution.subject,
      question: solution.originalQuestion,
      solution,
      notes: '',
      bookmarked: true,
    });
    setSavedId(saved.id);
  };

  const handleShare = async () => {
    if (!user) {
      notify('Sign in to generate a shareable link for saved solutions.', 'info');
      return;
    }
    let id = savedId;
    if (!id) {
      const saved = await saveSolution({
        folderId: selectedFolder || null,
        title: `${solution.problemType}: ${solution.originalQuestion.slice(0, 52)}`,
        subject: solution.subject,
        question: solution.originalQuestion,
        solution,
        notes: '',
        bookmarked: true,
      });
      id = saved.id;
      setSavedId(id);
    }
    const updated = await updateSolution(id, { sharePermission: 'view' });
    if (updated?.shareToken) {
      const url = `${window.location.origin}/?share=${updated.shareToken}`;
      setShareUrl(url);
      try {
        await navigator.clipboard.writeText(url);
        notify('Shareable read-only link copied to clipboard', 'success');
      } catch {
        notify('Shareable link generated', 'success');
      }
    }
  };

  const handleAskFollowUp = async (promptText?: string) => {
    const q = (promptText ?? followUpInput).trim();
    if (!q || followUpLoading) return;
    setFollowUpLoading(true);
    try {
      const summary = `Method: ${solution.method}. Formula: ${solution.formulaLatex}. Answer: ${solution.finalAnswerPlain}. Steps: ${solution.steps
        .map((s) => `${s.title}: ${s.explanation}`)
        .join(' | ')}`;
      const res = await fetch('/api/ai/followup', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          question: solution.originalQuestion,
          solutionSummary: summary,
          followUp: q,
          language: solution.language,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Follow-up failed');
      setFollowUps((prev) => [...prev, { q, answer: data.answer, latex: data.latex }]);
      setFollowUpInput('');
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Follow-up failed', 'error');
    } finally {
      setFollowUpLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Ambiguity Alert */}
      {solution.isAmbiguous && solution.clarificationPrompt && (
        <div className="rounded-xl border border-amber-500/40 bg-amber-50 dark:bg-amber-950/30 p-4 text-sm text-amber-900 dark:text-amber-200">
          <p className="font-semibold">Clarification Recommended</p>
          <p className="mt-1">{solution.clarificationPrompt}</p>
        </div>
      )}

      {/* Main Solution Header */}
      <div className="rounded-xl border border-slate-200 dark:border-[#1F2737] bg-white dark:bg-[#10141D] p-6">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="space-y-1.5">
            <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
              <span className="font-medium text-indigo-600 dark:text-indigo-400">{solution.subject}</span>
              <span aria-hidden="true">·</span>
              <span>{solution.problemType}</span>
              <span aria-hidden="true">·</span>
              <span className="capitalize">{solution.mode} mode</span>
              <span aria-hidden="true">·</span>
              <span>{solution.language}</span>
            </div>
            <h2 className="text-lg font-semibold text-slate-900 dark:text-white leading-snug">
              {solution.originalQuestion}
            </h2>
          </div>

          <div className="flex flex-wrap items-center gap-2 no-print">
            {folders.length > 0 && (
              <select
                value={selectedFolder}
                onChange={(e) => setSelectedFolder(e.target.value)}
                aria-label="Folder"
                className="rounded-lg border border-slate-200 dark:border-[#242D40] bg-slate-50 dark:bg-[#161C29] px-2.5 py-1.5 text-xs text-slate-700 dark:text-slate-200"
              >
                <option value="">No Folder</option>
                {folders.map((f) => (
                  <option key={f.id} value={f.id}>
                    {f.name}
                  </option>
                ))}
              </select>
            )}
            <button
              type="button"
              onClick={handleSave}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 dark:border-[#242D40] bg-slate-50 dark:bg-[#161C29] px-3 py-1.5 text-xs font-medium text-slate-700 dark:text-slate-200 hover:border-indigo-500/60 transition-colors whitespace-nowrap shrink-0"
            >
              <Bookmark className="w-3.5 h-3.5" />
              {savedId ? 'Saved' : 'Save'}
            </button>
            <button
              type="button"
              onClick={handleCopyLatex}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 dark:border-[#242D40] bg-slate-50 dark:bg-[#161C29] px-3 py-1.5 text-xs font-medium text-slate-700 dark:text-slate-200 hover:border-indigo-500/60 transition-colors whitespace-nowrap shrink-0"
            >
              <Copy className="w-3.5 h-3.5" />
              LaTeX
            </button>
            <button
              type="button"
              onClick={handleExportTxt}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 dark:border-[#242D40] bg-slate-50 dark:bg-[#161C29] px-3 py-1.5 text-xs font-medium text-slate-700 dark:text-slate-200 hover:border-indigo-500/60 transition-colors whitespace-nowrap shrink-0"
            >
              <Download className="w-3.5 h-3.5" />
              TXT
            </button>
            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 dark:border-[#242D40] bg-slate-50 dark:bg-[#161C29] px-3 py-1.5 text-xs font-medium text-slate-700 dark:text-slate-200 hover:border-indigo-500/60 transition-colors whitespace-nowrap shrink-0"
            >
              <Printer className="w-3.5 h-3.5" />
              Print / PDF
            </button>
            <button
              type="button"
              onClick={handleShare}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 dark:border-[#242D40] bg-slate-50 dark:bg-[#161C29] px-3 py-1.5 text-xs font-medium text-slate-700 dark:text-slate-200 hover:border-indigo-500/60 transition-colors whitespace-nowrap shrink-0"
            >
              <Share2 className="w-3.5 h-3.5" />
              Share
            </button>
          </div>
        </div>

        {shareUrl && (
          <div className="mt-4 rounded-lg border border-indigo-500/30 bg-indigo-50 dark:bg-indigo-950/30 px-3 py-2 text-xs font-mono text-indigo-700 dark:text-indigo-200 break-all">
            Read-only link: {shareUrl}
          </div>
        )}

        {/* Final Answer Focal Strip */}
        <div className="mt-6 rounded-xl border border-indigo-500/30 bg-indigo-50/70 dark:bg-[#131829] p-5">
          <div className="text-xs font-medium text-indigo-700 dark:text-indigo-300">Final Verified Answer</div>
          <div className="mt-2 text-xl text-slate-950 dark:text-white">
            <MathTex tex={solution.finalAnswerLatex || solution.finalAnswerPlain} block />
          </div>
          {solution.finalAnswerPlain && (
            <p className="mt-1 text-xs font-mono text-slate-600 dark:text-slate-400">
              Plain result: {solution.finalAnswerPlain}
            </p>
          )}
        </div>

        {/* Given, Required & Primary Formula */}
        <div className="mt-6 grid grid-cols-1 md:grid-cols-3 gap-6 pt-6 border-t border-slate-200 dark:border-[#1F2737]">
          <div>
            <h3 className="text-xs font-semibold text-slate-500 dark:text-slate-400">Given Information</h3>
            <ul className="mt-2 space-y-1 text-sm text-slate-800 dark:text-slate-200">
              {solution.given.length > 0 ? (
                solution.given.map((g, i) => <li key={i}>• {g}</li>)
              ) : (
                <li className="text-slate-500">Directly stated in expression</li>
              )}
            </ul>
          </div>
          <div>
            <h3 className="text-xs font-semibold text-slate-500 dark:text-slate-400">Required & Method</h3>
            <p className="mt-2 text-sm text-slate-800 dark:text-slate-200">{solution.required}</p>
            <p className="mt-1 text-xs text-indigo-600 dark:text-indigo-400">Method: {solution.method}</p>
          </div>
          <div>
            <h3 className="text-xs font-semibold text-slate-500 dark:text-slate-400">Applicable Formula</h3>
            <div className="mt-2 text-slate-900 dark:text-slate-100">
              {solution.formulaLatex ? <MathTex tex={solution.formulaLatex} /> : <span className="text-sm text-slate-500">Direct derivation</span>}
            </div>
          </div>
        </div>
      </div>

      {/* Step-by-Step Derivation */}
      <div className="rounded-xl border border-slate-200 dark:border-[#1F2737] bg-white dark:bg-[#10141D] p-6">
        <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-slate-200 dark:border-[#1F2737]">
          <h3 className="text-base font-semibold text-slate-900 dark:text-white">Step-by-Step Derivation</h3>
          {onRegenerateAlternative && (
            <button
              type="button"
              disabled={isRegenerating}
              onClick={() => onRegenerateAlternative('Use a different valid mathematical method than before.')}
              className="inline-flex items-center gap-1.5 text-xs font-medium text-indigo-600 dark:text-indigo-400 hover:underline disabled:opacity-50 no-print"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${isRegenerating ? 'animate-spin' : ''}`} />
              {isRegenerating ? 'Solving with alternative method...' : 'Regenerate with Another Method'}
            </button>
          )}
        </div>

        <ol className="divide-y divide-slate-200 dark:divide-[#1F2737]">
          {solution.steps.map((step) => (
            <li key={step.stepNumber} className="py-5 first:pt-4 last:pb-0">
              <div className="flex items-start gap-4">
                <span className="w-7 h-7 rounded-lg bg-slate-100 dark:bg-[#161C29] border border-slate-200 dark:border-[#242D40] text-xs font-mono font-semibold text-indigo-600 dark:text-indigo-400 flex items-center justify-center shrink-0 mt-0.5">
                  {step.stepNumber}
                </span>
                <div className="flex-1 min-w-0 space-y-2">
                  <h4 className="text-sm font-semibold text-slate-900 dark:text-slate-100">{step.title}</h4>
                  <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">{step.explanation}</p>
                  {step.expressionLatex && (
                    <div className="rounded-lg bg-slate-50 dark:bg-[#0B0E15] border border-slate-200/80 dark:border-[#1B2232] px-4 py-2.5 text-slate-900 dark:text-slate-100">
                      <MathTex tex={step.expressionLatex} block />
                    </div>
                  )}
                </div>
              </div>
            </li>
          ))}
        </ol>
      </div>

      {/* Verification & Alternative Method */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="rounded-xl border border-slate-200 dark:border-[#1F2737] bg-white dark:bg-[#10141D] p-5 space-y-3">
          <div className="flex items-center gap-2 text-sm font-semibold text-emerald-700 dark:text-emerald-400">
            <CheckCircle2 className="w-4 h-4" />
            <span>Verification & Concept Takeaway</span>
          </div>
          <p className="text-sm text-slate-700 dark:text-slate-300 leading-relaxed">{solution.verification}</p>
          {solution.deterministicCheck && (
            <p className="text-xs font-mono text-emerald-700 dark:text-emerald-300 bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-500/20 rounded-lg px-3 py-2">
              {solution.deterministicCheck}
            </p>
          )}
          {solution.explanation && (
            <p className="text-sm text-slate-600 dark:text-slate-400 pt-2 border-t border-slate-200 dark:border-[#1F2737]">
              {solution.explanation}
            </p>
          )}
        </div>

        <div className="rounded-xl border border-slate-200 dark:border-[#1F2737] bg-white dark:bg-[#10141D] p-5 space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-semibold text-slate-900 dark:text-white">Alternative Method</h3>
            {solution.alternativeMethod && (
              <button
                type="button"
                onClick={() => setShowAlt((v) => !v)}
                className="text-xs font-medium text-indigo-600 dark:text-indigo-400 hover:underline"
              >
                {showAlt ? 'Hide Steps' : 'Show Steps'}
              </button>
            )}
          </div>
          {solution.alternativeMethod ? (
            <>
              <p className="text-sm font-medium text-slate-800 dark:text-slate-200">{solution.alternativeMethod.name}</p>
              <p className="text-sm text-slate-600 dark:text-slate-400">{solution.alternativeMethod.summary}</p>
              {showAlt && solution.alternativeMethod.steps?.length > 0 && (
                <ol className="mt-2 space-y-1.5 text-xs text-slate-600 dark:text-slate-300 list-decimal list-inside">
                  {solution.alternativeMethod.steps.map((st, idx) => (
                    <li key={idx}>{st}</li>
                  ))}
                </ol>
              )}
            </>
          ) : (
            <p className="text-sm text-slate-500 dark:text-slate-400">
              Use &ldquo;Regenerate with Another Method&rdquo; above to solve this problem via an alternative approach.
            </p>
          )}
        </div>
      </div>

      {/* Follow-up Q&A */}
      <div className="rounded-xl border border-slate-200 dark:border-[#1F2737] bg-white dark:bg-[#10141D] p-5 space-y-4 no-print">
        <div className="flex items-center gap-2 text-sm font-semibold text-slate-900 dark:text-white">
          <MessageSquare className="w-4 h-4 text-indigo-500" />
          <span>Ask a Follow-Up About This Solution</span>
        </div>

        <div className="flex flex-wrap gap-2">
          {[
            'Why was this formula chosen?',
            'Explain Step 2 in simpler terms',
            'Explain this in Hinglish',
            'Give me a similar practice question',
          ].map((preset) => (
            <button
              key={preset}
              type="button"
              onClick={() => handleAskFollowUp(preset)}
              className="px-3 py-1.5 rounded-lg border border-slate-200 dark:border-[#242D40] bg-slate-50 dark:bg-[#161C29] text-xs text-slate-700 dark:text-slate-300 hover:border-indigo-500/60 transition-colors"
            >
              {preset}
            </button>
          ))}
        </div>

        {followUps.length > 0 && (
          <div className="space-y-3 pt-2">
            {followUps.map((f, i) => (
              <div key={i} className="rounded-lg border border-slate-200 dark:border-[#1F2737] bg-slate-50/70 dark:bg-[#0B0E15] p-3.5 space-y-2">
                <p className="text-xs font-semibold text-indigo-600 dark:text-indigo-400">You: {f.q}</p>
                <p className="text-sm text-slate-700 dark:text-slate-200 whitespace-pre-wrap leading-relaxed">{f.answer}</p>
                {f.latex && <MathTex tex={f.latex} block />}
              </div>
            ))}
          </div>
        )}

        <form
          onSubmit={(e) => {
            e.preventDefault();
            handleAskFollowUp();
          }}
          className="flex gap-2"
        >
          <input
            value={followUpInput}
            onChange={(e) => setFollowUpInput(e.target.value)}
            placeholder="Ask why a transformation works, request a shortcut, or test your understanding..."
            className="flex-1 rounded-lg border border-slate-200 dark:border-[#242D40] bg-slate-50 dark:bg-[#0B0E15] px-3.5 py-2 text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:border-indigo-500"
          />
          <button
            type="submit"
            disabled={followUpLoading || !followUpInput.trim()}
            className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 px-4 py-2 text-sm font-medium text-white transition-colors whitespace-nowrap shrink-0"
          >
            <Send className="w-4 h-4" />
            {followUpLoading ? 'Thinking...' : 'Ask'}
          </button>
        </form>
      </div>
    </div>
  );
};
