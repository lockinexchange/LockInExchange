'use client';

import { useEffect, useState } from 'react';
import { CheckCircle2, Clock, ShieldCheck } from 'lucide-react';

interface ProviderDiag {
  id: string;
  name: string;
  configured: boolean;
  enabled: boolean;
  scopes: string;
  requiredRedirectUri?: string;
  statusNote: string;
}

interface AuthDiagResponse {
  supabaseProjectRef: string;
  productionSiteUrl: string;
  appCallbackUri: string;
  supabaseOAuthCallbackUri: string;
  providers: ProviderDiag[];
}

export function AdminAuthDiagnostics() {
  const [diag, setDiag] = useState<AuthDiagResponse | null>(null);

  useEffect(() => {
    fetch('/api/admin/auth-providers', { cache: 'no-store' })
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => setDiag(d))
      .catch(() => {});
  }, []);

  if (!diag) return null;

  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-6 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="flex items-center gap-2 text-base font-extrabold text-[#0B1120]">
          <ShieldCheck className="h-5 w-5 text-[#0D9488]" /> User Authentication Provider Diagnostics
        </h2>
        <span className="font-mono text-[11px] text-slate-500">
          App Callback: {diag.appCallbackUri}
        </span>
      </div>

      <div className="rounded-xl bg-slate-50 p-3 text-xs text-slate-700 ring-1 ring-slate-200">
        <p className="font-bold text-slate-900">
          Authorised OAuth Redirect URI (register in Google Cloud &amp; Meta Developer Console):
        </p>
        <p className="mt-1 break-all font-mono text-[11px] font-bold text-teal-800">
          {diag.supabaseOAuthCallbackUri}
        </p>
      </div>

      <div className="grid gap-3 md:grid-cols-3">
        {diag.providers.map((p) => (
          <div
            key={p.id}
            className="rounded-xl border border-slate-200 bg-slate-50/50 p-4 text-xs space-y-2"
          >
            <div className="flex items-center justify-between gap-2">
              <span className="font-extrabold text-[#0B1120]">{p.name}</span>
              <span
                className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-bold ${
                  p.enabled
                    ? 'bg-emerald-100 text-emerald-800'
                    : 'bg-amber-100 text-amber-900'
                }`}
              >
                {p.enabled ? (
                  <>
                    <CheckCircle2 className="h-3 w-3" /> Enabled
                  </>
                ) : (
                  <>
                    <Clock className="h-3 w-3" /> Not Enabled
                  </>
                )}
              </span>
            </div>
            <p className="text-[11px] text-slate-500">
              <strong>Scopes:</strong> {p.scopes}
            </p>
            <p className="text-[11px] leading-relaxed text-slate-600">{p.statusNote}</p>
          </div>
        ))}
      </div>
    </section>
  );
}
