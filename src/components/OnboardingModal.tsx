'use client';

import { useState } from 'react';
import Link from 'next/link';
import { ArrowRight, CheckCircle2, Sparkles, X } from 'lucide-react';
import { useAuth, BabbalUserProfile } from '@/components/AuthContext';
import { SUPPORTED_COUNTRIES } from '@/lib/data/categories';
import { trackEvent } from '@/lib/analytics/events';

export function OnboardingModal() {
  const { user, onboardingOpen, setOnboardingOpen, updateProfileMetadata } = useAuth();
  const [step, setStep] = useState<'profile' | 'next_action'>('profile');
  const [fullName, setFullName] = useState(user?.fullName || '');
  const [displayName, setDisplayName] = useState(user?.displayName || '');
  const [accountType, setAccountType] = useState<BabbalUserProfile['accountType']>(
    user?.accountType || 'individual'
  );
  const [countryCode, setCountryCode] = useState(user?.countryCode || 'NP');
  const [province, setProvince] = useState(user?.province || '');
  const [city, setCity] = useState(user?.city || '');
  const [preferredLanguage, setPreferredLanguage] = useState<'en' | 'ne'>(
    user?.preferredLanguage || 'en'
  );
  const [saving, setSaving] = useState(false);

  if (!onboardingOpen || !user) return null;

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    await updateProfileMetadata({
      fullName: fullName.trim() || user?.fullName,
      displayName: displayName.trim() || fullName.trim() || user?.displayName,
      accountType,
      countryCode,
      province: province.trim(),
      city: city.trim(),
      preferredLanguage,
      onboardingCompleted: true,
    });
    trackEvent('onboarding_completed', { user_state: 'authenticated' });
    setSaving(false);
    setStep('next_action');
  }

  async function handleSkip() {
    await updateProfileMetadata({ onboardingCompleted: true });
    trackEvent('onboarding_skipped', { user_state: 'authenticated' });
    setOnboardingOpen(false);
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#0B1120]/60 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
    >
      <div className="relative w-full max-w-lg rounded-3xl bg-white p-6 shadow-2xl ring-1 ring-slate-200 sm:p-7">
        <button
          type="button"
          onClick={handleSkip}
          aria-label="Skip setup"
          className="absolute right-4 top-4 rounded-xl p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
        >
          <X className="h-5 w-5" />
        </button>

        {step === 'profile' ? (
          <form onSubmit={handleSave} className="space-y-4">
            <div>
              <span className="inline-flex items-center gap-1 rounded-full bg-teal-50 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-teal-800">
                <Sparkles className="h-3 w-3" /> Quick Profile Setup
              </span>
              <h2 className="font-display mt-2 text-xl font-extrabold text-[#0B1120]">
                Welcome, {user.displayName}!
              </h2>
              <p className="mt-1 text-xs text-slate-600">
                Tell us a little about how you plan to exchange. Every field is optional and can be
                updated later.
              </p>
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <label className="text-xs font-bold text-slate-700">
                Full Name
                <input
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder={user.fullName}
                  className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-xs font-normal"
                />
              </label>
              <label className="text-xs font-bold text-slate-700">
                Display Name
                <input
                  value={displayName}
                  onChange={(e) => setDisplayName(e.target.value)}
                  placeholder={user.displayName}
                  className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-xs font-normal"
                />
              </label>
            </div>

            <label className="block text-xs font-bold text-slate-700">
              How are you participating?
              <select
                value={accountType}
                onChange={(e) =>
                  setAccountType(e.target.value as BabbalUserProfile['accountType'])
                }
                className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-xs font-normal"
              >
                <option value="individual">Individual</option>
                <option value="business">Business</option>
                <option value="organisation">Organisation / NGO</option>
                <option value="school">School or Educational Institution</option>
                <option value="other">Other</option>
              </select>
            </label>

            <div className="grid gap-3 sm:grid-cols-3">
              <label className="text-xs font-bold text-slate-700">
                Country
                <select
                  value={countryCode}
                  onChange={(e) => setCountryCode(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-xs font-normal"
                >
                  {SUPPORTED_COUNTRIES.map((c) => (
                    <option key={c.code} value={c.code}>
                      {c.name}
                    </option>
                  ))}
                </select>
              </label>
              <label className="text-xs font-bold text-slate-700">
                Province / State
                <input
                  value={province}
                  onChange={(e) => setProvince(e.target.value)}
                  placeholder="e.g. Bagmati"
                  className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-xs font-normal"
                />
              </label>
              <label className="text-xs font-bold text-slate-700">
                City / Municipality
                <input
                  value={city}
                  onChange={(e) => setCity(e.target.value)}
                  placeholder="e.g. Kathmandu"
                  className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-xs font-normal"
                />
              </label>
            </div>

            <label className="block text-xs font-bold text-slate-700">
              Preferred Language
              <select
                value={preferredLanguage}
                onChange={(e) => setPreferredLanguage(e.target.value as 'en' | 'ne')}
                className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-xs font-normal"
              >
                <option value="en">English</option>
                <option value="ne">नेपाली (Nepali)</option>
              </select>
            </label>

            <div className="flex items-center justify-between pt-2">
              <button
                type="button"
                onClick={handleSkip}
                className="text-xs font-bold text-slate-500 hover:text-slate-800"
              >
                Skip for Now
              </button>
              <button
                type="submit"
                disabled={saving}
                className="rounded-xl bg-[#0B1120] px-5 py-2.5 text-xs font-extrabold text-white hover:bg-slate-800 disabled:opacity-50"
              >
                {saving ? 'Saving…' : 'Save & Continue'}
              </button>
            </div>
          </form>
        ) : (
          <div className="space-y-4">
            <div className="flex items-center gap-2 text-emerald-700">
              <CheckCircle2 className="h-5 w-5" />
              <span className="text-xs font-extrabold uppercase tracking-wider">
                You&apos;re All Set!
              </span>
            </div>
            <h2 className="font-display text-xl font-extrabold text-[#0B1120]">
              What would you like to do first?
            </h2>
            <div className="grid gap-2.5">
              <Link
                href="/list"
                onClick={() => setOnboardingOpen(false)}
                className="flex items-center justify-between rounded-2xl bg-[#FF5733] px-4 py-3.5 text-xs font-extrabold text-white hover:bg-[#E64622]"
              >
                <span>Offer What I Have (Start Guided Listing)</span>
                <ArrowRight className="h-4 w-4" />
              </Link>
              <Link
                href="/explore"
                onClick={() => setOnboardingOpen(false)}
                className="flex items-center justify-between rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3 text-xs font-bold text-slate-900 hover:bg-slate-100"
              >
                <span>Find What I Need (Explore Exchanges)</span>
                <ArrowRight className="h-4 w-4 text-slate-400" />
              </Link>
              <Link
                href="/nearby"
                onClick={() => setOnboardingOpen(false)}
                className="flex items-center justify-between rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3 text-xs font-bold text-slate-900 hover:bg-slate-100"
              >
                <span>Explore Nearby Exchanges on Map</span>
                <ArrowRight className="h-4 w-4 text-slate-400" />
              </Link>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
