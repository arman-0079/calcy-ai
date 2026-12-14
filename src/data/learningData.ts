import type { PracticeQuestion } from '../types/math';

export interface LearningLesson {
  id: string;
  subject: string;
  title: string;
  level: 'Beginner' | 'Intermediate' | 'Advanced';
  duration: string;
  summary: string;
  keyFormulaLatex: string;
  concepts: string[];
  workedExample: {
    problem: string;
    solutionSteps: string[];
    answer: string;
  };
}

export const LEARNING_LESSONS: LearningLesson[] = [
  {
    id: 'eng-eigenvalues',
    subject: 'Engineering Mathematics',
    title: 'Eigenvalues, Eigenvectors & Diagonalization',
    level: 'Intermediate',
    duration: '18 min',
    summary: 'Understand how linear transformations stretch invariant directions and how characteristic polynomials reveal system stability.',
    keyFormulaLatex: '\\det(A - \\lambda I) = 0 \\implies A\\mathbf{v} = \\lambda\\mathbf{v}',
    concepts: [
      'Trace equals the sum of eigenvalues; determinant equals the product of eigenvalues.',
      'Symmetric real matrices always yield real eigenvalues and orthogonal eigenvectors.',
      'Diagonalization A = PDP⁻¹ simplifies matrix powers A^k = PD^kP⁻¹ in control systems and Markov chains.',
    ],
    workedExample: {
      problem: 'Find the eigenvalues of A = [[5, 2], [2, 2]].',
      solutionSteps: [
        'Trace tr(A) = 5 + 2 = 7 and determinant det(A) = (5)(2) − (2)(2) = 6.',
        'Characteristic equation: λ² − 7λ + 6 = 0.',
        'Factor: (λ − 6)(λ − 1) = 0.',
      ],
      answer: 'λ₁ = 6, λ₂ = 1',
    },
  },
  {
    id: 'eng-laplace',
    subject: 'Engineering Mathematics',
    title: 'Laplace Transforms for Initial Value ODEs',
    level: 'Advanced',
    duration: '22 min',
    summary: 'Convert linear constant-coefficient differential equations into algebraic equations in the complex s-domain.',
    keyFormulaLatex: "\\mathcal{L}\\{y''\\} + a\\mathcal{L}\\{y'\\} + b\\mathcal{L}\\{y\\} = F(s)",
    concepts: [
      'First shifting theorem: L{e^{at} f(t)} = F(s − a).',
      'Partial fraction decomposition maps rational F(s) back to elementary time-domain functions.',
      'Initial conditions y(0) and y\'(0) are automatically incorporated without finding undetermined constants separately.',
    ],
    workedExample: {
      problem: "Solve y' + 3y = 6 with y(0) = 1 using Laplace transforms.",
      solutionSteps: [
        'Take Laplace transform: [sY(s) − 1] + 3Y(s) = 6/s.',
        'Solve for Y(s): (s + 3)Y(s) = 1 + 6/s = (s + 6)/s ⇒ Y(s) = (s + 6)/(s(s + 3)).',
        'Partial fractions: Y(s) = 2/s − 1/(s + 3).',
        'Inverse Laplace transform: y(t) = 2 − e^{-3t}.',
      ],
      answer: 'y(t) = 2 − e^{-3t}',
    },
  },
  {
    id: 'prob-hypothesis',
    subject: 'Probability & Statistics',
    title: 'Hypothesis Testing: Z-Test, t-Test & p-Values',
    level: 'Intermediate',
    duration: '20 min',
    summary: 'Master statistical decision making: null vs alternative hypotheses, Type I/II errors, test statistics, and p-value interpretation.',
    keyFormulaLatex: 't = \\frac{\\bar{x} - \\mu_0}{s / \\sqrt{n}}, \\quad \\text{df} = n - 1',
    concepts: [
      'Use Z-test when σ is known (or large samples with known variance); use Student t-test when σ is unknown.',
      'The p-value is the probability of observing a test statistic at least as extreme as the sample result assuming H₀ is true.',
      'Reject H₀ when p < α; failing to reject H₀ does not prove H₀ is true—it means evidence is insufficient.',
    ],
    workedExample: {
      problem: 'A sample of n = 25 batteries has mean 48.2 h and σ = 4 h. Test H₀: μ = 50 at α = 0.05 (two-tailed).',
      solutionSteps: [
        'SE = σ / √n = 4 / 5 = 0.8.',
        'Z = (48.2 − 50) / 0.8 = −2.25.',
        'Two-tailed p-value = 2 × P(Z < −2.25) = 2 × 0.0122 = 0.0244.',
        'Since 0.0244 < 0.05, reject H₀.',
      ],
      answer: 'Z = −2.25, p = 0.0244 → Reject H₀',
    },
  },
  {
    id: 'calc-optimization',
    subject: 'Calculus',
    title: 'Critical Points, Extrema & Curve Sketching',
    level: 'Beginner',
    duration: '15 min',
    summary: 'Apply first and second derivative tests to locate local maxima, minima, and inflection points.',
    keyFormulaLatex: "f'(c) = 0 \\;\\text{and}\\; f''(c) > 0 \\implies \\text{local minimum at } x = c",
    concepts: [
      'Critical points occur where f\'(x) = 0 or f\'(x) is undefined.',
      'Sign changes in f\'(x) classify maxima (+ to −) and minima (− to +).',
      'Points of inflection occur where concavity f\'\'(x) changes sign.',
    ],
    workedExample: {
      problem: 'Find local extrema of f(x) = x³ − 3x.',
      solutionSteps: [
        "Differentiate: f'(x) = 3x² − 3 = 3(x − 1)(x + 1) = 0 ⇒ x = −1, 1.",
        "Second derivative: f''(x) = 6x.",
        "At x = −1, f''(−1) = −6 < 0 (local max at (−1, 2)). At x = 1, f''(1) = 6 > 0 (local min at (1, −2)).",
      ],
      answer: 'Local max (−1, 2); Local min (1, −2)',
    },
  },
  {
    id: 'disc-recurrences',
    subject: 'Discrete Mathematics',
    title: 'Recurrence Relations & Generating Functions',
    level: 'Advanced',
    duration: '20 min',
    summary: 'Solve homogeneous and divide-and-conquer recurrences used in algorithm complexity analysis.',
    keyFormulaLatex: 'a_n = c_1 r_1^n + c_2 r_2^n',
    concepts: [
      'Linear homogeneous recurrences with constant coefficients reduce to characteristic polynomials.',
      'Repeated roots of multiplicity m introduce polynomial factors n, n², ..., n^{m-1}.',
      'The Master Theorem gives tight Θ-bounds for divide-and-conquer recurrences T(n) = aT(n/b) + f(n).',
    ],
    workedExample: {
      problem: 'Solve a_n − 5a_{n-1} + 6a_{n-2} = 0 with a_0 = 2, a_1 = 5.',
      solutionSteps: [
        'Characteristic equation: r² − 5r + 6 = (r − 2)(r − 3) = 0 ⇒ r = 2, 3.',
        'General form: a_n = A·2^n + B·3^n.',
        'Initial conditions: A + B = 2 and 2A + 3B = 5 ⇒ A = 1, B = 1.',
      ],
      answer: 'a_n = 2^n + 3^n',
    },
  },
];

export const PRACTICE_QUESTION_BANK: PracticeQuestion[] = [
  {
    id: 'pq-1',
    subject: 'Engineering Mathematics',
    topic: 'Linear Algebra',
    difficulty: 'Intermediate',
    question: 'What are the eigenvalues of the 2×2 matrix A = [[4, 1], [2, 3]]?',
    expressionLatex: 'A = \\begin{pmatrix} 4 & 1 \\\\ 2 & 3 \\end{pmatrix}',
    options: ['λ = 5 and λ = 2', 'λ = 4 and λ = 3', 'λ = 6 and λ = 1', 'λ = 7 and λ = 0'],
    correctIndex: 0,
    explanation: 'Characteristic polynomial: (4−λ)(3−λ) − (1)(2) = λ² − 7λ + 10 = (λ−5)(λ−2) = 0 ⇒ λ = 5, 2.',
    marks: 2,
  },
  {
    id: 'pq-2',
    subject: 'Engineering Mathematics',
    topic: 'Laplace Transforms',
    difficulty: 'Intermediate',
    question: 'Evaluate the Laplace transform L{e^{2t} sin(3t)} for Re(s) > 2.',
    expressionLatex: '\\mathcal{L}\\{e^{2t}\\sin(3t)\\}',
    options: ['3 / ((s - 2)² + 9)', '(s - 2) / ((s - 2)² + 9)', '3 / ((s + 2)² + 9)', '2 / ((s - 3)² + 4)'],
    correctIndex: 0,
    explanation: 'Using L{sin(3t)} = 3/(s² + 9) and the First Shifting Theorem (replace s with s − 2) gives 3/((s − 2)² + 9).',
    marks: 2,
  },
  {
    id: 'pq-3',
    subject: 'Probability & Statistics',
    topic: 'Discrete Distributions',
    difficulty: 'Beginner',
    question: 'For a Poisson random variable X with λ = 4, what is Var(X)?',
    expressionLatex: 'X \\sim \\text{Poisson}(\\lambda = 4)',
    options: ['2', '4', '8', '16'],
    correctIndex: 1,
    explanation: 'For a Poisson distribution, both the mean E[X] and variance Var(X) equal λ = 4.',
    marks: 1,
  },
  {
    id: 'pq-4',
    subject: 'Probability & Statistics',
    topic: 'Correlation & Regression',
    difficulty: 'Intermediate',
    question: 'If the regression lines have slopes b_{yx} = 0.8 and b_{xy} = 0.45, what is the Karl Pearson correlation coefficient r?',
    expressionLatex: 'r = \\pm\\sqrt{b_{yx} \\cdot b_{xy}}',
    options: ['0.36', '0.60', '0.625', '0.72'],
    correctIndex: 1,
    explanation: 'r = +√(0.8 × 0.45) = √0.36 = 0.60 (positive sign matches the positive regression slopes).',
    marks: 2,
  },
  {
    id: 'pq-5',
    subject: 'Calculus',
    topic: 'Definite Integrals',
    difficulty: 'Beginner',
    question: 'Evaluate the definite integral of 3x² + 2x from x = 0 to x = 2.',
    expressionLatex: '\\int_0^2 (3x^2 + 2x)\\,dx',
    options: ['8', '10', '12', '16'],
    correctIndex: 2,
    explanation: 'Antiderivative is x³ + x². Evaluating at 2 gives 8 + 4 = 12, minus 0 at x = 0.',
    marks: 1,
  },
  {
    id: 'pq-6',
    subject: 'Calculus',
    topic: 'Limits',
    difficulty: 'Intermediate',
    question: 'Evaluate the limit as x approaches 0 of (sin(5x)) / (2x).',
    expressionLatex: '\\lim_{x \\to 0} \\frac{\\sin(5x)}{2x}',
    options: ['0', '1', '5/2', '2/5'],
    correctIndex: 2,
    explanation: 'Rewrite as (5/2) · [sin(5x)/(5x)]. As x → 0, sin(5x)/(5x) → 1, so the limit is 5/2.',
    marks: 2,
  },
  {
    id: 'pq-7',
    subject: 'Algebra',
    topic: 'Quadratic Equations',
    difficulty: 'Beginner',
    question: 'For which value of k does x² − 6x + k = 0 have exactly one repeated real root?',
    expressionLatex: 'x^2 - 6x + k = 0',
    options: ['k = 6', 'k = 9', 'k = 12', 'k = 36'],
    correctIndex: 1,
    explanation: 'Repeated real root occurs when discriminant Δ = b² − 4ac = (−6)² − 4(1)(k) = 0 ⇒ 36 = 4k ⇒ k = 9.',
    marks: 1,
  },
  {
    id: 'pq-8',
    subject: 'Discrete Mathematics',
    topic: 'Recurrence Relations',
    difficulty: 'Advanced',
    question: 'Using the Master Theorem, what is the tight asymptotic complexity of T(n) = 4T(n/2) + n?',
    expressionLatex: 'T(n) = 4T(n/2) + n',
    options: ['Θ(n log n)', 'Θ(n²)', 'Θ(n² log n)', 'Θ(n)'],
    correctIndex: 1,
    explanation: 'Here a = 4, b = 2 so n^{log₂ 4} = n². Since f(n) = n = O(n^{2 − ε}), Case 1 applies: T(n) = Θ(n²).',
    marks: 3,
  },
];

export const EXAM_SYLLABI = [
  {
    id: 'btech-em1',
    name: 'BTech Engineering Mathematics I & II',
    units: [
      'Matrices, Rank, Eigenvalues & Cayley-Hamilton Theorem',
      'Partial Differentiation, Jacobians & Taylor Series',
      'Multiple Integrals & Vector Calculus (Green, Gauss, Stokes)',
      'First & Higher-Order Linear Differential Equations',
      'Laplace & Inverse Laplace Transforms',
    ],
  },
  {
    id: 'btech-ps',
    name: 'BTech Probability & Statistics',
    units: [
      'Probability Spaces, Conditional Probability & Bayes Theorem',
      'Discrete & Continuous Distributions (Binomial, Poisson, Normal, Gamma)',
      'Moments, MGF, Skewness, Kurtosis & Chebyshev Inequality',
      'Correlation, Regression & Least-Squares Curve Fitting',
      'Hypothesis Testing (Z-test, t-test, Chi-Square, Confidence Intervals)',
    ],
  },
  {
    id: 'gate-math',
    name: 'Competitive Exam (GATE / JEE Advanced Math)',
    units: [
      'Linear Algebra & Systems of Equations',
      'Single & Multivariable Calculus Optimization',
      'Complex Analysis & Differential Equations',
      'Probability, Combinatorics & Discrete Structures',
    ],
  },
];
