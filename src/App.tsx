import React, { useEffect, useState } from 'react';
import {
  Award,
  BarChart3,
  BookOpen,
  Bookmark,
  Brain,
  Calculator,
  Camera,
  ChevronLeft,
  ChevronRight,
  Clock,
  CreditCard,
  FileSpreadsheet,
  FileText,
  GraduationCap,
  Grid3X3,
  HelpCircle,
  Home,
  LayoutDashboard,
  LineChart,
  Menu,
  Moon,
  Search,
  Settings,
  Sigma,
  Sparkles,
  Sun,
  User,
  X,
} from 'lucide-react';
import type { PageId } from './types.ts';
import { useWorkspace } from './context/WorkspaceContext.tsx';
import { LandingPage } from './pages/LandingPage.tsx';
import { DashboardPage } from './pages/DashboardPage.tsx';
import { ScientificCalculatorPage } from './pages/ScientificCalculatorPage.tsx';
import { AISolverPage } from './pages/AISolverPage.tsx';
import { GraphingCalculatorPage } from './pages/GraphingCalculatorPage.tsx';
import { MatrixCalculatorPage } from './pages/MatrixCalculatorPage.tsx';
import { EquationToolsPage } from './pages/EquationToolsPage.tsx';
import { StatisticsLabPage } from './pages/StatisticsLabPage.tsx';
import { FormulaLibraryPage } from './pages/FormulaLibraryPage.tsx';
import { LearningCenterPage } from './pages/LearningCenterPage.tsx';
import { PracticeQuizPage } from './pages/PracticeQuizPage.tsx';
import { ExamPrepPage } from './pages/ExamPrepPage.tsx';
import { CameraSolverPage } from './pages/CameraSolverPage.tsx';
import { DocumentSolverPage } from './pages/DocumentSolverPage.tsx';
import { HistorySavedPage } from './pages/HistorySavedPage.tsx';
import {
  HelpPage,
  PricingPage,
  ProfilePage,
  SettingsPage,
  SharedSolutionPage,
} from './pages/AccountSettingsPricingHelpPages.tsx';
import { SolutionViewer } from './components/SolutionViewer.tsx';
import { CommandPalette } from './components/CommandPalette.tsx';
import { AuthModal } from './components/AuthModal.tsx';
import { OfflineIndicator, PWAInstallButton } from './components/PWAInstallButton.tsx';

interface NavItem {
  id: PageId;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
}

const NAV_GROUPS: { label: string; items: NavItem[] }[] = [
  {
    label: 'Workspace',
    items: [
      { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
      { id: 'calculator', label: 'Scientific Calculator', icon: Calculator },
      { id: 'ai-solver', label: 'AI Math Solver', icon: Sparkles },
      { id: 'solution-viewer', label: 'Solution Viewer', icon: FileText },
    ],
  },
  {
    label: 'Mathematical Labs',
    items: [
      { id: 'graphing', label: 'Graphing Calculator', icon: LineChart },
      { id: 'matrix', label: 'Matrix Calculator', icon: Grid3X3 },
      { id: 'equations', label: 'Equations & Calculus', icon: Sigma },
      { id: 'statistics', label: 'Statistics & Prob Lab', icon: BarChart3 },
    ],
  },
  {
    label: 'Capture & Documents',
    items: [
      { id: 'camera-solver', label: 'Camera / Image Solver', icon: Camera },
      { id: 'document-solver', label: 'Document / PDF Solver', icon: FileSpreadsheet },
    ],
  },
  {
    label: 'Learn & Prepare',
    items: [
      { id: 'formulas', label: 'Formula Library', icon: BookOpen },
      { id: 'learning', label: 'Learning Center', icon: GraduationCap },
      { id: 'practice', label: 'Practice & Quizzes', icon: Brain },
      { id: 'exam-prep', label: 'Exam Preparation', icon: Award },
    ],
  },
  {
    label: 'Library',
    items: [
      { id: 'history', label: 'History', icon: Clock },
      { id: 'saved', label: 'Saved Solutions', icon: Bookmark },
    ],
  },
  {
    label: 'Account',
    items: [
      { id: 'profile', label: 'Profile', icon: User },
      { id: 'settings', label: 'Settings', icon: Settings },
      { id: 'pricing', label: 'Plans & Tiers', icon: CreditCard },
      { id: 'help', label: 'Help & Syntax', icon: HelpCircle },
    ],
  },
];

const PAGE_LABELS: Record<PageId, string> = {
  landing: 'Home',
  dashboard: 'Dashboard',
  calculator: 'Scientific Calculator',
  'ai-solver': 'AI Math Solver',
  'solution-viewer': 'Step-by-Step Solution Viewer',
  graphing: 'Graphing Calculator',
  matrix: 'Matrix Calculator',
  equations: 'Equations & Calculus Tools',
  statistics: 'Statistics & Probability Lab',
  formulas: 'Formula Library',
  learning: 'Learning Center & AI Tutor',
  practice: 'Practice & Quiz Center',
  'exam-prep': 'Exam Preparation',
  'camera-solver': 'Camera & Image Solver',
  'document-solver': 'Document & PDF Solver',
  history: 'Calculation History',
  saved: 'Saved Solutions',
  profile: 'User Profile',
  settings: 'Settings',
  pricing: 'Plans & Tiers',
  help: 'Help & Documentation',
};

export default function App() {
  const {
    page,
    setPage,
    user,
    preferences,
    updatePreferences,
    setAuthModalOpen,
    setCommandOpen,
    activeSolution,
    toasts,
    dismissToast,
  } = useWorkspace();

  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [shareToken, setShareToken] = useState<string | null>(null);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const token = params.get('share');
    if (token && /^[a-f0-9]{16,64}$/i.test(token)) {
      setShareToken(token);
    }
  }, []);

  const closeSharedView = () => {
    setShareToken(null);
    const url = new URL(window.location.href);
    url.searchParams.delete('share');
    window.history.replaceState({}, '', url.toString());
    setPage('dashboard');
  };

  if (shareToken) {
    return <SharedSolutionPage token={shareToken} onClose={closeSharedView} />;
  }

  const handleNavigate = (nextPage: PageId) => {
    setPage(nextPage);
    setMobileMenuOpen(false);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const renderPage = () => {
    switch (page) {
      case 'dashboard':
        return <DashboardPage />;
      case 'calculator':
        return <ScientificCalculatorPage />;
      case 'ai-solver':
        return <AISolverPage />;
      case 'solution-viewer':
        return activeSolution ? (
          <div className="space-y-4">
            <div className="flex items-center justify-between gap-3 no-print">
              <h1 className="text-2xl font-semibold text-slate-950 dark:text-white tracking-tight">
                Step-by-Step Solution Viewer
              </h1>
              <button
                type="button"
                onClick={() => handleNavigate('ai-solver')}
                className="rounded-lg bg-indigo-600 hover:bg-indigo-500 px-3.5 py-1.5 text-xs font-medium text-white"
              >
                Solve Another Problem
              </button>
            </div>
            <SolutionViewer solution={activeSolution} />
          </div>
        ) : (
          <div className="rounded-xl border border-slate-200 dark:border-[#1F2737] bg-white dark:bg-[#10141D] p-12 text-center space-y-4 max-w-xl mx-auto mt-8">
            <FileText className="w-9 h-9 mx-auto text-indigo-500" />
            <h1 className="text-lg font-semibold text-slate-950 dark:text-white">No Active Solution Selected</h1>
            <p className="text-sm text-slate-600 dark:text-slate-400">
              Solve a problem with the AI Math Solver or open one from your Saved Solutions to inspect its full verified derivation here.
            </p>
            <div className="flex items-center justify-center gap-3 pt-1">
              <button
                type="button"
                onClick={() => handleNavigate('ai-solver')}
                className="rounded-lg bg-indigo-600 hover:bg-indigo-500 px-4 py-2 text-sm font-medium text-white"
              >
                Open AI Math Solver
              </button>
              <button
                type="button"
                onClick={() => handleNavigate('saved')}
                className="rounded-lg border border-slate-200 dark:border-[#242D40] bg-slate-50 dark:bg-[#161C29] px-4 py-2 text-sm font-medium text-slate-800 dark:text-slate-200"
              >
                View Saved Solutions
              </button>
            </div>
          </div>
        );
      case 'graphing':
        return <GraphingCalculatorPage />;
      case 'matrix':
        return <MatrixCalculatorPage />;
      case 'equations':
        return <EquationToolsPage />;
      case 'statistics':
        return <StatisticsLabPage />;
      case 'formulas':
        return <FormulaLibraryPage />;
      case 'learning':
        return <LearningCenterPage />;
      case 'practice':
        return <PracticeQuizPage />;
      case 'exam-prep':
        return <ExamPrepPage />;
      case 'camera-solver':
        return <CameraSolverPage />;
      case 'document-solver':
        return <DocumentSolverPage />;
      case 'history':
        return <HistorySavedPage initialTab="history" />;
      case 'saved':
        return <HistorySavedPage initialTab="saved" />;
      case 'profile':
        return <ProfilePage />;
      case 'settings':
        return <SettingsPage />;
      case 'pricing':
        return <PricingPage />;
      case 'help':
        return <HelpPage />;
      default:
        return <DashboardPage />;
    }
  };

  const SidebarContent = ({ collapsed }: { collapsed: boolean }) => (
    <div className="flex flex-col h-full">
      {/* Brand Row */}
      <div className="h-14 px-3.5 flex items-center justify-between border-b border-slate-200 dark:border-[#1B2232] shrink-0">
        <button
          type="button"
          onClick={() => handleNavigate('landing')}
          className="flex items-center gap-2.5 min-w-0 text-left"
        >
          <img
            src="/src/assets/images/calcify_emblem_1797236453280.jpg"
            alt="CALCIFY AI"
            className="w-7 h-7 rounded-lg object-cover border border-slate-200 dark:border-[#242D40] shrink-0"
          />
          {!collapsed && (
            <span className="font-semibold tracking-tight text-sm text-slate-950 dark:text-white truncate">
              CALCIFY <span className="text-indigo-500">AI</span>
            </span>
          )}
        </button>
        <button
          type="button"
          onClick={() => setSidebarCollapsed((c) => !c)}
          aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
          className="hidden lg:inline-flex p-1.5 rounded-lg text-slate-400 hover:text-slate-800 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-[#161C29] transition-colors"
        >
          {collapsed ? <ChevronRight className="w-4 h-4" /> : <ChevronLeft className="w-4 h-4" />}
        </button>
      </div>

      {/* Nav Groups */}
      <nav className="flex-1 overflow-y-auto px-2.5 py-3 space-y-5" aria-label="Workspace Navigation">
        {NAV_GROUPS.map((group) => (
          <div key={group.label} className="space-y-1">
            {!collapsed && (
              <div className="px-2.5 pb-1 text-[11px] font-semibold text-slate-400 dark:text-slate-500 uppercase tracking-wider">
                {group.label}
              </div>
            )}
            {group.items.map((item) => {
              const Icon = item.icon;
              const active = page === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => handleNavigate(item.id)}
                  title={collapsed ? item.label : undefined}
                  className={`w-full flex items-center gap-2.5 px-2.5 py-2 rounded-lg text-xs font-medium transition-colors ${
                    active
                      ? 'bg-indigo-600 text-white'
                      : 'text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-[#161C29] hover:text-slate-950 dark:hover:text-white'
                  } ${collapsed ? 'justify-center' : ''}`}
                >
                  <Icon className="w-4 h-4 shrink-0" />
                  {!collapsed && <span className="truncate">{item.label}</span>}
                </button>
              );
            })}
          </div>
        ))}
      </nav>

      {/* Footer Link to Landing */}
      <div className="p-2.5 border-t border-slate-200 dark:border-[#1B2232] shrink-0">
        <button
          type="button"
          onClick={() => handleNavigate('landing')}
          title={collapsed ? 'Landing Page' : undefined}
          className={`w-full flex items-center gap-2.5 px-2.5 py-2 rounded-lg text-xs font-medium text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-[#161C29] hover:text-slate-950 dark:hover:text-white transition-colors ${
            collapsed ? 'justify-center' : ''
          }`}
        >
          <Home className="w-4 h-4 shrink-0" />
          {!collapsed && <span>Back to Overview</span>}
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-[#090B10] text-slate-900 dark:text-slate-100">
      {page === 'landing' ? (
        <LandingPage />
      ) : (
        <div className="flex min-h-screen">
          {/* Desktop Sidebar */}
          <aside
            className={`hidden lg:flex flex-col shrink-0 border-r border-slate-200 dark:border-[#1B2232] bg-white dark:bg-[#0D1017] sticky top-0 h-screen transition-[width] duration-200 no-print ${
              sidebarCollapsed ? 'w-[68px]' : 'w-64'
            }`}
          >
            <SidebarContent collapsed={sidebarCollapsed} />
          </aside>

          {/* Mobile Drawer */}
          {mobileMenuOpen && (
            <div className="fixed inset-0 z-50 lg:hidden flex no-print">
              <div
                className="fixed inset-0 bg-black/60 backdrop-blur-xs"
                onClick={() => setMobileMenuOpen(false)}
              />
              <aside className="relative z-10 w-72 max-w-[85vw] bg-white dark:bg-[#0D1017] border-r border-slate-200 dark:border-[#1B2232] h-full flex flex-col">
                <button
                  type="button"
                  onClick={() => setMobileMenuOpen(false)}
                  aria-label="Close navigation menu"
                  className="absolute top-3 right-3 p-1.5 rounded-lg text-slate-400 hover:text-slate-900 dark:hover:text-white"
                >
                  <X className="w-4 h-4" />
                </button>
                <SidebarContent collapsed={false} />
              </aside>
            </div>
          )}

          {/* Main Workspace Area */}
          <div className="flex-1 min-w-0 flex flex-col">
            {/* Slim Top Header */}
            <header className="h-14 sticky top-0 z-30 border-b border-slate-200 dark:border-[#1B2232] bg-white/90 dark:bg-[#090B10]/90 backdrop-blur-md px-4 lg:px-6 flex items-center justify-between gap-3 no-print">
              <div className="flex items-center gap-3 min-w-0">
                <button
                  type="button"
                  onClick={() => setMobileMenuOpen(true)}
                  aria-label="Open menu"
                  className="lg:hidden p-1.5 rounded-lg text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-[#161C29]"
                >
                  <Menu className="w-5 h-5" />
                </button>
                <span className="text-sm font-semibold text-slate-900 dark:text-white truncate">
                  {PAGE_LABELS[page]}
                </span>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => setCommandOpen(true)}
                  className="hidden sm:inline-flex items-center gap-2 rounded-lg border border-slate-200 dark:border-[#242D40] bg-slate-50 dark:bg-[#10141D] px-3 py-1.5 text-xs text-slate-500 dark:text-slate-400 hover:border-indigo-500/60 transition-colors"
                >
                  <Search className="w-3.5 h-3.5" />
                  <span>Quick Jump</span>
                  <kbd className="font-mono text-[10px] px-1.5 py-0.5 rounded bg-white dark:bg-[#161C29] border border-slate-200 dark:border-[#242D40]">
                    ⌘K
                  </kbd>
                </button>

                <PWAInstallButton compact />

                <button
                  type="button"
                  onClick={() => updatePreferences({ theme: preferences.theme === 'dark' ? 'light' : 'dark' })}
                  aria-label="Toggle color theme"
                  className="p-2 rounded-lg border border-slate-200 dark:border-[#242D40] bg-slate-50 dark:bg-[#10141D] text-slate-600 dark:text-slate-300 hover:border-indigo-500/60 transition-colors"
                >
                  {preferences.theme === 'dark' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
                </button>

                {user ? (
                  <button
                    type="button"
                    onClick={() => handleNavigate('profile')}
                    className="inline-flex items-center gap-2 rounded-lg border border-slate-200 dark:border-[#242D40] bg-slate-50 dark:bg-[#10141D] px-2.5 py-1.5 text-xs font-medium text-slate-800 dark:text-slate-200 hover:border-indigo-500/60"
                  >
                    <span className="w-5 h-5 rounded-md bg-indigo-600 text-white text-[11px] font-semibold flex items-center justify-center">
                      {user.name.slice(0, 1).toUpperCase()}
                    </span>
                    <span className="hidden md:inline max-w-[110px] truncate">{user.name}</span>
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => setAuthModalOpen(true)}
                    className="rounded-lg bg-indigo-600 hover:bg-indigo-500 px-3 py-1.5 text-xs font-medium text-white transition-colors whitespace-nowrap shrink-0"
                  >
                    Sign In
                  </button>
                )}
              </div>
            </header>

            <main className="flex-1 p-4 lg:p-7 max-w-[1440px] w-full mx-auto">
              {renderPage()}
            </main>
          </div>
        </div>
      )}

      {/* Global Overlays */}
      <CommandPalette />
      <AuthModal />
      <OfflineIndicator />

      {/* Toast Stack */}
      {toasts.length > 0 && (
        <div
          aria-live="polite"
          className="fixed bottom-4 right-4 z-50 flex flex-col gap-2 max-w-sm w-[calc(100vw-2rem)] no-print"
        >
          {toasts.map((t) => (
            <div
              key={t.id}
              className={`rounded-xl border px-4 py-3 text-xs font-medium shadow-lg flex items-center justify-between gap-3 ${
                t.type === 'error'
                  ? 'border-rose-500/40 bg-rose-950/95 text-rose-100'
                  : t.type === 'success'
                  ? 'border-emerald-500/40 bg-emerald-950/95 text-emerald-100'
                  : 'border-[#242D40] bg-[#10141D]/95 text-slate-100'
              }`}
            >
              <span>{t.text}</span>
              <button
                type="button"
                onClick={() => dismissToast(t.id)}
                aria-label="Dismiss notification"
                className="text-slate-400 hover:text-white shrink-0"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
