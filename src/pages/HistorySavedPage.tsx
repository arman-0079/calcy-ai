import React, { useMemo, useState } from 'react';
import {
  Bookmark,
  Calculator,
  Clock,
  ExternalLink,
  Folder,
  FolderPlus,
  Link2,
  Lock,
  Search,
  Sparkles,
  Trash2,
} from 'lucide-react';
import { MathTex } from '../components/MathTex.tsx';
import { useWorkspace } from '../context/WorkspaceContext.tsx';

interface HistorySavedPageProps {
  initialTab: 'history' | 'saved';
}

export const HistorySavedPage: React.FC<HistorySavedPageProps> = ({ initialTab }) => {
  const {
    history,
    removeHistory,
    savedSolutions,
    updateSolution,
    removeSolution,
    folders,
    addFolder,
    removeFolder,
    setActiveSolution,
    setPage,
    sendToAISolver,
    sendToCalculator,
    user,
    notify,
  } = useWorkspace();

  const [tab, setTab] = useState<'history' | 'saved'>(initialTab);
  const [search, setSearch] = useState('');
  const [toolFilter, setToolFilter] = useState('All');
  const [activeFolderId, setActiveFolderId] = useState<string>('ALL');
  const [onlyBookmarked, setOnlyBookmarked] = useState(false);
  const [newFolderName, setNewFolderName] = useState('');
  const [editingNotesId, setEditingNotesId] = useState<string | null>(null);
  const [notesDraft, setNotesDraft] = useState('');

  React.useEffect(() => {
    setTab(initialTab);
  }, [initialTab]);

  const tools = useMemo(() => {
    const s = new Set<string>(['All']);
    history.forEach((h) => s.add(h.tool));
    return Array.from(s);
  }, [history]);

  const filteredHistory = useMemo(() => {
    const q = search.trim().toLowerCase();
    return history.filter((h) => {
      if (toolFilter !== 'All' && h.tool !== toolFilter) return false;
      if (!q) return true;
      return (
        h.expression.toLowerCase().includes(q) ||
        h.result.toLowerCase().includes(q) ||
        h.subject.toLowerCase().includes(q) ||
        h.tool.toLowerCase().includes(q)
      );
    });
  }, [history, search, toolFilter]);

  const filteredSaved = useMemo(() => {
    const q = search.trim().toLowerCase();
    return savedSolutions.filter((s) => {
      if (activeFolderId !== 'ALL') {
        if (activeFolderId === 'UNFILED' && s.folderId !== null) return false;
        if (activeFolderId !== 'UNFILED' && s.folderId !== activeFolderId) return false;
      }
      if (onlyBookmarked && !s.bookmarked) return false;
      if (!q) return true;
      return (
        s.title.toLowerCase().includes(q) ||
        s.question.toLowerCase().includes(q) ||
        s.subject.toLowerCase().includes(q) ||
        s.notes.toLowerCase().includes(q)
      );
    });
  }, [savedSolutions, activeFolderId, onlyBookmarked, search]);

  const handleCreateFolder = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newFolderName.trim()) return;
    await addFolder(newFolderName.trim());
    setNewFolderName('');
    notify('Folder created', 'success');
  };

  const handleToggleShare = async (id: string, current: 'private' | 'view' | undefined) => {
    if (!user) {
      notify('Sign in to generate public read-only share links.', 'info');
      return;
    }
    const nextPerm = current === 'view' ? 'private' : 'view';
    const updated = await updateSolution(id, { sharePermission: nextPerm });
    if (nextPerm === 'view' && updated?.shareToken) {
      const url = `${window.location.origin}/?share=${updated.shareToken}`;
      try {
        await navigator.clipboard.writeText(url);
        notify('Public read-only share link copied to clipboard', 'success');
      } catch {
        notify('Share link enabled', 'success');
      }
    } else {
      notify('Solution set back to Private', 'info');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold text-slate-950 dark:text-white tracking-tight">
            {tab === 'history' ? 'Calculation History' : 'Saved Solutions & Study Folders'}
          </h1>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
            {tab === 'history'
              ? 'Reopen previous scientific calculations, symbolic evaluations, and AI solver queries.'
              : 'Organize verified step-by-step solutions into folders, attach study notes, and manage read-only share links.'}
          </p>
        </div>

        <div className="inline-flex rounded-lg border border-slate-200 dark:border-[#242D40] bg-white dark:bg-[#10141D] p-1">
          <button
            type="button"
            onClick={() => {
              setTab('history');
              setPage('history');
            }}
            className={`px-3 py-1.5 rounded-md text-xs font-medium transition-colors ${
              tab === 'history'
                ? 'bg-indigo-600 text-white'
                : 'text-slate-600 dark:text-slate-300 hover:text-slate-950 dark:hover:text-white'
            }`}
          >
            History ({history.length})
          </button>
          <button
            type="button"
            onClick={() => {
              setTab('saved');
              setPage('saved');
            }}
            className={`px-3 py-1.5 rounded-md text-xs font-medium transition-colors ${
              tab === 'saved'
                ? 'bg-indigo-600 text-white'
                : 'text-slate-600 dark:text-slate-300 hover:text-slate-950 dark:hover:text-white'
            }`}
          >
            Saved Solutions ({savedSolutions.length})
          </button>
        </div>
      </div>

      {/* Search Bar */}
      <div className="flex flex-wrap items-center gap-3">
        <div className="relative flex-1 min-w-[220px]">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder={tab === 'history' ? 'Filter history by expression, result, or subject...' : 'Search saved solutions, topics, or notes...'}
            className="w-full rounded-lg border border-slate-200 dark:border-[#242D40] bg-white dark:bg-[#10141D] pl-10 pr-4 py-2 text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:border-indigo-500"
          />
        </div>

        {tab === 'history' && (
          <select
            value={toolFilter}
            onChange={(e) => setToolFilter(e.target.value)}
            aria-label="Filter by tool"
            className="rounded-lg border border-slate-200 dark:border-[#242D40] bg-white dark:bg-[#10141D] px-3 py-2 text-sm text-slate-700 dark:text-slate-200"
          >
            {tools.map((t) => (
              <option key={t} value={t}>
                Tool: {t}
              </option>
            ))}
          </select>
        )}

        {tab === 'saved' && (
          <button
            type="button"
            onClick={() => setOnlyBookmarked((v) => !v)}
            className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-2 text-xs font-medium transition-colors ${
              onlyBookmarked
                ? 'border-indigo-500 bg-indigo-50 dark:bg-indigo-950/40 text-indigo-700 dark:text-indigo-300'
                : 'border-slate-200 dark:border-[#242D40] bg-white dark:bg-[#10141D] text-slate-700 dark:text-slate-300'
            }`}
          >
            <Bookmark className="w-3.5 h-3.5" />
            Bookmarked Only
          </button>
        )}
      </div>

      {tab === 'history' ? (
        <div className="rounded-xl border border-slate-200 dark:border-[#1F2737] bg-white dark:bg-[#10141D] overflow-hidden">
          {filteredHistory.length === 0 ? (
            <div className="p-12 text-center space-y-3">
              <Clock className="w-8 h-8 mx-auto text-slate-400" />
              <p className="text-sm font-medium text-slate-800 dark:text-slate-200">No calculation history yet</p>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Evaluate expressions in the Scientific Calculator or solve problems in the AI Math Solver to see them recorded here.
              </p>
              <div className="flex items-center justify-center gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setPage('calculator')}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 dark:border-[#242D40] bg-slate-50 dark:bg-[#161C29] px-3 py-1.5 text-xs font-medium text-slate-800 dark:text-slate-200"
                >
                  <Calculator className="w-3.5 h-3.5" />
                  Open Calculator
                </button>
                <button
                  type="button"
                  onClick={() => setPage('ai-solver')}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-500 px-3 py-1.5 text-xs font-medium text-white"
                >
                  <Sparkles className="w-3.5 h-3.5" />
                  Open AI Solver
                </button>
              </div>
            </div>
          ) : (
            <div className="divide-y divide-slate-200 dark:divide-[#1F2737]">
              {filteredHistory.map((item) => (
                <div
                  key={item.id}
                  className="p-4 flex flex-wrap items-center justify-between gap-4 hover:bg-slate-50/70 dark:hover:bg-[#141926] transition-colors"
                >
                  <div className="space-y-1 min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
                      <span className="font-medium text-indigo-600 dark:text-indigo-400">{item.tool}</span>
                      <span>·</span>
                      <span>{item.subject}</span>
                      <span>·</span>
                      <span>{new Date(item.createdAt).toLocaleString()}</span>
                    </div>
                    <p className="text-sm font-mono text-slate-900 dark:text-slate-100 break-all">{item.expression}</p>
                    <div className="text-sm font-mono text-emerald-700 dark:text-emerald-400 break-all">
                      = {item.result}
                    </div>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    {item.tool === 'Scientific Calculator' ? (
                      <button
                        type="button"
                        onClick={() => sendToCalculator(item.expression)}
                        className="rounded-lg border border-slate-200 dark:border-[#242D40] bg-slate-50 dark:bg-[#161C29] px-2.5 py-1.5 text-xs font-medium text-slate-700 dark:text-slate-200 hover:border-indigo-500/60"
                      >
                        Reopen
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={() => sendToAISolver(item.expression)}
                        className="rounded-lg border border-slate-200 dark:border-[#242D40] bg-slate-50 dark:bg-[#161C29] px-2.5 py-1.5 text-xs font-medium text-slate-700 dark:text-slate-200 hover:border-indigo-500/60"
                      >
                        Re-Solve
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => removeHistory(item.id)}
                      aria-label="Delete history item"
                      className="p-1.5 rounded-lg text-slate-400 hover:text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-950/30 transition-colors"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Folder Sidebar */}
          <div className="lg:col-span-3 space-y-4">
            <div className="rounded-xl border border-slate-200 dark:border-[#1F2737] bg-white dark:bg-[#10141D] p-4 space-y-3">
              <div className="text-xs font-semibold text-slate-500 dark:text-slate-400">Folders</div>
              <div className="space-y-1">
                <button
                  type="button"
                  onClick={() => setActiveFolderId('ALL')}
                  className={`w-full flex items-center justify-between px-3 py-2 rounded-lg text-xs font-medium transition-colors ${
                    activeFolderId === 'ALL'
                      ? 'bg-indigo-50 dark:bg-indigo-950/40 text-indigo-700 dark:text-indigo-300'
                      : 'text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-[#161C29]'
                  }`}
                >
                  <span>All Solutions</span>
                  <span className="font-mono">{savedSolutions.length}</span>
                </button>
                <button
                  type="button"
                  onClick={() => setActiveFolderId('UNFILED')}
                  className={`w-full flex items-center justify-between px-3 py-2 rounded-lg text-xs font-medium transition-colors ${
                    activeFolderId === 'UNFILED'
                      ? 'bg-indigo-50 dark:bg-indigo-950/40 text-indigo-700 dark:text-indigo-300'
                      : 'text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-[#161C29]'
                  }`}
                >
                  <span>Unfiled</span>
                  <span className="font-mono">{savedSolutions.filter((s) => !s.folderId).length}</span>
                </button>
                {folders.map((f) => (
                  <div key={f.id} className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => setActiveFolderId(f.id)}
                      className={`flex-1 flex items-center justify-between px-3 py-2 rounded-lg text-xs font-medium transition-colors ${
                        activeFolderId === f.id
                          ? 'bg-indigo-50 dark:bg-indigo-950/40 text-indigo-700 dark:text-indigo-300'
                          : 'text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-[#161C29]'
                      }`}
                    >
                      <span className="inline-flex items-center gap-2 truncate">
                        <Folder className="w-3.5 h-3.5 shrink-0" style={{ color: f.color }} />
                        <span className="truncate">{f.name}</span>
                      </span>
                      <span className="font-mono">{savedSolutions.filter((s) => s.folderId === f.id).length}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        if (activeFolderId === f.id) setActiveFolderId('ALL');
                        removeFolder(f.id);
                      }}
                      aria-label={`Delete folder ${f.name}`}
                      className="p-1.5 text-slate-400 hover:text-rose-500"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))}
              </div>

              <form onSubmit={handleCreateFolder} className="pt-3 border-t border-slate-200 dark:border-[#1F2737] flex gap-1.5">
                <input
                  value={newFolderName}
                  onChange={(e) => setNewFolderName(e.target.value)}
                  placeholder="New folder..."
                  className="flex-1 min-w-0 rounded-lg border border-slate-200 dark:border-[#242D40] bg-slate-50 dark:bg-[#0B0E15] px-2.5 py-1.5 text-xs text-slate-900 dark:text-slate-100 focus:outline-none focus:border-indigo-500"
                />
                <button
                  type="submit"
                  aria-label="Create folder"
                  className="p-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white shrink-0"
                >
                  <FolderPlus className="w-4 h-4" />
                </button>
              </form>
            </div>
          </div>

          {/* Saved Solutions List */}
          <div className="lg:col-span-9 space-y-4">
            {filteredSaved.length === 0 ? (
              <div className="rounded-xl border border-slate-200 dark:border-[#1F2737] bg-white dark:bg-[#10141D] p-12 text-center space-y-3">
                <Bookmark className="w-8 h-8 mx-auto text-slate-400" />
                <p className="text-sm font-medium text-slate-800 dark:text-slate-200">No saved solutions in this view</p>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Solve a problem in the AI Math Solver and click &ldquo;Save&rdquo; to store it with full KaTeX steps and study notes.
                </p>
                <button
                  type="button"
                  onClick={() => setPage('ai-solver')}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-500 px-4 py-2 text-xs font-medium text-white"
                >
                  <Sparkles className="w-3.5 h-3.5" />
                  Go to AI Math Solver
                </button>
              </div>
            ) : (
              filteredSaved.map((s) => (
                <div
                  key={s.id}
                  className="rounded-xl border border-slate-200 dark:border-[#1F2737] bg-white dark:bg-[#10141D] p-5 space-y-3"
                >
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="space-y-1 flex-1 min-w-0">
                      <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
                        <span className="font-medium text-indigo-600 dark:text-indigo-400">{s.subject}</span>
                        <span>·</span>
                        <span>{new Date(s.updatedAt).toLocaleDateString()}</span>
                        <span>·</span>
                        <span>{s.sharePermission === 'view' ? 'Shared (Read-only)' : 'Private'}</span>
                      </div>
                      <h3 className="text-sm font-semibold text-slate-950 dark:text-white">{s.title}</h3>
                      <p className="text-xs text-slate-600 dark:text-slate-400">{s.question}</p>
                    </div>

                    <div className="flex flex-wrap items-center gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={() => {
                          setActiveSolution(s.solution);
                          setPage('solution-viewer');
                        }}
                        className="inline-flex items-center gap-1 rounded-lg bg-indigo-600 hover:bg-indigo-500 px-3 py-1.5 text-xs font-medium text-white"
                      >
                        <ExternalLink className="w-3.5 h-3.5" />
                        Open
                      </button>
                      <button
                        type="button"
                        onClick={() => updateSolution(s.id, { bookmarked: !s.bookmarked })}
                        aria-label="Toggle bookmark"
                        className={`p-1.5 rounded-lg border transition-colors ${
                          s.bookmarked
                            ? 'border-indigo-500/40 bg-indigo-50 dark:bg-indigo-950/30 text-indigo-600 dark:text-indigo-400'
                            : 'border-slate-200 dark:border-[#242D40] text-slate-400 hover:text-indigo-500'
                        }`}
                      >
                        <Bookmark className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleToggleShare(s.id, s.sharePermission)}
                        className="inline-flex items-center gap-1 rounded-lg border border-slate-200 dark:border-[#242D40] bg-slate-50 dark:bg-[#161C29] px-2.5 py-1.5 text-xs text-slate-700 dark:text-slate-300 hover:border-indigo-500/60"
                      >
                        {s.sharePermission === 'view' ? (
                          <>
                            <Lock className="w-3.5 h-3.5" />
                            Make Private
                          </>
                        ) : (
                          <>
                            <Link2 className="w-3.5 h-3.5" />
                            Share Link
                          </>
                        )}
                      </button>
                      <button
                        type="button"
                        onClick={() => removeSolution(s.id)}
                        aria-label="Delete saved solution"
                        className="p-1.5 rounded-lg text-slate-400 hover:text-rose-500"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>

                  <div className="rounded-lg bg-slate-50 dark:bg-[#0B0E15] border border-slate-200 dark:border-[#1F2737] px-3.5 py-2 text-slate-900 dark:text-slate-100">
                    <MathTex tex={s.solution.finalAnswerLatex || s.solution.finalAnswerPlain} />
                  </div>

                  {s.sharePermission === 'view' && s.shareToken && (
                    <div className="text-xs font-mono text-indigo-600 dark:text-indigo-300 break-all">
                      Read-only URL: {`${window.location.origin}/?share=${s.shareToken}`}
                    </div>
                  )}

                  {/* Inline Study Notes */}
                  <div className="pt-2 border-t border-slate-200 dark:border-[#1F2737]">
                    {editingNotesId === s.id ? (
                      <div className="space-y-2">
                        <textarea
                          rows={2}
                          value={notesDraft}
                          onChange={(e) => setNotesDraft(e.target.value)}
                          placeholder="Add exam tips, formula reminders, or common pitfalls..."
                          className="w-full rounded-lg border border-slate-200 dark:border-[#242D40] bg-slate-50 dark:bg-[#0B0E15] px-3 py-2 text-xs text-slate-900 dark:text-slate-100 focus:outline-none focus:border-indigo-500"
                        />
                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={async () => {
                              await updateSolution(s.id, { notes: notesDraft });
                              setEditingNotesId(null);
                              notify('Notes saved', 'success');
                            }}
                            className="rounded-lg bg-indigo-600 hover:bg-indigo-500 px-3 py-1 text-xs font-medium text-white"
                          >
                            Save Notes
                          </button>
                          <button
                            type="button"
                            onClick={() => setEditingNotesId(null)}
                            className="rounded-lg border border-slate-200 dark:border-[#242D40] px-3 py-1 text-xs text-slate-600 dark:text-slate-300"
                          >
                            Cancel
                          </button>
                        </div>
                      </div>
                    ) : (
                      <div className="flex items-center justify-between gap-2">
                        <p className="text-xs text-slate-600 dark:text-slate-400">
                          {s.notes ? `Notes: ${s.notes}` : 'No study notes attached yet.'}
                        </p>
                        <button
                          type="button"
                          onClick={() => {
                            setEditingNotesId(s.id);
                            setNotesDraft(s.notes || '');
                          }}
                          className="text-xs font-medium text-indigo-600 dark:text-indigo-400 hover:underline shrink-0"
                        >
                          {s.notes ? 'Edit Notes' : 'Add Notes'}
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      )}
    </div>
  );
};
