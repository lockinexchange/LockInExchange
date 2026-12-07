'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import {
  Archive,
  Calendar,
  CheckCircle2,
  GraduationCap,
  MapPin,
  PlusCircle,
  ShieldAlert,
  Users,
} from 'lucide-react';
import { trackEvent } from '@/lib/analytics/events';
import { BRAND } from '@/lib/brand/config';
import { ClientCmsBannerStrip } from '@/components/CmsBannerStrip';

interface PublicEvent {
  id: string;
  title: string;
  edition: string;
  description: string;
  eventDate: string;
  venue: string;
  city: string;
  capacity: number;
  registeredCount: number;
  isOfficial: boolean;
}

interface PublicApprovedSchool {
  id: string;
  schoolName: string;
  schoolType: string;
  city: string;
  estimatedStudents: number;
  proposedActivities: string;
  status: string;
}

export default function ExChangeablePage() {
  const [events, setEvents] = useState<PublicEvent[]>([]);
  const [approvedSchools, setApprovedSchools] = useState<PublicApprovedSchool[]>([]);
  const [registeredIds, setRegisteredIds] = useState<string[]>([]);
  const [showProposalForm, setShowProposalForm] = useState(false);
  const [proposalTitle, setProposalTitle] = useState('');
  const [proposalCity, setProposalCity] = useState('');
  const [proposalNotice, setProposalNotice] = useState<string | null>(null);
  const [proposalError, setProposalError] = useState<string | null>(null);

  useEffect(() => {
    try {
      const saved = localStorage.getItem('babbal_registered_events');
      if (saved) setRegisteredIds(JSON.parse(saved));
    } catch {
      // ignore
    }
    fetch('/api/events', { cache: 'no-store' })
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (d?.events) setEvents(d.events);
      })
      .catch(() => {});
    fetch('/api/school-applications', { cache: 'no-store' })
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (d?.schools) setApprovedSchools(d.schools);
      })
      .catch(() => {});
  }, []);

  // School Campaign Application state
  const [showSchoolForm, setShowSchoolForm] = useState(false);
  const [schoolName, setSchoolName] = useState('');
  const [schoolCity, setSchoolCity] = useState('Kathmandu');
  const [officialEmail, setOfficialEmail] = useState('');
  const [principalName, setPrincipalName] = useState('');
  const [coordinatorName, setCoordinatorName] = useState('');
  const [estimatedStudents, setEstimatedStudents] = useState('250');
  const [proposedActivities, setProposedActivities] = useState('');
  const [safeguardingConsent, setSafeguardingConsent] = useState(false);
  const [schoolNotice, setSchoolNotice] = useState<string | null>(null);
  const [schoolError, setSchoolError] = useState<string | null>(null);

  async function handleRegister(eventId: string, eventTitle: string) {
    if (registeredIds.includes(eventId)) return;
    const res = await fetch('/api/events', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ eventId, action: 'register' }),
    });
    if (res.ok) {
      const next = [...registeredIds, eventId];
      setRegisteredIds(next);
      try {
        localStorage.setItem('babbal_registered_events', JSON.stringify(next));
      } catch {
        // ignore
      }
      setEvents((prev) =>
        prev.map((ev) =>
          ev.id === eventId ? { ...ev, registeredCount: ev.registeredCount + 1 } : ev
        )
      );
      trackEvent('event_registration', { eventId, eventTitle });
    }
  }

  async function submitEventProposal(e: React.FormEvent) {
    e.preventDefault();
    setProposalError(null);
    setProposalNotice(null);
    if (!proposalTitle.trim() || !proposalCity.trim()) return;
    const res = await fetch('/api/events', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ title: proposalTitle.trim(), city: proposalCity.trim() }),
    });
    const data = await res.json();
    if (!res.ok) {
      setProposalError(data.error || 'Could not submit event proposal.');
    } else {
      setProposalNotice(data.notice || 'Proposal saved to the Event Moderation Queue!');
      setProposalTitle('');
      setProposalCity('');
    }
  }

  async function submitSchoolApplication(e: React.FormEvent) {
    e.preventDefault();
    setSchoolError(null);
    setSchoolNotice(null);
    const res = await fetch('/api/school-applications', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        schoolName,
        city: schoolCity,
        officialEmail,
        principalName,
        coordinatorName,
        estimatedStudents: Number(estimatedStudents),
        proposedActivities,
        safeguardingConsent,
      }),
    });
    const data = await res.json();
    if (!res.ok) {
      setSchoolError(data.error || 'Could not submit application');
    } else {
      setSchoolNotice(`Application submitted (${data.applicationId}). ${data.notice}`);
      setSchoolName('');
      setOfficialEmail('');
      setPrincipalName('');
      setCoordinatorName('');
      setProposedActivities('');
      setSafeguardingConsent(false);
    }
  }

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 space-y-12">
      <ClientCmsBannerStrip placement="schools_banner" />
      {/* Hero */}
      <div className="rounded-3xl bg-teal-50 p-8 ring-1 ring-teal-200 sm:p-10">
        <span className="text-xs font-bold uppercase tracking-wider text-teal-800">
          EX Changeable — Physical Markets & Community Movement
        </span>
        <h1 className="font-display mt-2 text-2xl font-extrabold text-slate-900 sm:text-4xl">
          Where the Digital Exchange Comes to Life
        </h1>
        <p className="mt-2 max-w-2xl text-sm text-slate-700">
          Attend official physical exchange markets, propose a moderated community edition, discover{' '}
          <Link href="/exchange-vault" className="font-bold text-teal-800 underline">
            Exchange Vault
          </Link>{' '}
          items in person, or apply to become a recognised <strong>EX Changeable School</strong>.
        </p>
        <div className="mt-5 flex flex-wrap gap-3">
          <button
            type="button"
            onClick={() => setShowProposalForm((v) => !v)}
            className="inline-flex items-center gap-1.5 rounded-xl bg-teal-700 px-4 py-2.5 text-xs font-extrabold text-white hover:bg-teal-800"
          >
            <PlusCircle className="h-4 w-4" /> Organise an EX Changeable Event
          </button>
          <Link
            href="/exchange-vault"
            className="inline-flex items-center gap-1.5 rounded-xl bg-slate-900 px-4 py-2.5 text-xs font-bold text-white hover:bg-slate-800"
          >
            <Archive className="h-4 w-4 text-amber-400" /> Explore the Exchange Vault
          </Link>
          <a
            href="#school"
            className="inline-flex items-center gap-1.5 rounded-xl bg-white px-4 py-2.5 text-xs font-bold text-slate-800 ring-1 ring-slate-200 hover:bg-slate-50"
          >
            <GraduationCap className="h-4 w-4 text-amber-600" /> Become an EX Changeable School
          </a>
        </div>
      </div>

      {/* Community Event Proposal Form */}
      {showProposalForm && (
        <form
          onSubmit={submitEventProposal}
          className="rounded-3xl border border-teal-200 bg-white p-6 shadow-sm space-y-4"
        >
          <h2 className="text-base font-extrabold text-slate-900">
            Propose a Community-Organised EX Changeable Event
          </h2>
          <p className="text-xs text-slate-600">
            All community-proposed events require Event Manager review and safety verification
            before public publication.
          </p>
          {proposalError && (
            <div className="rounded-xl bg-red-50 p-3 text-xs font-bold text-red-700">
              {proposalError}
            </div>
          )}
          {proposalNotice ? (
            <div className="flex items-center gap-2 rounded-xl bg-emerald-50 p-3 text-xs font-bold text-emerald-800">
              <CheckCircle2 className="h-4 w-4" /> {proposalNotice}
            </div>
          ) : (
            <div className="grid gap-3 sm:grid-cols-3">
              <input
                required
                value={proposalTitle}
                onChange={(e) => setProposalTitle(e.target.value)}
                placeholder="Event title (e.g., Lalitpur Book & Bike Swap)"
                className="rounded-xl border border-slate-200 px-3 py-2 text-xs sm:col-span-2"
              />
              <input
                required
                value={proposalCity}
                onChange={(e) => setProposalCity(e.target.value)}
                placeholder="City / Venue"
                className="rounded-xl border border-slate-200 px-3 py-2 text-xs"
              />
              <button
                type="submit"
                className="rounded-xl bg-slate-900 px-4 py-2 text-xs font-bold text-white sm:w-fit"
              >
                Submit for Approval
              </button>
            </div>
          )}
        </form>
      )}

      {/* Upcoming Events */}
      <section className="space-y-4">
        <h2 className="font-display text-xl font-extrabold text-slate-900">
          Upcoming EX Changeable Events
        </h2>
        <div className="grid gap-6 md:grid-cols-2">
          {events.map((ev) => {
            const isRegistered = registeredIds.includes(ev.id);
            return (
              <article
                key={ev.id}
                className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-6 shadow-sm space-y-4"
              >
                <div className="space-y-2.5">
                  <div className="flex items-center justify-between">
                    <span className="rounded-full bg-teal-50 px-3 py-1 text-xs font-bold text-teal-800">
                      {ev.edition}
                    </span>
                    <span className="rounded-full bg-emerald-50 px-2.5 py-0.5 text-[11px] font-bold text-emerald-700">
                      {ev.isOfficial ? 'Official Platform Event' : 'Community Organised'}
                    </span>
                  </div>
                  <h3 className="text-lg font-extrabold text-slate-900">{ev.title}</h3>
                  <p className="text-xs text-slate-600">{ev.description}</p>
                  <div className="flex flex-wrap gap-4 pt-1 text-xs text-slate-600">
                    <span className="inline-flex items-center gap-1">
                      <Calendar className="h-3.5 w-3.5 text-teal-600" />
                      {new Date(ev.eventDate).toLocaleDateString()}
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <MapPin className="h-3.5 w-3.5 text-teal-600" />
                      {ev.venue}, {ev.city}
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <Users className="h-3.5 w-3.5 text-teal-600" />
                      {ev.registeredCount} / {ev.capacity} registered
                    </span>
                  </div>
                </div>

                <div>
                  <button
                    type="button"
                    onClick={() => handleRegister(ev.id, ev.title)}
                    disabled={isRegistered}
                    className={`rounded-xl px-4 py-2 text-xs font-bold transition ${
                      isRegistered
                        ? 'bg-emerald-100 text-emerald-800'
                        : 'bg-slate-900 text-white hover:bg-teal-700'
                    }`}
                  >
                    {isRegistered ? 'Registered ✓' : 'Register Interest'}
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      </section>

      {/* NESTED CAMPAIGN: BECOME AN EX CHANGEABLE SCHOOL */}
      <section id="school" className="scroll-mt-24 rounded-3xl bg-amber-50 p-8 ring-1 ring-amber-200 space-y-6">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
          <div>
            <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-amber-800">
              <GraduationCap className="h-4 w-4" /> EX Changeable School Campaign
            </span>
            <h2 className="font-display mt-2 text-2xl font-extrabold text-slate-900 sm:text-3xl">
              Turn Your School Into a Centre for Community Exchange.
            </h2>
            <p className="mt-2 max-w-2xl text-sm text-slate-700">
              Join EX Changeable School and empower students to exchange, reuse, share, and support
              their communities. Approved schools receive official recognition badges, coordinator
              dashboards, and campaign toolkits.
            </p>
            <div className="mt-4 flex flex-wrap gap-2">
              {BRAND.hashtags.map((tag) => (
                <span
                  key={tag}
                  className="rounded-full bg-white px-3 py-1 text-xs font-bold text-amber-900 ring-1 ring-amber-200"
                >
                  {tag}
                </span>
              ))}
            </div>
          </div>

          <button
            type="button"
            onClick={() => setShowSchoolForm((v) => !v)}
            className="shrink-0 rounded-xl bg-slate-900 px-5 py-3 text-xs font-extrabold text-white shadow-sm hover:bg-teal-700"
          >
            {showSchoolForm ? 'Hide Application Form' : 'Apply for the Campaign'}
          </button>
        </div>

        {/* Interactive School Application Form */}
        {showSchoolForm && (
          <form
            onSubmit={submitSchoolApplication}
            className="rounded-2xl border border-amber-300 bg-white p-6 shadow-sm space-y-4"
          >
            <h3 className="text-base font-extrabold text-slate-900">
              Become an EX Changeable School — Official Application
            </h3>
            {schoolError && (
              <p className="rounded-xl bg-red-50 p-3 text-xs font-bold text-red-700">{schoolError}</p>
            )}
            {schoolNotice && (
              <p className="flex items-center gap-2 rounded-xl bg-emerald-50 p-3 text-xs font-bold text-emerald-800">
                <CheckCircle2 className="h-4 w-4" /> {schoolNotice}
              </p>
            )}
            <div className="grid gap-3 sm:grid-cols-2">
              <input
                required
                value={schoolName}
                onChange={(e) => setSchoolName(e.target.value)}
                placeholder="Official School Name *"
                className="rounded-xl border border-slate-200 px-3 py-2 text-xs"
              />
              <input
                required
                value={schoolCity}
                onChange={(e) => setSchoolCity(e.target.value)}
                placeholder="City / Location *"
                className="rounded-xl border border-slate-200 px-3 py-2 text-xs"
              />
              <input
                required
                type="email"
                value={officialEmail}
                onChange={(e) => setOfficialEmail(e.target.value)}
                placeholder="Official School Contact Email (kept private) *"
                className="rounded-xl border border-slate-200 px-3 py-2 text-xs"
              />
              <input
                required
                value={principalName}
                onChange={(e) => setPrincipalName(e.target.value)}
                placeholder="Principal or Authorised Representative *"
                className="rounded-xl border border-slate-200 px-3 py-2 text-xs"
              />
              <input
                required
                value={coordinatorName}
                onChange={(e) => setCoordinatorName(e.target.value)}
                placeholder="Campaign Coordinator Name *"
                className="rounded-xl border border-slate-200 px-3 py-2 text-xs"
              />
              <input
                type="number"
                min={10}
                value={estimatedStudents}
                onChange={(e) => setEstimatedStudents(e.target.value)}
                placeholder="Estimated Participating Students"
                className="rounded-xl border border-slate-200 px-3 py-2 text-xs"
              />
            </div>
            <textarea
              rows={2}
              value={proposedActivities}
              onChange={(e) => setProposedActivities(e.target.value)}
              placeholder="Proposed activities (e.g., term-end book swap, stationery & uniform drive, interschool sports swap)"
              className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs"
            />
            <label className="flex items-start gap-2 text-xs text-slate-700">
              <input
                type="checkbox"
                required
                checked={safeguardingConsent}
                onChange={(e) => setSafeguardingConsent(e.target.checked)}
                className="mt-0.5"
              />
              <span>
                We agree to the EX Changeable School Child Safeguarding Policy (guardian consent,
                coordinator oversight, zero public exposure of student contact details).
              </span>
            </label>
            <button
              type="submit"
              className="rounded-xl bg-teal-600 px-5 py-2.5 text-xs font-extrabold text-white hover:bg-teal-700"
            >
              Submit School Application
            </button>
          </form>
        )}

        {/* Recognised EX Changeable Schools (Admin-Approved Public Showcase) */}
        {approvedSchools.length > 0 && (
          <div className="space-y-3 pt-2">
            <h3 className="text-sm font-extrabold uppercase tracking-wider text-amber-900">
              Recognised EX Changeable Schools ({approvedSchools.length})
            </h3>
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {approvedSchools.map((s) => (
                <div
                  key={s.id}
                  className="rounded-2xl border border-amber-200 bg-white p-4 shadow-sm space-y-1.5"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-sm font-extrabold text-slate-900">{s.schoolName}</span>
                    <span className="rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-bold uppercase text-emerald-800">
                      Recognised
                    </span>
                  </div>
                  <p className="text-xs text-slate-500">
                    {s.schoolType} · {s.city}
                  </p>
                  {s.proposedActivities && (
                    <p className="text-xs text-slate-600 line-clamp-2">{s.proposedActivities}</p>
                  )}
                </div>
              ))}
            </div>
          </div>
        )}

        <div className="rounded-2xl border border-red-200 bg-red-50 p-5 space-y-2">
          <div className="flex items-center gap-2 text-red-800">
            <ShieldAlert className="h-5 w-5" />
            <h3 className="text-sm font-extrabold">Strict Student Safeguarding & Child Protection</h3>
          </div>
          <ul className="list-disc pl-5 text-xs text-red-900 space-y-1">
            <li>Parent/guardian consent and school coordinator oversight are mandatory for minors.</li>
            <li>Zero public exposure of children&apos;s contact information or precise location data.</li>
            <li>No unrestricted adult-to-minor direct messaging or independent high-value exchanges.</li>
          </ul>
        </div>
      </section>
    </div>
  );
}
