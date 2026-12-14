import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import type {
  AISolutionData,
  AuthUser,
  ExamRecord,
  HistoryRecord,
  PageId,
  PracticeAttempt,
  SavedSolution,
  UserPreferences,
  WorkspaceFolder,
} from '../types.ts';

export interface ToastMessage {
  id: string;
  type: 'success' | 'error' | 'info';
  text: string;
}

interface WorkspaceContextValue {
  page: PageId;
  setPage: (page: PageId) => void;
  user: AuthUser | null;
  authToken: string | null;
  authModalOpen: boolean;
  setAuthModalOpen: (open: boolean) => void;
  commandOpen: boolean;
  setCommandOpen: (open: boolean) => void;
  preferences: UserPreferences;
  updatePreferences: (patch: Partial<UserPreferences>) => Promise<void>;
  login: (email: string, password: string) => Promise<void>;
  register: (email: string, password: string, name: string) => Promise<void>;
  logout: () => void;
  updateName: (name: string) => Promise<void>;
  history: HistoryRecord[];
  addHistory: (entry: Omit<HistoryRecord, 'id' | 'createdAt'>) => Promise<void>;
  removeHistory: (id: string) => Promise<void>;
  savedSolutions: SavedSolution[];
  saveSolution: (payload: Omit<SavedSolution, 'id' | 'createdAt' | 'updatedAt' | 'shareToken'>) => Promise<SavedSolution>;
  updateSolution: (
    id: string,
    patch: Partial<Pick<SavedSolution, 'title' | 'folderId' | 'notes' | 'bookmarked' | 'sharePermission'>>
  ) => Promise<SavedSolution | null>;
  removeSolution: (id: string) => Promise<void>;
  folders: WorkspaceFolder[];
  addFolder: (name: string, color?: string) => Promise<WorkspaceFolder>;
  removeFolder: (id: string) => Promise<void>;
  formulaBookmarks: string[];
  toggleFormulaBookmark: (formulaId: string) => Promise<void>;
  recentFormulaIds: string[];
  markFormulaViewed: (formulaId: string) => void;
  practiceAttempts: PracticeAttempt[];
  recordPracticeAttempt: (attempt: Omit<PracticeAttempt, 'id' | 'createdAt'>) => Promise<void>;
  examRecords: ExamRecord[];
  recordExamResult: (record: Omit<ExamRecord, 'id' | 'createdAt'>) => Promise<void>;
  topicMastery: Record<string, number>;
  activeSolution: AISolutionData | null;
  setActiveSolution: (sol: AISolutionData | null) => void;
  pendingSolverPrompt: string;
  sendToAISolver: (question: string) => void;
  clearPendingSolverPrompt: () => void;
  pendingCalcExpression: string;
  sendToCalculator: (expr: string) => void;
  clearPendingCalcExpression: () => void;
  toasts: ToastMessage[];
  notify: (text: string, type?: ToastMessage['type']) => void;
  dismissToast: (id: string) => void;
}

const DEFAULT_PREFS: UserPreferences = {
  theme: 'dark',
  angleMode: 'DEG',
  language: 'English',
  difficulty: 'Intermediate',
  precision: 10,
};

const LS_KEY = 'calcify_guest_workspace_v1';

interface GuestStorage {
  preferences: UserPreferences;
  history: HistoryRecord[];
  savedSolutions: SavedSolution[];
  folders: WorkspaceFolder[];
  formulaBookmarks: string[];
  recentFormulaIds: string[];
  practiceAttempts: PracticeAttempt[];
  examRecords: ExamRecord[];
  topicMastery: Record<string, number>;
}

function readGuestStorage(): GuestStorage {
  try {
    const raw = localStorage.getItem(LS_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<GuestStorage>;
      return {
        preferences: { ...DEFAULT_PREFS, ...(parsed.preferences || {}) },
        history: Array.isArray(parsed.history) ? parsed.history : [],
        savedSolutions: Array.isArray(parsed.savedSolutions) ? parsed.savedSolutions : [],
        folders: Array.isArray(parsed.folders)
          ? parsed.folders
          : [{ id: 'fld_default', name: 'Study Notes', color: '#6366f1', createdAt: new Date().toISOString() }],
        formulaBookmarks: Array.isArray(parsed.formulaBookmarks) ? parsed.formulaBookmarks : ['eng-laplace-def', 'stat-bayes'],
        recentFormulaIds: Array.isArray(parsed.recentFormulaIds) ? parsed.recentFormulaIds : [],
        practiceAttempts: Array.isArray(parsed.practiceAttempts) ? parsed.practiceAttempts : [],
        examRecords: Array.isArray(parsed.examRecords) ? parsed.examRecords : [],
        topicMastery: parsed.topicMastery && typeof parsed.topicMastery === 'object' ? parsed.topicMastery : {
          'Matrices & Eigenvalues': 72,
          'Differentiation': 84,
          'Probability Distributions': 65,
          'Laplace Transforms': 52,
        },
      };
    }
  } catch {
    // Ignore storage read failures
  }
  return {
    preferences: { ...DEFAULT_PREFS },
    history: [],
    savedSolutions: [],
    folders: [{ id: 'fld_default', name: 'Study Notes', color: '#6366f1', createdAt: new Date().toISOString() }],
    formulaBookmarks: ['eng-laplace-def', 'stat-bayes'],
    recentFormulaIds: [],
    practiceAttempts: [],
    examRecords: [],
    topicMastery: {
      'Matrices & Eigenvalues': 72,
      'Differentiation': 84,
      'Probability Distributions': 65,
      'Laplace Transforms': 52,
    },
  };
}

const WorkspaceContext = createContext<WorkspaceContextValue | null>(null);

export const WorkspaceProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const initial = readGuestStorage();

  const [page, setPage] = useState<PageId>('landing');
  const [user, setUser] = useState<AuthUser | null>(null);
  const [authToken, setAuthToken] = useState<string | null>(null); // In-memory Bearer token only
  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [commandOpen, setCommandOpen] = useState(false);

  const [preferences, setPreferences] = useState<UserPreferences>(initial.preferences);
  const [history, setHistory] = useState<HistoryRecord[]>(initial.history);
  const [savedSolutions, setSavedSolutions] = useState<SavedSolution[]>(initial.savedSolutions);
  const [folders, setFolders] = useState<WorkspaceFolder[]>(initial.folders);
  const [formulaBookmarks, setFormulaBookmarks] = useState<string[]>(initial.formulaBookmarks);
  const [recentFormulaIds, setRecentFormulaIds] = useState<string[]>(initial.recentFormulaIds);
  const [practiceAttempts, setPracticeAttempts] = useState<PracticeAttempt[]>(initial.practiceAttempts);
  const [examRecords, setExamRecords] = useState<ExamRecord[]>(initial.examRecords);
  const [topicMastery, setTopicMastery] = useState<Record<string, number>>(initial.topicMastery);

  const [activeSolution, setActiveSolution] = useState<AISolutionData | null>(null);
  const [pendingSolverPrompt, setPendingSolverPrompt] = useState('');
  const [pendingCalcExpression, setPendingCalcExpression] = useState('');
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  const notify = useCallback((text: string, type: ToastMessage['type'] = 'info') => {
    const id = `t_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
    setToasts((prev) => [...prev.slice(-3), { id, type, text }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 4200);
  }, []);

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  // Sync Tailwind dark class on <html>
  useEffect(() => {
    const root = document.documentElement;
    if (preferences.theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
  }, [preferences.theme]);

  // Persist guest workspace data locally when not authenticated
  useEffect(() => {
    if (user) return;
    try {
      const payload: GuestStorage = {
        preferences,
        history: history.slice(0, 120),
        savedSolutions: savedSolutions.slice(0, 80),
        folders,
        formulaBookmarks,
        recentFormulaIds: recentFormulaIds.slice(0, 20),
        practiceAttempts: practiceAttempts.slice(0, 50),
        examRecords: examRecords.slice(0, 30),
        topicMastery,
      };
      localStorage.setItem(LS_KEY, JSON.stringify(payload));
    } catch {
      // Quota exceeded or disabled storage
    }
  }, [user, preferences, history, savedSolutions, folders, formulaBookmarks, recentFormulaIds, practiceAttempts, examRecords, topicMastery]);

  // Global Cmd/Ctrl+K shortcut
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setCommandOpen((o) => !o);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const apiFetch = useCallback(
    async (url: string, init: RequestInit = {}, tokenOverride?: string | null) => {
      const tok = tokenOverride ?? authToken;
      const headers = new Headers(init.headers);
      if (tok) headers.set('Authorization', `Bearer ${tok}`);
      if (init.body && !headers.has('Content-Type')) {
        headers.set('Content-Type', 'application/json');
      }
      const res = await fetch(url, { ...init, headers });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(data.error || `Request failed (${res.status})`);
      }
      return data;
    },
    [authToken]
  );

  const hydrateServerWorkspace = useCallback(
    async (token: string, authedUser: AuthUser) => {
      const ws = await apiFetch('/api/workspace', { method: 'GET' }, token);
      setPreferences(authedUser.preferences);
      setHistory(ws.history || []);
      setSavedSolutions(ws.savedSolutions || []);
      setFolders(ws.folders || []);
      setFormulaBookmarks(ws.formulaBookmarks || []);
      setPracticeAttempts(ws.practiceAttempts || []);
      setExamRecords(ws.examRecords || []);
      setTopicMastery(ws.topicMastery || {});
    },
    [apiFetch]
  );

  const login = useCallback(
    async (email: string, password: string) => {
      const data = await apiFetch('/api/auth/login', {
        method: 'POST',
        body: JSON.stringify({ email, password }),
      });
      setAuthToken(data.token);
      setUser(data.user);
      await hydrateServerWorkspace(data.token, data.user);
      setAuthModalOpen(false);
      notify(`Signed in as ${data.user.name}`, 'success');
    },
    [apiFetch, hydrateServerWorkspace, notify]
  );

  const register = useCallback(
    async (email: string, password: string, name: string) => {
      const data = await apiFetch('/api/auth/register', {
        method: 'POST',
        body: JSON.stringify({ email, password, name }),
      });
      setAuthToken(data.token);
      setUser(data.user);
      await hydrateServerWorkspace(data.token, data.user);
      setAuthModalOpen(false);
      notify(`Account created for ${data.user.name}`, 'success');
    },
    [apiFetch, hydrateServerWorkspace, notify]
  );

  const logout = useCallback(() => {
    setUser(null);
    setAuthToken(null);
    const guest = readGuestStorage();
    setPreferences(guest.preferences);
    setHistory(guest.history);
    setSavedSolutions(guest.savedSolutions);
    setFolders(guest.folders);
    setFormulaBookmarks(guest.formulaBookmarks);
    setPracticeAttempts(guest.practiceAttempts);
    setExamRecords(guest.examRecords);
    setTopicMastery(guest.topicMastery);
    notify('Signed out. Switched to Guest Mode.', 'info');
  }, [notify]);

  const updatePreferences = useCallback(
    async (patch: Partial<UserPreferences>) => {
      const next = { ...preferences, ...patch };
      setPreferences(next);
      if (user && authToken) {
        try {
          const data = await apiFetch('/api/auth/me', {
            method: 'PATCH',
            body: JSON.stringify({ preferences: next }),
          });
          setUser(data.user);
        } catch (err) {
          notify(err instanceof Error ? err.message : 'Failed to save preferences', 'error');
        }
      }
    },
    [preferences, user, authToken, apiFetch, notify]
  );

  const updateName = useCallback(
    async (name: string) => {
      if (!user || !authToken) return;
      const data = await apiFetch('/api/auth/me', {
        method: 'PATCH',
        body: JSON.stringify({ name }),
      });
      setUser(data.user);
      notify('Profile updated', 'success');
    },
    [user, authToken, apiFetch, notify]
  );

  const addHistory = useCallback(
    async (entry: Omit<HistoryRecord, 'id' | 'createdAt'>) => {
      if (user && authToken) {
        try {
          const data = await apiFetch('/api/history', {
            method: 'POST',
            body: JSON.stringify(entry),
          });
          setHistory((prev) => [data.item, ...prev].slice(0, 150));
          return;
        } catch {
          // Fall through to local update
        }
      }
      const localItem: HistoryRecord = {
        ...entry,
        id: `hist_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
        createdAt: new Date().toISOString(),
      };
      setHistory((prev) => [localItem, ...prev].slice(0, 150));
    },
    [user, authToken, apiFetch]
  );

  const removeHistory = useCallback(
    async (id: string) => {
      if (user && authToken) {
        await apiFetch(`/api/history/${encodeURIComponent(id)}`, { method: 'DELETE' });
      }
      setHistory((prev) => prev.filter((h) => h.id !== id));
    },
    [user, authToken, apiFetch]
  );

  const saveSolution = useCallback(
    async (payload: Omit<SavedSolution, 'id' | 'createdAt' | 'updatedAt' | 'shareToken'>) => {
      if (user && authToken) {
        const data = await apiFetch('/api/solutions', {
          method: 'POST',
          body: JSON.stringify(payload),
        });
        setSavedSolutions((prev) => [data.saved, ...prev]);
        notify('Solution saved to workspace', 'success');
        return data.saved as SavedSolution;
      }
      const now = new Date().toISOString();
      const localSol: SavedSolution = {
        ...payload,
        id: `sol_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
        shareToken: null,
        sharePermission: 'private',
        createdAt: now,
        updatedAt: now,
      };
      setSavedSolutions((prev) => [localSol, ...prev]);
      notify('Solution saved locally (Guest Mode)', 'success');
      return localSol;
    },
    [user, authToken, apiFetch, notify]
  );

  const updateSolution = useCallback(
    async (
      id: string,
      patch: Partial<Pick<SavedSolution, 'title' | 'folderId' | 'notes' | 'bookmarked' | 'sharePermission'>>
    ) => {
      if (user && authToken) {
        const data = await apiFetch(`/api/solutions/${encodeURIComponent(id)}`, {
          method: 'PATCH',
          body: JSON.stringify(patch),
        });
        setSavedSolutions((prev) => prev.map((s) => (s.id === id ? data.saved : s)));
        return data.saved as SavedSolution;
      }
      let updated: SavedSolution | null = null;
      setSavedSolutions((prev) =>
        prev.map((s) => {
          if (s.id !== id) return s;
          updated = { ...s, ...patch, updatedAt: new Date().toISOString() };
          return updated;
        })
      );
      return updated;
    },
    [user, authToken, apiFetch]
  );

  const removeSolution = useCallback(
    async (id: string) => {
      if (user && authToken) {
        await apiFetch(`/api/solutions/${encodeURIComponent(id)}`, { method: 'DELETE' });
      }
      setSavedSolutions((prev) => prev.filter((s) => s.id !== id));
      notify('Solution deleted', 'info');
    },
    [user, authToken, apiFetch, notify]
  );

  const addFolder = useCallback(
    async (name: string, color = '#6366f1') => {
      if (user && authToken) {
        const data = await apiFetch('/api/folders', {
          method: 'POST',
          body: JSON.stringify({ name, color }),
        });
        setFolders((prev) => [...prev, data.folder]);
        return data.folder as WorkspaceFolder;
      }
      const f: WorkspaceFolder = {
        id: `fld_${Date.now()}`,
        name: name.trim() || 'Untitled Folder',
        color,
        createdAt: new Date().toISOString(),
      };
      setFolders((prev) => [...prev, f]);
      return f;
    },
    [user, authToken, apiFetch]
  );

  const removeFolder = useCallback(
    async (id: string) => {
      if (user && authToken) {
        await apiFetch(`/api/folders/${encodeURIComponent(id)}`, { method: 'DELETE' });
      }
      setFolders((prev) => prev.filter((f) => f.id !== id));
      setSavedSolutions((prev) => prev.map((s) => (s.folderId === id ? { ...s, folderId: null } : s)));
    },
    [user, authToken, apiFetch]
  );

  const toggleFormulaBookmark = useCallback(
    async (formulaId: string) => {
      if (user && authToken) {
        const data = await apiFetch('/api/bookmarks/formulas', {
          method: 'POST',
          body: JSON.stringify({ formulaId }),
        });
        setFormulaBookmarks(data.bookmarks || []);
        return;
      }
      setFormulaBookmarks((prev) =>
        prev.includes(formulaId) ? prev.filter((id) => id !== formulaId) : [...prev, formulaId]
      );
    },
    [user, authToken, apiFetch]
  );

  const markFormulaViewed = useCallback((formulaId: string) => {
    setRecentFormulaIds((prev) => [formulaId, ...prev.filter((id) => id !== formulaId)].slice(0, 12));
  }, []);

  const recordPracticeAttempt = useCallback(
    async (attempt: Omit<PracticeAttempt, 'id' | 'createdAt'>) => {
      if (user && authToken) {
        const data = await apiFetch('/api/practice/attempts', {
          method: 'POST',
          body: JSON.stringify(attempt),
        });
        setPracticeAttempts((prev) => [data.attempt, ...prev]);
      } else {
        const local: PracticeAttempt = {
          ...attempt,
          id: `prac_${Date.now()}`,
          createdAt: new Date().toISOString(),
        };
        setPracticeAttempts((prev) => [local, ...prev]);
      }
      setTopicMastery((prev) => ({
        ...prev,
        [attempt.topic]: Math.round((prev[attempt.topic] ?? 0) * 0.4 + attempt.accuracy * 0.6),
      }));
    },
    [user, authToken, apiFetch]
  );

  const recordExamResult = useCallback(
    async (record: Omit<ExamRecord, 'id' | 'createdAt'>) => {
      if (user && authToken) {
        const data = await apiFetch('/api/exams/records', {
          method: 'POST',
          body: JSON.stringify(record),
        });
        setExamRecords((prev) => [data.record, ...prev]);
      } else {
        const local: ExamRecord = {
          ...record,
          id: `exam_${Date.now()}`,
          createdAt: new Date().toISOString(),
        };
        setExamRecords((prev) => [local, ...prev]);
      }
    },
    [user, authToken, apiFetch]
  );

  const sendToAISolver = useCallback((question: string) => {
    setPendingSolverPrompt(question);
    setPage('ai-solver');
  }, []);

  const sendToCalculator = useCallback((expr: string) => {
    setPendingCalcExpression(expr);
    setPage('calculator');
  }, []);

  return (
    <WorkspaceContext.Provider
      value={{
        page,
        setPage,
        user,
        authToken,
        authModalOpen,
        setAuthModalOpen,
        commandOpen,
        setCommandOpen,
        preferences,
        updatePreferences,
        login,
        register,
        logout,
        updateName,
        history,
        addHistory,
        removeHistory,
        savedSolutions,
        saveSolution,
        updateSolution,
        removeSolution,
        folders,
        addFolder,
        removeFolder,
        formulaBookmarks,
        toggleFormulaBookmark,
        recentFormulaIds,
        markFormulaViewed,
        practiceAttempts,
        recordPracticeAttempt,
        examRecords,
        recordExamResult,
        topicMastery,
        activeSolution,
        setActiveSolution,
        pendingSolverPrompt,
        sendToAISolver,
        clearPendingSolverPrompt: () => setPendingSolverPrompt(''),
        pendingCalcExpression,
        sendToCalculator,
        clearPendingCalcExpression: () => setPendingCalcExpression(''),
        toasts,
        notify,
        dismissToast,
      }}
    >
      {children}
    </WorkspaceContext.Provider>
  );
};

export function useWorkspace() {
  const ctx = useContext(WorkspaceContext);
  if (!ctx) throw new Error('useWorkspace must be used inside WorkspaceProvider');
  return ctx;
}
