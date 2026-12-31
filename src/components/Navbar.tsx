import React, { useEffect, useRef, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import {
  ChevronDown,
  Code2,
  Cpu,
  LayoutDashboard,
  LogIn,
  LogOut,
  Menu,
  Search,
  User,
  Wrench,
  X,
} from 'lucide-react';
import { LEARNING_MODULES } from '../data/curriculum';
import { useAuth } from '../context/AuthContext';
import { BrandLogo } from './BrandLogo';

interface NavbarProps {
  onOpenSearch: () => void;
}

export const Navbar: React.FC<NavbarProps> = ({ onOpenSearch }) => {
  const { user, isGuest, logout, exitGuestMode } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  const [openMenu, setOpenMenu] = useState<'learn' | 'ide' | null>(null);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [avatarFailed, setAvatarFailed] = useState(false);
  const navRef = useRef<HTMLElement>(null);

  useEffect(() => {
    setAvatarFailed(false);
  }, [user?.photoURL]);

  useEffect(() => {
    setOpenMenu(null);
    setMobileOpen(false);
  }, [location.pathname]);

  useEffect(() => {
    const onDocClick = (e: MouseEvent) => {
      if (navRef.current && !navRef.current.contains(e.target as Node)) {
        setOpenMenu(null);
      }
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setOpenMenu(null);
        setMobileOpen(false);
      }
    };
    document.addEventListener('mousedown', onDocClick);
    window.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onDocClick);
      window.removeEventListener('keydown', onKey);
    };
  }, []);

  const isActive = (prefix: string) =>
    prefix === '/home'
      ? location.pathname === '/home' || location.pathname === '/'
      : location.pathname.startsWith(prefix);

  const linkClass = (active: boolean) =>
    `inline-flex items-center gap-1.5 rounded-lg px-3 py-2 text-sm font-medium whitespace-nowrap shrink-0 transition ${
      active
        ? 'bg-[#FF9F1C]/15 text-[#FF9F1C] border border-[#FF9F1C]/35'
        : 'text-[#9BA1AE] hover:bg-[#111318] hover:text-[#F4F7FB] border border-transparent'
    }`;

  const handleSignOut = async () => {
    await logout();
    navigate('/', { replace: true });
  };

  const handleGoSignIn = () => {
    exitGuestMode();
    navigate('/', { replace: true });
  };

  return (
    <header
      ref={navRef}
      className="sticky top-0 z-40 border-b border-[#22262F] bg-[#07080A]/95 backdrop-blur-md"
    >
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-3 px-4 sm:px-6">
        {/* Zone 1: Brand */}
        <Link to="/home" className="shrink-0 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#FF9F1C] rounded-lg">
          <BrandLogo size="sm" />
        </Link>

        {/* Zone 2: Primary Desktop Navigation */}
        <nav className="hidden lg:flex items-center gap-1" aria-label="Main navigation">
          <Link to="/home" className={linkClass(isActive('/home'))}>
            Home
          </Link>

          {/* Learn Automation dropdown */}
          <div className="relative">
            <button
              type="button"
              onClick={() => setOpenMenu((m) => (m === 'learn' ? null : 'learn'))}
              aria-expanded={openMenu === 'learn'}
              className={linkClass(isActive('/modules') || isActive('/glossary'))}
            >
              Learn Automation
              <ChevronDown className={`h-3.5 w-3.5 transition-transform ${openMenu === 'learn' ? 'rotate-180' : ''}`} />
            </button>
            {openMenu === 'learn' && (
              <div className="absolute left-0 top-full mt-2 w-[340px] rounded-xl border border-[#22262F] bg-[#111318] p-2 shadow-2xl">
                <div className="mb-1 flex items-center justify-between px-2.5 py-1.5">
                  <span className="font-mono text-[10px] font-semibold uppercase tracking-widest text-[#9BA1AE]">
                    8 Structured Modules
                  </span>
                  <Link to="/modules" className="text-xs font-medium text-[#FF9F1C] hover:underline">
                    View All
                  </Link>
                </div>
                <div className="grid gap-0.5">
                  {LEARNING_MODULES.map((mod) => (
                    <Link
                      key={mod.id}
                      to={`/modules/${mod.id}`}
                      className="flex items-center justify-between rounded-lg px-2.5 py-2 text-sm text-[#F4F7FB] transition hover:bg-[#07080A]"
                    >
                      <span className="flex items-center gap-2.5 min-w-0">
                        <span className="font-mono text-xs text-[#FF9F1C]">{mod.number}</span>
                        <span className="truncate">{mod.title}</span>
                      </span>
                      <span className="ml-2 shrink-0 font-mono text-[10px] text-[#9BA1AE]">
                        {mod.lessons.length}
                      </span>
                    </Link>
                  ))}
                </div>
                <div className="mt-1.5 border-t border-[#22262F] pt-1.5">
                  <Link
                    to="/glossary"
                    className="block rounded-lg px-2.5 py-2 text-xs font-medium text-[#9BA1AE] hover:bg-[#07080A] hover:text-[#38BDF8]"
                  >
                    Engineering Glossary →
                  </Link>
                </div>
              </div>
            )}
          </div>

          {/* PLC Playground dropdown */}
          <div className="relative">
            <button
              type="button"
              onClick={() => setOpenMenu((m) => (m === 'ide' ? null : 'ide'))}
              aria-expanded={openMenu === 'ide'}
              className={linkClass(isActive('/playground') || isActive('/ide'))}
            >
              PLC Playground
              <ChevronDown className={`h-3.5 w-3.5 transition-transform ${openMenu === 'ide' ? 'rotate-180' : ''}`} />
            </button>
            {openMenu === 'ide' && (
              <div className="absolute left-0 top-full mt-2 w-72 rounded-xl border border-[#22262F] bg-[#111318] p-2 shadow-2xl">
                <Link
                  to="/ide/ladder"
                  className="flex items-start gap-3 rounded-lg p-2.5 transition hover:bg-[#07080A]"
                >
                  <div className="mt-0.5 rounded-md bg-[#38BDF8]/15 p-2 text-[#38BDF8]">
                    <Cpu className="h-4 w-4" />
                  </div>
                  <div>
                    <div className="text-sm font-semibold text-[#F4F7FB]">Ladder Logic IDE</div>
                    <div className="text-xs text-[#9BA1AE]">Visual rungs, branches, TON/CTU &amp; plant sim</div>
                  </div>
                </Link>
                <Link
                  to="/ide/st"
                  className="mt-1 flex items-start gap-3 rounded-lg p-2.5 transition hover:bg-[#07080A]"
                >
                  <div className="mt-0.5 rounded-md bg-[#FF9F1C]/15 p-2 text-[#FF9F1C]">
                    <Code2 className="h-4 w-4" />
                  </div>
                  <div>
                    <div className="text-sm font-semibold text-[#F4F7FB]">Structured Text IDE</div>
                    <div className="text-xs text-[#9BA1AE]">IEC 61131-3 editor, diagnostics &amp; interpreter</div>
                  </div>
                </Link>
                <Link
                  to="/playground"
                  className="mt-1.5 block border-t border-[#22262F] px-2.5 pt-2 pb-1 text-xs font-medium text-[#9BA1AE] hover:text-[#FF9F1C]"
                >
                  Playground Overview &amp; Saved Programs →
                </Link>
              </div>
            )}
          </div>

          <Link to="/projects" className={linkClass(isActive('/projects'))}>
            Projects
          </Link>
          <Link to="/quizzes" className={linkClass(isActive('/quizzes'))}>
            Quizzes
          </Link>
          <Link to="/dashboard" className={linkClass(isActive('/dashboard'))}>
            Dashboard
          </Link>
        </nav>

        {/* Zone 3: Search & Account */}
        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={onOpenSearch}
            aria-label="Search curriculum, projects, and glossary"
            className="inline-flex h-9 items-center gap-2 rounded-lg border border-[#22262F] bg-[#111318] px-2.5 text-sm text-[#9BA1AE] transition hover:border-[#38BDF8]/50 hover:text-[#F4F7FB] shrink-0"
          >
            <Search className="h-4 w-4" />
            <span className="hidden xl:inline text-xs">Search</span>
            <kbd className="hidden xl:inline rounded border border-[#22262F] bg-[#07080A] px-1.5 py-0.5 font-mono text-[10px] text-[#7E8594]">
              /
            </kbd>
          </button>

          {user ? (
            <div className="hidden sm:flex items-center gap-2">
              <Link
                to="/dashboard"
                className="inline-flex h-9 items-center gap-2 rounded-lg border border-[#22262F] bg-[#111318] px-2.5 text-xs font-medium text-[#F4F7FB] hover:border-[#FF9F1C]/50 whitespace-nowrap"
              >
                {user.photoURL && !avatarFailed ? (
                  <img
                    src={user.photoURL}
                    alt=""
                    referrerPolicy="no-referrer"
                    onError={() => setAvatarFailed(true)}
                    className="h-5 w-5 rounded-full object-cover ring-1 ring-[#38BDF8]/40"
                  />
                ) : (
                  <User className="h-3.5 w-3.5 text-[#38BDF8]" />
                )}
                <span className="max-w-[110px] truncate">{user.name}</span>
              </Link>
              <button
                type="button"
                onClick={handleSignOut}
                aria-label="Sign out"
                className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-[#22262F] bg-[#111318] text-[#9BA1AE] transition hover:border-[#FF9F1C]/50 hover:text-[#FF9F1C]"
              >
                <LogOut className="h-4 w-4" />
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={handleGoSignIn}
              className="hidden sm:inline-flex h-9 items-center gap-1.5 rounded-lg bg-[#FF9F1C] px-3.5 text-xs font-semibold text-[#07080A] transition hover:bg-[#FFB142] whitespace-nowrap shrink-0"
            >
              <LogIn className="h-3.5 w-3.5" />
              {isGuest ? 'Sign In' : 'Sign In'}
            </button>
          )}

          {/* Mobile Menu Toggle */}
          <button
            type="button"
            onClick={() => setMobileOpen((o) => !o)}
            aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
            aria-expanded={mobileOpen}
            className="inline-flex lg:hidden h-9 w-9 items-center justify-center rounded-lg border border-[#22262F] bg-[#111318] text-[#F4F7FB]"
          >
            {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="lg:hidden border-t border-[#22262F] bg-[#07080A] px-4 py-4 max-h-[80vh] overflow-y-auto">
          <div className="grid gap-1">
            <Link to="/home" className="rounded-lg px-3 py-2.5 text-sm font-medium text-[#F4F7FB] hover:bg-[#111318]">
              Home
            </Link>
            <Link to="/modules" className="rounded-lg px-3 py-2.5 text-sm font-medium text-[#F4F7FB] hover:bg-[#111318]">
              All 8 Learning Modules
            </Link>
            <div className="pl-3 grid gap-0.5 border-l border-[#22262F] ml-3 my-1">
              {LEARNING_MODULES.map((m) => (
                <Link
                  key={m.id}
                  to={`/modules/${m.id}`}
                  className="rounded-md px-2.5 py-1.5 text-xs text-[#9BA1AE] hover:bg-[#111318] hover:text-[#F4F7FB]"
                >
                  <span className="font-mono text-[#FF9F1C] mr-2">{m.number}</span>
                  {m.shortTitle}
                </Link>
              ))}
            </div>
            <Link to="/ide/ladder" className="flex items-center gap-2 rounded-lg px-3 py-2.5 text-sm font-medium text-[#38BDF8] hover:bg-[#111318]">
              <Cpu className="h-4 w-4" /> Ladder Logic IDE
            </Link>
            <Link to="/ide/st" className="flex items-center gap-2 rounded-lg px-3 py-2.5 text-sm font-medium text-[#FF9F1C] hover:bg-[#111318]">
              <Code2 className="h-4 w-4" /> Structured Text IDE
            </Link>
            <Link to="/projects" className="flex items-center gap-2 rounded-lg px-3 py-2.5 text-sm font-medium text-[#F4F7FB] hover:bg-[#111318]">
              <Wrench className="h-4 w-4" /> Practical Projects
            </Link>
            <Link to="/quizzes" className="rounded-lg px-3 py-2.5 text-sm font-medium text-[#F4F7FB] hover:bg-[#111318]">
              Quizzes
            </Link>
            <Link to="/glossary" className="rounded-lg px-3 py-2.5 text-sm font-medium text-[#F4F7FB] hover:bg-[#111318]">
              Glossary
            </Link>
            <Link to="/dashboard" className="flex items-center gap-2 rounded-lg px-3 py-2.5 text-sm font-medium text-[#F4F7FB] hover:bg-[#111318]">
              <LayoutDashboard className="h-4 w-4" /> My Dashboard
            </Link>
          </div>
          <div className="mt-4 border-t border-[#22262F] pt-3">
            {user ? (
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2 text-xs text-[#9BA1AE]">
                  {user.photoURL && !avatarFailed ? (
                    <img
                      src={user.photoURL}
                      alt=""
                      referrerPolicy="no-referrer"
                      onError={() => setAvatarFailed(true)}
                      className="h-5 w-5 rounded-full object-cover ring-1 ring-[#38BDF8]/40"
                    />
                  ) : (
                    <User className="h-3.5 w-3.5 text-[#38BDF8]" />
                  )}
                  <span>
                    Signed in as <span className="font-semibold text-[#F4F7FB]">{user.name}</span>
                  </span>
                </div>
                <button
                  type="button"
                  onClick={handleSignOut}
                  className="rounded-lg border border-[#22262F] bg-[#111318] px-3 py-1.5 text-xs font-medium text-[#FF9F1C]"
                >
                  Sign Out
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={handleGoSignIn}
                className="w-full rounded-lg bg-[#FF9F1C] px-4 py-2.5 text-sm font-semibold text-[#07080A]"
              >
                Sign In / Create Account
              </button>
            )}
          </div>
        </div>
      )}
    </header>
  );
};
