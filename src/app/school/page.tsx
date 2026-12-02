import { GraduationCap, ShieldAlert } from 'lucide-react';

export default function ExChangeableSchoolPage() {
  const hashtags = [
    '#EXChangeableSchool',
    '#LockInExchange',
    '#ExchangeNotBuy',
    '#HaveSomethingNeedSomething',
    '#EXChangeable',
  ];

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 space-y-8">
      <div className="rounded-3xl bg-amber-50 p-8 ring-1 ring-amber-200">
        <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-amber-800">
          <GraduationCap className="h-4 w-4" /> EX Changeable — School
        </span>
        <h1 className="mt-2 text-2xl font-extrabold text-slate-900 sm:text-3xl">
          Exchange. Reuse. Learn. Repeat.
        </h1>
        <p className="mt-2 max-w-2xl text-sm text-slate-700">
          Empowering students to exchange textbooks, stationery, uniforms, and sports gear through
          school-supervised clubs and drives.
        </p>
        <div className="mt-4 flex flex-wrap gap-2">
          {hashtags.map((tag) => (
            <span key={tag} className="rounded-full bg-white px-3 py-1 text-xs font-bold text-amber-900 ring-1 ring-amber-200">
              {tag}
            </span>
          ))}
        </div>
      </div>

      <div className="rounded-2xl border border-red-200 bg-red-50 p-6 space-y-2">
        <div className="flex items-center gap-2 text-red-800">
          <ShieldAlert className="h-5 w-5" />
          <h2 className="text-sm font-extrabold">Strict Student Safeguarding & Child Protection</h2>
        </div>
        <ul className="list-disc pl-5 text-xs text-red-900 space-y-1">
          <li>School coordinator oversight and parent/guardian consent required for minors.</li>
          <li>Zero public display of children&apos;s personal contact info or precise locations.</li>
          <li>No unrestricted adult-to-minor direct messaging or independent high-value swaps.</li>
          <li>All student media submissions require verified consent and human moderation before publication.</li>
        </ul>
      </div>
    </div>
  );
}
