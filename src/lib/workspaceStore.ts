import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  type Timestamp,
} from 'firebase/firestore';
import { auth, db, handleFirestoreError, OperationType } from './firebase';
import type {
  BookmarkEntry,
  CalculationEntry,
  FolderEntry,
  QuizAttemptEntry,
  SavedSolutionEntry,
  StructuredSolution,
  TopicProgressEntry,
  UserProfileData,
} from '../types/math';

const LOCAL_PREFIX = 'calcify_guest_v1_';

function makeSafeId(prefix: string): string {
  const rand = Math.random().toString(36).slice(2, 10);
  return `${prefix}_${Date.now()}_${rand}`.replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 120);
}

function clampStr(val: string | undefined, max: number, fallback = ''): string {
  const s = (val ?? fallback).trim();
  return s.length > max ? s.slice(0, max) : s;
}

function toIsoString(ts: unknown): string {
  if (ts && typeof ts === 'object' && 'toDate' in ts && typeof (ts as Timestamp).toDate === 'function') {
    return (ts as Timestamp).toDate().toISOString();
  }
  if (typeof ts === 'string') return ts;
  return new Date().toISOString();
}

function readLocal<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(LOCAL_PREFIX + key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

function writeLocal<T>(key: string, value: T): void {
  try {
    localStorage.setItem(LOCAL_PREFIX + key, JSON.stringify(value));
  } catch {
    // Ignore storage quota errors in private browsing
  }
}

export async function ensureUserProfile(
  uid: string,
  email: string,
  displayName: string,
  photoURL?: string
): Promise<UserProfileData> {
  const ref = doc(db, 'users', uid);
  const path = `users/${uid}`;
  try {
    const snap = await getDoc(ref);
    if (snap.exists()) {
      const d = snap.data();
      return {
        uid: d.uid,
        email: d.email,
        displayName: d.displayName,
        photoURL: d.photoURL,
        plan: d.plan || 'free',
        angleMode: d.angleMode || 'DEG',
        language: d.language || 'English',
        theme: d.theme || 'dark',
        precision: typeof d.precision === 'number' ? d.precision : 8,
      };
    }

    const payload: Record<string, unknown> = {
      uid,
      email: clampStr(email, 254, 'user@calcify.ai'),
      displayName: clampStr(displayName, 120, 'Student'),
      plan: 'free',
      angleMode: 'DEG',
      language: 'English',
      theme: 'dark',
      precision: 8,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    };
    if (photoURL) {
      payload.photoURL = clampStr(photoURL, 500);
    }

    await setDoc(ref, payload);
    return {
      uid,
      email: payload.email as string,
      displayName: payload.displayName as string,
      photoURL: photoURL ? clampStr(photoURL, 500) : undefined,
      plan: 'free',
      angleMode: 'DEG',
      language: 'English',
      theme: 'dark',
      precision: 8,
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function updateUserPreferences(
  uid: string,
  patch: Partial<Pick<UserProfileData, 'displayName' | 'angleMode' | 'language' | 'theme' | 'precision'>>
): Promise<void> {
  const ref = doc(db, 'users', uid);
  const path = `users/${uid}`;
  try {
    const clean: Record<string, unknown> = { updatedAt: serverTimestamp() };
    if (patch.displayName !== undefined) clean.displayName = clampStr(patch.displayName, 120, 'Student');
    if (patch.angleMode !== undefined) clean.angleMode = patch.angleMode;
    if (patch.language !== undefined) clean.language = patch.language;
    if (patch.theme !== undefined) clean.theme = patch.theme;
    if (patch.precision !== undefined) clean.precision = Math.min(14, Math.max(2, Math.round(patch.precision)));
    await updateDoc(ref, clean);
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export interface WorkspaceSnapshot {
  calculations: CalculationEntry[];
  solutions: SavedSolutionEntry[];
  folders: FolderEntry[];
  bookmarks: BookmarkEntry[];
  progress: TopicProgressEntry[];
  quizAttempts: QuizAttemptEntry[];
}

export function loadGuestWorkspace(): WorkspaceSnapshot {
  return {
    calculations: readLocal<CalculationEntry[]>('calculations', []),
    solutions: readLocal<SavedSolutionEntry[]>('solutions', []),
    folders: readLocal<FolderEntry[]>('folders', [
      { id: 'folder_btech', name: 'Engineering Math', accent: '#6366F1', createdAt: new Date().toISOString() },
      { id: 'folder_stats', name: 'Probability & Stats', accent: '#06B6D4', createdAt: new Date().toISOString() },
    ]),
    bookmarks: readLocal<BookmarkEntry[]>('bookmarks', []),
    progress: readLocal<TopicProgressEntry[]>('progress', []),
    quizAttempts: readLocal<QuizAttemptEntry[]>('quizAttempts', []),
  };
}

export async function loadUserWorkspace(uid: string): Promise<WorkspaceSnapshot> {
  const loadCol = async (sub: string, orderField: string, maxItems = 50) => {
    const path = `users/${uid}/${sub}`;
    try {
      const q = query(
        collection(db, 'users', uid, sub),
        where('ownerId', '==', uid),
        orderBy(orderField, 'desc'),
        limit(maxItems)
      );
      return await getDocs(q);
    } catch (error) {
      // Fallback if index/orderBy isn't built yet
      try {
        const q2 = query(collection(db, 'users', uid, sub), where('ownerId', '==', uid), limit(maxItems));
        return await getDocs(q2);
      } catch (err2) {
        handleFirestoreError(err2 ?? error, OperationType.LIST, path);
      }
    }
  };

  const [calcsSnap, solsSnap, foldersSnap, bmsSnap, progSnap, attemptsSnap] = await Promise.all([
    loadCol('calculations', 'createdAt', 50),
    loadCol('solutions', 'updatedAt', 50),
    loadCol('folders', 'createdAt', 30),
    loadCol('bookmarks', 'createdAt', 50),
    loadCol('progress', 'updatedAt', 50),
    loadCol('quizAttempts', 'createdAt', 30),
  ]);

  const calculations: CalculationEntry[] = calcsSnap.docs.map((d) => {
    const v = d.data();
    return {
      id: d.id,
      expression: v.expression,
      result: v.result,
      category: v.category,
      tool: v.tool,
      notes: v.notes,
      createdAt: toIsoString(v.createdAt),
    };
  });

  const solutions: SavedSolutionEntry[] = solsSnap.docs.map((d) => {
    const v = d.data();
    return {
      id: d.id,
      title: v.title,
      question: v.question,
      topic: v.topic,
      subject: v.subject,
      mode: v.mode,
      language: v.language,
      difficulty: v.difficulty,
      folderId: v.folderId,
      notes: v.notes,
      isBookmarked: Boolean(v.isBookmarked),
      finalAnswer: v.finalAnswer,
      solutionData: v.solutionData as StructuredSolution,
      createdAt: toIsoString(v.createdAt),
      updatedAt: toIsoString(v.updatedAt),
    };
  });

  const folders: FolderEntry[] = foldersSnap.docs.map((d) => {
    const v = d.data();
    return {
      id: d.id,
      name: v.name,
      accent: v.accent,
      createdAt: toIsoString(v.createdAt),
    };
  });

  const bookmarks: BookmarkEntry[] = bmsSnap.docs.map((d) => {
    const v = d.data();
    return {
      id: d.id,
      formulaId: v.formulaId,
      formulaName: v.formulaName,
      subject: v.subject,
      createdAt: toIsoString(v.createdAt),
    };
  });

  const progress: TopicProgressEntry[] = progSnap.docs.map((d) => {
    const v = d.data();
    return {
      id: d.id,
      topicId: v.topicId,
      subject: v.subject,
      masteryPercent: v.masteryPercent,
      completedLessons: v.completedLessons,
      quizzesTaken: v.quizzesTaken,
      averageScore: v.averageScore,
      weakAreas: Array.isArray(v.weakAreas) ? v.weakAreas : [],
      updatedAt: toIsoString(v.updatedAt),
    };
  });

  const quizAttempts: QuizAttemptEntry[] = attemptsSnap.docs.map((d) => {
    const v = d.data();
    return {
      id: d.id,
      subject: v.subject,
      topic: v.topic,
      mode: v.mode,
      score: v.score,
      totalQuestions: v.totalQuestions,
      accuracy: v.accuracy,
      durationSeconds: v.durationSeconds,
      createdAt: toIsoString(v.createdAt),
    };
  });

  return { calculations, solutions, folders, bookmarks, progress, quizAttempts };
}

export async function addCalculationRecord(
  uid: string | null,
  item: Omit<CalculationEntry, 'id' | 'createdAt'>
): Promise<CalculationEntry> {
  const id = makeSafeId('calc');
  const entry: CalculationEntry = {
    id,
    expression: clampStr(item.expression, 1000, '0'),
    result: clampStr(item.result, 1000, '0'),
    category: clampStr(item.category, 80, 'General'),
    tool: clampStr(item.tool, 80, 'Scientific Calculator'),
    notes: item.notes ? clampStr(item.notes, 1000) : undefined,
    createdAt: new Date().toISOString(),
  };

  if (!uid || !auth.currentUser?.emailVerified) {
    const current = readLocal<CalculationEntry[]>('calculations', []);
    writeLocal('calculations', [entry, ...current].slice(0, 100));
    return entry;
  }

  const path = `users/${uid}/calculations/${id}`;
  try {
    const payload: Record<string, unknown> = {
      ownerId: uid,
      expression: entry.expression,
      result: entry.result,
      category: entry.category,
      tool: entry.tool,
      createdAt: serverTimestamp(),
    };
    if (entry.notes) payload.notes = entry.notes;
    await setDoc(doc(db, 'users', uid, 'calculations', id), payload);
    return entry;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function deleteCalculationRecord(uid: string | null, id: string): Promise<void> {
  if (!uid || !auth.currentUser?.emailVerified) {
    const current = readLocal<CalculationEntry[]>('calculations', []);
    writeLocal('calculations', current.filter((c) => c.id !== id));
    return;
  }
  const path = `users/${uid}/calculations/${id}`;
  try {
    await deleteDoc(doc(db, 'users', uid, 'calculations', id));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function saveSolutionRecord(
  uid: string | null,
  item: Omit<SavedSolutionEntry, 'id' | 'createdAt' | 'updatedAt'>
): Promise<SavedSolutionEntry> {
  const id = makeSafeId('sol');
  const now = new Date().toISOString();
  const entry: SavedSolutionEntry = {
    ...item,
    id,
    title: clampStr(item.title, 200, 'Untitled Solution'),
    question: clampStr(item.question, 4000, 'Question'),
    topic: clampStr(item.topic, 120, 'Mathematics'),
    subject: clampStr(item.subject, 120, 'General Mathematics'),
    finalAnswer: clampStr(item.finalAnswer, 2000, 'See steps'),
    notes: item.notes ? clampStr(item.notes, 2000) : '',
    createdAt: now,
    updatedAt: now,
  };

  if (!uid || !auth.currentUser?.emailVerified) {
    const current = readLocal<SavedSolutionEntry[]>('solutions', []);
    writeLocal('solutions', [entry, ...current].slice(0, 100));
    return entry;
  }

  const path = `users/${uid}/solutions/${id}`;
  try {
    const payload: Record<string, unknown> = {
      ownerId: uid,
      title: entry.title,
      question: entry.question,
      topic: entry.topic,
      subject: entry.subject,
      mode: entry.mode,
      language: entry.language,
      difficulty: entry.difficulty,
      isBookmarked: Boolean(entry.isBookmarked),
      finalAnswer: entry.finalAnswer,
      solutionData: entry.solutionData,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    };
    if (entry.folderId) payload.folderId = clampStr(entry.folderId, 128);
    if (entry.notes) payload.notes = entry.notes;
    await setDoc(doc(db, 'users', uid, 'solutions', id), payload);
    return entry;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function updateSolutionRecord(
  uid: string | null,
  id: string,
  patch: Partial<Pick<SavedSolutionEntry, 'title' | 'folderId' | 'notes' | 'isBookmarked'>>
): Promise<void> {
  if (!uid || !auth.currentUser?.emailVerified) {
    const current = readLocal<SavedSolutionEntry[]>('solutions', []);
    writeLocal(
      'solutions',
      current.map((s) => (s.id === id ? { ...s, ...patch, updatedAt: new Date().toISOString() } : s))
    );
    return;
  }
  const path = `users/${uid}/solutions/${id}`;
  try {
    const clean: Record<string, unknown> = { updatedAt: serverTimestamp() };
    if (patch.title !== undefined) clean.title = clampStr(patch.title, 200, 'Untitled Solution');
    if (patch.folderId !== undefined) clean.folderId = clampStr(patch.folderId, 128);
    if (patch.notes !== undefined) clean.notes = clampStr(patch.notes, 2000);
    if (patch.isBookmarked !== undefined) clean.isBookmarked = Boolean(patch.isBookmarked);
    await updateDoc(doc(db, 'users', uid, 'solutions', id), clean);
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteSolutionRecord(uid: string | null, id: string): Promise<void> {
  if (!uid || !auth.currentUser?.emailVerified) {
    const current = readLocal<SavedSolutionEntry[]>('solutions', []);
    writeLocal('solutions', current.filter((s) => s.id !== id));
    return;
  }
  const path = `users/${uid}/solutions/${id}`;
  try {
    await deleteDoc(doc(db, 'users', uid, 'solutions', id));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function createFolderRecord(
  uid: string | null,
  name: string,
  accent = '#6366F1'
): Promise<FolderEntry> {
  const id = makeSafeId('fld');
  const entry: FolderEntry = {
    id,
    name: clampStr(name, 80, 'New Folder'),
    accent: clampStr(accent, 32, '#6366F1'),
    createdAt: new Date().toISOString(),
  };

  if (!uid || !auth.currentUser?.emailVerified) {
    const current = readLocal<FolderEntry[]>('folders', []);
    writeLocal('folders', [...current, entry]);
    return entry;
  }

  const path = `users/${uid}/folders/${id}`;
  try {
    await setDoc(doc(db, 'users', uid, 'folders', id), {
      ownerId: uid,
      name: entry.name,
      accent: entry.accent,
      createdAt: serverTimestamp(),
    });
    return entry;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function deleteFolderRecord(uid: string | null, id: string): Promise<void> {
  if (!uid || !auth.currentUser?.emailVerified) {
    const current = readLocal<FolderEntry[]>('folders', []);
    writeLocal('folders', current.filter((f) => f.id !== id));
    return;
  }
  const path = `users/${uid}/folders/${id}`;
  try {
    await deleteDoc(doc(db, 'users', uid, 'folders', id));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function toggleFormulaBookmark(
  uid: string | null,
  formulaId: string,
  formulaName: string,
  subject: string,
  existingBookmarkId?: string
): Promise<BookmarkEntry | null> {
  const safeDocId = `bm_${formulaId}`.replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 120);

  if (existingBookmarkId) {
    if (!uid || !auth.currentUser?.emailVerified) {
      const current = readLocal<BookmarkEntry[]>('bookmarks', []);
      writeLocal('bookmarks', current.filter((b) => b.formulaId !== formulaId));
      return null;
    }
    const path = `users/${uid}/bookmarks/${existingBookmarkId}`;
    try {
      await deleteDoc(doc(db, 'users', uid, 'bookmarks', existingBookmarkId));
      return null;
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, path);
    }
  }

  const entry: BookmarkEntry = {
    id: safeDocId,
    formulaId,
    formulaName: clampStr(formulaName, 160),
    subject: clampStr(subject, 80),
    createdAt: new Date().toISOString(),
  };

  if (!uid || !auth.currentUser?.emailVerified) {
    const current = readLocal<BookmarkEntry[]>('bookmarks', []);
    writeLocal('bookmarks', [entry, ...current]);
    return entry;
  }

  const path = `users/${uid}/bookmarks/${safeDocId}`;
  try {
    await setDoc(doc(db, 'users', uid, 'bookmarks', safeDocId), {
      ownerId: uid,
      formulaId: entry.formulaId,
      formulaName: entry.formulaName,
      subject: entry.subject,
      createdAt: serverTimestamp(),
    });
    return entry;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function saveTopicProgress(
  uid: string | null,
  entry: Omit<TopicProgressEntry, 'id' | 'updatedAt'>
): Promise<TopicProgressEntry> {
  const safeId = entry.topicId.replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 120);
  const full: TopicProgressEntry = {
    ...entry,
    id: safeId,
    topicId: safeId,
    subject: clampStr(entry.subject, 100),
    masteryPercent: Math.min(100, Math.max(0, Math.round(entry.masteryPercent))),
    completedLessons: Math.max(0, Math.round(entry.completedLessons)),
    quizzesTaken: Math.max(0, Math.round(entry.quizzesTaken)),
    averageScore: Math.min(100, Math.max(0, Number(entry.averageScore.toFixed(1)))),
    weakAreas: entry.weakAreas.slice(0, 20).map((w) => clampStr(w, 120)),
    updatedAt: new Date().toISOString(),
  };

  if (!uid || !auth.currentUser?.emailVerified) {
    const current = readLocal<TopicProgressEntry[]>('progress', []);
    const others = current.filter((p) => p.topicId !== safeId);
    writeLocal('progress', [full, ...others]);
    return full;
  }

  const path = `users/${uid}/progress/${safeId}`;
  try {
    await setDoc(doc(db, 'users', uid, 'progress', safeId), {
      ownerId: uid,
      topicId: full.topicId,
      subject: full.subject,
      masteryPercent: full.masteryPercent,
      completedLessons: full.completedLessons,
      quizzesTaken: full.quizzesTaken,
      averageScore: full.averageScore,
      weakAreas: full.weakAreas,
      updatedAt: serverTimestamp(),
    });
    return full;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function recordQuizAttempt(
  uid: string | null,
  attempt: Omit<QuizAttemptEntry, 'id' | 'createdAt'>
): Promise<QuizAttemptEntry> {
  const id = makeSafeId('quiz');
  const full: QuizAttemptEntry = {
    ...attempt,
    id,
    subject: clampStr(attempt.subject, 100),
    topic: clampStr(attempt.topic, 120),
    score: Math.max(0, Math.round(attempt.score)),
    totalQuestions: Math.max(1, Math.round(attempt.totalQuestions)),
    accuracy: Math.min(100, Math.max(0, Number(attempt.accuracy.toFixed(1)))),
    durationSeconds: Math.max(0, Math.round(attempt.durationSeconds)),
    createdAt: new Date().toISOString(),
  };

  if (!uid || !auth.currentUser?.emailVerified) {
    const current = readLocal<QuizAttemptEntry[]>('quizAttempts', []);
    writeLocal('quizAttempts', [full, ...current].slice(0, 50));
    return full;
  }

  const path = `users/${uid}/quizAttempts/${id}`;
  try {
    await setDoc(doc(db, 'users', uid, 'quizAttempts', id), {
      ownerId: uid,
      subject: full.subject,
      topic: full.topic,
      mode: full.mode,
      score: full.score,
      totalQuestions: full.totalQuestions,
      accuracy: full.accuracy,
      durationSeconds: full.durationSeconds,
      createdAt: serverTimestamp(),
    });
    return full;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function createSharedSolutionLink(
  uid: string,
  solution: SavedSolutionEntry,
  isPublic = true
): Promise<string> {
  const shareId = makeSafeId('shr');
  const path = `sharedSolutions/${shareId}`;
  try {
    await setDoc(doc(db, 'sharedSolutions', shareId), {
      ownerId: uid,
      title: clampStr(solution.title, 200, 'Shared Solution'),
      question: clampStr(solution.question, 4000),
      topic: clampStr(solution.topic, 120, 'Mathematics'),
      finalAnswer: clampStr(solution.finalAnswer, 2000),
      solutionData: solution.solutionData,
      isPublic: Boolean(isPublic),
      createdAt: serverTimestamp(),
    });
    return shareId;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function loadSharedSolution(shareId: string): Promise<{
  title: string;
  question: string;
  topic: string;
  finalAnswer: string;
  solutionData: StructuredSolution;
} | null> {
  const cleanId = shareId.replace(/[^a-zA-Z0-9_-]/g, '');
  if (!cleanId) return null;
  const path = `sharedSolutions/${cleanId}`;
  try {
    const snap = await getDoc(doc(db, 'sharedSolutions', cleanId));
    if (!snap.exists()) return null;
    const d = snap.data();
    return {
      title: d.title,
      question: d.question,
      topic: d.topic,
      finalAnswer: d.finalAnswer,
      solutionData: d.solutionData as StructuredSolution,
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}
