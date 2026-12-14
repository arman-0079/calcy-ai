import type { DifficultyLevel } from '../types.ts';

export interface LearningTopic {
  id: string;
  subject: string;
  title: string;
  level: DifficultyLevel;
  estimatedMinutes: number;
  summary: string;
  keyFormulaLatex: string;
  concepts: string[];
  workedExample: {
    problem: string;
    solutionSteps: string[];
    answerLatex: string;
  };
}

export const LEARNING_TOPICS: LearningTopic[] = [
  {
    id: 'eng-eigenvalues',
    subject: 'Engineering Mathematics',
    title: 'Eigenvalues, Eigenvectors & Diagonalization',
    level: 'Intermediate',
    estimatedMinutes: 18,
    summary: 'Understand characteristic polynomials, modal matrices, and Cayley-Hamilton applications in vibration and control systems.',
    keyFormulaLatex: '\\det(A - \\lambda I) = 0, \\quad A = PDP^{-1}',
    concepts: [
      'An eigenvector keeps its direction under linear transformation A, scaled only by λ.',
      'The sum of eigenvalues equals the trace tr(A); their product equals det(A).',
      'Real symmetric matrices always have real eigenvalues and mutually orthogonal eigenvectors.',
    ],
    workedExample: {
      problem: 'Find the eigenvalues of A = [[4, 1], [2, 3]].',
      solutionSteps: [
        'Form characteristic equation: det(A − λI) = (4 − λ)(3 − λ) − (1)(2) = 0.',
        'Expand: λ² − 7λ + 12 − 2 = λ² − 7λ + 10 = 0.',
        'Factor: (λ − 5)(λ − 2) = 0 → λ₁ = 5, λ₂ = 2.',
        'Verify: tr(A) = 4 + 3 = 7 = 5 + 2; det(A) = 12 − 2 = 10 = 5 × 2.',
      ],
      answerLatex: '\\lambda_1 = 5,\\; \\lambda_2 = 2',
    },
  },
  {
    id: 'eng-laplace-ode',
    subject: 'Engineering Mathematics',
    title: 'Solving ODEs with Laplace Transforms',
    level: 'Advanced',
    estimatedMinutes: 22,
    summary: 'Convert initial value problems directly into algebraic s-domain equations using derivative and shifting properties.',
    keyFormulaLatex: '\\mathcal{L}\\{y\'\'\\} = s^2 Y(s) - s y(0) - y\'(0)',
    concepts: [
      'Laplace transforms embed initial conditions y(0) and y′(0) automatically.',
      'Use partial fraction decomposition to invert rational functions F(s) back to f(t).',
      'The Convolution Theorem handles products F(s)G(s) without messy undetermined coefficients.',
    ],
    workedExample: {
      problem: 'Solve y′ + 3y = e^{-2t} with y(0) = 1.',
      solutionSteps: [
        'Take Laplace transform: [sY(s) − y(0)] + 3Y(s) = 1/(s + 2).',
        'Substitute y(0) = 1: (s + 3)Y(s) = 1 + 1/(s + 2) = (s + 3)/(s + 2).',
        'Divide by (s + 3): Y(s) = 1/(s + 2).',
        'Take inverse Laplace transform: y(t) = e^{-2t}.',
      ],
      answerLatex: 'y(t) = e^{-2t}',
    },
  },
  {
    id: 'stat-hypothesis',
    subject: 'Probability & Statistics',
    title: 'Hypothesis Testing & p-Value Reasoning',
    level: 'Intermediate',
    estimatedMinutes: 16,
    summary: 'Master null vs alternative hypotheses, Type I/II errors, Z vs t selection criteria, and formal engineering conclusions.',
    keyFormulaLatex: 't = \\frac{\\bar{x} - \\mu_0}{s / \\sqrt{n}}, \\quad \\text{Reject } H_0 \\text{ if } p < \\alpha',
    concepts: [
      'Use Z-test only when population σ is known (or large-sample proportion tests); otherwise use t-test.',
      'The p-value is the probability of observing a test statistic at least as extreme as the sample assuming H₀ is true.',
      'Failing to reject H₀ does not prove H₀ is true — it means sample evidence was insufficient at level α.',
    ],
    workedExample: {
      problem: 'A sample of n = 25 bolts has mean length 10.2 mm and s = 0.5 mm. Test H₀: μ = 10.0 mm at α = 0.05.',
      solutionSteps: [
        'Unknown σ and n = 25 → One-sample two-tailed t-test with df = 24.',
        'Compute t = (10.2 − 10.0) / (0.5 / √25) = 0.2 / 0.1 = 2.00.',
        'Critical value t_{0.025, 24} = 2.064 (two-tailed p ≈ 0.0569).',
        'Since |t| = 2.00 < 2.064 (p = 0.0569 ≥ 0.05), fail to reject H₀.',
      ],
      answerLatex: 't = 2.00,\\; p \\approx 0.0569 \\implies \\text{Fail to reject } H_0',
    },
  },
  {
    id: 'calc-optimization',
    subject: 'Calculus',
    title: 'Derivatives, Critical Points & Optimization',
    level: 'Beginner',
    estimatedMinutes: 14,
    summary: 'Locate stationary points, apply first and second derivative tests, and solve constrained optimization problems.',
    keyFormulaLatex: 'f\'(c) = 0, \\quad f\'\'(c) > 0 \\Rightarrow \\text{Local Min}',
    concepts: [
      'Critical points occur where f′(x) = 0 or f′(x) is undefined inside the domain.',
      'Second derivative test classifies stationary points quickly; when f′′(c) = 0, fall back to the first derivative sign test.',
      'Always inspect interval endpoints on closed domains [a, b] for global extrema.',
    ],
    workedExample: {
      problem: 'Find local extrema of f(x) = x³ − 3x + 2.',
      solutionSteps: [
        'Differentiate: f′(x) = 3x² − 3 = 3(x − 1)(x + 1).',
        'Set f′(x) = 0 → critical points at x = −1 and x = 1.',
        'Second derivative: f′′(x) = 6x.',
        'f′′(−1) = −6 < 0 (local max at (−1, 4)); f′′(1) = 6 > 0 (local min at (1, 0)).',
      ],
      answerLatex: '\\text{Max } (-1, 4),\\; \\text{Min } (1, 0)',
    },
  },
  {
    id: 'disc-recurrence',
    subject: 'Discrete Mathematics',
    title: 'Recurrence Relations & Graph Theory',
    level: 'Intermediate',
    estimatedMinutes: 15,
    summary: 'Solve homogeneous linear recurrences via characteristic roots and analyze divide-and-conquer algorithm complexity.',
    keyFormulaLatex: 'a_n = c_1 r_1^n + c_2 r_2^n',
    concepts: [
      'A k-th order linear homogeneous recurrence maps directly to a degree-k characteristic polynomial.',
      'Repeated roots of multiplicity m introduce polynomial factors (c₀ + c₁n + … + c_{m−1}n^{m−1})r^n.',
      'For divide-and-conquer T(n) = aT(n/b) + f(n), compare f(n) to n^{log_b a}.',
    ],
    workedExample: {
      problem: 'Solve a_n = 5a_{n−1} − 6a_{n−2} with a₀ = 2, a₁ = 5.',
      solutionSteps: [
        'Characteristic equation: r² − 5r + 6 = (r − 2)(r − 3) = 0 → r = 2, 3.',
        'General solution: a_n = c₁·2^n + c₂·3^n.',
        'Apply initial conditions: c₁ + c₂ = 2 and 2c₁ + 3c₂ = 5 → c₁ = 1, c₂ = 1.',
      ],
      answerLatex: 'a_n = 2^n + 3^n',
    },
  },
];

export interface PracticeQuestion {
  id: string;
  topic: string;
  subject: string;
  difficulty: DifficultyLevel;
  type: 'mcq' | 'numerical';
  question: string;
  latex?: string;
  options?: string[];
  correctAnswer: string;
  numericTolerance?: number;
  explanation: string;
  marks: number;
}

export const PRACTICE_BANK: PracticeQuestion[] = [
  {
    id: 'q-mat-1',
    topic: 'Matrices & Eigenvalues',
    subject: 'Engineering Mathematics',
    difficulty: 'Beginner',
    type: 'numerical',
    question: 'Compute the determinant of the 2×2 matrix A:',
    latex: 'A = \\begin{bmatrix} 5 & 3 \\\\ 2 & 4 \\end{bmatrix}',
    correctAnswer: '14',
    numericTolerance: 0.01,
    explanation: 'det(A) = (5)(4) − (3)(2) = 20 − 6 = 14.',
    marks: 2,
  },
  {
    id: 'q-mat-2',
    topic: 'Matrices & Eigenvalues',
    subject: 'Engineering Mathematics',
    difficulty: 'Intermediate',
    type: 'mcq',
    question: 'If a 3×3 matrix has eigenvalues 2, −1, and 5, what are its trace and determinant?',
    options: ['Trace = 6, Det = −10', 'Trace = −10, Det = 6', 'Trace = 8, Det = 10', 'Trace = 6, Det = 10'],
    correctAnswer: 'Trace = 6, Det = −10',
    explanation: 'Trace = sum of eigenvalues = 2 + (−1) + 5 = 6. Determinant = product = (2)(−1)(5) = −10.',
    marks: 2,
  },
  {
    id: 'q-calc-1',
    topic: 'Differentiation',
    subject: 'Calculus',
    difficulty: 'Beginner',
    type: 'mcq',
    question: 'Find the derivative of f(x) = x³ · e^{2x}:',
    latex: '\\frac{d}{dx}\\left(x^3 e^{2x}\\right)',
    options: ['e^{2x}(3x² + 2x³)', 'e^{2x}(3x² + x³)', '6x² e^{2x}', 'e^{2x}(2x² + 3x³)'],
    correctAnswer: 'e^{2x}(3x² + 2x³)',
    explanation: 'By the product rule: (x³)′e^{2x} + x³(e^{2x})′ = 3x²e^{2x} + 2x³e^{2x} = e^{2x}(3x² + 2x³).',
    marks: 2,
  },
  {
    id: 'q-calc-2',
    topic: 'Integration',
    subject: 'Calculus',
    difficulty: 'Intermediate',
    type: 'numerical',
    question: 'Evaluate the definite integral:',
    latex: '\\int_{0}^{2} (3x^2 + 2x)\\,dx',
    correctAnswer: '12',
    numericTolerance: 0.01,
    explanation: 'Antiderivative is x³ + x². Evaluated from 0 to 2: (8 + 4) − 0 = 12.',
    marks: 4,
  },
  {
    id: 'q-lap-1',
    topic: 'Laplace Transforms',
    subject: 'Engineering Mathematics',
    difficulty: 'Intermediate',
    type: 'mcq',
    question: 'What is the Laplace transform of f(t) = e^{3t} cos(2t)?',
    latex: '\\mathcal{L}\\{e^{3t}\\cos(2t)\\}',
    options: ['(s − 3) / ((s − 3)² + 4)', '2 / ((s − 3)² + 4)', '(s + 3) / ((s + 3)² + 4)', 's / (s² + 4)'],
    correctAnswer: '(s − 3) / ((s − 3)² + 4)',
    explanation: 'Since L{cos(2t)} = s/(s² + 4), the First Shifting Theorem replaces s with (s − 3).',
    marks: 4,
  },
  {
    id: 'q-stat-1',
    topic: 'Probability Distributions',
    subject: 'Probability & Statistics',
    difficulty: 'Beginner',
    type: 'numerical',
    question: 'If X ~ Binomial(n = 20, p = 0.3), what is the variance Var(X)?',
    correctAnswer: '4.2',
    numericTolerance: 0.05,
    explanation: 'For a Binomial distribution, Var(X) = n·p·(1 − p) = 20 × 0.3 × 0.7 = 4.2.',
    marks: 2,
  },
  {
    id: 'q-stat-2',
    topic: 'Probability Distributions',
    subject: 'Probability & Statistics',
    difficulty: 'Intermediate',
    type: 'mcq',
    question: 'For a Poisson random variable with E[X] = 4, what is E[X²]?',
    options: ['20', '16', '12', '8'],
    correctAnswer: '20',
    explanation: 'In Poisson(λ), μ = λ = 4 and Var(X) = λ = 4. Since Var(X) = E[X²] − μ², E[X²] = 4 + 16 = 20.',
    marks: 2,
  },
  {
    id: 'q-stat-3',
    topic: 'Correlation & Regression',
    subject: 'Probability & Statistics',
    difficulty: 'Advanced',
    type: 'numerical',
    question: 'If regression coefficients are b_{yx} = 0.8 and b_{xy} = 0.45, find the correlation coefficient r:',
    correctAnswer: '0.6',
    numericTolerance: 0.01,
    explanation: 'r = +√(b_{yx} · b_{xy}) = √(0.8 × 0.45) = √0.36 = 0.6 (positive sign matches both slopes).',
    marks: 4,
  },
  {
    id: 'q-alg-1',
    topic: 'Quadratic Equations',
    subject: 'Algebra',
    difficulty: 'Beginner',
    type: 'numerical',
    question: 'Find the sum of the roots of 3x² − 15x + 7 = 0:',
    correctAnswer: '5',
    numericTolerance: 0.01,
    explanation: 'By Vieta’s formula, r₁ + r₂ = −b/a = −(−15)/3 = 5.',
    marks: 2,
  },
  {
    id: 'q-disc-1',
    topic: 'Graph Theory',
    subject: 'Discrete Mathematics',
    difficulty: 'Intermediate',
    type: 'numerical',
    question: 'A simple connected planar graph has 8 vertices and 12 edges. How many faces does it have?',
    correctAnswer: '6',
    numericTolerance: 0.01,
    explanation: 'By Euler’s formula V − E + F = 2 → 8 − 12 + F = 2 → F = 6.',
    marks: 2,
  },
  {
    id: 'q-calc-3',
    topic: 'Limits',
    subject: 'Calculus',
    difficulty: 'Advanced',
    type: 'numerical',
    question: 'Evaluate the limit:',
    latex: '\\lim_{x \\to 0} \\frac{\\sin(5x)}{2x}',
    correctAnswer: '2.5',
    numericTolerance: 0.01,
    explanation: 'Rewrite as (5/2) · sin(5x)/(5x) → 5/2 = 2.5 (or apply L’Hôpital’s rule: 5cos(5x)/2 → 2.5).',
    marks: 2,
  },
  {
    id: 'q-stat-4',
    topic: 'Hypothesis Testing',
    subject: 'Probability & Statistics',
    difficulty: 'Advanced',
    type: 'mcq',
    question: 'Which statement accurately describes a p-value of 0.02 when α = 0.05?',
    options: [
      'Reject H₀: observing this data under H₀ is unlikely (p < α).',
      'There is a 2% probability that H₀ is true.',
      'Fail to reject H₀ because 0.02 is less than 0.05.',
      'Type I error rate is reduced to 0.02.',
    ],
    correctAnswer: 'Reject H₀: observing this data under H₀ is unlikely (p < α).',
    explanation: 'A p-value measures the probability of data as extreme as observed assuming H₀ holds; since 0.02 < 0.05, reject H₀.',
    marks: 2,
  },
];

export interface ExamSyllabus {
  id: string;
  name: string;
  program: string;
  topics: { name: string; historicalSharePct: number; typicalMarks: string }[];
  note: string;
}

export const EXAM_SYLLABI: ExamSyllabus[] = [
  {
    id: 'btech-em1',
    name: 'BTech Engineering Mathematics I & II',
    program: 'Engineering Core',
    topics: [
      { name: 'Matrices, Rank & Eigenvalues (Cayley-Hamilton)', historicalSharePct: 24, typicalMarks: '2M + 8M' },
      { name: 'Multivariable Calculus & Partial Derivatives', historicalSharePct: 22, typicalMarks: '2M + 8M' },
      { name: 'Multiple Integrals & Vector Calculus', historicalSharePct: 20, typicalMarks: '8M' },
      { name: 'Ordinary Differential Equations', historicalSharePct: 18, typicalMarks: '4M + 8M' },
      { name: 'Laplace & Fourier Transforms', historicalSharePct: 16, typicalMarks: '8M' },
    ],
    note: 'Historical topic weights are compiled from typical university syllabus distributions for study prioritization and are not guarantees of future exam questions.',
  },
  {
    id: 'btech-ps',
    name: 'Probability, Statistics & Numerical Methods',
    program: 'BTech / Data Science',
    topics: [
      { name: 'Random Variables, Moments & MGF', historicalSharePct: 22, typicalMarks: '4M + 8M' },
      { name: 'Binomial, Poisson, Normal & Exponential Distributions', historicalSharePct: 24, typicalMarks: '2M + 8M' },
      { name: 'Correlation, Regression & Least-Squares Curve Fitting', historicalSharePct: 20, typicalMarks: '8M' },
      { name: 'Hypothesis Testing (Z, t, Chi-Square, ANOVA)', historicalSharePct: 20, typicalMarks: '8M' },
      { name: 'Newton-Raphson & Runge-Kutta Numerical Methods', historicalSharePct: 14, typicalMarks: '4M' },
    ],
    note: 'Historical frequency reflects standard curriculum coverage rather than exam predictions.',
  },
  {
    id: 'discrete-cs',
    name: 'Discrete Mathematics & Logic',
    program: 'Computer Science / GATE',
    topics: [
      { name: 'Propositional Logic & Boolean Algebra', historicalSharePct: 20, typicalMarks: '2M + 4M' },
      { name: 'Sets, Relations, Posets & Lattices', historicalSharePct: 22, typicalMarks: '4M + 8M' },
      { name: 'Combinatorics, Pigeonhole & Recurrence Relations', historicalSharePct: 26, typicalMarks: '4M + 8M' },
      { name: 'Graph Theory, Trees & Planar Graphs', historicalSharePct: 22, typicalMarks: '2M + 8M' },
      { name: 'Algebraic Structures & Groups', historicalSharePct: 10, typicalMarks: '4M' },
    ],
    note: 'Use historical weights to guide balanced revision across all syllabus units.',
  },
];
