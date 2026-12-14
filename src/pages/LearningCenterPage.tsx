import React, { useState } from 'react';
import { BookOpen, Loader2, MessageSquare, Send, Sparkles } from 'lucide-react';
import { LEARNING_TOPICS, type LearningTopic } from '../math/learningData.ts';
import { MathTex } from '../components/MathTex.tsx';
import { useWorkspace } from '../context/WorkspaceContext.tsx';
import type { SolverLanguage } from '../types.ts';

interface TutorMessage {
  role: 'user' | 'assistant';
  content: string;
  latex?: string;
  practiceQuestion?: string;
}

export const LearningCenterPage: React.FC = () => {
  const { preferences, topicMastery, sendToAISolver, notify } = useWorkspace();
  const [activeTopic, setActiveTopic] = useState<LearningTopic>(LEARNING_TOPICS[0]);
  const [tutorLang, setTutorLang] = useState<SolverLanguage>(preferences.language);
  const [messages, setMessages] = useState<TutorMessage[]>([
    {
      role: 'assistant',
      content: `Welcome to the CALCIFY AI Tutor. Select any concept on the left or ask me why a formula works, request a Hinglish intuition breakdown, or test your understanding on ${LEARNING_TOPICS[0].title}.`,
    },
  ]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);

  const sendTutorMessage = async (textOverride?: string) => {
    const text = (textOverride ?? input).trim();
    if (!text || loading) return;
    const nextHistory: TutorMessage[] = [...messages, { role: 'user', content: text }];
    setMessages(nextHistory);
    setInput('');
    setLoading(true);
    try {
      const res = await fetch('/api/ai/tutor', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          topic: activeTopic.title,
          message: text,
          history: nextHistory.map((m) => ({ role: m.role, content: m.content })),
          language: tutorLang,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Tutor request failed');
      setMessages((prev) => [
        ...prev,
        {
          role: 'assistant',
          content: data.reply,
          latex: data.keyEquationLatex,
          practiceQuestion: data.practiceQuestion,
        },
      ]);
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Unable to reach AI Tutor', 'error');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold text-slate-950 dark:text-white">Learning Center & AI Tutor</h1>
          <p className="text-sm text-slate-600 dark:text-slate-400 mt-0.5">
            Structured concept lessons with worked derivations paired with an interactive multilingual AI mathematics tutor
          </p>
        </div>

        <select
          value={tutorLang}
          onChange={(e) => setTutorLang(e.target.value as SolverLanguage)}
          aria-label="Tutor language"
          className="rounded-lg border border-slate-200 dark:border-[#242D40] bg-white dark:bg-[#10141D] px-3 py-1.5 text-xs text-slate-900 dark:text-slate-100"
        >
          <option value="English">Tutor: English</option>
          <option value="Hindi">Tutor: Hindi (हिन्दी)</option>
          <option value="Hinglish">Tutor: Hinglish</option>
        </select>
      </div>

      {/* Topic Selector Rail */}
      <div className="grid grid-cols-1 md:grid-cols-3 lg:grid-cols-5 gap-3">
        {LEARNING_TOPICS.map((t) => {
          const active = t.id === activeTopic.id;
          const score = topicMastery[t.title] ?? topicMastery[t.subject] ?? 0;
          return (
            <button
              key={t.id}
              type="button"
              onClick={() => setActiveTopic(t)}
              className={`text-left rounded-xl border p-4 transition-colors space-y-1.5 ${
                active
                  ? 'border-indigo-500 bg-indigo-50/40 dark:bg-[#141A2C]'
                  : 'border-slate-200 dark:border-[#1F2737] bg-white dark:bg-[#10141D] hover:border-indigo-500/40'
              }`}
            >
              <div className="text-[11px] font-medium text-indigo-600 dark:text-indigo-400">{t.subject}</div>
              <div className="text-xs font-semibold text-slate-900 dark:text-white line-clamp-2">{t.title}</div>
              <div className="text-[11px] text-slate-500">
                {t.level} · {t.estimatedMinutes} min{score > 0 ? ` · ${score}%` : ''}
              </div>
            </button>
          );
        })}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Concept Lesson Pane */}
        <div className="lg:col-span-6 rounded-xl border border-slate-200 dark:border-[#1F2737] bg-white dark:bg-[#10141D] p-6 space-y-5">
          <div className="flex items-start justify-between gap-3">
            <div>
              <div className="flex items-center gap-2 text-xs text-indigo-600 dark:text-indigo-400">
                <BookOpen className="w-3.5 h-3.5" />
                <span>{activeTopic.subject} · {activeTopic.level}</span>
              </div>
              <h2 className="text-lg font-bold text-slate-950 dark:text-white mt-1">{activeTopic.title}</h2>
            </div>
          </div>

          <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">{activeTopic.summary}</p>

          <div className="rounded-lg border border-indigo-500/30 bg-indigo-50/40 dark:bg-[#131829] p-4">
            <MathTex tex={activeTopic.keyFormulaLatex} block />
          </div>

          <div className="space-y-2">
            <h3 className="text-xs font-semibold text-slate-500 dark:text-slate-400">Core Conceptual Takeaways</h3>
            <ul className="space-y-2 text-sm text-slate-700 dark:text-slate-300">
              {activeTopic.concepts.map((c, i) => (
                <li key={i} className="flex items-start gap-2">
                  <span className="font-mono text-xs text-indigo-500 mt-0.5">0{i + 1}.</span>
                  <span>{c}</span>
                </li>
              ))}
            </ul>
          </div>

          <div className="rounded-xl border border-slate-200 dark:border-[#1F2737] bg-slate-50 dark:bg-[#0B0E15] p-4 space-y-3">
            <div className="text-xs font-semibold text-slate-900 dark:text-white">
              Worked Example: {activeTopic.workedExample.problem}
            </div>
            <ol className="space-y-1.5 text-xs text-slate-600 dark:text-slate-300 list-decimal list-inside">
              {activeTopic.workedExample.solutionSteps.map((s, i) => (
                <li key={i}>{s}</li>
              ))}
            </ol>
            <div className="pt-2 border-t border-slate-200 dark:border-[#1F2737] text-indigo-700 dark:text-indigo-300">
              <MathTex tex={activeTopic.workedExample.answerLatex} />
            </div>
          </div>

          <button
            type="button"
            onClick={() => sendToAISolver(activeTopic.workedExample.problem)}
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-indigo-600 dark:text-indigo-400 hover:underline"
          >
            <Sparkles className="w-3.5 h-3.5" /> Open Example in Full Step-by-Step AI Solver
          </button>
        </div>

        {/* Interactive AI Mathematics Tutor */}
        <div className="lg:col-span-6 rounded-xl border border-slate-200 dark:border-[#1F2737] bg-white dark:bg-[#10141D] flex flex-col h-[620px]">
          <div className="px-5 py-4 border-b border-slate-200 dark:border-[#1F2737] flex items-center justify-between">
            <div className="flex items-center gap-2 text-sm font-semibold text-slate-950 dark:text-white">
              <MessageSquare className="w-4 h-4 text-indigo-500" />
              <span>AI Mathematics Tutor</span>
            </div>
            <span className="text-[11px] text-slate-500">{activeTopic.title}</span>
          </div>

          <div className="flex-1 overflow-y-auto p-5 space-y-4">
            {messages.map((m, idx) => (
              <div
                key={idx}
                className={`rounded-xl p-3.5 text-sm leading-relaxed space-y-2 ${
                  m.role === 'user'
                    ? 'ml-8 bg-indigo-600 text-white'
                    : 'mr-6 border border-slate-200 dark:border-[#1F2737] bg-slate-50 dark:bg-[#0B0E15] text-slate-800 dark:text-slate-200'
                }`}
              >
                <div className="whitespace-pre-wrap">{m.content}</div>
                {m.latex && (
                  <div className="pt-1">
                    <MathTex tex={m.latex} block />
                  </div>
                )}
                {m.practiceQuestion && (
                  <div className="pt-2 border-t border-slate-200 dark:border-[#1F2737] text-xs text-indigo-600 dark:text-indigo-300">
                    Try this: {m.practiceQuestion}
                  </div>
                )}
              </div>
            ))}
            {loading && (
              <div className="flex items-center gap-2 text-xs text-slate-500">
                <Loader2 className="w-3.5 h-3.5 animate-spin" /> Tutor is preparing explanation...
              </div>
            )}
          </div>

          <div className="p-4 border-t border-slate-200 dark:border-[#1F2737] space-y-2.5">
            <div className="flex flex-wrap gap-1.5">
              {[
                'Why is this formula used?',
                'Explain in Hinglish',
                'Teach from basics',
                'Give similar question',
                'Test my understanding',
              ].map((prompt) => (
                <button
                  key={prompt}
                  type="button"
                  onClick={() => sendTutorMessage(prompt)}
                  className="px-2.5 py-1 rounded-md border border-slate-200 dark:border-[#242D40] bg-slate-50 dark:bg-[#141A26] text-[11px] text-slate-700 dark:text-slate-300 hover:border-indigo-500/60"
                >
                  {prompt}
                </button>
              ))}
            </div>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                sendTutorMessage();
              }}
              className="flex gap-2"
            >
              <input
                value={input}
                onChange={(e) => setInput(e.target.value)}
                placeholder="Ask your tutor anything about this topic..."
                className="flex-1 rounded-lg border border-slate-200 dark:border-[#242D40] bg-slate-50 dark:bg-[#0B0E15] px-3.5 py-2 text-sm text-slate-900 dark:text-white focus:outline-none focus:border-indigo-500"
              />
              <button
                type="submit"
                disabled={loading || !input.trim()}
                className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 px-4 py-2 text-xs font-semibold text-white"
              >
                <Send className="w-3.5 h-3.5" /> Send
              </button>
            </form>
          </div>
        </div>
      </div>
    </div>
  );
};
