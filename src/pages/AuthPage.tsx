import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { AnimatePresence, motion } from 'motion/react';
import {
  AlertCircle,
  ArrowRight,
  Compass,
  CheckCircle2,
  Eye,
  EyeOff,
  KeyRound,
  Loader2,
  Lock,
  Mail,
  User,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { api, ApiError } from '../utils/api';
import { BrandLogo } from '../components/BrandLogo';
import { LogicCoreAnimation } from '../components/LogicCoreAnimation';

type AuthMode = 'login' | 'register' | 'forgot' | 'reset';

interface ShowcaseSlide {
  index: string;
  label: string;
  headlineTop: string;
  headlineBottom: string;
  description: string;
}

const SHOWCASE_SLIDES: ShowcaseSlide[] = [
  {
    index: '01',
    label: 'Virtual PLC Laboratory',
    headlineTop: 'Learn Automation,',
    headlineBottom: 'Build Real Logic.',
    description: 'Eight structured modules covering PLCs, Ladder Logic, Structured Text, SCADA, HMI, and industrial drives.',
  },
  {
    index: '02',
    label: 'Dual IEC 61131-3 IDEs',
    headlineTop: 'Program in Ladder,',
    headlineBottom: 'Master Structured Text.',
    description: 'Edit visual rungs or write structured code and execute deterministic scan cycles right in your browser.',
  },
  {
    index: '03',
    label: 'Interactive Plant Sims',
    headlineTop: 'Simulate Processes,',
    headlineBottom: 'Verify Every Sequence.',
    description: 'Test eight practical automation projects across motors, conveyors, tanks, traffic lights, and sorters.',
  },
];

const GoogleMark: React.FC = () => (
  <svg className="h-[18px] w-[18px] shrink-0" viewBox="0 0 24 24" aria-hidden="true">
    <path
      fill="#4285F4"
      d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
    />
    <path
      fill="#34A853"
      d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
    />
    <path
      fill="#FBBC05"
      d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l3.66-2.84z"
    />
    <path
      fill="#EA4335"
      d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
    />
  </svg>
);

export const AuthPage: React.FC = () => {
  const { login, loginWithGoogle, register, enterGuestMode } = useAuth();
  const navigate = useNavigate();

  const [mode, setMode] = useState<AuthMode>('login');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [resetCode, setResetCode] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [googleLoading, setGoogleLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [activeSlide, setActiveSlide] = useState(0);

  const busy = submitting || googleLoading;
  const slide = SHOWCASE_SLIDES[activeSlide];

  useEffect(() => {
    const timer = window.setInterval(() => {
      setActiveSlide((prev) => (prev + 1) % SHOWCASE_SLIDES.length);
    }, 5500);
    return () => window.clearInterval(timer);
  }, []);

  const switchMode = (next: AuthMode) => {
    setMode(next);
    setError(null);
    setNotice(null);
    setShowPassword(false);
  };

  const handleGoogleSignIn = async () => {
    setError(null);
    setNotice(null);
    setGoogleLoading(true);
    try {
      await loginWithGoogle();
      navigate('/home', { replace: true });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to sign in with Google. Please try again.');
    } finally {
      setGoogleLoading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setNotice(null);

    const trimmedEmail = email.trim().toLowerCase();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)) {
      setError('Please enter a valid email address.');
      return;
    }

    if (mode === 'login') {
      if (!password) {
        setError('Please enter your password.');
        return;
      }
      setSubmitting(true);
      try {
        await login(trimmedEmail, password);
        navigate('/home', { replace: true });
      } catch (err) {
        setError(err instanceof ApiError ? err.message : 'Unable to sign in. Please try again.');
      } finally {
        setSubmitting(false);
      }
      return;
    }

    if (mode === 'register') {
      if (name.trim().length < 2) {
        setError('Please enter your full name (at least 2 characters).');
        return;
      }
      if (password.length < 8) {
        setError('Password must be at least 8 characters long.');
        return;
      }
      if (password !== confirmPassword) {
        setError('Passwords do not match.');
        return;
      }
      setSubmitting(true);
      try {
        await register(name.trim(), trimmedEmail, password);
        navigate('/home', { replace: true });
      } catch (err) {
        setError(err instanceof ApiError ? err.message : 'Unable to create account. Please try again.');
      } finally {
        setSubmitting(false);
      }
      return;
    }

    if (mode === 'forgot') {
      setSubmitting(true);
      try {
        const res = await api.forgotPassword(trimmedEmail);
        setNotice(res.message);
      } catch (err) {
        setError(err instanceof ApiError ? err.message : 'Unable to process reset request.');
      } finally {
        setSubmitting(false);
      }
      return;
    }

    if (mode === 'reset') {
      if (resetCode.trim().length < 6) {
        setError('Please enter the verification code.');
        return;
      }
      if (password.length < 8) {
        setError('New password must be at least 8 characters long.');
        return;
      }
      setSubmitting(true);
      try {
        const res = await api.resetPassword(trimmedEmail, resetCode.trim(), password);
        setNotice(res.message);
        setPassword('');
        setResetCode('');
        setMode('login');
      } catch (err) {
        setError(err instanceof ApiError ? err.message : 'Unable to reset password.');
      } finally {
        setSubmitting(false);
      }
    }
  };

  const handleGuest = () => {
    enterGuestMode();
    navigate('/home', { replace: true });
  };

  const inputBaseClass =
    'w-full rounded-xl border border-[#22262F] bg-[#181B22]/90 py-3 pl-10 pr-3.5 text-sm text-[#F4F7FB] placeholder-[#7E8594] transition focus:border-[#FF9F1C] focus:bg-[#0C0E12] focus:outline-none focus:ring-2 focus:ring-[#FF9F1C]/20';

  return (
    <div className="relative flex min-h-screen w-full items-center justify-center overflow-hidden bg-[#07080A] px-4 py-6 sm:px-6 lg:py-8">
      {/* Preserved ambient wash and animated PLC Logic Core background */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_22%_30%,rgba(255,159,28,0.08),transparent_56%),radial-gradient(ellipse_at_82%_74%,rgba(56,189,248,0.06),transparent_52%)]"
      />
      <LogicCoreAnimation variant="auth" />

      {/* Unified split-card shell matching the reference layout */}
      <div className="relative z-10 w-full max-w-[1040px] overflow-hidden rounded-[24px] border border-[#22262F] bg-[#111318]/94 p-2.5 shadow-[0_32px_96px_rgba(0,0,0,0.8)] sm:p-3.5 lg:grid lg:min-h-[620px] lg:grid-cols-2 lg:gap-0">
        {/* Left inset typographic showcase panel (photo-free, subtle transparency lets animation breathe) */}
        <section
          aria-label="Automation Hub overview"
          className="relative hidden flex-col justify-between overflow-hidden rounded-[18px] border border-[#22262F]/90 bg-[#0A0C10]/78 p-7 lg:flex lg:p-8"
        >
          {/* Subtle non-pictorial architectural surface: fine hairline grid + restrained amber vignette */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 bg-engineering-grid opacity-55"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_18%_12%,rgba(255,159,28,0.14),transparent_48%),radial-gradient(circle_at_85%_88%,rgba(255,159,28,0.08),transparent_46%),linear-gradient(180deg,rgba(7,8,10,0.22)_0%,rgba(7,8,10,0.58)_55%,rgba(7,8,10,0.92)_100%)]"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-[#FF9F1C]/55 to-transparent"
          />

          {/* Top bar: brand wordmark + pill guest action button */}
          <div className="relative z-10 flex items-center justify-between gap-4">
            <BrandLogo size="sm" />
            <button
              type="button"
              onClick={handleGuest}
              disabled={busy}
              className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/[0.06] px-4 py-1.5 text-xs font-medium text-[#F4F7FB] transition hover:border-[#FF9F1C]/60 hover:bg-[#FF9F1C]/12 hover:text-[#FF9F1C] disabled:opacity-60"
            >
              <span>Explore as Guest</span>
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          </div>

          {/* Balanced center typography & minimal unboxed platform summary (no photo/illustration) */}
          <div className="relative z-10 my-auto py-8">
            <AnimatePresence mode="wait">
              <motion.div
                key={slide.index}
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -8 }}
                transition={{ duration: 0.28, ease: 'easeOut' }}
                className="flex flex-col items-start"
              >
                <span className="font-mono text-[11px] font-medium uppercase tracking-[0.22em] text-[#FF9F1C]">
                  {slide.index} · {slide.label}
                </span>
                <p className="mt-4 max-w-sm text-sm leading-relaxed text-[#9BA1AE]">
                  {slide.description}
                </p>
              </motion.div>
            </AnimatePresence>

            {/* Quiet hairline key specs strip to keep panel grounded & purposeful */}
            <dl className="mt-8 grid grid-cols-3 divide-x divide-[#22262F] border-t border-b border-[#22262F] py-4">
              <div className="pr-4">
                <dt className="font-mono text-[10px] uppercase tracking-wider text-[#7E8594]">Modules</dt>
                <dd className="mt-1 font-display text-xl font-bold tabular-nums text-[#F4F7FB]">8</dd>
              </div>
              <div className="px-4">
                <dt className="font-mono text-[10px] uppercase tracking-wider text-[#7E8594]">PLC IDEs</dt>
                <dd className="mt-1 font-display text-xl font-bold text-[#FF9F1C]">LD &amp; ST</dd>
              </div>
              <div className="pl-4">
                <dt className="font-mono text-[10px] uppercase tracking-wider text-[#7E8594]">Projects</dt>
                <dd className="mt-1 font-display text-xl font-bold tabular-nums text-[#F4F7FB]">8 Live</dd>
              </div>
            </dl>
          </div>

          {/* Bottom centered two-line tagline + 3-segment carousel indicator matching screenshot */}
          <div className="relative z-10 flex flex-col items-center text-center">
            <AnimatePresence mode="wait">
              <motion.h2
                key={slide.index}
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -6 }}
                transition={{ duration: 0.25, ease: 'easeOut' }}
                className="font-display text-[28px] font-semibold leading-[1.2] tracking-[-0.02em] text-[#F4F7FB]"
              >
                {slide.headlineTop}
                <br />
                <span className="text-white">{slide.headlineBottom}</span>
              </motion.h2>
            </AnimatePresence>

            <div className="mt-6 flex items-center gap-2.5" role="tablist" aria-label="Platform highlights">
              {SHOWCASE_SLIDES.map((item, idx) => {
                const isActive = idx === activeSlide;
                return (
                  <button
                    key={item.index}
                    type="button"
                    role="tab"
                    aria-selected={isActive}
                    aria-label={`Highlight ${item.index}: ${item.label}`}
                    onClick={() => setActiveSlide(idx)}
                    className={`h-1 rounded-full transition-all duration-300 ${
                      isActive
                        ? 'w-10 bg-[#FF9F1C]'
                        : 'w-6 bg-white/20 hover:bg-white/40'
                    }`}
                  />
                );
              })}
            </div>
          </div>
        </section>

        {/* Right panel: Spacious sign-in / registration form */}
        <section className="flex flex-col justify-center px-4 py-6 sm:px-8 sm:py-8 lg:px-12 lg:py-10">
          {/* Compact mobile/tablet brand header (hidden on lg where left panel displays brand) */}
          <div className="mb-6 flex items-center justify-between gap-3 border-b border-[#22262F] pb-4 lg:hidden">
            <BrandLogo size="sm" />
            <button
              type="button"
              onClick={handleGuest}
              disabled={busy}
              className="inline-flex shrink-0 items-center gap-1 rounded-full border border-[#22262F] bg-[#181B22] px-3 py-1.5 text-xs font-medium text-[#F4F7FB] transition hover:border-[#FF9F1C]/60 hover:text-[#FF9F1C] disabled:opacity-60"
            >
              <span>Guest</span>
              <ArrowRight className="h-3 w-3" aria-hidden="true" />
            </button>
          </div>

          <div className="mx-auto w-full max-w-[400px]">
            <AnimatePresence mode="wait">
              <motion.div
                key={mode}
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -6 }}
                transition={{ duration: 0.18, ease: 'easeOut' }}
              >
                {/* Heading + inline mode switcher directly below (matching screenshot hierarchy) */}
                <h1 className="font-display text-3xl font-bold tracking-[-0.025em] text-white sm:text-[34px]">
                  {mode === 'login' && 'Sign in'}
                  {mode === 'register' && 'Create an account'}
                  {mode === 'forgot' && 'Reset password'}
                  {mode === 'reset' && 'Enter reset code'}
                </h1>

                <p className="mt-2 text-sm text-[#9BA1AE]">
                  {mode === 'login' && (
                    <>
                      New to Automation Hub?{' '}
                      <button
                        type="button"
                        onClick={() => switchMode('register')}
                        className="font-medium text-[#FF9F1C] underline underline-offset-4 transition hover:text-[#FFB142]"
                      >
                        Create an account
                      </button>
                    </>
                  )}
                  {mode === 'register' && (
                    <>
                      Already have an account?{' '}
                      <button
                        type="button"
                        onClick={() => switchMode('login')}
                        className="font-medium text-[#FF9F1C] underline underline-offset-4 transition hover:text-[#FFB142]"
                      >
                        Log in
                      </button>
                    </>
                  )}
                  {mode === 'forgot' && (
                    <>
                      Remembered your password?{' '}
                      <button
                        type="button"
                        onClick={() => switchMode('login')}
                        className="font-medium text-[#FF9F1C] underline underline-offset-4 transition hover:text-[#FFB142]"
                      >
                        Log in
                      </button>
                    </>
                  )}
                  {mode === 'reset' && (
                    <>
                      Need a new code?{' '}
                      <button
                        type="button"
                        onClick={() => switchMode('forgot')}
                        className="font-medium text-[#FF9F1C] underline underline-offset-4 transition hover:text-[#FFB142]"
                      >
                        Request again
                      </button>
                    </>
                  )}
                </p>

                {error && (
                  <div
                    role="alert"
                    className="mt-5 flex items-start gap-2.5 rounded-xl border border-[#FF9F1C]/40 bg-[#FF9F1C]/10 px-3.5 py-2.5 text-xs text-[#F4F7FB]"
                  >
                    <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-[#FF9F1C]" aria-hidden="true" />
                    <span>{error}</span>
                  </div>
                )}

                {notice && (
                  <div
                    role="status"
                    className="mt-5 flex items-start gap-2.5 rounded-xl border border-white/20 bg-white/[0.06] px-3.5 py-2.5 text-xs text-[#F4F7FB]"
                  >
                    <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#FF9F1C]" aria-hidden="true" />
                    <span>{notice}</span>
                  </div>
                )}

                <form onSubmit={handleSubmit} className="mt-7 space-y-4" noValidate>
                  {mode === 'register' && (
                    <div>
                      <label htmlFor="auth-name" className="sr-only">
                        Full Name
                      </label>
                      <div className="relative">
                        <User
                          className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#7E8594]"
                          aria-hidden="true"
                        />
                        <input
                          id="auth-name"
                          type="text"
                          autoComplete="name"
                          value={name}
                          onChange={(e) => setName(e.target.value)}
                          placeholder="Full name"
                          className={inputBaseClass}
                        />
                      </div>
                    </div>
                  )}

                  <div>
                    <label htmlFor="auth-email" className="sr-only">
                      Email Address
                    </label>
                    <div className="relative">
                      <Mail
                        className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#7E8594]"
                        aria-hidden="true"
                      />
                      <input
                        id="auth-email"
                        type="email"
                        autoComplete="email"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        placeholder="Email"
                        className={inputBaseClass}
                      />
                    </div>
                  </div>

                  {mode === 'reset' && (
                    <div>
                      <label htmlFor="auth-code" className="sr-only">
                        Verification Code
                      </label>
                      <div className="relative">
                        <KeyRound
                          className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#7E8594]"
                          aria-hidden="true"
                        />
                        <input
                          id="auth-code"
                          type="text"
                          value={resetCode}
                          onChange={(e) => setResetCode(e.target.value)}
                          placeholder="8-character verification code"
                          className={`${inputBaseClass} font-mono uppercase`}
                        />
                      </div>
                    </div>
                  )}

                  {(mode === 'login' || mode === 'register' || mode === 'reset') && (
                    <div className={mode === 'register' ? 'grid grid-cols-1 gap-3 sm:grid-cols-2' : ''}>
                      <div>
                        <label htmlFor="auth-password" className="sr-only">
                          {mode === 'reset' ? 'New Password' : 'Password'}
                        </label>
                        <div className="relative">
                          <Lock
                            className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#7E8594]"
                            aria-hidden="true"
                          />
                          <input
                            id="auth-password"
                            type={showPassword ? 'text' : 'password'}
                            autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
                            value={password}
                            onChange={(e) => setPassword(e.target.value)}
                            placeholder={mode === 'reset' ? 'New password' : mode === 'register' ? 'Password' : 'Enter your password'}
                            className={`${inputBaseClass} pr-10`}
                          />
                          <button
                            type="button"
                            onClick={() => setShowPassword((s) => !s)}
                            aria-label={showPassword ? 'Hide password' : 'Show password'}
                            className="absolute right-3 top-1/2 -translate-y-1/2 text-[#7E8594] transition hover:text-[#F4F7FB]"
                          >
                            {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                          </button>
                        </div>
                      </div>

                      {mode === 'register' && (
                        <div>
                          <label htmlFor="auth-confirm" className="sr-only">
                            Confirm Password
                          </label>
                          <div className="relative">
                            <Lock
                              className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#7E8594]"
                              aria-hidden="true"
                            />
                            <input
                              id="auth-confirm"
                              type={showPassword ? 'text' : 'password'}
                              autoComplete="new-password"
                              value={confirmPassword}
                              onChange={(e) => setConfirmPassword(e.target.value)}
                              placeholder="Confirm"
                              className={inputBaseClass}
                            />
                          </div>
                        </div>
                      )}
                    </div>
                  )}

                  {mode === 'login' && (
                    <div className="flex justify-end pt-0.5 text-xs">
                      <button
                        type="button"
                        onClick={() => switchMode('forgot')}
                        className="font-medium text-[#FF9F1C] transition hover:text-[#FFB142] hover:underline"
                      >
                        Forgot password?
                      </button>
                    </div>
                  )}

                  {mode === 'forgot' && (
                    <div className="flex justify-end pt-0.5 text-xs">
                      <button
                        type="button"
                        onClick={() => switchMode('reset')}
                        className="font-medium text-[#FF9F1C] transition hover:text-[#FFB142] hover:underline"
                      >
                        Have a verification code?
                      </button>
                    </div>
                  )}

                  {mode === 'reset' && (
                    <div className="flex justify-start pt-0.5 text-xs">
                      <button
                        type="button"
                        onClick={() => switchMode('login')}
                        className="text-[#9BA1AE] transition hover:text-[#F4F7FB]"
                      >
                        ← Back to Sign in
                      </button>
                    </div>
                  )}

                  <button
                    type="submit"
                    disabled={busy}
                    className="mt-2 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#FF9F1C] px-4 py-3 text-sm font-semibold text-[#07080A] shadow-[0_8px_24px_rgba(255,159,28,0.22)] transition hover:bg-[#FFB142] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#FF9F1C] focus-visible:ring-offset-2 focus-visible:ring-offset-[#111318] disabled:cursor-not-allowed disabled:opacity-65"
                  >
                    <span>
                      {submitting
                        ? 'Please wait...'
                        : mode === 'login'
                          ? 'Sign in'
                          : mode === 'register'
                            ? 'Create account'
                            : mode === 'forgot'
                              ? 'Request reset code'
                              : 'Update password'}
                    </span>
                  </button>
                </form>

                {(mode === 'login' || mode === 'register') && (
                  <>
                    <div className="my-6 flex items-center gap-3" aria-hidden="true">
                      <span className="h-px flex-1 bg-[#22262F]" />
                      <span className="text-xs text-[#7E8594]">
                        {mode === 'register' ? 'Or register with' : 'Or sign in with'}
                      </span>
                      <span className="h-px flex-1 bg-[#22262F]" />
                    </div>

                    {/* Side-by-side outlined provider buttons matching screenshot */}
                    <div className="grid grid-cols-2 gap-3">
                      <button
                        type="button"
                        onClick={handleGoogleSignIn}
                        disabled={busy}
                        aria-label="Continue with Google"
                        className="inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-xl border border-[#2A2F3A] bg-transparent px-3 py-2.5 text-sm font-medium text-[#F4F7FB] transition hover:border-[#FF9F1C]/60 hover:bg-white/[0.04] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#FF9F1C] disabled:cursor-not-allowed disabled:opacity-65 sm:gap-2.5 sm:px-4"
                      >
                        {googleLoading ? (
                          <Loader2 className="h-[18px] w-[18px] animate-spin text-[#FF9F1C]" aria-hidden="true" />
                        ) : (
                          <GoogleMark />
                        )}
                        <span>{googleLoading ? 'Connecting...' : 'Google'}</span>
                      </button>

                      <button
                        type="button"
                        onClick={handleGuest}
                        disabled={busy}
                        aria-label="Explore as Guest"
                        className="inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-xl border border-[#2A2F3A] bg-transparent px-3 py-2.5 text-sm font-medium text-[#F4F7FB] transition hover:border-white/35 hover:bg-white/[0.04] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#FF9F1C] disabled:cursor-not-allowed disabled:opacity-65 sm:px-4"
                      >
                        <Compass className="h-[17px] w-[17px] shrink-0 text-[#FF9F1C]" aria-hidden="true" />
                        <span className="sm:hidden">Guest</span>
                        <span className="hidden sm:inline">Guest access</span>
                      </button>
                    </div>

                    <p className="mt-4 text-center text-[11px] leading-snug text-[#7E8594]">
                      Google syncs progress &amp; PLC programs to the cloud. Guest saves locally.
                    </p>
                  </>
                )}
              </motion.div>
            </AnimatePresence>
          </div>
        </section>
      </div>
    </div>
  );
};
