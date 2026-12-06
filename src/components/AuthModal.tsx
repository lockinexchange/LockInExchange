'use client';

import { useState } from 'react';
import Link from 'next/link';
import {
  AlertCircle,
  CheckCircle2,
  Eye,
  EyeOff,
  Loader2,
  Mail,
  X,
} from 'lucide-react';
import { useAuth } from '@/components/AuthContext';
import { trackEvent } from '@/lib/analytics/events';

export function AuthModal() {
  const {
    modalOpen,
    modalMode,
    modalReasonTitle,
    modalReasonText,
    providers,
    closeAuthModal,
    setModalMode,
    signInWithEmail,
    signUpWithEmail,
    sendPasswordReset,
    signInWithOAuth,
  } = useAuth();

  const [fullName, setFullName] = useState('');
  const [displayName, setDisplayName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [acceptedTerms, setAcceptedTerms] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [info, setInfo] = useState<string | null>(null);

  const isInAppBrowser =
    typeof navigator !== 'undefined' &&
    /FBAN|FBAV|Instagram|Line\/|MicroMessenger/i.test(navigator.userAgent);

  if (!modalOpen) return null;

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setInfo(null);

    if (modalMode === 'forgot') {
      if (!email.trim()) {
        setError('Please enter your email address.');
        return;
      }
      setBusy(true);
      const res = await sendPasswordReset(email);
      setBusy(false);
      if (!res.ok) {
        setError(res.error || 'Could not send recovery email.');
      } else {
        setInfo(
          'If an account exists for that email, a password recovery link has been sent. Please check your inbox.'
        );
      }
      return;
    }

    if (modalMode === 'signup') {
      if (!fullName.trim()) {
        setError('Please enter your full name.');
        return;
      }
      if (password.length < 8) {
        setError('Password must be at least 8 characters.');
        return;
      }
      if (!acceptedTerms) {
        setError('Please accept the Terms of Service and Privacy Policy to continue.');
        return;
      }
      setBusy(true);
      const res = await signUpWithEmail({ fullName, displayName, email, password });
      setBusy(false);
      if (!res.ok) {
        setError(res.error || 'Could not create account.');
      } else if (res.needsEmailVerification) {
        setInfo(
          'Account created! Please check your email inbox and click the verification link to complete sign-in.'
        );
      }
      return;
    }

    // Sign in
    setBusy(true);
    const res = await signInWithEmail(email, password);
    setBusy(false);
    if (!res.ok) {
      setError(res.error || 'Sign-in failed.');
    }
  }

  async function handleSocial(provider: 'google' | 'facebook') {
    setError(null);
    setInfo(null);
    setBusy(true);
    trackEvent('sign_in_method_selected', { authentication_method: provider });
    const res = await signInWithOAuth(provider);
    setBusy(false);
    if (!res.ok) {
      setError(res.error || `Could not continue with ${provider}.`);
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#0B1120]/60 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="babbal-auth-heading"
    >
      <div className="relative w-full max-w-md overflow-hidden rounded-3xl bg-white shadow-2xl ring-1 ring-slate-200">
        <button
          type="button"
          onClick={closeAuthModal}
          aria-label="Close sign-in dialog"
          className="absolute right-4 top-4 rounded-xl p-1.5 text-slate-400 transition hover:bg-slate-100 hover:text-slate-700"
        >
          <X className="h-5 w-5" />
        </button>

        <div className="p-6 sm:p-7">
          <div className="pr-8">
            <span className="inline-block rounded-full bg-teal-50 px-2.5 py-0.5 font-mono text-[10px] font-bold uppercase tracking-wider text-teal-800">
              100% Cashless Community
            </span>
            <h2
              id="babbal-auth-heading"
              className="font-display mt-2 text-2xl font-extrabold text-[#0B1120]"
            >
              {modalReasonTitle || 'Welcome to Babbal Exchange'}
            </h2>
            <p className="mt-1 text-xs leading-relaxed text-slate-600">
              {modalReasonText ||
                'Find what you need, exchange what you have and discover a better way to share useful things.'}
            </p>
          </div>

          {/* Mode Switcher */}
          {modalMode !== 'forgot' && (
            <div className="mt-5 grid grid-cols-2 rounded-xl bg-slate-100 p-1 text-xs font-bold">
              <button
                type="button"
                onClick={() => {
                  setModalMode('signin');
                  setError(null);
                  setInfo(null);
                }}
                className={`rounded-lg py-2 transition ${
                  modalMode === 'signin'
                    ? 'bg-white text-[#0B1120] shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Sign In
              </button>
              <button
                type="button"
                onClick={() => {
                  setModalMode('signup');
                  setError(null);
                  setInfo(null);
                }}
                className={`rounded-lg py-2 transition ${
                  modalMode === 'signup'
                    ? 'bg-white text-[#0B1120] shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Create Account
              </button>
            </div>
          )}

          {/* Social Sign-In Buttons — shown ONLY when provider is genuinely enabled */}
          {modalMode !== 'forgot' && (providers.google || providers.facebook) && (
            <div className="mt-4 space-y-2.5">
              {isInAppBrowser && providers.google && (
                <p className="rounded-xl bg-amber-50 px-3 py-2 text-[11px] font-medium text-amber-900 ring-1 ring-amber-200">
                  Opened inside Facebook or Instagram? For <strong>Google Sign-In</strong>, tap{' '}
                  <strong>⋯ → Open in Browser</strong>, or sign in right here with Facebook or Email.
                </p>
              )}
              {providers.google && (
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => handleSocial('google')}
                  className="flex w-full items-center justify-center gap-2.5 rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-xs font-bold text-slate-800 shadow-sm transition hover:bg-slate-50 disabled:opacity-50"
                >
                  <svg className="h-4 w-4" viewBox="0 0 24 24" aria-hidden="true">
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
                      d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"
                    />
                    <path
                      fill="#EA4335"
                      d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
                    />
                  </svg>
                  Continue with Google
                </button>
              )}

              {providers.facebook && (
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => handleSocial('facebook')}
                  className="flex w-full items-center justify-center gap-2.5 rounded-xl bg-[#1877F2] px-4 py-2.5 text-xs font-bold text-white shadow-sm transition hover:bg-[#166FE5] disabled:opacity-50"
                >
                  <svg className="h-4 w-4 fill-current" viewBox="0 0 24 24" aria-hidden="true">
                    <path d="M24 12.073c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.99 4.388 10.954 10.125 11.854v-8.385H7.078v-3.47h3.047V9.43c0-3.007 1.792-4.669 4.533-4.669 1.312 0 2.686.235 2.686.235v2.953H15.83c-1.491 0-1.956.925-1.956 1.874v2.25h3.328l-.532 3.47h-2.796v8.385C19.612 23.027 24 18.062 24 12.073z" />
                  </svg>
                  Continue with Facebook
                </button>
              )}

              <div className="relative flex items-center py-1">
                <div className="flex-grow border-t border-slate-200" />
                <span className="mx-3 shrink text-[11px] font-semibold uppercase text-slate-400">
                  or continue with email
                </span>
                <div className="flex-grow border-t border-slate-200" />
              </div>
            </div>
          )}

          {error && (
            <div className="mt-4 flex items-start gap-2 rounded-xl bg-red-50 p-3 text-xs font-semibold text-red-800 ring-1 ring-red-200">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          {info && (
            <div className="mt-4 flex items-start gap-2 rounded-xl bg-emerald-50 p-3 text-xs font-semibold text-emerald-900 ring-1 ring-emerald-200">
              <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />
              <span>{info}</span>
            </div>
          )}

          {/* Email Form */}
          <form onSubmit={handleSubmit} className="mt-4 space-y-3">
            {modalMode === 'signup' && (
              <div className="grid gap-3 sm:grid-cols-2">
                <label className="block text-xs font-bold text-slate-700">
                  Full Name *
                  <input
                    required
                    type="text"
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    placeholder="e.g. Sita Gurung"
                    className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-xs font-normal focus:border-[#0B1120] focus:outline-none"
                  />
                </label>
                <label className="block text-xs font-bold text-slate-700">
                  Display Name
                  <input
                    type="text"
                    value={displayName}
                    onChange={(e) => setDisplayName(e.target.value)}
                    placeholder="Optional"
                    className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-xs font-normal focus:border-[#0B1120] focus:outline-none"
                  />
                </label>
              </div>
            )}

            <label className="block text-xs font-bold text-slate-700">
              Email Address *
              <input
                required
                type="email"
                autoComplete="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-xs font-normal focus:border-[#0B1120] focus:outline-none"
              />
            </label>

            {modalMode !== 'forgot' && (
              <label className="block text-xs font-bold text-slate-700">
                Password *
                <div className="relative mt-1">
                  <input
                    required
                    type={showPassword ? 'text' : 'password'}
                    autoComplete={modalMode === 'signup' ? 'new-password' : 'current-password'}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder={modalMode === 'signup' ? 'Minimum 8 characters' : 'Your password'}
                    className="w-full rounded-xl border border-slate-300 py-2 pl-3 pr-10 text-xs font-normal focus:border-[#0B1120] focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((v) => !v)}
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                    className="absolute right-2.5 top-2 text-slate-400 hover:text-slate-700"
                  >
                    {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>
              </label>
            )}

            {modalMode === 'signin' && (
              <div className="flex justify-end">
                <button
                  type="button"
                  onClick={() => {
                    setModalMode('forgot');
                    setError(null);
                    setInfo(null);
                  }}
                  className="text-[11px] font-bold text-[#0D9488] hover:underline"
                >
                  Forgot password?
                </button>
              </div>
            )}

            {modalMode === 'signup' && (
              <label className="flex items-start gap-2 text-[11px] text-slate-600">
                <input
                  type="checkbox"
                  checked={acceptedTerms}
                  onChange={(e) => setAcceptedTerms(e.target.checked)}
                  className="mt-0.5 rounded border-slate-300"
                />
                <span>
                  I agree to the{' '}
                  <Link
                    href="/legal"
                    onClick={closeAuthModal}
                    className="font-bold text-[#0D9488] underline"
                  >
                    Terms of Service &amp; Privacy Policy
                  </Link>{' '}
                  and understand Babbal Exchange is 100% cashless.
                </span>
              </label>
            )}

            <button
              type="submit"
              disabled={busy}
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#0B1120] px-4 py-2.5 text-xs font-extrabold text-white transition hover:bg-slate-800 disabled:opacity-50"
            >
              {busy ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Mail className="h-4 w-4" />
              )}
              {modalMode === 'signin'
                ? 'Continue with Email'
                : modalMode === 'signup'
                  ? 'Create Free Account'
                  : 'Send Password Reset Link'}
            </button>

            {modalMode === 'forgot' && (
              <button
                type="button"
                onClick={() => {
                  setModalMode('signin');
                  setError(null);
                  setInfo(null);
                }}
                className="w-full text-center text-xs font-bold text-slate-600 hover:text-slate-900"
              >
                ← Back to Sign In
              </button>
            )}
          </form>

          {/* Continue as Guest */}
          <div className="mt-4 border-t border-slate-100 pt-3 text-center">
            <button
              type="button"
              onClick={closeAuthModal}
              className="text-xs font-bold text-slate-600 transition hover:text-[#FF5733]"
            >
              Continue as Guest — browse or publish without an account
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
