import { Calendar, MapPin, Users } from 'lucide-react';
import { store } from '@/lib/data/store';

export const dynamic = 'force-dynamic';

export default function ExChangeableEventsPage() {
  return (
    <div className="mx-auto max-w-7xl px-4 py-8 space-y-8">
      <div className="rounded-3xl bg-teal-50 p-8 ring-1 ring-teal-200">
        <span className="text-xs font-bold uppercase tracking-wider text-teal-800">
          EX Changeable Physical Markets
        </span>
        <h1 className="mt-2 text-2xl font-extrabold text-slate-900 sm:text-3xl">
          Where the Digital Exchange Comes to Life
        </h1>
        <p className="mt-2 max-w-2xl text-sm text-slate-700">
          Attend official LOCK IN EXCHANGE markets or apply to organise a moderated community
          edition in your neighbourhood.
        </p>
      </div>

      <div className="grid gap-6 md:grid-cols-2">
        {store.events.map((ev) => (
          <article key={ev.id} className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm space-y-3">
            <div className="flex items-center justify-between">
              <span className="rounded-full bg-teal-50 px-3 py-1 text-xs font-bold text-teal-800">
                {ev.edition}
              </span>
              <span className="rounded-full bg-emerald-50 px-2.5 py-0.5 text-[11px] font-bold text-emerald-700">
                {ev.isOfficial ? 'Official Platform Event' : 'Community Organised'}
              </span>
            </div>
            <h2 className="text-lg font-extrabold text-slate-900">{ev.title}</h2>
            <p className="text-xs text-slate-600">{ev.description}</p>
            <div className="flex flex-wrap gap-4 pt-2 text-xs text-slate-600">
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
          </article>
        ))}
      </div>
    </div>
  );
}
