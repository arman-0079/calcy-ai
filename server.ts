import 'dotenv/config';
import express, { type NextFunction, type Request, type Response } from 'express';
import fs from 'fs';
import path from 'path';
import { createServer as createViteServer } from 'vite';
import {
  askSolutionFollowUp,
  extractDocumentQuestions,
  extractMathFromImage,
  runTutorChat,
  solveMathWithAI,
} from './server/gemini.ts';
import {
  addHistoryEntry,
  createFolder,
  createSavedSolution,
  deleteFolder,
  deleteHistoryEntry,
  deleteSavedSolution,
  getSharedSolutionByToken,
  getUserById,
  getUserWorkspace,
  incrementAiUsage,
  loginUser,
  registerUser,
  saveExamRecord,
  savePracticeAttempt,
  toggleFormulaBookmark,
  updateSavedSolution,
  updateUserProfile,
  verifySessionToken,
} from './server/store.ts';
import type { DifficultyLevel, ExplanationMode, SolverLanguage } from './src/types.ts';

interface AuthRequest extends Request {
  userId?: string;
}

// Lightweight in-memory sliding window rate limiter
function createRateLimiter(maxRequests: number, windowMs: number) {
  const hits = new Map<string, number[]>();
  return (req: Request, res: Response, next: NextFunction): void => {
    const key = req.ip || 'unknown';
    const now = Date.now();
    const arr = (hits.get(key) || []).filter((t) => now - t < windowMs);
    if (arr.length >= maxRequests) {
      res.status(429).json({ error: 'Too many requests. Please wait a moment and try again.' });
      return;
    }
    arr.push(now);
    hits.set(key, arr);
    next();
  };
}

function extractBearerUserId(req: Request): string | null {
  const auth = req.headers.authorization;
  if (!auth || !auth.startsWith('Bearer ')) return null;
  const token = auth.slice(7).trim();
  return token ? verifySessionToken(token) : null;
}

function requireAuth(req: AuthRequest, res: Response, next: NextFunction): void {
  const userId = extractBearerUserId(req);
  if (!userId) {
    res.status(401).json({ error: 'Authentication required.' });
    return;
  }
  req.userId = userId;
  next();
}

const VALID_MODES: ExplanationMode[] = ['quick', 'step-by-step', 'learn', 'exam'];
const VALID_LANGS: SolverLanguage[] = ['English', 'Hindi', 'Hinglish'];
const VALID_DIFFS: DifficultyLevel[] = ['Beginner', 'Intermediate', 'Advanced'];

async function startServer() {
  const app = express();
  app.set('trust proxy', 1);

  // Security headers (no X-Frame-Options so iframe preview works cleanly)
  app.use((_req, res, next) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
    next();
  });

  app.use(express.json({ limit: '15mb' }));

  const aiLimiter = createRateLimiter(30, 60_000);
  const authLimiter = createRateLimiter(25, 60_000);

  // Health check
  app.get('/api/health', (_req, res) => {
    res.json({ ok: true, service: 'calcify-ai' });
  });

  // --- Auth Routes ---
  app.post('/api/auth/register', authLimiter, (req, res) => {
    try {
      const { email, password, name } = req.body ?? {};
      if (typeof email !== 'string' || typeof password !== 'string') {
        res.status(400).json({ error: 'Email and password are required.' });
        return;
      }
      const result = registerUser(email, password, typeof name === 'string' ? name : '');
      res.status(201).json(result);
    } catch (err) {
      res.status(400).json({ error: err instanceof Error ? err.message : 'Registration failed.' });
    }
  });

  app.post('/api/auth/login', authLimiter, (req, res) => {
    try {
      const { email, password } = req.body ?? {};
      if (typeof email !== 'string' || typeof password !== 'string') {
        res.status(400).json({ error: 'Email and password are required.' });
        return;
      }
      const result = loginUser(email, password);
      res.json(result);
    } catch (err) {
      res.status(401).json({ error: err instanceof Error ? err.message : 'Login failed.' });
    }
  });

  app.get('/api/auth/me', requireAuth, (req: AuthRequest, res) => {
    const user = getUserById(req.userId!);
    if (!user) {
      res.status(404).json({ error: 'Account not found.' });
      return;
    }
    res.json({ user });
  });

  app.patch('/api/auth/me', requireAuth, (req: AuthRequest, res) => {
    try {
      const { name, preferences } = req.body ?? {};
      const user = updateUserProfile(req.userId!, { name, preferences });
      res.json({ user });
    } catch (err) {
      res.status(400).json({ error: err instanceof Error ? err.message : 'Update failed.' });
    }
  });

  // --- AI Solver, OCR, Document & Tutor Routes ---
  app.post('/api/ai/solve', aiLimiter, async (req, res) => {
    try {
      const { question, subjectHint, mode, language, difficulty, methodPreference } = req.body ?? {};
      if (typeof question !== 'string' || question.trim().length < 2 || question.length > 6000) {
        res.status(400).json({ error: 'Please provide a valid math question (2 to 6000 characters).' });
        return;
      }
      const safeMode: ExplanationMode = VALID_MODES.includes(mode) ? mode : 'step-by-step';
      const safeLang: SolverLanguage = VALID_LANGS.includes(language) ? language : 'English';
      const safeDiff: DifficultyLevel = VALID_DIFFS.includes(difficulty) ? difficulty : 'Intermediate';

      const solution = await solveMathWithAI({
        question: question.trim(),
        subjectHint: typeof subjectHint === 'string' ? subjectHint.slice(0, 80) : undefined,
        mode: safeMode,
        language: safeLang,
        difficulty: safeDiff,
        methodPreference: typeof methodPreference === 'string' ? methodPreference.slice(0, 200) : undefined,
      });

      const uid = extractBearerUserId(req);
      if (uid) incrementAiUsage(uid);
      res.json({ solution });
    } catch (err) {
      console.error('AI solve error:', err);
      const msg = err instanceof Error ? err.message : 'AI solver request failed.';
      const status = msg.includes('429') || msg.includes('RESOURCE_EXHAUSTED') ? 429 : 500;
      res.status(status).json({ error: msg });
    }
  });

  app.post('/api/ai/followup', aiLimiter, async (req, res) => {
    try {
      const { question, solutionSummary, followUp, language } = req.body ?? {};
      if (typeof question !== 'string' || typeof followUp !== 'string' || !followUp.trim()) {
        res.status(400).json({ error: 'Follow-up question is required.' });
        return;
      }
      const safeLang: SolverLanguage = VALID_LANGS.includes(language) ? language : 'English';
      const result = await askSolutionFollowUp({
        question: question.slice(0, 4000),
        solutionSummary: String(solutionSummary || '').slice(0, 6000),
        followUp: followUp.trim().slice(0, 1500),
        language: safeLang,
      });
      res.json(result);
    } catch (err) {
      console.error('AI followup error:', err);
      res.status(500).json({ error: err instanceof Error ? err.message : 'Follow-up request failed.' });
    }
  });

  app.post('/api/ai/ocr', aiLimiter, async (req, res) => {
    try {
      const { base64Data, mimeType } = req.body ?? {};
      if (typeof base64Data !== 'string' || base64Data.length < 32) {
        res.status(400).json({ error: 'Valid image payload is required.' });
        return;
      }
      const allowedMime = ['image/png', 'image/jpeg', 'image/webp', 'image/gif'];
      const safeMime = typeof mimeType === 'string' && allowedMime.includes(mimeType) ? mimeType : 'image/png';
      const extraction = await extractMathFromImage({ base64Data, mimeType: safeMime });
      res.json({ extraction });
    } catch (err) {
      console.error('OCR error:', err);
      res.status(500).json({ error: err instanceof Error ? err.message : 'Image extraction failed.' });
    }
  });

  app.post('/api/ai/document', aiLimiter, async (req, res) => {
    try {
      const { fileName, mimeType, textContent, base64Data } = req.body ?? {};
      if (typeof fileName !== 'string' || (!textContent && !base64Data)) {
        res.status(400).json({ error: 'Document filename and content are required.' });
        return;
      }
      const result = await extractDocumentQuestions({
        fileName: fileName.slice(0, 160),
        mimeType: typeof mimeType === 'string' ? mimeType : 'text/plain',
        textContent: typeof textContent === 'string' ? textContent : undefined,
        base64Data: typeof base64Data === 'string' ? base64Data : undefined,
      });
      res.json(result);
    } catch (err) {
      console.error('Document extraction error:', err);
      res.status(500).json({ error: err instanceof Error ? err.message : 'Document processing failed.' });
    }
  });

  app.post('/api/ai/tutor', aiLimiter, async (req, res) => {
    try {
      const { topic, message, history, language } = req.body ?? {};
      if (typeof message !== 'string' || !message.trim()) {
        res.status(400).json({ error: 'Tutor message is required.' });
        return;
      }
      const safeLang: SolverLanguage = VALID_LANGS.includes(language) ? language : 'English';
      const safeHistory = Array.isArray(history)
        ? history
            .filter((h) => h && (h.role === 'user' || h.role === 'assistant') && typeof h.content === 'string')
            .map((h) => ({ role: h.role as 'user' | 'assistant', content: h.content.slice(0, 2000) }))
        : [];
      const result = await runTutorChat({
        topic: typeof topic === 'string' ? topic.slice(0, 120) : 'Mathematics',
        message: message.trim().slice(0, 1500),
        history: safeHistory,
        language: safeLang,
      });
      res.json(result);
    } catch (err) {
      console.error('AI tutor error:', err);
      res.status(500).json({ error: err instanceof Error ? err.message : 'Tutor response failed.' });
    }
  });

  // --- Authenticated Workspace Routes ---
  app.get('/api/workspace', requireAuth, (req: AuthRequest, res) => {
    res.json(getUserWorkspace(req.userId!));
  });

  app.post('/api/history', requireAuth, (req: AuthRequest, res) => {
    const { tool, subject, expression, result, latex } = req.body ?? {};
    if (typeof expression !== 'string' || typeof result !== 'string') {
      res.status(400).json({ error: 'Expression and result are required.' });
      return;
    }
    const item = addHistoryEntry(req.userId!, {
      tool: String(tool || 'Calculator').slice(0, 60),
      subject: String(subject || 'General').slice(0, 60),
      expression: expression.slice(0, 500),
      result: result.slice(0, 500),
      latex: typeof latex === 'string' ? latex.slice(0, 1000) : undefined,
    });
    res.status(201).json({ item });
  });

  app.delete('/api/history/:id', requireAuth, (req: AuthRequest, res) => {
    const ok = deleteHistoryEntry(req.userId!, String(req.params.id));
    if (!ok) {
      res.status(404).json({ error: 'History item not found.' });
      return;
    }
    res.json({ ok: true });
  });

  app.post('/api/solutions', requireAuth, (req: AuthRequest, res) => {
    const { folderId, title, subject, question, solution, notes, bookmarked } = req.body ?? {};
    if (typeof question !== 'string' || !solution || typeof solution !== 'object') {
      res.status(400).json({ error: 'Question and solution object are required.' });
      return;
    }
    const saved = createSavedSolution(req.userId!, {
      folderId: typeof folderId === 'string' ? folderId : null,
      title: String(title || question.slice(0, 70)).slice(0, 140),
      subject: String(subject || solution.subject || 'Mathematics').slice(0, 80),
      question: question.slice(0, 4000),
      solution,
      notes: typeof notes === 'string' ? notes.slice(0, 4000) : '',
      bookmarked: Boolean(bookmarked),
    });
    res.status(201).json({ saved });
  });

  app.patch('/api/solutions/:id', requireAuth, (req: AuthRequest, res) => {
    const updated = updateSavedSolution(req.userId!, String(req.params.id), req.body ?? {});
    if (!updated) {
      res.status(404).json({ error: 'Solution not found.' });
      return;
    }
    res.json({ saved: updated });
  });

  app.delete('/api/solutions/:id', requireAuth, (req: AuthRequest, res) => {
    const ok = deleteSavedSolution(req.userId!, String(req.params.id));
    if (!ok) {
      res.status(404).json({ error: 'Solution not found.' });
      return;
    }
    res.json({ ok: true });
  });

  // Public read-only shared solution route
  app.get('/api/shared/:token', (req, res) => {
    const token = String(req.params.token || '');
    if (!/^[a-f0-9]{16,64}$/.test(token)) {
      res.status(400).json({ error: 'Invalid share token.' });
      return;
    }
    const shared = getSharedSolutionByToken(token);
    if (!shared) {
      res.status(404).json({ error: 'Shared solution not found or is private.' });
      return;
    }
    res.json({ shared });
  });

  app.post('/api/folders', requireAuth, (req: AuthRequest, res) => {
    const { name, color } = req.body ?? {};
    const folder = createFolder(req.userId!, String(name || 'New Folder'), typeof color === 'string' ? color : '#6366f1');
    res.status(201).json({ folder });
  });

  app.delete('/api/folders/:id', requireAuth, (req: AuthRequest, res) => {
    const ok = deleteFolder(req.userId!, String(req.params.id));
    if (!ok) {
      res.status(404).json({ error: 'Folder not found.' });
      return;
    }
    res.json({ ok: true });
  });

  app.post('/api/bookmarks/formulas', requireAuth, (req: AuthRequest, res) => {
    const { formulaId } = req.body ?? {};
    if (typeof formulaId !== 'string' || !formulaId.trim()) {
      res.status(400).json({ error: 'formulaId is required.' });
      return;
    }
    const bookmarks = toggleFormulaBookmark(req.userId!, formulaId.trim());
    res.json({ bookmarks });
  });

  app.post('/api/practice/attempts', requireAuth, (req: AuthRequest, res) => {
    const { topic, difficulty, score, total, accuracy, durationSec } = req.body ?? {};
    const attempt = savePracticeAttempt(req.userId!, {
      topic: String(topic || 'General'),
      difficulty: VALID_DIFFS.includes(difficulty) ? difficulty : 'Intermediate',
      score: Number(score) || 0,
      total: Number(total) || 1,
      accuracy: Number(accuracy) || 0,
      durationSec: Number(durationSec) || 0,
    });
    res.status(201).json({ attempt });
  });

  app.post('/api/exams/records', requireAuth, (req: AuthRequest, res) => {
    const { subject, title, score, maxMarks, durationSec } = req.body ?? {};
    const record = saveExamRecord(req.userId!, {
      subject: String(subject || 'Engineering Mathematics'),
      title: String(title || 'Mock Exam'),
      score: Number(score) || 0,
      maxMarks: Number(maxMarks) || 100,
      durationSec: Number(durationSec) || 0,
    });
    res.status(201).json({ record });
  });

  // --- Vite Dev / Production Static Serving ---
  const isProd = process.env.NODE_ENV === 'production';
  if (!isProd) {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      const indexFile = path.join(distDir, 'index.html');
      if (fs.existsSync(indexFile)) {
        res.sendFile(indexFile);
      } else {
        res.status(404).send('Production build not found.');
      }
    });
  }

  const PORT = 3000;
  app.listen(PORT, '0.0.0.0', () => {
    console.log(`CALCIFY AI server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Fatal server startup error:', err);
  process.exit(1);
});
