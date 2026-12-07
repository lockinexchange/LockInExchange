import type { Metadata } from 'next';
import Link from 'next/link';
import { Calendar, CheckCircle2, HeartHandshake, MapPin } from 'lucide-react';
import { CsrCampaign, INITIAL_CSR_CAMPAIGNS } from '@/lib/csr/campaigns';
import { sbRest } from '@/lib/supabase/server-rest';
import { BRAND } from '@/lib/brand/config';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'CSR & Community Impact',
  description:
    'Non-monetary community resource-sharing, school sports equipment, and educational reuse initiatives published by platform administrators.',
  alternates: { canonical: `${BRAND.url}/csr` },
};

interface DbCsrRow {
  id: string;
  slug: string;
  title: string;
  description: string;
  objectives: string[] | null;
  organising_partners: string[] | null;
  target_beneficiaries: string | null;
  location: string;
  start_date: string;
  end_date: string | null;
  participation_instructions: string | null;
  verified_outcomes: string[] | null;
  status: CsrCampaign['status'];
}

async function loadPublicCsrCampaigns(): Promise<CsrCampaign[]> {
  const res = await sbRest('csr_campaigns?select=*&status=in.(active,completed)&order=created_at.desc');
  if (res && res.ok) {
    const rows = (await res.json()) as DbCsrRow[];
    if (rows.length > 0) {
      return rows.map((r) => ({
        id: r.id,
        slug: r.slug,
        title: r.title,
        description: r.description,
        objectives: Array.isArray(r.objectives) ? r.objectives : [],
        organisingPartners: Array.isArray(r.organising_partners) ? r.organising_partners : [],
        targetBeneficiaries: r.target_beneficiaries || 'Local communities',
        location: r.location,
        startDate: r.start_date,
        endDate: r.end_date || undefined,
        participationInstructions: r.participation_instructions || '',
        verifiedOutcomes: Array.isArray(r.verified_outcomes) ? r.verified_outcomes : [],
        status: r.status,
      }));
    }
  }
  return INITIAL_CSR_CAMPAIGNS;
}

export default async function CsrPage() {
  const campaigns = await loadPublicCsrCampaigns();

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 space-y-10">
      <div className="rounded-3xl bg-slate-900 p-8 text-white sm:p-10">
        <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-emerald-400">
          <HeartHandshake className="h-4 w-4" /> CSR & Community Impact
        </span>
        <h1 className="font-display mt-2 text-2xl font-extrabold sm:text-4xl">
          Community Reuse & Social Impact Initiatives
        </h1>
        <p className="mt-2 max-w-2xl text-sm text-slate-300">
          Administrator-published community initiatives connecting reusable resources with schools,
          youth sports, and local reading rooms. Zero cash fundraising; only verified outcomes are
          published.
        </p>
      </div>

      <div className="grid gap-6 md:grid-cols-2">
        {campaigns.map((c) => (
          <article key={c.id} className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm space-y-4">
            <div className="flex items-center justify-between text-xs">
              <span className="rounded-full bg-emerald-50 px-3 py-1 font-bold uppercase text-emerald-800">
                {c.status}
              </span>
              <span className="inline-flex items-center gap-1 text-slate-500">
                <MapPin className="h-3.5 w-3.5 text-teal-600" /> {c.location}
              </span>
            </div>

            <h2 className="font-display text-xl font-extrabold text-slate-900">{c.title}</h2>
            <p className="text-xs leading-relaxed text-slate-600">{c.description}</p>

            <div className="rounded-2xl bg-slate-50 p-4 text-xs space-y-1.5">
              <p className="font-bold text-slate-900">Objectives</p>
              <ul className="space-y-1 text-slate-600">
                {c.objectives.map((o) => (
                  <li key={o} className="flex items-start gap-1.5">
                    <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-teal-600" />
                    <span>{o}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="text-xs space-y-1 text-slate-600">
              <p><strong>Target Beneficiaries:</strong> {c.targetBeneficiaries}</p>
              <p><strong>How to Participate:</strong> {c.participationInstructions}</p>
              <p className="inline-flex items-center gap-1 text-[11px] text-slate-500 pt-1">
                <Calendar className="h-3.5 w-3.5" /> Start: {c.startDate}
                {c.endDate ? ` · End: ${c.endDate}` : ''}
              </p>
            </div>

            <div className="border-t border-slate-100 pt-3 text-[11px] text-slate-500">
              <strong>Verified Outcomes:</strong> {c.verifiedOutcomes.join(' ')}
            </div>
          </article>
        ))}
      </div>

      <div className="rounded-2xl border border-slate-200 bg-white p-6 text-center text-xs text-slate-600">
        Have an item to share freely? Publish a{' '}
        <Link href="/list" className="font-bold text-teal-700 underline">
          Give Away listing
        </Link>{' '}
        and choose <strong>Prioritise Schools</strong> or <strong>Prioritise Verified Organisations</strong>.
      </div>
    </div>
  );
}
