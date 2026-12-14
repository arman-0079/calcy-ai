export type PageId =
  | 'landing'
  | 'dashboard'
  | 'calculator'
  | 'solver'
  | 'solution-viewer'
  | 'graphing'
  | 'matrix'
  | 'equations'
  | 'statistics'
  | 'formulas'
  | 'learning'
  | 'practice'
  | 'exam-prep'
  | 'camera-ocr'
  | 'document-solver'
  | 'history'
  | 'saved'
  | 'profile'
  | 'settings'
  | 'pricing'
  | 'help';

export type ExplanationMode = 'Quick Answer' | 'Step-by-Step' | 'Learn Mode' | 'Exam Answer Mode';
export type SolutionLanguage = 'English' | 'Hindi' | 'Hinglish';
export type DifficultyLevel = 'Beginner' | 'Intermediate' | 'Advanced';
export type AngleMode = 'DEG' | 'RAD';
export type ThemeMode = 'dark' | 'light';

export interface SolutionStep {
  stepNumber: number;
  title: string;
  expressionLatex: string;
  explanation: string;
  transformation: string;
}

export interface StructuredSolution {
  detectedSubject: string;
  problemType: string;
  isAmbiguous: boolean;
  clarificationPrompt: string;
  given: string[];
  required: string;
  methodSelected: string;
  formulas: { name: string; latex: string }[];
  steps: SolutionStep[];
  finalAnswer: string;
  finalAnswerLatex: string;
  verification: string;
  alternativeMethod: string;
  conceptSummary: string;
}

export interface UserProfileData {
  uid: string;
  email: string;
  displayName: string;
  photoURL?: string;
  plan: 'free' | 'pro' | 'premium';
  angleMode: AngleMode;
  language: SolutionLanguage;
  theme: ThemeMode;
  precision: number;
}

export interface CalculationEntry {
  id: string;
  expression: string;
  result: string;
  category: string;
  tool: string;
  notes?: string;
  createdAt: string;
}

export interface SavedSolutionEntry {
  id: string;
  title: string;
  question: string;
  topic: string;
  subject: string;
  mode: ExplanationMode;
  language: SolutionLanguage;
  difficulty: DifficultyLevel;
  folderId?: string;
  notes?: string;
  isBookmarked: boolean;
  finalAnswer: string;
  solutionData: StructuredSolution;
  createdAt: string;
  updatedAt: string;
}

export interface FolderEntry {
  id: string;
  name: string;
  accent: string;
  createdAt: string;
}

export interface BookmarkEntry {
  id: string;
  formulaId: string;
  formulaName: string;
  subject: string;
  createdAt: string;
}

export interface TopicProgressEntry {
  id: string;
  topicId: string;
  subject: string;
  masteryPercent: number;
  completedLessons: number;
  quizzesTaken: number;
  averageScore: number;
  weakAreas: string[];
  updatedAt: string;
}

export interface QuizAttemptEntry {
  id: string;
  subject: string;
  topic: string;
  mode: 'Practice' | 'Timed Exam';
  score: number;
  totalQuestions: number;
  accuracy: number;
  durationSeconds: number;
  createdAt: string;
}

export interface FormulaItem {
  id: string;
  name: string;
  latex: string;
  subject: 'Engineering Mathematics' | 'Probability & Statistics' | 'Algebra' | 'Calculus' | 'Discrete Mathematics';
  topic: string;
  variables: { symbol: string; meaning: string }[];
  conditions: string;
  derivation: string;
  exampleProblem: string;
  exampleSolution: string;
  relatedIds: string[];
}

export interface PracticeQuestion {
  id: string;
  subject: string;
  topic: string;
  difficulty: DifficultyLevel;
  question: string;
  expressionLatex?: string;
  options: string[];
  correctIndex: number;
  explanation: string;
  marks?: number;
}

export interface ToastMessage {
  id: string;
  title: string;
  tone: 'info' | 'success' | 'error';
}
