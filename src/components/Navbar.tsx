'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  Home,
  Compass,
  PlusCircle,
  ArrowLeftRight,
  User,
  Sparkles,
  Globe,
  ShieldCheck,
} from 'lucide-react';
import { useState } from 'react';
import { DICTIONARIES, SupportedLocale } from '@/lib/i18n/dictionaries';

export function Navbar() {
  const pathname = usePathname();
  const [locale, setLocale] = useState<SupportedLocale>('en');
  const t = DICTIONARIES[locale];

  const desktopLinks = [
    { href: '/', label: t.nav.home },
    { href: '/explore', label: t.nav.explore },
    { href: '/community-exchange', label: t.nav.community },
    { href: '/business-exchange', label: t.nav.business },
    { href: '/ex-changeable', label: t.nav.events },
    { href: '/school', label: t.nav.school },
    { href: '/exs', label: t.nav.exs },
  ];

  return (
    <>
      <header className="sticky top-0 z-40 border-b border-slate-200 bg-white/95 backdrop-blur">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-3">
          <Link href="/" className="flex items-center gap-2.5">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-teal-600 text-sm font-black tracking-tight text-white shadow-sm">
              EX
            </span>
            <div className="leading-tight">
              <span className="block text-sm font-extrabold tracking-tight text-slate-900">
                LOCK IN EXCHANGE
              </span>
              <span className="block text-[10px] font-semibold uppercase tracking-wider text-teal-700">
                {t.noCashBadge}
              </span>
            </div>
          </Link>

          <nav className="hidden items-center gap-5 lg:flex">
            {desktopLinks.map((item) => {
              const active = pathname === item.href;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`text-sm font-medium transition-colors ${
                    active ? 'text-teal-700 font-semibold' : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {item.label}
                </Link>
              );
            })}
          </nav>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setLocale((prev) => (prev === 'en' ? 'ne' : 'en'))}
              className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
              aria-label="Switch language"
            >
              <Globe className="h-3.5 w-3.5 text-teal-600" />
              {locale === 'en' ? 'EN' : 'नेपाली'}
            </button>

            <Link
              href="/exs"
              className="hidden items-center gap-1 rounded-full bg-amber-50 px-3 py-1.5 text-xs font-bold text-amber-700 ring-1 ring-amber-200 sm:inline-flex"
            >
              <Sparkles className="h-3.5 w-3.5" />
              150 EXs
            </Link>

            <Link
              href="/list"
              className="hidden rounded-xl bg-teal-600 px-3.5 py-2 text-xs font-bold text-white shadow-sm hover:bg-teal-700 sm:inline-flex"
            >
              + New EX
            </Link>

            <Link
              href="/profile"
              className="hidden items-center gap-1.5 rounded-xl border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 md:inline-flex"
            >
              <User className="h-3.5 w-3.5" />
              {t.nav.account}
            </Link>

            <Link
              href="/admin"
              title="Central Admin Panel"
              className="inline-flex items-center justify-center rounded-xl border border-slate-200 p-2 text-slate-500 hover:bg-slate-50 hover:text-slate-900"
            >
              <ShieldCheck className="h-4 w-4" />
            </Link>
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
              pathname === '/explore' ? 'text-teal-600' : 'text-slate-500'
            }`}
          >
            <Compass className="h-5 w-5" />
            <span>Explore</span>
          </Link>
          <Link
            href="/list"
            className="flex flex-col items-center gap-0.5 py-1 text-[11px] font-bold text-teal-600"
          >
            <span className="flex h-9 w-9 items-center justify-center rounded-full bg-teal-600 text-white shadow-md">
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
            <span>Exchange</span>
          </Link>
          <Link
            href="/profile"
            className={`flex flex-col items-center gap-0.5 py-1 text-[11px] font-medium ${
              pathname === '/profile' ? 'text-teal-600' : 'text-slate-500'
            }`}
          >
            <User className="h-5 w-5" />
            <span>Profile</span>
          </Link>
        </div>
      </nav>
    </>
  );
}
