'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  Home,
  Compass,
  PlusCircle,
  ArrowLeftRight,
  User,
  Search,
  ChevronDown,
  Globe,
  Layers,
  Wrench,
  MapPin,
  Sparkles,
  Users,
  MessageSquare,
  Award,
  Settings,
  ShieldCheck,
  LogOut,
  Clock,
} from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { BrandLogo } from '@/components/BrandLogo';
import { useRegion } from '@/components/RegionContext';
import { useAuth } from '@/components/AuthContext';
import { trackEvent } from '@/lib/analytics/events';

export function Navbar() {
  const pathname = usePathname();
  const { country, setModalOpen } = useRegion();
  const { user, authReady, openAuthModal, signOut } = useAuth();
  const [exploreOpen, setExploreOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const profileRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    function handleOutside(e: MouseEvent) {
      if (profileRef.current && !profileRef.current.contains(e.target as Node)) {
        setProfileOpen(false);
      }
    }
    if (profileOpen) {
      document.addEventListener('mousedown', handleOutside);
    }
    return () => document.removeEventListener('mousedown', handleOutside);
  }, [profileOpen]);

  const initials = user
    ? user.displayName
        .split(/\s+/)
        .map((p) => p[0])
        .slice(0, 2)
        .join('')
        .toUpperCase()
    : '';

  return (
    <>
      <header className="sticky top-0 z-40 border-b border-slate-200/80 bg-white/95 backdrop-blur">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-3">
          {/* LEFT: Clean Brand Logo (No slogan beside logo) */}
          <Link href="/" className="shrink-0" aria-label="Babbal Exchange Home">
            <span className="hidden sm:inline-flex">
              <BrandLogo variant="horizontal" theme="light" />
            </span>
            <span className="inline-flex sm:hidden">
              <BrandLogo variant="compact" theme="light" />
            </span>
          </Link>

          {/* CENTRE: Simplified 4-Item Desktop Navigation */}
          <nav aria-label="Primary Navigation" className="hidden items-center gap-7 lg:flex">
            {/* Explore Mega-Dropdown */}
            <div
              className="relative"
              onMouseEnter={() => setExploreOpen(true)}
              onMouseLeave={() => setExploreOpen(false)}
            >
              <button
                type="button"
                onClick={() => setExploreOpen((v) => !v)}
                className={`inline-flex items-center gap-1 py-1 text-sm font-medium transition-colors ${
                  pathname.startsWith('/explore') || pathname === '/community-exchange'
                    ? 'font-semibold text-teal-700'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Explore
                <ChevronDown className="h-3.5 w-3.5" />
              </button>

              {exploreOpen && (
                <div className="absolute left-0 top-full w-[420px] pt-2">
                  <div className="grid grid-cols-2 gap-2 rounded-2xl border border-slate-200 bg-white p-3 shadow-xl">
                    <Link
                      href="/community-exchange"
                      onClick={() => setExploreOpen(false)}
                      className="flex items-start gap-2.5 rounded-xl p-2.5 hover:bg-slate-50"
                    >
                      <Users className="mt-0.5 h-4 w-4 text-teal-600" />
                      <div>
                        <span className="block text-xs font-bold text-slate-900">Community Exchange</span>
                        <span className="block text-[11px] text-slate-500">Individuals, families & local swaps</span>
                      </div>
                    </Link>
                    <Link
                      href="/explore/electronics-technology"
                      onClick={() => setExploreOpen(false)}
                      className="flex items-start gap-2.5 rounded-xl p-2.5 hover:bg-slate-50"
                    >
                      <Layers className="mt-0.5 h-4 w-4 text-teal-600" />
                      <div>
                        <span className="block text-xs font-bold text-slate-900">Products & Items</span>
                        <span className="block text-[11px] text-slate-500">Electronics, bikes, books & home</span>
                      </div>
                    </Link>
                    <Link
                      href="/explore/it-technology-services"
                      onClick={() => setExploreOpen(false)}
                      className="flex items-start gap-2.5 rounded-xl p-2.5 hover:bg-slate-50"
                    >
                      <Wrench className="mt-0.5 h-4 w-4 text-teal-600" />
                      <div>
                        <span className="block text-xs font-bold text-slate-900">Services & Skills</span>
                        <span className="block text-[11px] text-slate-500">Design, tutoring, dev & trades</span>
                      </div>
                    </Link>
                    <Link
                      href="/explore/land-property"
                      onClick={() => setExploreOpen(false)}
                      className="flex items-start gap-2.5 rounded-xl p-2.5 hover:bg-slate-50"
                    >
                      <MapPin className="mt-0.5 h-4 w-4 text-teal-600" />
                      <div>
                        <span className="block text-xs font-bold text-slate-900">Property & Assets</span>
                        <span className="block text-[11px] text-slate-500">Land, houses & equipment</span>
                      </div>
                    </Link>
                    <Link
                      href="/nearby"
                      onClick={() => setExploreOpen(false)}
                      className="col-span-2 flex items-center justify-between rounded-xl bg-[#0B1120] px-3 py-2.5 text-xs font-bold text-white hover:bg-slate-800"
                    >
                      <span className="inline-flex items-center gap-1.5">
                        <MapPin className="h-3.5 w-3.5 text-[#FF5733]" /> Find Nearby Exchanges on Map
                      </span>
                      <span className="text-[#14B8A6]">Open Map →</span>
                    </Link>
                    <Link
                      href="/explore"
                      onClick={() => setExploreOpen(false)}
                      className="col-span-2 flex items-center justify-between rounded-xl bg-slate-50 px-3 py-2 text-xs font-bold text-teal-700 hover:bg-teal-50"
                    >
                      <span className="inline-flex items-center gap-1.5">
                        <Clock className="h-3.5 w-3.5" /> Browse Recently Added & Local Exchanges
                      </span>
                      <span>→</span>
                    </Link>
                  </div>
                </div>
              )}
            </div>

            <Link
              href="/nearby"
              className={`inline-flex items-center gap-1 text-sm font-medium transition-colors ${
                pathname === '/nearby' ? 'font-semibold text-[#FF5733]' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <MapPin className="h-3.5 w-3.5 text-[#FF5733]" />
              Nearby
            </Link>

            <Link
              href="/how-it-works"
              className={`text-sm font-medium transition-colors ${
                pathname === '/how-it-works' ? 'font-semibold text-teal-700' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              How It Works
            </Link>

            <Link
              href="/ex-changeable"
              className={`text-sm font-medium transition-colors ${
                pathname === '/ex-changeable' ? 'font-semibold text-teal-700' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              EX Changeable
            </Link>

            <Link
              href="/business-exchange"
              className={`text-sm font-medium transition-colors ${
                pathname === '/business-exchange' ? 'font-semibold text-teal-700' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Business Exchange
            </Link>
          </nav>

          {/* RIGHT: Search Icon, Primary CTA, Profile Avatar Dropdown */}
          <div className="flex items-center gap-2.5">
            <Link
              href="/explore"
              aria-label="Search exchanges"
              className="inline-flex h-9 w-9 items-center justify-center rounded-xl text-slate-600 transition hover:bg-slate-100 hover:text-slate-900"
            >
              <Search className="h-4 w-4" />
            </Link>

            <button
              type="button"
              onClick={() => {
                trackEvent('region_selector_opened', { source: 'navbar' });
                setModalOpen(true);
              }}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50/70 px-2.5 py-2 text-xs font-semibold text-slate-700 transition hover:border-slate-300 hover:bg-slate-100"
              aria-label={`Selected region: ${country.name}. Change region`}
            >
              <Globe className="h-3.5 w-3.5 text-[#0D9488]" />
              <span>{country.flag}</span>
              <span className="hidden sm:inline">{country.name}</span>
              <span className="hidden text-slate-300 md:inline">|</span>
              <span className="hidden text-[11px] font-bold text-[#0D9488] md:inline">
                Change Region
              </span>
            </button>

            <Link
              href="/list"
              className="rounded-xl bg-[#FF5733] px-4 py-2 text-xs font-extrabold uppercase tracking-wider text-white shadow-sm transition hover:bg-[#E64622]"
            >
              Start an Exchange
            </Link>

            {/* Auth-Aware Profile Icon Dropdown — NEVER shows Logout to visitors */}
            <div className="relative" ref={profileRef}>
              <button
                type="button"
                onClick={() => setProfileOpen((v) => !v)}
                aria-label={user ? `Account menu for ${user.displayName}` : 'Sign in or create account'}
                aria-expanded={profileOpen}
                className="flex h-9 w-9 items-center justify-center overflow-hidden rounded-full border border-slate-200 bg-[#0B1120] text-xs font-bold text-white shadow-sm transition hover:ring-2 hover:ring-[#FF5733]"
              >
                {!authReady ? (
                  <User className="h-4 w-4 opacity-70" />
                ) : user?.avatarUrl ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={user.avatarUrl}
                    alt={user.displayName}
                    className="h-full w-full object-cover"
                  />
                ) : user ? (
                  <span>{initials || 'BE'}</span>
                ) : (
                  <User className="h-4 w-4" />
                )}
              </button>

              {profileOpen && authReady && !user && (
                <div className="absolute right-0 top-full mt-2 w-64 rounded-2xl border border-slate-200 bg-white p-3 shadow-xl">
                  <div className="border-b border-slate-100 px-2 pb-2.5">
                    <p className="font-display text-sm font-extrabold text-[#0B1120]">
                      Welcome to Babbal!
                    </p>
                    <p className="mt-0.5 text-[11px] text-slate-500">
                      Explore freely or sign in to save listings and manage offers.
                    </p>
                  </div>
                  <div className="mt-2 space-y-1.5">
                    <button
                      type="button"
                      onClick={() => {
                        setProfileOpen(false);
                        openAuthModal({ mode: 'signin', redirectTo: pathname });
                      }}
                      className="flex w-full items-center justify-center rounded-xl bg-[#0B1120] px-3 py-2 text-xs font-extrabold text-white transition hover:bg-slate-800"
                    >
                      Sign In
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setProfileOpen(false);
                        openAuthModal({ mode: 'signup', redirectTo: pathname });
                      }}
                      className="flex w-full items-center justify-center rounded-xl bg-[#FF5733] px-3 py-2 text-xs font-extrabold text-white transition hover:bg-[#E64622]"
                    >
                      Create Your Account
                    </button>
                  </div>
                  <div className="mt-2 border-t border-slate-100 pt-2 text-xs">
                    <Link
                      href="/explore"
                      onClick={() => setProfileOpen(false)}
                      className="flex items-center gap-2.5 rounded-xl px-2.5 py-2 font-medium text-slate-700 hover:bg-slate-50 hover:text-slate-900"
                    >
                      <Compass className="h-3.5 w-3.5 text-[#0D9488]" />
                      Explore as Guest
                    </Link>
                    <Link
                      href="/list"
                      onClick={() => setProfileOpen(false)}
                      className="flex items-center gap-2.5 rounded-xl px-2.5 py-2 font-medium text-slate-700 hover:bg-slate-50 hover:text-slate-900"
                    >
                      <PlusCircle className="h-3.5 w-3.5 text-[#FF5733]" />
                      List What I Have
                    </Link>
                    <Link
                      href="/how-it-works"
                      onClick={() => setProfileOpen(false)}
                      className="flex items-center gap-2.5 rounded-xl px-2.5 py-2 font-medium text-slate-700 hover:bg-slate-50 hover:text-slate-900"
                    >
                      <Sparkles className="h-3.5 w-3.5 text-slate-400" />
                      How It Works
                    </Link>
                    <Link
                      href="/legal"
                      onClick={() => setProfileOpen(false)}
                      className="flex items-center gap-2.5 rounded-xl px-2.5 py-2 font-medium text-slate-700 hover:bg-slate-50 hover:text-slate-900"
                    >
                      <ShieldCheck className="h-3.5 w-3.5 text-slate-400" />
                      Help &amp; Safety
                    </Link>
                  </div>
                </div>
              )}

              {profileOpen && authReady && user && (
                <div className="absolute right-0 top-full mt-2 w-60 rounded-2xl border border-slate-200 bg-white p-2 shadow-xl">
                  <div className="border-b border-slate-100 px-3 py-2">
                    <p className="truncate text-xs font-extrabold text-slate-900">
                      {user.displayName}
                    </p>
                    <p className="truncate text-[11px] text-slate-500">{user.email}</p>
                  </div>
                  <div className="py-1 text-xs">
                    {[
                      { href: '/profile', label: 'My Profile', icon: User },
                      { href: '/explore', label: 'My Listings', icon: Layers },
                      { href: '/exchange', label: 'My Exchange Offers', icon: ArrowLeftRight },
                      { href: '/matches', label: 'My Matches', icon: Sparkles },
                      { href: '/exchange', label: 'My Messages', icon: MessageSquare },
                      { href: '/exp', label: 'My ExP', icon: Award },
                      { href: '/profile#settings', label: 'Account Settings', icon: Settings },
                    ].map((item) => {
                      const Icon = item.icon;
                      return (
                        <Link
                          key={item.label}
                          href={item.href}
                          onClick={() => setProfileOpen(false)}
                          className="flex items-center gap-2.5 rounded-xl px-3 py-2 font-medium text-slate-700 hover:bg-slate-50 hover:text-slate-900"
                        >
                          <Icon className="h-3.5 w-3.5 text-slate-400" />
                          {item.label}
                        </Link>
                      );
                    })}
                  </div>
                  <div className="border-t border-slate-100 pt-1">
                    <button
                      type="button"
                      onClick={async () => {
                        setProfileOpen(false);
                        await signOut();
                      }}
                      className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-xs font-semibold text-red-600 hover:bg-red-50"
                    >
                      <LogOut className="h-3.5 w-3.5" /> Sign Out
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      </header>

      {/* Mobile-First 5-Item Bottom Navigation */}
      <nav
        aria-label="Mobile Navigation"
        className="fixed bottom-0 left-0 right-0 z-50 border-t border-slate-200 bg-white/95 px-2 pb-safe backdrop-blur lg:hidden"
      >
        <div className="mx-auto grid max-w-md grid-cols-5 items-center py-1.5">
          <Link
            href="/"
            className={`flex flex-col items-center gap-0.5 py-1 text-[11px] font-medium ${
              pathname === '/' ? 'text-teal-600' : 'text-slate-500'
            }`}
          >
            <Home className="h-5 w-5" />
            <span>Home</span>
          </Link>
          <Link
            href="/explore"
            className={`flex flex-col items-center gap-0.5 py-1 text-[11px] font-medium ${
              pathname.startsWith('/explore') ? 'text-teal-600' : 'text-slate-500'
            }`}
          >
            <Compass className="h-5 w-5" />
            <span>Explore</span>
          </Link>
          <Link
            href="/list"
            className="flex flex-col items-center gap-0.5 py-1 text-[11px] font-bold text-[#FF5733]"
          >
            <span className="flex h-9 w-9 items-center justify-center rounded-full bg-[#FF5733] text-white shadow-md">
              <PlusCircle className="h-5 w-5" />
            </span>
            <span>List</span>
          </Link>
          <Link
            href="/exchange"
            className={`flex flex-col items-center gap-0.5 py-1 text-[11px] font-medium ${
              pathname === '/exchange' ? 'text-teal-600' : 'text-slate-500'
            }`}
          >
            <ArrowLeftRight className="h-5 w-5" />
            <span>Offers</span>
          </Link>
          {user ? (
            <Link
              href="/profile"
              className={`flex flex-col items-center gap-0.5 py-1 text-[11px] font-medium ${
                pathname === '/profile' ? 'text-teal-600' : 'text-slate-500'
              }`}
            >
              <User className="h-5 w-5" />
              <span>Profile</span>
            </Link>
          ) : (
            <button
              type="button"
              onClick={() => openAuthModal({ mode: 'signin', redirectTo: pathname })}
              className="flex flex-col items-center gap-0.5 py-1 text-[11px] font-medium text-slate-500"
            >
              <User className="h-5 w-5" />
              <span>Sign In</span>
            </button>
          )}
        </div>
      </nav>
    </>
  );
}
