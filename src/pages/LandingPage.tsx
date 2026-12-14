import React, { useMemo, useState } from 'react';
import {
  ArrowRight,
  BookOpen,
  Calculator,
  Camera,
  ChevronDown,
  FileText,
  FunctionSquare,
  GraduationCap,
  LineChart,
  Sigma,
  Sparkles,
} from 'lucide-react';
import { useWorkspace } from '../context/WorkspaceContext.tsx';
import { evaluateScientific } from '../math/scientific.ts';
import { computeDerivative } from '../math/symbolic.ts';
import { MathTex } from '../components/MathTex.tsx';
import { PWAInstallButton } from '../components/PWAInstallButton.tsx';

const HERO_SURFACE_IMG = '/src/assets/images/hero_math_surface_1797236452805.jpg';

const SUBJECTS = [
  {
    title: 'Engineering Mathematics',
    detail: 'Eigenvalues, Laplace & Fourier transforms, partial differentiation, vector calculus, ODEs, and RK4 numerical methods.',
    formula: '\\mathcal{L}\\{e^{at}\\sin(\\omega t)\\} = \\frac{\\omega}{(s-a)^2 + \\omega^2}',
    target: 'matrix' as const,
  },
  {
    title: 'Probability & Statistics',
    detail: 'Bayes theorem, distributions (Binomial, Poisson, Normal, Gamma), Karl Pearson & Spearman correlation, Z/t/Chi-Square/ANOVA.',
    formula: 't = \\frac{\\bar{x} - \\mu_0}{s / \\sqrt{n}}, \\quad r = \\frac{S_{xy}}{\\sqrt{S_{xx} S_{yy}}}',
    target: 'statistics' as const,
  },
  {
    title: 'Calculus & Analysis',
    detail: 'Symbolic differentiation, definite numerical integration, limits, Taylor series, optimization, and tangent/area visualization.',
    formula: '\\int_a^b f(x)\\,dx = F(b) - F(a)',
    target: 'graphing' as const,
  },
  {
    title: 'Algebra & Discrete Math',
    detail: 'Polynomial roots, complex arithmetic, linear systems, Boolean logic, recurrence relations, and planar graph invariants.',
    formula: 'x = \\frac{-b \\pm \\sqrt{b^2 - 4ac}}{2a}, \\quad V - E + F = 2',
    target: 'equations' as const,
  },
];

const FAQS = [
  {
    q: 'Does CALCIFY AI rely on AI for basic arithmetic?',
    a: 'No. The Scientific Calculator, Matrix Engine, Graphing Calculator, Equation Solver, and Statistics Lab run deterministic mathematical algorithms locally without JavaScript eval(). For complex word problems and derivations, our deterministic layer verifies expressions alongside the AI step-by-step explainer.',
  },
  {
    q: 'Which languages and explanation styles are supported?',
    a: 'The AI Math Solver and Tutor support English, Hindi, and Hinglish across four modes: Quick Answer, Step-by-Step, Learn Mode, and Exam Answer Mode tailored for university and BTech grading rubrics.',
  },
  {
    q: 'Can I scan handwritten or printed textbook problems?',
    a: 'Yes. The Camera & Image Solver extracts equations and displays the parsed text and LaTeX for your review before solving—it never silently solves uncertain OCR output.',
  },
  {
    q: 'Does it work offline?',
    a: 'CALCIFY AI is a Progressive Web App. Once installed or cached, the scientific calculator, interactive grapher, statistics lab, formula library, and locally saved solutions remain accessible offline.',
  },
];

export const LandingPage: React.FC = () => {
  const { setPage, sendToAISolver, user, setAuthModalOpen } = useWorkspace();
  const [demoInput, setDemoInput] = useState('x^3 - 3*x^2 + 2*x');
  const [miniCalcExpr, setMiniCalcExpr] = useState('sin(30) + sqrt(144) / 4');
  const [openFaq, setOpenFaq] = useState<number | null>(0);

  const liveDeriv = useMemo(() => computeDerivative(demoInput, 'x'), [demoInput]);
  const liveCalc = useMemo(() => evaluateScientific(miniCalcExpr, 'DEG', 10), [miniCalcExpr]);

  // Mini SVG curve points for live hero demo y = sin(x) + 0.3x
  const demoGraphPath = useMemo(() => {
    const pts: string[] = [];
    const w = 360;
    const h = 150;
    for (let i = 0; i <= 90; i++) {
      const x = -5 + (10 * i) / 90;
      const y = Math.sin(x * 1.1) * 1.4 + 0.15 * x * x - 0.8;
      const px = (i / 90) * w;
      const py = h / 2 - y * 24;
      pts.push(`${i === 0 ? 'M' : 'L'}${px.toFixed(1)},${Math.max(8, Math.min(h - 8, py)).toFixed(1)}`);
    }
    return pts.join(' ');
  }, []);

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-[#090B10] text-slate-900 dark:text-[#EDF0F7]">
      {/* Strict 3-Zone Top Bar Contract */}
      <header className="sticky top-0 z-40 border-b border-slate-200/80 dark:border-[#1B2231] bg-slate-50/90 dark:bg-[#090B10]/90 backdrop-blur-md">
        <div className="max-w-6xl mx-auto px-6 h-16 flex items-center justify-between gap-8">
          <button
            type="button"
            onClick={() => setPage('landing')}
            className="font-display text-lg font-bold tracking-tight text-slate-950 dark:text-white whitespace-nowrap shrink-0"
          >
            CALCIFY AI
          </button>

          <nav className="hidden md:flex items-center gap-7 text-sm font-medium text-slate-600 dark:text-slate-300">
            <a href="#workspace-demo" className="hover:text-slate-950 dark:hover:text-white transition-colors whitespace-nowrap shrink-0">
              Workspace
            </a>
            <a href="#subjects" className="hover:text-slate-950 dark:hover:text-white transition-colors whitespace-nowrap shrink-0">
              Subjects
            </a>
            <a href="#pricing" className="hover:text-slate-950 dark:hover:text-white transition-colors whitespace-nowrap shrink-0">
              Pricing
            </a>
            <a href="#faq" className="hover:text-slate-950 dark:hover:text-white transition-colors whitespace-nowrap shrink-0">
              FAQ
            </a>
          </nav>

          <div className="flex items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={() => setPage('dashboard')}
              className="px-4 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-xs font-semibold text-white transition-colors whitespace-nowrap shrink-0"
            >
              Start Solving
            </button>
          </div>
        </div>
      </header>

      {/* Hero Section */}
      <section className="relative overflow-hidden border-b border-slate-200 dark:border-[#1B2231]">
        <div className="absolute inset-0 pointer-events-none">
          <img
            src={HERO_SURFACE_IMG}
            alt="Mathematical saddle surface wireframe mesh"
            referrerPolicy="no-referrer"
            className="w-full h-full object-cover opacity-15 dark:opacity-35"
          />
          <div className="absolute inset-0 bg-gradient-to-b from-slate-50/75 via-slate-50/85 to-slate-50 dark:from-[#090B10]/70 dark:via-[#090B10]/85 dark:to-[#090B10]" />
        </div>

        <div className="relative max-w-6xl mx-auto px-6 pt-16 pb-20 lg:pt-24 lg:pb-24">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-stretch">
            <div className="lg:col-span-7 flex flex-col justify-center space-y-6">
              <div className="text-xs font-medium text-indigo-600 dark:text-indigo-400">
                Intelligent Mathematics · Scientific Computing · Exam Preparation
              </div>
              <h1 className="font-display text-4xl sm:text-5xl lg:text-[3.5rem] font-bold tracking-tight text-slate-950 dark:text-white leading-[1.08] max-w-2xl">
                Understand Mathematics. Solve Anything.
              </h1>
              <p className="text-base sm:text-lg text-slate-600 dark:text-slate-300 max-w-xl leading-relaxed">
                An intelligent mathematics workspace that solves problems, explains every step, visualizes equations, and prepares you for university and engineering exams.
              </p>

              <div className="flex flex-wrap items-center gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setPage('ai-solver')}
                  className="inline-flex items-center gap-2 px-5 py-3 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-sm font-semibold text-white transition-colors whitespace-nowrap shrink-0"
                >
                  Start Solving
                  <ArrowRight className="w-4 h-4" />
                </button>
                <a
                  href="#workspace-demo"
                  className="inline-flex items-center gap-2 px-5 py-3 rounded-lg border border-slate-300 dark:border-[#263044] bg-white/80 dark:bg-[#10141D] text-sm font-medium text-slate-800 dark:text-slate-200 hover:border-indigo-500/60 transition-colors whitespace-nowrap shrink-0"
                >
                  Explore Features
                </a>
                <PWAInstallButton compact />
              </div>

              <div className="pt-4 flex flex-wrap items-center gap-x-6 gap-y-2 text-xs text-slate-500 dark:text-slate-400">
                <span>Deterministic math.js Engine</span>
                <span aria-hidden="true">·</span>
                <span>Step-by-Step KaTeX Proofs</span>
                <span aria-hidden="true">·</span>
                <span>English, Hindi & Hinglish</span>
                <span aria-hidden="true">·</span>
                <span>Offline PWA Support</span>
              </div>
            </div>

            {/* Interactive Mathematical Input Demonstration */}
            <div className="lg:col-span-5 flex flex-col justify-between rounded-xl border border-slate-200 dark:border-[#1F2737] bg-white/95 dark:bg-[#10141D]/95 p-6 shadow-xl">
              <div className="space-y-4">
                <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
                  <span className="font-semibold text-slate-900 dark:text-white">Live Symbolic & AI Demonstration</span>
                  <span>Deterministic + AI</span>
                </div>

                <div>
                  <label className="block text-xs text-slate-500 dark:text-slate-400 mb-1.5">
                    Try differentiating or solving any function of x
                  </label>
                  <input
                    value={demoInput}
                    onChange={(e) => setDemoInput(e.target.value)}
                    className="w-full rounded-lg border border-slate-200 dark:border-[#242D40] bg-slate-50 dark:bg-[#0B0E15] px-3.5 py-2.5 font-mono text-sm text-slate-900 dark:text-white focus:outline-none focus:border-indigo-500"
                    placeholder="e.g., x^3 - 3*x^2 + 2*x"
                  />
                  <div className="mt-2 flex flex-wrap gap-1.5">
                    {['x^3 - 3*x^2 + 2*x', 'sin(x^2) + exp(2*x)', 'x * log(x)'].map((ex) => (
                      <button
                        key={ex}
                        type="button"
                        onClick={() => setDemoInput(ex)}
                        className="px-2 py-1 text-[11px] font-mono rounded border border-slate-200 dark:border-[#242D40] text-slate-600 dark:text-slate-300 hover:border-indigo-500/60"
                      >
                        {ex}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="rounded-lg border border-slate-200 dark:border-[#1F2737] bg-slate-50 dark:bg-[#0B0E15] p-4 space-y-3">
                  <div>
                    <div className="text-[11px] text-slate-500 dark:text-slate-400">First Derivative f&apos;(x)</div>
                    <div className="mt-1 text-slate-950 dark:text-white">
                      {liveDeriv.error ? (
                        <span className="text-xs text-rose-500">{liveDeriv.error}</span>
                      ) : (
                        <MathTex tex={`\\frac{d}{dx}\\left(${liveDeriv.originalLatex}\\right) = ${liveDeriv.derivativeLatex}`} />
                      )}
                    </div>
                  </div>
                  {!liveDeriv.error && (
                    <div className="pt-2.5 border-t border-slate-200 dark:border-[#1F2737]">
                      <div className="text-[11px] text-slate-500 dark:text-slate-400">Second Derivative f&apos;&apos;(x)</div>
                      <div className="mt-1 text-indigo-700 dark:text-indigo-300">
                        <MathTex tex={liveDeriv.secondDerivativeLatex} />
                      </div>
                    </div>
                  )}
                </div>
              </div>

              <button
                type="button"
                onClick={() => sendToAISolver(`Find the derivative, critical points, and inflection points of f(x) = ${demoInput}`)}
                className="mt-5 w-full inline-flex items-center justify-center gap-2 rounded-lg bg-slate-900 dark:bg-indigo-600 hover:bg-slate-800 dark:hover:bg-indigo-500 py-2.5 text-xs font-semibold text-white transition-colors"
              >
                Open Full Step-by-Step AI Derivation
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* Live Workspace Previews: Scientific Calculator + Graphing + AI Solution */}
      <section id="workspace-demo" className="max-w-6xl mx-auto px-6 py-20 space-y-10">
        <div className="max-w-2xl space-y-2">
          <p className="text-xs font-medium text-indigo-600 dark:text-indigo-400">Precision Computing Suite</p>
          <h2 className="font-display text-2xl sm:text-3xl font-bold text-slate-950 dark:text-white">
            Every instrument you need in one cohesive workspace
          </h2>
          <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
            Switch effortlessly between instant deterministic calculation, interactive curve inspection, statistical inference, and step-by-step proofs.
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Live Scientific Calculator Preview */}
          <div className="rounded-xl border border-slate-200 dark:border-[#1F2737] bg-white dark:bg-[#10141D] p-6 flex flex-col justify-between space-y-5">
            <div className="space-y-3">
              <div className="flex items-center gap-2 text-sm font-semibold text-slate-900 dark:text-white">
                <Calculator className="w-4 h-4 text-indigo-500" />
                <span>Live Scientific Calculator</span>
              </div>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Expression parser with complex numbers, exact fractions, DEG/RAD trig, logs, and memory registers.
              </p>
              <input
                value={miniCalcExpr}
                onChange={(e) => setMiniCalcExpr(e.target.value)}
                aria-label="Calculator preview expression"
                className="w-full rounded-lg border border-slate-200 dark:border-[#242D40] bg-slate-50 dark:bg-[#0B0E15] px-3 py-2 font-mono text-xs text-slate-900 dark:text-slate-100 focus:outline-none focus:border-indigo-500"
              />
              <div className="rounded-lg bg-slate-50 dark:bg-[#0B0E15] border border-slate-200 dark:border-[#1F2737] p-3 flex items-baseline justify-between">
                <span className="text-[11px] text-slate-500">DEG Result</span>
                <span className="font-mono text-lg font-semibold tabular-nums text-indigo-600 dark:text-indigo-300">
                  {liveCalc.ok ? liveCalc.formatted : '—'}
                </span>
              </div>
              {liveCalc.fraction && (
                <div className="text-xs font-mono text-slate-500 dark:text-slate-400">
                  Exact fraction: {liveCalc.fraction}
                </div>
              )}
            </div>
            <button
              type="button"
              onClick={() => setPage('calculator')}
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-indigo-600 dark:text-indigo-400 hover:underline"
            >
              Launch Scientific Calculator <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>

          {/* Interactive Graphing Preview */}
          <div className="rounded-xl border border-slate-200 dark:border-[#1F2737] bg-white dark:bg-[#10141D] p-6 flex flex-col justify-between space-y-5">
            <div className="space-y-3">
              <div className="flex items-center gap-2 text-sm font-semibold text-slate-900 dark:text-white">
                <LineChart className="w-4 h-4 text-violet-500" />
                <span>Interactive Graphing Lab</span>
              </div>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Cartesian, polar, and parametric curves with automatic roots, extrema, tangents, derivatives, and integral area shading.
              </p>
              <div className="rounded-lg border border-slate-200 dark:border-[#1F2737] bg-slate-50 dark:bg-[#0B0E15] p-2">
                <svg viewBox="0 0 360 150" className="w-full h-32">
                  <line x1="0" y1="75" x2="360" y2="75" stroke="currentColor" className="text-slate-300 dark:text-slate-700" strokeWidth="1" />
                  <line x1="180" y1="0" x2="180" y2="150" stroke="currentColor" className="text-slate-300 dark:text-slate-700" strokeWidth="1" />
                  <path d={demoGraphPath} fill="none" stroke="#6366f1" strokeWidth="2.2" />
                </svg>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setPage('graphing')}
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-indigo-600 dark:text-indigo-400 hover:underline"
            >
              Open Graphing Calculator <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>

          {/* AI Solution & Capture Preview */}
          <div className="rounded-xl border border-slate-200 dark:border-[#1F2737] bg-white dark:bg-[#10141D] p-6 flex flex-col justify-between space-y-5">
            <div className="space-y-3">
              <div className="flex items-center gap-2 text-sm font-semibold text-slate-900 dark:text-white">
                <Sparkles className="w-4 h-4 text-indigo-400" />
                <span>Verified AI Math Solver</span>
              </div>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Type equations, scan notebook pages via camera, or upload PDF exam sheets for structured step-by-step solutions.
              </p>
              <div className="rounded-lg border border-slate-200 dark:border-[#1F2737] bg-slate-50 dark:bg-[#0B0E15] p-3.5 space-y-2 text-xs">
                <div className="text-slate-500 dark:text-slate-400">Example · Integration by Parts</div>
                <MathTex tex="\\int x e^x\\,dx = x e^x - \\int e^x\\,dx = e^x(x - 1) + C" />
                <div className="text-[11px] text-emerald-600 dark:text-emerald-400">
                  Verified: d/dx[e^x(x − 1)] = x·e^x
                </div>
              </div>
            </div>
            <div className="flex items-center gap-4">
              <button
                type="button"
                onClick={() => setPage('camera-solver')}
                className="inline-flex items-center gap-1 text-xs font-semibold text-indigo-600 dark:text-indigo-400 hover:underline"
              >
                <Camera className="w-3.5 h-3.5" /> Camera OCR
              </button>
              <button
                type="button"
                onClick={() => setPage('document-solver')}
                className="inline-flex items-center gap-1 text-xs font-semibold text-indigo-600 dark:text-indigo-400 hover:underline"
              >
                <FileText className="w-3.5 h-3.5" /> PDF Solver
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* Mathematics Subject Categories */}
      <section id="subjects" className="border-y border-slate-200 dark:border-[#1B2231] bg-white/60 dark:bg-[#0C0F17]">
        <div className="max-w-6xl mx-auto px-6 py-20 space-y-10">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div className="space-y-2 max-w-2xl">
              <p className="text-xs font-medium text-indigo-600 dark:text-indigo-400">Subject Coverage</p>
              <h2 className="font-display text-2xl sm:text-3xl font-bold text-slate-950 dark:text-white">
                Built for BTech, college STEM, and competitive exams
              </h2>
            </div>
            <button
              type="button"
              onClick={() => setPage('formulas')}
              className="inline-flex items-center gap-1.5 text-sm font-medium text-indigo-600 dark:text-indigo-400 hover:underline"
            >
              Browse Formula Library <ArrowRight className="w-4 h-4" />
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {SUBJECTS.map((subj) => (
              <div
                key={subj.title}
                className="rounded-xl border border-slate-200 dark:border-[#1F2737] bg-white dark:bg-[#10141D] p-6 flex flex-col justify-between space-y-4"
              >
                <div className="space-y-2">
                  <h3 className="text-base font-semibold text-slate-950 dark:text-white">{subj.title}</h3>
                  <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed">{subj.detail}</p>
                </div>
                <div className="pt-3 border-t border-slate-200 dark:border-[#1F2737] flex items-center justify-between gap-4">
                  <div className="overflow-x-auto text-slate-800 dark:text-slate-200">
                    <MathTex tex={subj.formula} />
                  </div>
                  <button
                    type="button"
                    onClick={() => setPage(subj.target)}
                    className="text-xs font-semibold text-indigo-600 dark:text-indigo-400 hover:underline whitespace-nowrap shrink-0"
                  >
                    Open Lab
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* How It Works & Student Workflow */}
      <section className="max-w-6xl mx-auto px-6 py-20 space-y-10">
        <div className="max-w-2xl space-y-2">
          <p className="text-xs font-medium text-indigo-600 dark:text-indigo-400">How CALCIFY AI Works</p>
          <h2 className="font-display text-2xl sm:text-3xl font-bold text-slate-950 dark:text-white">
            From problem statement to genuine mastery in three steps
          </h2>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
          {[
            {
              num: '01.',
              icon: FunctionSquare,
              title: 'Input in Any Format',
              body: 'Type natural language, compose LaTeX with the visual math editor, capture a photo with Camera OCR, or upload PDF/CSV files.',
            },
            {
              num: '02.',
              icon: Sigma,
              title: 'Deterministic + AI Derivation',
              body: 'Our deterministic engine verifies calculations while the AI organizes Given, Formula, Substitution, Steps, and Verification.',
            },
            {
              num: '03.',
              icon: GraduationCap,
              title: 'Practice, Revise & Retain',
              body: 'Save solutions into subject folders, drill weak topics in Practice Center, and simulate timed university exams.',
            },
          ].map((step) => (
            <div key={step.num} className="space-y-3">
              <div className="flex items-center gap-2 text-indigo-600 dark:text-indigo-400">
                <step.icon className="w-4 h-4" />
                <span className="font-mono text-sm font-semibold">{step.num}</span>
              </div>
              <h3 className="text-base font-semibold text-slate-950 dark:text-white">{step.title}</h3>
              <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed">{step.body}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Pricing Section */}
      <section id="pricing" className="border-y border-slate-200 dark:border-[#1B2231] bg-white/60 dark:bg-[#0C0F17]">
        <div className="max-w-6xl mx-auto px-6 py-20 space-y-10">
          <div className="max-w-2xl space-y-2">
            <p className="text-xs font-medium text-indigo-600 dark:text-indigo-400">Transparent Plans</p>
            <h2 className="font-display text-2xl sm:text-3xl font-bold text-slate-950 dark:text-white">
              Start free, scale when exam season demands more
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {[
              {
                name: 'Free',
                audience: 'For daily study & coursework',
                price: '$0',
                cadence: '/ month',
                items: [
                  'Full offline Scientific Calculator & Matrix Lab',
                  '15 AI step-by-step solutions per day',
                  'Interactive 2D Graphing (up to 4 curves)',
                  'Complete Formula Library & basic history',
                ],
                cta: 'Start Free Workspace',
                highlight: false,
              },
              {
                name: 'Pro',
                audience: 'For BTech & STEM undergraduates',
                price: '$12',
                cadence: '/ month',
                items: [
                  '200 AI solutions/day (English, Hindi, Hinglish)',
                  'PDF & multi-page Document Question Solver',
                  'Advanced Statistics Lab & Hypothesis Testing',
                  'Personalized Learning Center & PDF/LaTeX exports',
                ],
                cta: 'Compare Pro Limits',
                highlight: true,
              },
              {
                name: 'Premium',
                audience: 'For researchers & exam aspirants',
                price: '$24',
                cadence: '/ month',
                items: [
                  'Extended daily AI & multi-document batch allowance',
                  'Full Exam Preparation & Historical Paper Analyzer',
                  'Unlimited Saved Solutions, Folders & Share Links',
                  'Priority solver routing & detailed topic analytics',
                ],
                cta: 'View Plan Details',
                highlight: false,
              },
            ].map((tier) => (
              <div
                key={tier.name}
                className={`rounded-xl border p-6 flex flex-col justify-between space-y-6 ${
                  tier.highlight
                    ? 'border-indigo-500/60 bg-indigo-50/40 dark:bg-[#131829]'
                    : 'border-slate-200 dark:border-[#1F2737] bg-white dark:bg-[#10141D]'
                }`}
              >
                <div className="space-y-4">
                  <div>
                    <h3 className="text-lg font-semibold text-slate-950 dark:text-white">{tier.name}</h3>
                    <p className="text-xs text-slate-500 dark:text-slate-400">{tier.audience}</p>
                  </div>
                  <div className="flex items-baseline gap-1">
                    <span className="font-display text-3xl font-bold tabular-nums text-slate-950 dark:text-white">
                      {tier.price}
                    </span>
                    <span className="text-xs text-slate-500 dark:text-slate-400">{tier.cadence}</span>
                  </div>
                  <ul className="space-y-2.5 text-sm text-slate-700 dark:text-slate-300">
                    {tier.items.map((it) => (
                      <li key={it}>• {it}</li>
                    ))}
                  </ul>
                </div>

                <button
                  type="button"
                  onClick={() => (tier.name === 'Free' ? setPage('dashboard') : setPage('pricing'))}
                  className={`w-full py-2.5 rounded-lg text-xs font-semibold transition-colors ${
                    tier.highlight
                      ? 'bg-indigo-600 hover:bg-indigo-500 text-white'
                      : 'border border-slate-300 dark:border-[#263044] text-slate-800 dark:text-slate-200 hover:border-indigo-500/60'
                  }`}
                >
                  {tier.cta}
                </button>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* FAQ */}
      <section id="faq" className="max-w-4xl mx-auto px-6 py-20 space-y-8">
        <div className="space-y-2">
          <p className="text-xs font-medium text-indigo-600 dark:text-indigo-400">Frequently Asked Questions</p>
          <h2 className="font-display text-2xl sm:text-3xl font-bold text-slate-950 dark:text-white">
            Engineered for accuracy and clarity
          </h2>
        </div>

        <div className="divide-y divide-slate-200 dark:divide-[#1F2737] border-y border-slate-200 dark:border-[#1F2737]">
          {FAQS.map((item, idx) => (
            <div key={item.q} className="py-4">
              <button
                type="button"
                onClick={() => setOpenFaq(openFaq === idx ? null : idx)}
                className="w-full flex items-center justify-between gap-4 text-left"
              >
                <span className="text-sm font-semibold text-slate-900 dark:text-white">{item.q}</span>
                <ChevronDown
                  className={`w-4 h-4 text-slate-400 shrink-0 transition-transform ${
                    openFaq === idx ? 'rotate-180' : ''
                  }`}
                />
              </button>
              {openFaq === idx && (
                <p className="mt-3 text-sm text-slate-600 dark:text-slate-400 leading-relaxed">{item.a}</p>
              )}
            </div>
          ))}
        </div>
      </section>

      {/* Clean Footer */}
      <footer className="border-t border-slate-200 dark:border-[#1B2231] py-12 px-6">
        <div className="max-w-6xl mx-auto flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
          <div>
            <div className="font-display text-base font-bold text-slate-950 dark:text-white">CALCIFY AI</div>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
              Intelligent Mathematics & Scientific Computing Workspace.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-6 text-xs text-slate-600 dark:text-slate-400">
            <button type="button" onClick={() => setPage('calculator')} className="hover:text-slate-950 dark:hover:text-white">
              Calculator
            </button>
            <button type="button" onClick={() => setPage('ai-solver')} className="hover:text-slate-950 dark:hover:text-white">
              AI Solver
            </button>
            <button type="button" onClick={() => setPage('statistics')} className="hover:text-slate-950 dark:hover:text-white">
              Statistics Lab
            </button>
            <button type="button" onClick={() => setPage('formulas')} className="hover:text-slate-950 dark:hover:text-white">
              Formulas
            </button>
            <button type="button" onClick={() => setPage('help')} className="hover:text-slate-950 dark:hover:text-white">
              Documentation
            </button>
            {!user && (
              <button
                type="button"
                onClick={() => setAuthModalOpen(true)}
                className="text-indigo-600 dark:text-indigo-400 font-medium hover:underline"
              >
                Sign In
              </button>
            )}
          </div>
          <div className="flex items-center gap-2 text-xs text-slate-500">
            <BookOpen className="w-3.5 h-3.5" />
            <span>© {new Date().getFullYear()} CALCIFY AI</span>
          </div>
        </div>
      </footer>
    </div>
  );
};
