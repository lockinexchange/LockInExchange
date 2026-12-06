'use client';

import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import type { User } from '@supabase/supabase-js';
import { getSupabaseBrowserClient } from '@/lib/supabase/browser';
import { sanitizeAuthRedirectPath } from '@/lib/auth/redirect';
import { trackEvent } from '@/lib/analytics/events';

export type AuthModalMode = 'signin' | 'signup' | 'forgot';

export interface AuthModalOptions {
  mode?: AuthModalMode;
  reasonTitle?: string;
  reasonText?: string;
  redirectTo?: string;
}

export interface AuthProvidersStatus {
  supabaseConfigured: boolean;
  email: boolean;
  google: boolean;
  facebook: boolean;
}

export interface BabbalUserProfile {
  id: string;
  email: string;
  fullName: string;
  displayName: string;
  avatarUrl: string | null;
  accountType: 'individual' | 'business' | 'organisation' | 'school' | 'other';
  countryCode: string;
  province: string;
  city: string;
  preferredLanguage: 'en' | 'ne';
  onboardingCompleted: boolean;
  provider: string;
}

interface AuthContextValue {
  user: BabbalUserProfile | null;
  authReady: boolean;
  providers: AuthProvidersStatus;
  modalOpen: boolean;
  modalMode: AuthModalMode;
  modalReasonTitle: string | null;
  modalReasonText: string | null;
  onboardingOpen: boolean;
  setOnboardingOpen: (open: boolean) => void;
  openAuthModal: (opts?: AuthModalOptions) => void;
  closeAuthModal: () => void;
  setModalMode: (mode: AuthModalMode) => void;
  signInWithEmail: (email: string, password: string) => Promise<{ ok: boolean; error?: string }>;
  signUpWithEmail: (input: {
    fullName: string;
    displayName?: string;
    email: string;
    password: string;
  }) => Promise<{ ok: boolean; needsEmailVerification?: boolean; error?: string }>;
  sendPasswordReset: (email: string) => Promise<{ ok: boolean; error?: string }>;
  signInWithOAuth: (provider: 'google' | 'facebook') => Promise<{ ok: boolean; error?: string }>;
  signOut: () => Promise<void>;
  updateProfileMetadata: (patch: Partial<BabbalUserProfile>) => Promise<{ ok: boolean; error?: string }>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

function mapSupabaseUser(u: User | null): BabbalUserProfile | null {
  if (!u) return null;
  const meta = (u.user_metadata || {}) as Record<string, unknown>;
  const email = u.email || '';
  const fallbackName = email ? email.split('@')[0] : 'Babbal Member';
  const fullName = String(meta.full_name || meta.name || fallbackName).trim();
  const displayName = String(meta.display_name || fullName || fallbackName).trim();
  const avatarUrl =
    typeof meta.avatar_url === 'string' && meta.avatar_url.startsWith('http')
      ? meta.avatar_url
      : typeof meta.picture === 'string' && meta.picture.startsWith('http')
        ? meta.picture
        : null;

  return {
    id: u.id,
    email,
    fullName,
    displayName,
    avatarUrl,
    accountType:
      (['individual', 'business', 'organisation', 'school', 'other'].includes(
        String(meta.account_type)
      )
        ? String(meta.account_type)
        : 'individual') as BabbalUserProfile['accountType'],
    countryCode: String(meta.country_code || 'NP'),
    province: String(meta.province || ''),
    city: String(meta.city || ''),
    preferredLanguage: meta.preferred_language === 'ne' ? 'ne' : 'en',
    onboardingCompleted: Boolean(meta.onboarding_completed),
    provider: String(u.app_metadata?.provider || 'email'),
  };
}

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<BabbalUserProfile | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [providers, setProviders] = useState<AuthProvidersStatus>({
    supabaseConfigured: true,
    email: true,
    google: false,
    facebook: false,
  });

  const [modalOpen, setModalOpen] = useState(false);
  const [modalMode, setModalMode] = useState<AuthModalMode>('signin');
  const [modalReasonTitle, setModalReasonTitle] = useState<string | null>(null);
  const [modalReasonText, setModalReasonText] = useState<string | null>(null);
  const [modalRedirectTo, setModalRedirectTo] = useState<string>('/');
  const [onboardingOpen, setOnboardingOpen] = useState(false);

  useEffect(() => {
    fetch('/api/auth/providers', { cache: 'no-store' })
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (d) setProviders(d);
      })
      .catch(() => {});

    const supabase = getSupabaseBrowserClient();
    if (!supabase) {
      setAuthReady(true);
      return;
    }

    let active = true;
    supabase.auth
      .getSession()
      .then(({ data }) => {
        if (!active) return;
        const mapped = mapSupabaseUser(data.session?.user ?? null);
        setUser(mapped);
        setAuthReady(true);
      })
      .catch(() => {
        if (active) setAuthReady(true);
      });

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((event, session) => {
      const mapped = mapSupabaseUser(session?.user ?? null);
      setUser(mapped);
      setAuthReady(true);
      if (event === 'SIGNED_IN' && mapped && !mapped.onboardingCompleted) {
        setOnboardingOpen(true);
        trackEvent('onboarding_started', {
          authentication_method: mapped.provider,
          user_state: 'authenticated',
        });
      }
      if (event === 'SIGNED_OUT') {
        setOnboardingOpen(false);
      }
    });

    return () => {
      active = false;
      subscription.unsubscribe();
    };
  }, []);

  const openAuthModal = useCallback((opts?: AuthModalOptions) => {
    setModalMode(opts?.mode || 'signin');
    setModalReasonTitle(opts?.reasonTitle || null);
    setModalReasonText(opts?.reasonText || null);
    setModalRedirectTo(sanitizeAuthRedirectPath(opts?.redirectTo));
    setModalOpen(true);
    trackEvent('sign_in_prompt_view', {
      entry_point: opts?.reasonTitle ? 'contextual_prompt' : 'profile_menu',
      user_state: 'visitor',
    });
  }, []);

  const closeAuthModal = useCallback(() => {
    setModalOpen(false);
  }, []);

  const signInWithEmail = useCallback(async (email: string, password: string) => {
    const supabase = getSupabaseBrowserClient();
    if (!supabase) return { ok: false, error: 'Authentication service is not configured.' };
    trackEvent('sign_in_started', { authentication_method: 'email' });
    const { data, error } = await supabase.auth.signInWithPassword({
      email: email.trim(),
      password,
    });
    if (error) {
      trackEvent('sign_in_failed', { authentication_method: 'email' });
      return {
        ok: false,
        error: 'Invalid email or password. Please check your credentials and try again.',
      };
    }
    const mapped = mapSupabaseUser(data.user);
    setUser(mapped);
    setModalOpen(false);
    trackEvent('sign_in_completed', { authentication_method: 'email' });
    return { ok: true };
  }, []);

  const signUpWithEmail = useCallback(
    async (input: { fullName: string; displayName?: string; email: string; password: string }) => {
      const supabase = getSupabaseBrowserClient();
      if (!supabase) return { ok: false, error: 'Authentication service is not configured.' };
      trackEvent('sign_up_started', { authentication_method: 'email' });
      const origin = typeof window !== 'undefined' ? window.location.origin : 'https://www.babbalexchange.com';
      const { data, error } = await supabase.auth.signUp({
        email: input.email.trim(),
        password: input.password,
        options: {
          emailRedirectTo: `${origin}/auth/callback?next=${encodeURIComponent(modalRedirectTo)}`,
          data: {
            full_name: input.fullName.trim(),
            display_name: (input.displayName || input.fullName).trim(),
            account_type: 'individual',
            onboarding_completed: false,
          },
        },
      });
      if (error) {
        trackEvent('sign_in_failed', { authentication_method: 'email' });
        return { ok: false, error: error.message || 'Could not create account.' };
      }
      trackEvent('sign_up_completed', { authentication_method: 'email' });
      if (data.session?.user) {
        setUser(mapSupabaseUser(data.session.user));
        setModalOpen(false);
        return { ok: true, needsEmailVerification: false };
      }
      return { ok: true, needsEmailVerification: true };
    },
    [modalRedirectTo]
  );

  const sendPasswordReset = useCallback(async (email: string) => {
    const supabase = getSupabaseBrowserClient();
    if (!supabase) return { ok: false, error: 'Authentication service is not configured.' };
    const origin = typeof window !== 'undefined' ? window.location.origin : 'https://www.babbalexchange.com';
    const { error } = await supabase.auth.resetPasswordForEmail(email.trim(), {
      redirectTo: `${origin}/auth/callback?next=/profile`,
    });
    if (error) {
      return { ok: false, error: 'Could not send reset email right now. Please try again shortly.' };
    }
    return { ok: true };
  }, []);

  const signInWithOAuth = useCallback(
    async (provider: 'google' | 'facebook') => {
      trackEvent('social_auth_started', { authentication_method: provider });
      if (provider === 'google') {
        if (typeof window !== 'undefined') {
          window.location.href = `/api/auth/google/connect?next=${encodeURIComponent(modalRedirectTo)}`;
        }
        return { ok: true };
      }
      const supabase = getSupabaseBrowserClient();
      if (!supabase) return { ok: false, error: 'Authentication service is not configured.' };
      const origin = typeof window !== 'undefined' ? window.location.origin : 'https://www.babbalexchange.com';
      const { error } = await supabase.auth.signInWithOAuth({
        provider,
        options: {
          redirectTo: `${origin}/auth/callback?next=${encodeURIComponent(modalRedirectTo)}`,
          scopes: 'email public_profile',
        },
      });
      if (error) {
        trackEvent('sign_in_failed', { authentication_method: provider });
        return { ok: false, error: error.message || `Could not start ${provider} sign-in.` };
      }
      return { ok: true };
    },
    [modalRedirectTo]
  );

  const signOut = useCallback(async () => {
    const supabase = getSupabaseBrowserClient();
    if (supabase) {
      await supabase.auth.signOut();
    }
    setUser(null);
    setOnboardingOpen(false);
  }, []);

  const updateProfileMetadata = useCallback(async (patch: Partial<BabbalUserProfile>) => {
    const supabase = getSupabaseBrowserClient();
    if (!supabase) return { ok: false, error: 'Authentication service is not configured.' };
    const { data, error } = await supabase.auth.updateUser({
      data: {
        ...(patch.fullName !== undefined ? { full_name: patch.fullName } : {}),
        ...(patch.displayName !== undefined ? { display_name: patch.displayName } : {}),
        ...(patch.accountType !== undefined ? { account_type: patch.accountType } : {}),
        ...(patch.countryCode !== undefined ? { country_code: patch.countryCode } : {}),
        ...(patch.province !== undefined ? { province: patch.province } : {}),
        ...(patch.city !== undefined ? { city: patch.city } : {}),
        ...(patch.preferredLanguage !== undefined ? { preferred_language: patch.preferredLanguage } : {}),
        ...(patch.onboardingCompleted !== undefined
          ? { onboarding_completed: patch.onboardingCompleted }
          : {}),
      },
    });
    if (error) return { ok: false, error: error.message };
    setUser(mapSupabaseUser(data.user));
    return { ok: true };
  }, []);

  return (
    <AuthContext.Provider
      value={{
        user,
        authReady,
        providers,
        modalOpen,
        modalMode,
        modalReasonTitle,
        modalReasonText,
        onboardingOpen,
        setOnboardingOpen,
        openAuthModal,
        closeAuthModal,
        setModalMode,
        signInWithEmail,
        signUpWithEmail,
        sendPasswordReset,
        signInWithOAuth,
        signOut,
        updateProfileMetadata,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used inside <AuthProvider>');
  }
  return ctx;
}
