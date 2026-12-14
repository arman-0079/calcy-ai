# CALCIFY AI

**CALCIFY AI** is a full-stack, offline-capable Progressive Web Application (PWA) for scientific computation, symbolic calculus, matrix algebra, probability & statistics, interactive 2D graphing, AI-verified step-by-step problem solving, camera OCR, document paper solving, and exam preparation.

## Core Capabilities

- **Deterministic Math Engines (Zero `eval()`)**:
  - **Scientific Calculator**: Sandboxed `mathjs` parser with DEG/RAD modes, complex numbers, exact fractions, factorials, hyperbolic & inverse trig, memory registers, and keyboard support.
  - **Interactive Graphing Calculator**: Multi-equation Cartesian (`y = f(x)`), Polar (`r = f(θ)`), and Parametric (`x(t), y(t)`) plotting with zoom/pan, roots, extrema, intersections, derivative overlay, and value tables.
  - **Matrix Algebra Lab**: Addition, subtraction, multiplication, scalar scaling, transpose, trace, determinant with steps, Gauss-Jordan inverse, RREF/rank, `Ax = b` linear systems, and eigenvalues/eigenvectors.
  - **Equations & Calculus Tools**: Quadratic & polynomial root finder (Durand-Kerner), symbolic derivatives, adaptive Simpson definite integrals, two-sided numerical limits, Laplace transform matcher, GCD/LCM, `nPr`/`nCr`, and unit converter.
  - **Statistics & Probability Lab**: Ungrouped & grouped descriptive statistics (moments, skewness, kurtosis, CV, Chebyshev), Karl Pearson & Spearman correlation, linear & quadratic regression, Binomial/Poisson/Normal/Exponential/Gamma distributions, hypothesis testing (Z, 1-sample t, 2-sample Welch t, Chi-Square, One-Way ANOVA), and CSV import.
- **AI Math Solver & Multimodal Workflows** (Server-side Gemini API):
  - Structured step-by-step KaTeX derivations with deterministic pre-computation verification, alternative methods, follow-up Q&A, and English / Hindi / Hinglish modes.
  - **Camera / Image Solver**: Webcam capture or image upload with mandatory OCR text & KaTeX review before solving.
  - **Document / PDF Solver**: Extracts numbered questions from PDFs, images, or text sheets with batch solving and printable answer sheets.
- **Learning, Practice, Exam Prep & Workspace**:
  - Curated KaTeX Formula Library, Guided Learning Center + AI Tutor, Practice Quiz Engine, Timed Exam Preparation, Calculation History, Saved Solutions with Folders & Read-Only Share Links, Guest Mode + Account Auth.

## Scripts

```bash
npm run dev     # Start full-stack Express + Vite server on port 3000
npm run build   # Build production frontend & PWA service worker
npm run lint    # TypeScript typecheck (tsc --noEmit)
npm test        # Run Vitest unit tests for deterministic math engines
npm start       # Run production server
```

## Environment Variables

Configure `.env` based on `.env.example`:
- `GEMINI_API_KEY`: Server-side Google Gemini API key (never exposed to the client).
- `APP_URL`: Public URL of the application.
