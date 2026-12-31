import React, { useEffect, useState } from 'react';
import { BrowserRouter, Link, Navigate, Route, Routes, useLocation } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';
import { CursorBackground } from './components/CursorBackground';
import { Navbar } from './components/Navbar';
import { SearchModal } from './components/SearchModal';
import { BrandLogo } from './components/BrandLogo';
import { ErrorBoundary } from './components/ErrorBoundary';
import { AuthPage } from './pages/AuthPage';
import { HomePage } from './pages/HomePage';
import { ModulesPage } from './pages/ModulesPage';
import { PlaygroundHubPage } from './pages/PlaygroundHubPage';
import { LadderIdePage } from './pages/LadderIdePage';
import { StructuredTextIdePage } from './pages/StructuredTextIdePage';
import { ProjectsPage } from './pages/ProjectsPage';
import { QuizzesPage } from './pages/QuizzesPage';
import { DashboardPage } from './pages/DashboardPage';
import { GlossaryPage } from './pages/GlossaryPage';

const ScrollToTop: React.FC = () => {
  const { pathname } = useLocation();
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [pathname]);
  return null;
};

const AppShell: React.FC = () => {
  const { user, isGuest, loading } = useAuth();
  const location = useLocation();
  const [searchOpen, setSearchOpen] = useState(false);

  const hasAccess = Boolean(user || isGuest);
  const isAuthScreen = (location.pathname === '/' || location.pathname === '/auth') && !hasAccess;
  const isIdeRoute = location.pathname.startsWith('/ide/');

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (isAuthScreen) return;
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || (e.target as HTMLElement | null)?.isContentEditable) {
        return;
      }
      if (e.key === '/' || ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k')) {
        e.preventDefault();
        setSearchOpen(true);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [isAuthScreen]);

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#07080A] text-[#F4F7FB]">
        <div className="flex flex-col items-center gap-3">
          <BrandLogo size="md" />
          <span className="font-mono text-xs text-[#9BA1AE]">Initializing workspace...</span>
        </div>
      </div>
    );
  }

  return (
    <div className="relative flex min-h-screen flex-col bg-[#07080A] text-[#F4F7FB]">
      <CursorBackground />
      <ScrollToTop />

      {!isAuthScreen && <Navbar onOpenSearch={() => setSearchOpen(true)} />}

      <main className="relative z-10 flex-1">
        <Routes>
          <Route
            path="/"
            element={hasAccess ? <Navigate to="/home" replace /> : <AuthPage />}
          />
          <Route path="/auth" element={hasAccess ? <Navigate to="/home" replace /> : <AuthPage />} />
          <Route path="/home" element={<HomePage />} />
          <Route path="/modules" element={<ModulesPage />} />
          <Route path="/modules/:trackId" element={<ModulesPage />} />
          <Route path="/modules/:trackId/:lessonId" element={<ModulesPage />} />
          <Route path="/playground" element={<PlaygroundHubPage />} />
          <Route path="/ide/ladder" element={<LadderIdePage />} />
          <Route path="/ide/st" element={<StructuredTextIdePage />} />
          <Route path="/projects" element={<ProjectsPage />} />
          <Route path="/projects/:projectId" element={<ProjectsPage />} />
          <Route path="/quizzes" element={<QuizzesPage />} />
          <Route path="/glossary" element={<GlossaryPage />} />
          <Route path="/dashboard" element={<DashboardPage />} />
          <Route path="*" element={<Navigate to={hasAccess ? '/home' : '/'} replace />} />
        </Routes>
      </main>

      {!isAuthScreen && !isIdeRoute && (
        <footer className="relative z-10 border-t border-[#22262F] bg-[#07080A]/95">
          <div className="mx-auto flex max-w-7xl flex-col justify-between gap-6 px-4 py-8 sm:flex-row sm:items-center sm:px-6">
            <div>
              <BrandLogo size="sm" />
              <p className="mt-2 max-w-sm text-xs text-[#9BA1AE]">
                Virtual industrial automation learning platform and deterministic PLC simulator for educational use (not connected to physical machinery).
              </p>
            </div>
            <div className="flex flex-wrap gap-x-6 gap-y-2 text-xs text-[#9BA1AE]">
              <Link to="/modules" className="hover:text-[#FF9F1C]">Modules</Link>
              <Link to="/ide/ladder" className="hover:text-[#38BDF8]">Ladder IDE</Link>
              <Link to="/ide/st" className="hover:text-[#FF9F1C]">Structured Text IDE</Link>
              <Link to="/projects" className="hover:text-[#F4F7FB]">Projects</Link>
              <Link to="/quizzes" className="hover:text-[#F4F7FB]">Quizzes</Link>
              <Link to="/glossary" className="hover:text-[#F4F7FB]">Glossary</Link>
              <Link to="/dashboard" className="hover:text-[#F4F7FB]">Dashboard</Link>
            </div>
          </div>
        </footer>
      )}

      <SearchModal open={searchOpen} onClose={() => setSearchOpen(false)} />
    </div>
  );
};

export default function App() {
  return (
    <ErrorBoundary>
      <BrowserRouter>
        <AuthProvider>
          <AppShell />
        </AuthProvider>
      </BrowserRouter>
    </ErrorBoundary>
  );
}
