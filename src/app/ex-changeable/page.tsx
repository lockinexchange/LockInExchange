'use client';

import { useState } from 'react';
import {
  Calendar,
  CheckCircle2,
  GraduationCap,
  MapPin,
  PlusCircle,
  ShieldAlert,
  Users,
} from 'lucide-react';
import { store } from '@/lib/data/store';
import { trackEvent } from '@/lib/analytics/events';

const SCHOOL_HASHTAGS = [
  '#EXChangeableSchool',
  '#LockInExchange',
  '#ExchangeNotBuy',
  '#HaveSomethingNeedSomething',
  '#EXChangeable',
];

export default function ExChangeablePage() {
  const [registeredIds, setRegisteredIds] = useState<string[]>([]);
  const [showProposalForm, setShowProposalForm] = useState(false);
  const [proposalTitle, setProposalTitle] = useState('');
  const [proposalCity, setProposalCity] = useState('');
  const [proposalSubmitted, setProposalSubmitted] = useState(false);

  function handleRegister(eventId: string, eventTitle: string) {
    if (!registeredIds.includes(eventId)) {
      setRegisteredIds((prev) => [...prev, eventId]);
      trackEvent('event_registration', { eventId, eventTitle });
    }
  }

  function submitEventProposal(e: React.FormEvent) {
    e.preventDefault();
    if (!proposalTitle.trim() || !proposalCity.trim()) return;
    setProposalSubmitted(true);
    setProposalTitle('');
    setProposalCity('');
  }

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 space-y-12">
      {/* Hero */}
      <div className="rounded-3xl bg-teal-50 p-8 ring-1 ring-teal-200 sm:p-10">
        <span className="text-xs font-bold uppercase tracking-wider text-teal-800">
          EX Changeable — Physical Markets & Community Movement
        </span>
        <h1 className="font-display mt-2 text-2xl font-extrabold text-slate-900 sm:text-4xl">
          Where the Digital Exchange Comes to Life
        </h1>
        <p className="mt-2 max-w-2xl text-sm text-slate-700">
          Attend official LOCK IN EXCHANGE physical markets, propose a moderated community edition
          in your city, or bring the supervised <strong>EX Changeable School</strong> programme to
          your campus.
        </p>
        <div className="mt-5 flex flex-wrap gap-3">
          <button
            type="button"
            onClick={() => setShowProposalForm((v) => !v)}
            className="inline-flex items-center gap-1.5 rounded-xl bg-teal-700 px-4 py-2.5 text-xs font-extrabold text-white hover:bg-teal-800"
          >
            <PlusCircle className="h-4 w-4" /> Organise an EX Changeable Event
          </button>
          <a
            href="#school"
            className="inline-flex items-center gap-1.5 rounded-xl bg-white px-4 py-2.5 text-xs font-bold text-slate-800 ring-1 ring-slate-200 hover:bg-slate-50"
          >
            <GraduationCap className="h-4 w-4 text-amber-600" /> Jump to EX Changeable School
          </a>
        </div>
      </div>

      {/* Community Event Proposal Form (Moderation Required) */}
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
          {proposalSubmitted ? (
            <div className="flex items-center gap-2 rounded-xl bg-emerald-50 p-3 text-xs font-bold text-emerald-800">
              <CheckCircle2 className="h-4 w-4" /> Proposal submitted to the Event Moderation Queue!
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
          {store.events.map((ev) => {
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
                      {ev.registeredCount + (isRegistered ? 1 : 0)} / {ev.capacity} registered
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

      {/* NESTED PROGRAMME: EX CHANGEABLE SCHOOL */}
      <section id="school" className="scroll-mt-24 rounded-3xl bg-amber-50 p-8 ring-1 ring-amber-200 space-y-6">
        <div>
          <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-amber-800">
            <GraduationCap className="h-4 w-4" /> Nested Programme · EX Changeable School
          </span>
          <h2 className="font-display mt-2 text-2xl font-extrabold text-slate-900 sm:text-3xl">
            EX Changeable School — Exchange. Learn. Reuse. Share.
          </h2>
          <p className="mt-2 max-w-3xl text-sm text-slate-700">
            An educational initiative within the EX Changeable movement encouraging student-led
            book drives, stationery swaps, uniform exchanges, and sports equipment sharing under
            teacher and school coordinator oversight.
          </p>
          <div className="mt-4 flex flex-wrap gap-2">
            {SCHOOL_HASHTAGS.map((tag) => (
              <span
                key={tag}
                className="rounded-full bg-white px-3 py-1 text-xs font-bold text-amber-900 ring-1 ring-amber-200"
              >
                {tag}
              </span>
            ))}
          </div>
        </div>

        <div className="grid gap-4 md:grid-cols-3 text-xs">
          <div className="rounded-2xl bg-white p-5 ring-1 ring-amber-200/70">
            <h3 className="font-extrabold text-slate-900">School Clubs & Book Drives</h3>
            <p className="mt-1.5 text-slate-600">
              Register a school coordinator, establish a student exchange club, and run term-end
              textbook and stationery exchange drives.
            </p>
          </div>
          <div className="rounded-2xl bg-white p-5 ring-1 ring-amber-200/70">
            <h3 className="font-extrabold text-slate-900">Interschool Activities</h3>
            <p className="mt-1.5 text-slate-600">
              Supervised interschool exchange days for sports gear, musical instruments, and
              learning resources.
            </p>
          </div>
          <div className="rounded-2xl bg-white p-5 ring-1 ring-amber-200/70">
            <h3 className="font-extrabold text-slate-900">Consent-Based Media</h3>
            <p className="mt-1.5 text-slate-600">
              Schools can submit campaign stories and photos only with verified guardian consent and
              human moderation prior to publication.
            </p>
          </div>
        </div>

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
