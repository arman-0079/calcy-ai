export type PageId =
  | 'landing'
  | 'dashboard'
  | 'calculator'
  | 'ai-solver'
  | 'solution-viewer'
  | 'graphing'
  | 'matrix'
  | 'equations'
  | 'statistics'
  | 'formulas'
  | 'learning'
  | 'practice'
  | 'exam-prep'
  | 'camera-solver'
  | 'document-solver'
  | 'history'
  | 'saved'
  | 'profile'
  | 'settings'
  | 'pricing'
  | 'help';

export type ExplanationMode = 'quick' | 'step-by-step' | 'learn' | 'exam';
export type SolverLanguage = 'English' | 'Hindi' | 'Hinglish';
export type DifficultyLevel = 'Beginner' | 'Intermediate' | 'Advanced';
export type AngleMode = 'DEG' | 'RAD';

export interface SolutionStep {
  stepNumber: number;
  title: string;
  explanation: string;
  expressionLatex: string;
}

export interface AISolutionData {
  originalQuestion: string;
  subject: string;
  problemType: string;
  given: string[];
  required: string;
  method: string;
  formulaLatex: string;
  steps: SolutionStep[];
  finalAnswerLatex: string;
  finalAnswerPlain: string;
  explanation: string;
  verification: string;
  deterministicCheck?: string;
  alternativeMethod?: {
    name: string;
    summary: string;
    steps: string[];
  };
  isAmbiguous?: boolean;
  clarificationPrompt?: string;
  mode: ExplanationMode;
  language: SolverLanguage;
  difficulty: DifficultyLevel;
}

export interface HistoryRecord {
  id: string;
  tool: string;
  subject: string;
  expression: string;
  result: string;
  latex?: string;
  createdAt: string;
}

export interface SavedSolution {
  id: string;
  folderId: string | null;
  title: string;
  subject: string;
  question: string;
  solution: AISolutionData;
  notes: string;
  bookmarked: boolean;
  shareToken?: string | null;
  sharePermission?: 'private' | 'view';
  createdAt: string;
  updatedAt: string;
}

export interface WorkspaceFolder {
  id: string;
  name: string;
  color: string;
  createdAt: string;
}

export interface PracticeAttempt {
  id: string;
  topic: string;
  difficulty: DifficultyLevel;
  score: number;
  total: number;
  accuracy: number;
  durationSec: number;
  createdAt: string;
}

export interface ExamRecord {
  id: string;
  subject: string;
  title: string;
  score: number;
  maxMarks: number;
  durationSec: number;
  createdAt: string;
}

export interface UserPreferences {
  theme: 'dark' | 'light';
  angleMode: AngleMode;
  language: SolverLanguage;
  difficulty: DifficultyLevel;
  precision: number;
}

export interface AuthUser {
  id: string;
  email: string;
  name: string;
  plan: 'free' | 'pro' | 'premium';
  preferences: UserPreferences;
  aiRequestsToday: number;
  createdAt: string;
}

export interface OcrExtractionResult {
  extractedText: string;
  extractedLatex: string;
  confidence: 'high' | 'medium' | 'low';
  uncertainSegments: string[];
  detectedElements: string[];
  notes: string;
}

export interface ExtractedDocumentQuestion {
  id: string;
  number: string;
  page: number;
  questionText: string;
  questionLatex: string;
  subject: string;
  marksHint?: string;
}
