import crypto from 'crypto';
import fs from 'fs';
import path from 'path';
import type {
  AuthUser,
  ExamRecord,
  HistoryRecord,
  PracticeAttempt,
  SavedSolution,
  UserPreferences,
  WorkspaceFolder,
} from '../src/types.ts';

interface StoredUser extends AuthUser {
  passwordHash: string;
  passwordSalt: string;
  lastResetDate: string;
}

interface WorkspaceDatabase {
  users: StoredUser[];
  history: (HistoryRecord & { userId: string })[];
  savedSolutions: (SavedSolution & { userId: string })[];
  folders: (WorkspaceFolder & { userId: string })[];
  formulaBookmarks: Record<string, string[]>;
  practiceAttempts: (PracticeAttempt & { userId: string })[];
  examRecords: (ExamRecord & { userId: string })[];
  topicMastery: Record<string, Record<string, number>>;
}

const DATA_DIR = path.resolve(process.cwd(), 'data');
const DB_PATH = path.join(DATA_DIR, 'calcify-db.json');

// Session signing secret from env with ephemeral fallback (never hardcoded)
const SESSION_SECRET = process.env.SESSION_SECRET || crypto.randomBytes(32).toString('hex');

const DEFAULT_PREFERENCES: UserPreferences = {
  theme: 'dark',
  angleMode: 'DEG',
  language: 'English',
  difficulty: 'Intermediate',
  precision: 10,
};

function emptyDb(): WorkspaceDatabase {
  return {
    users: [],
    history: [],
    savedSolutions: [],
    folders: [],
    formulaBookmarks: {},
    practiceAttempts: [],
    examRecords: [],
    topicMastery: {},
  };
}

let dbCache: WorkspaceDatabase | null = null;

function loadDb(): WorkspaceDatabase {
  if (dbCache) return dbCache;
  try {
    if (fs.existsSync(DB_PATH)) {
      const parsed = JSON.parse(fs.readFileSync(DB_PATH, 'utf-8')) as Partial<WorkspaceDatabase>;
      dbCache = { ...emptyDb(), ...parsed };
      return dbCache;
    }
  } catch (err) {
    console.error('Failed to read workspace DB, starting fresh:', err);
  }
  dbCache = emptyDb();
  return dbCache;
}

function saveDb(db: WorkspaceDatabase): void {
  dbCache = db;
  try {
    fs.mkdirSync(DATA_DIR, { recursive: true });
    const tmpPath = `${DB_PATH}.tmp`;
    fs.writeFileSync(tmpPath, JSON.stringify(db, null, 2), 'utf-8');
    fs.renameSync(tmpPath, DB_PATH);
  } catch (err) {
    console.error('Failed to persist workspace DB:', err);
  }
}

function hashPassword(password: string, salt: string): string {
  return crypto.scryptSync(password, salt, 64).toString('hex');
}

export function createSessionToken(userId: string): string {
  const payload = Buffer.from(
    JSON.stringify({ sub: userId, iat: Date.now(), exp: Date.now() + 7 * 24 * 60 * 60 * 1000 })
  ).toString('base64url');
  const sig = crypto.createHmac('sha256', SESSION_SECRET).update(payload).digest('base64url');
  return `${payload}.${sig}`;
}

export function verifySessionToken(token: string): string | null {
  const parts = token.split('.');
  if (parts.length !== 2) return null;
  const [payload, sig] = parts;
  const expected = crypto.createHmac('sha256', SESSION_SECRET).update(payload).digest('base64url');
  const sigBuf = Buffer.from(sig);
  const expBuf = Buffer.from(expected);
  if (sigBuf.length !== expBuf.length || !crypto.timingSafeEqual(sigBuf, expBuf)) {
    return null;
  }
  try {
    const decoded = JSON.parse(Buffer.from(payload, 'base64url').toString('utf-8')) as { sub?: string; exp?: number };
    if (!decoded.sub || !decoded.exp || Date.now() > decoded.exp) return null;
    return decoded.sub;
  } catch {
    return null;
  }
}

export function toPublicUser(u: StoredUser): AuthUser {
  const today = new Date().toISOString().slice(0, 10);
  const aiRequestsToday = u.lastResetDate === today ? u.aiRequestsToday : 0;
  return {
    id: u.id,
    email: u.email,
    name: u.name,
    plan: u.plan,
    preferences: u.preferences,
    aiRequestsToday,
    createdAt: u.createdAt,
  };
}

export function registerUser(emailRaw: string, password: string, nameRaw: string): { user: AuthUser; token: string } {
  const db = loadDb();
  const email = emailRaw.trim().toLowerCase();
  const name = nameRaw.trim() || email.split('@')[0];

  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    throw new Error('Please enter a valid email address.');
  }
  if (password.length < 8) {
    throw new Error('Password must be at least 8 characters long.');
  }
  if (db.users.some((u) => u.email === email)) {
    throw new Error('An account with this email already exists.');
  }

  const salt = crypto.randomBytes(16).toString('hex');
  const passwordHash = hashPassword(password, salt);
  const id = `usr_${crypto.randomUUID().replace(/-/g, '').slice(0, 16)}`;
  const now = new Date().toISOString();

  const newUser: StoredUser = {
    id,
    email,
    name,
    plan: 'free',
    preferences: { ...DEFAULT_PREFERENCES },
    aiRequestsToday: 0,
    lastResetDate: now.slice(0, 10),
    passwordHash,
    passwordSalt: salt,
    createdAt: now,
  };

  db.users.push(newUser);
  db.folders.push({
    id: `fld_${crypto.randomUUID().slice(0, 10)}`,
    userId: id,
    name: 'Engineering Math',
    color: '#6366f1',
    createdAt: now,
  });
  saveDb(db);
  return { user: toPublicUser(newUser), token: createSessionToken(id) };
}

export function loginUser(emailRaw: string, password: string): { user: AuthUser; token: string } {
  const db = loadDb();
  const email = emailRaw.trim().toLowerCase();
  const user = db.users.find((u) => u.email === email);
  if (!user) {
    throw new Error('Invalid email or password.');
  }
  const candidate = hashPassword(password, user.passwordSalt);
  const a = Buffer.from(candidate, 'hex');
  const b = Buffer.from(user.passwordHash, 'hex');
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) {
    throw new Error('Invalid email or password.');
  }
  return { user: toPublicUser(user), token: createSessionToken(user.id) };
}

export function getUserById(userId: string): AuthUser | null {
  const db = loadDb();
  const u = db.users.find((x) => x.id === userId);
  return u ? toPublicUser(u) : null;
}

export function updateUserProfile(
  userId: string,
  updates: { name?: string; preferences?: Partial<UserPreferences> }
): AuthUser {
  const db = loadDb();
  const u = db.users.find((x) => x.id === userId);
  if (!u) throw new Error('User not found.');
  if (typeof updates.name === 'string' && updates.name.trim()) {
    u.name = updates.name.trim().slice(0, 80);
  }
  if (updates.preferences) {
    u.preferences = { ...u.preferences, ...updates.preferences };
  }
  saveDb(db);
  return toPublicUser(u);
}

export function incrementAiUsage(userId: string): void {
  const db = loadDb();
  const u = db.users.find((x) => x.id === userId);
  if (!u) return;
  const today = new Date().toISOString().slice(0, 10);
  if (u.lastResetDate !== today) {
    u.aiRequestsToday = 0;
    u.lastResetDate = today;
  }
  u.aiRequestsToday += 1;
  saveDb(db);
}

export function getUserWorkspace(userId: string) {
  const db = loadDb();
  return {
    history: db.history.filter((h) => h.userId === userId).slice(0, 150),
    savedSolutions: db.savedSolutions.filter((s) => s.userId === userId),
    folders: db.folders.filter((f) => f.userId === userId),
    formulaBookmarks: db.formulaBookmarks[userId] || [],
    practiceAttempts: db.practiceAttempts.filter((p) => p.userId === userId).slice(0, 80),
    examRecords: db.examRecords.filter((e) => e.userId === userId).slice(0, 40),
    topicMastery: db.topicMastery[userId] || {},
  };
}

export function addHistoryEntry(userId: string, entry: Omit<HistoryRecord, 'id' | 'createdAt'>): HistoryRecord {
  const db = loadDb();
  const item = {
    ...entry,
    id: `hist_${crypto.randomUUID().slice(0, 12)}`,
    createdAt: new Date().toISOString(),
    userId,
  };
  db.history.unshift(item);
  saveDb(db);
  const { userId: _uid, ...pub } = item;
  void _uid;
  return pub;
}

export function deleteHistoryEntry(userId: string, historyId: string): boolean {
  const db = loadDb();
  const idx = db.history.findIndex((h) => h.id === historyId && h.userId === userId);
  if (idx === -1) return false;
  db.history.splice(idx, 1);
  saveDb(db);
  return true;
}

export function createSavedSolution(
  userId: string,
  payload: Omit<SavedSolution, 'id' | 'createdAt' | 'updatedAt' | 'shareToken'>
): SavedSolution {
  const db = loadDb();
  const now = new Date().toISOString();
  const item = {
    ...payload,
    id: `sol_${crypto.randomUUID().slice(0, 12)}`,
    shareToken: null,
    sharePermission: 'private' as const,
    createdAt: now,
    updatedAt: now,
    userId,
  };
  db.savedSolutions.unshift(item);
  saveDb(db);
  const { userId: _uid, ...pub } = item;
  void _uid;
  return pub;
}

export function updateSavedSolution(
  userId: string,
  solutionId: string,
  patch: Partial<Pick<SavedSolution, 'title' | 'folderId' | 'notes' | 'bookmarked' | 'sharePermission'>>
): SavedSolution | null {
  const db = loadDb();
  const item = db.savedSolutions.find((s) => s.id === solutionId && s.userId === userId);
  if (!item) return null;
  if (typeof patch.title === 'string') item.title = patch.title.trim().slice(0, 140) || item.title;
  if (patch.folderId !== undefined) item.folderId = patch.folderId;
  if (typeof patch.notes === 'string') item.notes = patch.notes.slice(0, 4000);
  if (typeof patch.bookmarked === 'boolean') item.bookmarked = patch.bookmarked;
  if (patch.sharePermission) {
    item.sharePermission = patch.sharePermission;
    if (patch.sharePermission === 'view' && !item.shareToken) {
      item.shareToken = crypto.randomBytes(12).toString('hex');
    }
    if (patch.sharePermission === 'private') {
      item.shareToken = null;
    }
  }
  item.updatedAt = new Date().toISOString();
  saveDb(db);
  const { userId: _uid, ...pub } = item;
  void _uid;
  return pub;
}

export function deleteSavedSolution(userId: string, solutionId: string): boolean {
  const db = loadDb();
  const idx = db.savedSolutions.findIndex((s) => s.id === solutionId && s.userId === userId);
  if (idx === -1) return false;
  db.savedSolutions.splice(idx, 1);
  saveDb(db);
  return true;
}

export function getSharedSolutionByToken(token: string): SavedSolution | null {
  const db = loadDb();
  const item = db.savedSolutions.find((s) => s.shareToken === token && s.sharePermission === 'view');
  if (!item) return null;
  const { userId: _uid, ...pub } = item;
  void _uid;
  return pub;
}

export function createFolder(userId: string, name: string, color = '#6366f1'): WorkspaceFolder {
  const db = loadDb();
  const folder = {
    id: `fld_${crypto.randomUUID().slice(0, 10)}`,
    userId,
    name: name.trim().slice(0, 60) || 'Untitled Folder',
    color,
    createdAt: new Date().toISOString(),
  };
  db.folders.push(folder);
  saveDb(db);
  const { userId: _uid, ...pub } = folder;
  void _uid;
  return pub;
}

export function deleteFolder(userId: string, folderId: string): boolean {
  const db = loadDb();
  const idx = db.folders.findIndex((f) => f.id === folderId && f.userId === userId);
  if (idx === -1) return false;
  db.folders.splice(idx, 1);
  for (const sol of db.savedSolutions) {
    if (sol.userId === userId && sol.folderId === folderId) sol.folderId = null;
  }
  saveDb(db);
  return true;
}

export function toggleFormulaBookmark(userId: string, formulaId: string): string[] {
  const db = loadDb();
  const current = new Set(db.formulaBookmarks[userId] || []);
  if (current.has(formulaId)) current.delete(formulaId);
  else current.add(formulaId);
  const arr = [...current];
  db.formulaBookmarks[userId] = arr;
  saveDb(db);
  return arr;
}

export function savePracticeAttempt(userId: string, attempt: Omit<PracticeAttempt, 'id' | 'createdAt'>): PracticeAttempt {
  const db = loadDb();
  const item = {
    ...attempt,
    id: `prac_${crypto.randomUUID().slice(0, 10)}`,
    createdAt: new Date().toISOString(),
    userId,
  };
  db.practiceAttempts.unshift(item);
  const mastery = db.topicMastery[userId] || {};
  const prev = mastery[attempt.topic] ?? 0;
  mastery[attempt.topic] = Math.round(prev * 0.4 + attempt.accuracy * 0.6);
  db.topicMastery[userId] = mastery;
  saveDb(db);
  const { userId: _uid, ...pub } = item;
  void _uid;
  return pub;
}

export function saveExamRecord(userId: string, record: Omit<ExamRecord, 'id' | 'createdAt'>): ExamRecord {
  const db = loadDb();
  const item = {
    ...record,
    id: `exam_${crypto.randomUUID().slice(0, 10)}`,
    createdAt: new Date().toISOString(),
    userId,
  };
  db.examRecords.unshift(item);
  saveDb(db);
  const { userId: _uid, ...pub } = item;
  void _uid;
  return pub;
}
