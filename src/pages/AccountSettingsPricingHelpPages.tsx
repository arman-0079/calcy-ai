import React, { useEffect, useState } from 'react';
import {
  ArrowLeft,
  Check,
  HelpCircle,
  Keyboard,
  LogOut,
  Moon,
  ShieldCheck,
  Sun,
  User,
} from 'lucide-react';
import type { AISolutionData, AngleMode, DifficultyLevel, SolverLanguage } from '../types.ts';
import { useWorkspace } from '../context/WorkspaceContext.tsx';
import { PWAInstallButton } from '../components/PWAInstallButton.tsx';
import { SolutionViewer } from '../components/SolutionViewer.tsx';
import { MathTex } from '../components/MathTex.tsx';

// ============================================================================
// 1. USER PROFILE PAGE
// ============================================================================
export const ProfilePage: React.FC = () => {
  const {
    user,
    setAuthModalOpen,
    logout,
    updateName,
    history,
    savedSolutions,
    practiceAttempts,
    examRecords,
    formulaBookmarks,
    topicMastery,
  } = useWorkspace();

  const [nameInput, setNameInput] = useState(user?.name || '');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    setNameInput(user?.name || '');
  }, [user?.name]);

  const handleSaveName = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!nameInput.trim() || !user) return;
    setSaving(true);
    try {
      await updateName(nameInput.trim());
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6 max-w-4xl">
      <div>
        <h1 className="text-2xl font-semibold text-slate-950 dark:text-white tracking-tight">User Profile</h1>
        <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
          Manage your account identity, workspace persistence, and mathematical progress summary.
        </p>
      </div>

      {!user ? (
        <div className="rounded-xl border border-slate-200 dark:border-[#1F2737] bg-white dark:bg-[#10141D] p-6 space-y-4">
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-xl bg-slate-100 dark:bg-[#161C29] border border-slate-200 dark:border-[#242D40] flex items-center justify-center">
              <User className="w-5 h-5 text-indigo-500" />
            </div>
            <div>
              <h2 className="text-base font-semibold text-slate-950 dark:text-white">Currently in Guest Mode</h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Your calculations and saved solutions are stored in this browser. Sign in to persist your workspace across sessions and enable read-only share links.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setAuthModalOpen(true)}
            className="rounded-lg bg-indigo-600 hover:bg-indigo-500 px-4 py-2 text-sm font-medium text-white transition-colors"
          >
            Sign In or Create Account
          </button>
        </div>
      ) : (
        <div className="rounded-xl border border-slate-200 dark:border-[#1F2737] bg-white dark:bg-[#10141D] p-6 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-3.5">
              <div className="w-12 h-12 rounded-xl bg-indigo-600 text-white font-semibold text-lg flex items-center justify-center">
                {user.name.slice(0, 1).toUpperCase()}
              </div>
              <div>
                <h2 className="text-base font-semibold text-slate-950 dark:text-white">{user.name}</h2>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  {user.email} · Plan: <span className="uppercase font-mono">{user.plan}</span> · Member since{' '}
                  {new Date(user.createdAt).toLocaleDateString()}
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={logout}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 dark:border-[#242D40] bg-slate-50 dark:bg-[#161C29] px-3 py-1.5 text-xs font-medium text-slate-700 dark:text-slate-200 hover:border-rose-500/60"
            >
              <LogOut className="w-3.5 h-3.5" />
              Sign Out
            </button>
          </div>

          <form onSubmit={handleSaveName} className="pt-4 border-t border-slate-200 dark:border-[#1F2737] flex flex-wrap items-end gap-3">
            <div className="flex-1 min-w-[220px]">
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1.5">
                Display Name
              </label>
              <input
                value={nameInput}
                onChange={(e) => setNameInput(e.target.value)}
                className="w-full rounded-lg border border-slate-200 dark:border-[#242D40] bg-slate-50 dark:bg-[#0B0E15] px-3.5 py-2 text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:border-indigo-500"
              />
            </div>
            <button
              type="submit"
              disabled={saving || !nameInput.trim() || nameInput.trim() === user.name}
              className="rounded-lg bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 px-4 py-2 text-sm font-medium text-white transition-colors"
            >
              {saving ? 'Saving...' : 'Save Changes'}
            </button>
          </form>
        </div>
      )}

      {/* Workspace Metrics */}
      <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
        {[
          { label: 'Calculations', value: history.length },
          { label: 'Saved Solutions', value: savedSolutions.length },
          { label: 'Bookmarked Formulas', value: formulaBookmarks.length },
          { label: 'Practice Quizzes', value: practiceAttempts.length },
          { label: 'Mock Exams', value: examRecords.length },
        ].map((stat) => (
          <div
            key={stat.label}
            className="rounded-xl border border-slate-200 dark:border-[#1F2737] bg-white dark:bg-[#10141D] p-4"
          >
            <div className="text-xs text-slate-500 dark:text-slate-400">{stat.label}</div>
            <div className="mt-1.5 text-2xl font-mono font-semibold text-slate-950 dark:text-white">
              {stat.value}
            </div>
          </div>
        ))}
      </div>

      {/* Topic Mastery Breakdown */}
      <div className="rounded-xl border border-slate-200 dark:border-[#1F2737] bg-white dark:bg-[#10141D] p-6 space-y-4">
        <h3 className="text-sm font-semibold text-slate-950 dark:text-white">Topic Mastery Overview</h3>
        <div className="space-y-3">
          {Object.entries(topicMastery).map(([topic, pct]) => (
            <div key={topic} className="space-y-1">
              <div className="flex items-center justify-between text-xs">
                <span className="text-slate-700 dark:text-slate-200 font-medium">{topic}</span>
                <span className="font-mono text-slate-500 dark:text-slate-400">{pct}%</span>
              </div>
              <div className="h-2 rounded-full bg-slate-100 dark:bg-[#161C29] overflow-hidden">
                <div className="h-full bg-indigo-500 rounded-full" style={{ width: `${Math.min(100, Math.max(0, pct))}%` }} />
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

// ============================================================================
// 2. SETTINGS & SHORTCUTS PAGE
// ============================================================================
export const SettingsPage: React.FC = () => {
  const { preferences, updatePreferences, notify } = useWorkspace();

  return (
    <div className="space-y-6 max-w-4xl">
      <div>
        <h1 className="text-2xl font-semibold text-slate-950 dark:text-white tracking-tight">
          Workspace Settings &amp; Preferences
        </h1>
        <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
          Configure appearance, calculator defaults, AI explanation language, precision, and offline PWA installation.
        </p>
      </div>

      <div className="rounded-xl border border-slate-200 dark:border-[#1F2737] bg-white dark:bg-[#10141D] divide-y divide-slate-200 dark:divide-[#1F2737]">
        {/* Theme */}
        <div className="p-5 flex flex-wrap items-center justify-between gap-4">
          <div>
            <h2 className="text-sm font-semibold text-slate-900 dark:text-white">Interface Theme</h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">Dark-first charcoal or crisp light study mode.</p>
          </div>
          <div className="inline-flex rounded-lg border border-slate-200 dark:border-[#242D40] bg-slate-50 dark:bg-[#0B0E15] p-1">
            <button
              type="button"
              onClick={() => updatePreferences({ theme: 'dark' })}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-medium ${
                preferences.theme === 'dark' ? 'bg-indigo-600 text-white' : 'text-slate-600 dark:text-slate-300'
              }`}
            >
              <Moon className="w-3.5 h-3.5" />
              Dark
            </button>
            <button
              type="button"
              onClick={() => updatePreferences({ theme: 'light' })}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-medium ${
                preferences.theme === 'light' ? 'bg-indigo-600 text-white' : 'text-slate-600 dark:text-slate-300'
              }`}
            >
              <Sun className="w-3.5 h-3.5" />
              Light
            </button>
          </div>
        </div>

        {/* Angle Mode */}
        <div className="p-5 flex flex-wrap items-center justify-between gap-4">
          <div>
            <h2 className="text-sm font-semibold text-slate-900 dark:text-white">Default Angle Mode</h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">Used for trigonometric calculations across the calculator.</p>
          </div>
          <select
            value={preferences.angleMode}
            onChange={(e) => {
              updatePreferences({ angleMode: e.target.value as AngleMode });
              notify(`Angle mode set to ${e.target.value}`, 'info');
            }}
            aria-label="Default Angle Mode"
            className="rounded-lg border border-slate-200 dark:border-[#242D40] bg-slate-50 dark:bg-[#161C29] px-3 py-2 text-xs font-medium text-slate-800 dark:text-slate-100"
          >
            <option value="DEG">Degrees (DEG)</option>
            <option value="RAD">Radians (RAD)</option>
          </select>
        </div>

        {/* Language */}
        <div className="p-5 flex flex-wrap items-center justify-between gap-4">
          <div>
            <h2 className="text-sm font-semibold text-slate-900 dark:text-white">AI Explanation Language</h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">Choose step-by-step explanation language for the AI Solver and Tutor.</p>
          </div>
          <select
            value={preferences.language}
            onChange={(e) => updatePreferences({ language: e.target.value as SolverLanguage })}
            aria-label="Explanation Language"
            className="rounded-lg border border-slate-200 dark:border-[#242D40] bg-slate-50 dark:bg-[#161C29] px-3 py-2 text-xs font-medium text-slate-800 dark:text-slate-100"
          >
            <option value="English">English</option>
            <option value="Hindi">Hindi (हिन्दी)</option>
            <option value="Hinglish">Hinglish (English + Hindi)</option>
          </select>
        </div>

        {/* Difficulty */}
        <div className="p-5 flex flex-wrap items-center justify-between gap-4">
          <div>
            <h2 className="text-sm font-semibold text-slate-900 dark:text-white">Default Explanation Depth</h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">Controls how much foundational context is included in derivations.</p>
          </div>
          <select
            value={preferences.difficulty}
            onChange={(e) => updatePreferences({ difficulty: e.target.value as DifficultyLevel })}
            aria-label="Explanation Depth"
            className="rounded-lg border border-slate-200 dark:border-[#242D40] bg-slate-50 dark:bg-[#161C29] px-3 py-2 text-xs font-medium text-slate-800 dark:text-slate-100"
          >
            <option value="Beginner">Beginner (High School)</option>
            <option value="Intermediate">Intermediate (Undergraduate / BTech)</option>
            <option value="Advanced">Advanced (Proof &amp; Engineering Depth)</option>
          </select>
        </div>

        {/* Precision */}
        <div className="p-5 flex flex-wrap items-center justify-between gap-4">
          <div>
            <h2 className="text-sm font-semibold text-slate-900 dark:text-white">
              Decimal Precision: <span className="font-mono text-indigo-500">{preferences.precision}</span> significant digits
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">Applies to scientific calculator outputs (4 to 14 digits).</p>
          </div>
          <input
            type="range"
            min={4}
            max={14}
            value={preferences.precision}
            onChange={(e) => updatePreferences({ precision: Number(e.target.value) })}
            className="w-44 accent-indigo-600"
          />
        </div>

        {/* PWA Install */}
        <div className="p-5 flex flex-wrap items-center justify-between gap-4">
          <div>
            <h2 className="text-sm font-semibold text-slate-900 dark:text-white">Install CALCIFY AI App (PWA)</h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Install as a standalone desktop or mobile app for offline access to the calculator, matrix lab, graphing, and formulas.
            </p>
          </div>
          <PWAInstallButton />
        </div>
      </div>

      {/* Keyboard Shortcuts */}
      <div className="rounded-xl border border-slate-200 dark:border-[#1F2737] bg-white dark:bg-[#10141D] p-6 space-y-4">
        <div className="flex items-center gap-2 text-sm font-semibold text-slate-950 dark:text-white">
          <Keyboard className="w-4 h-4 text-indigo-500" />
          <span>Keyboard Shortcuts</span>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
          {[
            ['Ctrl / Cmd + K', 'Open Global Tool & Formula Search'],
            ['Enter (Calculator)', 'Evaluate current mathematical expression'],
            ['Escape', 'Clear input or close active modal'],
            ['^ , sqrt() , pi', 'Power, square root, and π constant in expressions'],
          ].map(([keys, desc]) => (
            <div
              key={keys}
              className="flex items-center justify-between gap-3 rounded-lg border border-slate-200 dark:border-[#1F2737] bg-slate-50 dark:bg-[#0B0E15] px-3.5 py-2.5"
            >
              <span className="text-slate-600 dark:text-slate-300">{desc}</span>
              <kbd className="font-mono text-[11px] px-2 py-0.5 rounded bg-white dark:bg-[#161C29] border border-slate-200 dark:border-[#242D40] text-slate-800 dark:text-slate-200 shrink-0">
                {keys}
              </kbd>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

// ============================================================================
// 3. PRICING & SUBSCRIPTION PAGE (HONEST — NO FAKE CHECKOUT)
// ============================================================================
export const PricingPage: React.FC = () => {
  const { user, setAuthModalOpen, notify } = useWorkspace();

  const tiers = [
    {
      name: 'Free',
      price: '$0',
      period: '/ month',
      desc: 'Complete deterministic scientific, graphing, matrix, and statistics labs with daily AI solver access.',
      cta: user?.plan === 'free' ? 'Current Plan' : 'Included in Workspace',
      featured: false,
      features: [
        'Unlimited Scientific, Matrix, Equation & Statistics Labs (Offline-ready)',
        'Interactive 2D Graphing (Cartesian, Polar, Parametric)',
        'Complete Formula Library & Bookmarks',
        '30 AI Step-by-Step Solves / day',
        'Camera OCR with mandatory review step',
      ],
    },
    {
      name: 'Student Pro',
      price: '$9',
      period: '/ month',
      desc: 'Designed for BTech, undergraduate engineering, and competitive exam preparation.',
      cta: 'Billing Coming Soon',
      featured: true,
      features: [
        'Everything in Free',
        '300 AI Step-by-Step & Alternative Method Solves / day',
        'Multi-page PDF & Exam Paper Batch Solver',
        'Unlimited Study Folders & Read-Only Share Links',
        'Hindi, Hinglish & English AI Tutor sessions',
      ],
    },
    {
      name: 'Research & Department',
      price: '$24',
      period: '/ month',
      desc: 'High-volume symbolic verification, document batch processing, and team workspaces.',
      cta: 'Contact / Preview Tier',
      featured: false,
      features: [
        'Everything in Student Pro',
        'Priority AI Solver & Document Throughput',
        'Exportable LaTeX & Printable Answer Sheets',
        'Dedicated Exam Syllabus Mock Generator',
        'Priority technical support',
      ],
    },
  ];

  return (
    <div className="space-y-6">
      <div className="max-w-2xl">
        <h1 className="text-2xl font-semibold text-slate-950 dark:text-white tracking-tight">
          Plans &amp; Workspace Tiers
        </h1>
        <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
          All deterministic math engines (Scientific Calculator, Graphing, Matrix, Symbolic Calculus, and Probability &amp; Statistics) run locally without paywalls.
        </p>
      </div>

      <div className="rounded-xl border border-indigo-500/30 bg-indigo-50/60 dark:bg-[#131829] p-4 flex items-start gap-3 text-xs text-indigo-900 dark:text-indigo-200">
        <ShieldCheck className="w-4 h-4 text-indigo-500 shrink-0 mt-0.5" />
        <p className="leading-relaxed">
          <strong>Transparent Preview Access:</strong> Paid payment processing is not enabled in this workspace build. All features—including the AI Solver, Camera OCR, PDF Document Solver, and Exam Prep—are available to evaluate directly right now.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {tiers.map((tier) => (
          <div
            key={tier.name}
            className={`rounded-xl border p-6 flex flex-col justify-between space-y-6 ${
              tier.featured
                ? 'border-indigo-500 bg-white dark:bg-[#131829]'
                : 'border-slate-200 dark:border-[#1F2737] bg-white dark:bg-[#10141D]'
            }`}
          >
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="text-base font-semibold text-slate-950 dark:text-white">{tier.name}</h2>
                {tier.featured && (
                  <span className="text-[11px] font-medium text-indigo-600 dark:text-indigo-300">Most Popular</span>
                )}
              </div>
              <div className="flex items-baseline gap-1">
                <span className="text-3xl font-mono font-bold text-slate-950 dark:text-white">{tier.price}</span>
                <span className="text-xs text-slate-500 dark:text-slate-400">{tier.period}</span>
              </div>
              <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">{tier.desc}</p>
              <ul className="space-y-2.5 pt-3 border-t border-slate-200 dark:border-[#1F2737]">
                {tier.features.map((f) => (
                  <li key={f} className="flex items-start gap-2 text-xs text-slate-700 dark:text-slate-300">
                    <Check className="w-4 h-4 text-emerald-500 shrink-0 mt-0.5" />
                    <span>{f}</span>
                  </li>
                ))}
              </ul>
            </div>

            <button
              type="button"
              onClick={() => {
                if (tier.name === 'Free') {
                  if (!user) setAuthModalOpen(true);
                  else notify('You are already using the Free workspace tier.', 'info');
                } else {
                  notify('Online billing is not activated in this build — enjoy full preview access.', 'info');
                }
              }}
              className={`w-full rounded-lg px-4 py-2.5 text-sm font-medium transition-colors ${
                tier.featured
                  ? 'bg-indigo-600 hover:bg-indigo-500 text-white'
                  : 'border border-slate-200 dark:border-[#242D40] bg-slate-50 dark:bg-[#161C29] text-slate-800 dark:text-slate-200 hover:border-indigo-500/60'
              }`}
            >
              {tier.cta}
            </button>
          </div>
        ))}
      </div>
    </div>
  );
};

// ============================================================================
// 4. HELP & DOCUMENTATION PAGE
// ============================================================================
export const HelpPage: React.FC = () => {
  return (
    <div className="space-y-6 max-w-4xl">
      <div>
        <h1 className="text-2xl font-semibold text-slate-950 dark:text-white tracking-tight">
          Help &amp; Mathematical Syntax Guide
        </h1>
        <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
          Learn how CALCIFY AI combines deterministic computation with AI step-by-step explanations.
        </p>
      </div>

      {/* Architecture Overview */}
      <div className="rounded-xl border border-slate-200 dark:border-[#1F2737] bg-white dark:bg-[#10141D] p-6 space-y-3">
        <div className="flex items-center gap-2 text-sm font-semibold text-slate-950 dark:text-white">
          <HelpCircle className="w-4 h-4 text-indigo-500" />
          <span>Deterministic Computation vs. AI Verification</span>
        </div>
        <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
          The Scientific Calculator, 2D Graphing Engine, Matrix Algebra Lab, Symbolic/Numerical Equation Tools, and Probability &amp; Statistics Lab compute results locally using sandboxed mathematical engines (never JavaScript <code className="font-mono text-xs">eval()</code>). When you use the AI Math Solver, CALCIFY AI pre-computes verifiable numerical and symbolic results wherever possible and validates the final answer alongside the step-by-step derivation.
        </p>
      </div>

      {/* Expression Syntax Reference */}
      <div className="rounded-xl border border-slate-200 dark:border-[#1F2737] bg-white dark:bg-[#10141D] p-6 space-y-4">
        <h2 className="text-sm font-semibold text-slate-950 dark:text-white">Supported Expression Syntax</h2>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs border-collapse">
            <thead>
              <tr className="border-b border-slate-200 dark:border-[#1F2737] text-slate-500 dark:text-slate-400">
                <th className="py-2 pr-4 font-medium">Operation</th>
                <th className="py-2 pr-4 font-medium">Input Syntax</th>
                <th className="py-2 font-medium">Mathematical Meaning</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 dark:divide-[#1F2737] text-slate-700 dark:text-slate-200">
              {[
                ['Powers & Roots', 'x^3, sqrt(16), nthRoot(27, 3)', 'x^3, \\sqrt{16}, \\sqrt[3]{27}'],
                ['Logarithms', 'log(e^2), log10(1000)', '\\ln(e^2), \\log_{10}(1000)'],
                ['Trigonometry', 'sin(30), cos(pi/3), atan(1)', '\\sin(30^\\circ), \\cos(\\frac{\\pi}{3}), \\arctan(1)'],
                ['Hyperbolic', 'sinh(1), cosh(0), tanh(0.5)', '\\sinh(1), \\cosh(0), \\tanh(0.5)'],
                ['Complex Numbers', '(3 + 4i) * (1 - 2i)', '(3+4i)(1-2i) = 11-2i'],
                ['Factorial & Mod', '6!, 17 mod 5, abs(-12)', '6! = 720, 17 \\bmod 5, |-12|'],
              ].map(([op, syntax, tex]) => (
                <tr key={op}>
                  <td className="py-2.5 pr-4 font-medium">{op}</td>
                  <td className="py-2.5 pr-4 font-mono text-indigo-600 dark:text-indigo-400">{syntax}</td>
                  <td className="py-2.5">
                    <MathTex tex={tex} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* FAQ */}
      <div className="rounded-xl border border-slate-200 dark:border-[#1F2737] bg-white dark:bg-[#10141D] p-6 space-y-4">
        <h2 className="text-sm font-semibold text-slate-950 dark:text-white">Frequently Asked Questions</h2>
        <div className="space-y-4 text-sm">
          <div>
            <h3 className="font-semibold text-slate-900 dark:text-slate-100">Why does the Camera Solver require confirmation before solving?</h3>
            <p className="mt-1 text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
              Handwritten minus signs, exponents, and subscripts can occasionally be misread by OCR. Showing you the editable text and rendered KaTeX preview first guarantees that the solver works on the exact problem you intended.
            </p>
          </div>
          <div>
            <h3 className="font-semibold text-slate-900 dark:text-slate-100">Which tools work offline after installing the PWA?</h3>
            <p className="mt-1 text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
              The Scientific Calculator, 2D Graphing Calculator, Matrix Algebra Lab, Symbolic/Numerical Equation Tools, Probability &amp; Statistics Lab, Formula Library, and Practice Quizzes all run locally in your browser without requiring internet access. AI Solver, OCR, Document Parsing, and AI Tutor require an active connection.
            </p>
          </div>
          <div>
            <h3 className="font-semibold text-slate-900 dark:text-slate-100">How do read-only share links work?</h3>
            <p className="mt-1 text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
              When signed in, you can enable a read-only share link on any saved solution. Anyone with that unique link can view the full step-by-step KaTeX derivation, and you can revoke access back to Private at any time.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};

// ============================================================================
// 5. READ-ONLY SHARED SOLUTION VIEWER (/?share=<token>)
// ============================================================================
export const SharedSolutionPage: React.FC<{ token: string; onClose: () => void }> = ({ token, onClose }) => {
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [data, setData] = useState<{
    title: string;
    subject: string;
    question: string;
    solution: AISolutionData;
    notes: string;
    updatedAt: string;
  } | null>(null);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError('');
    fetch(`/api/shared/${encodeURIComponent(token)}`)
      .then(async (res) => {
        const json = await res.json();
        if (!res.ok) throw new Error(json.error || 'Shared solution not found.');
        if (active) setData(json.shared);
      })
      .catch((err) => {
        if (active) setError(err instanceof Error ? err.message : 'Unable to load shared solution.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [token]);

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-[#090B10] text-slate-900 dark:text-slate-100 p-6">
      <div className="max-w-4xl mx-auto space-y-6">
        <div className="flex items-center justify-between gap-4 pb-4 border-b border-slate-200 dark:border-[#1F2737]">
          <div className="flex items-center gap-3">
            <img
              src="/src/assets/images/calcify_emblem_1797236453280.jpg"
              alt="CALCIFY AI"
              className="w-8 h-8 rounded-lg object-cover border border-slate-200 dark:border-[#242D40]"
            />
            <div>
              <div className="text-sm font-semibold text-slate-950 dark:text-white">CALCIFY AI — Shared Solution</div>
              <div className="text-xs text-slate-500 dark:text-slate-400">Read-only mathematical derivation</div>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 dark:border-[#242D40] bg-white dark:bg-[#10141D] px-3 py-1.5 text-xs font-medium text-slate-700 dark:text-slate-200 hover:border-indigo-500/60"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            Open CALCIFY AI Workspace
          </button>
        </div>

        {loading ? (
          <div className="rounded-xl border border-slate-200 dark:border-[#1F2737] bg-white dark:bg-[#10141D] p-12 text-center text-sm text-slate-500">
            Loading shared solution...
          </div>
        ) : error || !data ? (
          <div className="rounded-xl border border-rose-500/30 bg-rose-50 dark:bg-rose-950/30 p-8 text-center space-y-2">
            <p className="text-sm font-semibold text-rose-700 dark:text-rose-300">{error || 'Solution unavailable'}</p>
            <p className="text-xs text-rose-600/80 dark:text-rose-200/70">
              The owner may have set this solution back to Private or deleted it.
            </p>
          </div>
        ) : (
          <div className="space-y-4">
            {data.notes && (
              <div className="rounded-xl border border-indigo-500/30 bg-indigo-50/50 dark:bg-[#131829] p-4 text-xs text-slate-700 dark:text-slate-200">
                <span className="font-semibold text-indigo-600 dark:text-indigo-400">Author Notes:</span> {data.notes}
              </div>
            )}
            <SolutionViewer solution={data.solution} />
          </div>
        )}
      </div>
    </div>
  );
};
