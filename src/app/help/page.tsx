'use client';

import { useState } from 'react';
import Link from 'next/link';
import {
  BookOpen,
  Building2,
  GraduationCap,
  KeyRound,
  Lock,
  ShieldCheck,
  Sparkles,
  User,
} from 'lucide-react';
import { useAuth } from '@/components/AuthContext';

type RoleGuideKey = 'all' | 'visitor' | 'guest' | 'member' | 'business' | 'school' | 'admin';

const ROLE_GUIDES: Array<{
  key: Exclude<RoleGuideKey, 'all'>;
  title: string;
  portal: string;
  summary: string;
  capabilities: string[];
  restrictions: string[];
  href: string;
}> = [
  {
    key: 'visitor',
    title: 'Public Visitor',
    portal: 'Public Discovery Portal (/, /explore, /nearby, /matches)',
    summary: 'Browse 100% cashless exchanges, Give Aways, approved EX Changeable events, and CSR impact.',
    capabilities: [
      'Search active listings by category, division, intention, and city',
      'View coarsened privacy-first nearby exchanges',
      'Submit community event proposals and school applications (moderated)',
    ],
    restrictions: [
      'Cannot view private chat, personal emails, or draft/paused listings',
      'Cannot send proposals or request Give Aways without signing in',
    ],
    href: '/explore',
  },
  {
    key: 'guest',
    title: 'Guest Lister (Token-Scoped)',
    portal: 'Listing Funnel (/list) & Guest Manage (/guest/manage)',
    summary: 'Publish a listing without an account and manage it via an HMAC-SHA256 signed private token.',
    capabilities: [
      'Create a single cashless listing with a 32-byte cryptographic management token',
      'Edit, pause, reactivate, or remove that specific listing via /guest/manage',
      'Claim guest listings later into a verified account matching your email',
    ],
    restrictions: [
      'Cannot access other users’ listings, private chat, or ExP rewards',
      'Claiming requires an active authenticated session with matching email',
    ],
    href: '/list',
  },
  {
    key: 'member',
    title: 'Registered Member',
    portal: 'Member Portal (/profile, /exchange, /exp)',
    summary: 'Full cashless bartering, dual-confirmed ExP rewards, Exchange Vault submissions, and private chat.',
    capabilities: [
      'Send EX Proposals, counteroffers, and confirm completions for ExP',
      'Submit items to the Exchange Vault and withdraw prior to physical intake',
      'Chat privately and explicitly log contact sharing with SHARE MY INFO',
    ],
    restrictions: [
      'Strict ownership isolation: can only view/modify own proposals, vault items, and ExP',
      'Cannot self-promote user_type, account_status, or is_founding_exchanger',
    ],
    href: '/profile',
  },
  {
    key: 'business',
    title: 'Business & Partner Member',
    portal: 'Business Exchange (/business-exchange) & Member Portal',
    summary: 'Trade surplus inventory, B2B equipment, and professional services without cash.',
    capabilities: [
      'Publish business-division listings and CSR-aligned Give Aways',
      'Manage verified business profiles and authorized team members',
    ],
    restrictions: [
      'Zero-cash rule strictly enforced on all B2B offers',
      'Business verification badges can only be granted by business_verification_manager',
    ],
    href: '/business-exchange',
  },
  {
    key: 'school',
    title: 'School Programme Coordinator',
    portal: 'EX Changeable Schools (/ex-changeable#school)',
    summary: 'Coordinate safeguarding-compliant school book, uniform, and stationery swap clubs.',
    capabilities: [
      'Submit official school applications with safeguarding consent',
      'Coordinate approved school exchange events and clubs',
    ],
    restrictions: [
      'Official school emails remain private; only approved schools appear publicly',
      'Nepal School CRM outreach is restricted to school_programme_manager / coordinator roles',
    ],
    href: '/ex-changeable#school',
  },
  {
    key: 'admin',
    title: 'Staff & Administrators (21 Granular Roles)',
    portal: 'Admin Operations Portal (/admin)',
    summary: 'Least-privilege operations across moderation, Vault custody, CMS, AME, School CRM, and RBAC Audit.',
    capabilities: [
      'Role-scoped access enforced server-side via public.user_roles and requireAdminPermission()',
      'Super Admins manage RBAC Matrix, Test Accounts, and run Live RBAC Audits',
    ],
    restrictions: [
      'Every admin session revalidates active roles & account_status against Supabase',
      'Last remaining super_admin cannot be revoked (self-lockout protection)',
    ],
    href: '/admin',
  },
];

export default function HelpDocumentationCentrePage() {
  const { user } = useAuth();
  const [filter, setFilter] = useState<RoleGuideKey>('all');

  const visibleGuides =
    filter === 'all' ? ROLE_GUIDES : ROLE_GUIDES.filter((g) => g.key === filter);

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 space-y-8">
      <div className="rounded-3xl bg-slate-900 p-8 text-white">
        <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-teal-300">
          <BookOpen className="h-4 w-4" /> Babbal Exchange Help &amp; Governance Centre
        </span>
        <h1 className="font-display mt-2 text-2xl font-extrabold sm:text-4xl">
          Role-Aware Platform &amp; Security Guide
        </h1>
        <p className="mt-2 max-w-2xl text-sm text-slate-300">
          Learn how each Babbal Exchange portal works, what permissions your role holds, and how our
          100% cashless, zero-IDOR, privacy-first security model protects every exchange.
        </p>
        {user && (
          <div className="mt-4 inline-flex items-center gap-2 rounded-xl bg-white/10 px-4 py-2 text-xs font-bold text-teal-200">
            <User className="h-4 w-4" /> Signed in as {user.displayName} ({user.accountType})
          </div>
        )}
      </div>

      <div className="flex flex-wrap gap-2">
        {(
          [
            ['all', 'All Roles'],
            ['visitor', 'Public Visitor'],
            ['guest', 'Guest Lister'],
            ['member', 'Registered Member'],
            ['business', 'Business Member'],
            ['school', 'School Coordinator'],
            ['admin', 'Admin & Staff'],
          ] as const
        ).map(([k, label]) => (
          <button
            key={k}
            type="button"
            onClick={() => setFilter(k)}
            className={`rounded-xl px-3.5 py-2 text-xs font-bold ${
              filter === k
                ? 'bg-teal-700 text-white'
                : 'border border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      <div className="grid gap-5 md:grid-cols-2">
        {visibleGuides.map((g) => (
          <div
            key={g.key}
            className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-6 shadow-sm space-y-4"
          >
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <h2 className="text-base font-extrabold text-slate-900">{g.title}</h2>
                {g.key === 'admin' ? (
                  <ShieldCheck className="h-5 w-5 text-teal-700" />
                ) : g.key === 'business' ? (
                  <Building2 className="h-5 w-5 text-teal-700" />
                ) : g.key === 'school' ? (
                  <GraduationCap className="h-5 w-5 text-teal-700" />
                ) : g.key === 'guest' ? (
                  <KeyRound className="h-5 w-5 text-teal-700" />
                ) : (
                  <Sparkles className="h-5 w-5 text-teal-700" />
                )}
              </div>
              <p className="font-mono text-[11px] font-semibold text-teal-700">{g.portal}</p>
              <p className="text-xs text-slate-600">{g.summary}</p>
              <div>
                <h3 className="text-[11px] font-extrabold uppercase tracking-wider text-emerald-700">
                  Allowed Actions
                </h3>
                <ul className="mt-1 list-disc pl-4 text-xs text-slate-700 space-y-1">
                  {g.capabilities.map((c) => (
                    <li key={c}>{c}</li>
                  ))}
                </ul>
              </div>
              <div>
                <h3 className="text-[11px] font-extrabold uppercase tracking-wider text-rose-700">
                  Security Boundaries
                </h3>
                <ul className="mt-1 list-disc pl-4 text-xs text-slate-600 space-y-1">
                  {g.restrictions.map((r) => (
                    <li key={r}>{r}</li>
                  ))}
                </ul>
              </div>
            </div>
            <Link
              href={g.href}
              className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-slate-900 px-4 py-2 text-xs font-extrabold text-white hover:bg-slate-800"
            >
              <Lock className="h-3.5 w-3.5" /> Open Portal
            </Link>
          </div>
        ))}
      </div>
    </div>
  );
}
