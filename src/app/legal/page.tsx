import { BRAND } from '@/lib/brand/config';

export default function LegalPage() {
  return (
    <div className="mx-auto max-w-4xl px-4 py-10 space-y-8 text-sm text-slate-700">
      <h1 className="font-display text-3xl font-extrabold text-slate-900">
        {BRAND.name} — Legal, Privacy & Exchange Guidelines
      </h1>

      <section id="terms" className="space-y-2">
        <h2 className="text-lg font-bold text-slate-900">1. Terms of Service & Non-Custodial Role</h2>
        <p>
          {BRAND.name} ({BRAND.domain}) is a cashless exchange and Give Away discovery platform. We
          do not buy, sell, own, inspect, or take possession of any listed items or services (except
          under separate Exchange Vault physical intake agreements). Participants are solely
          responsible for inspecting and accepting exchanged or given-away items and services.
        </p>
      </section>

      <section id="privacy" className="space-y-2">
        <h2 className="text-lg font-bold text-slate-900">2. Privacy Policy & Contact Protection</h2>
        <p>
          Personal contact details (phone numbers, email addresses, and exact locations) are never
          exposed publicly or automatically in chat. Contact sharing occurs only after explicit user
          confirmation via &ldquo;SHARE MY INFO&rdquo; and is audit-logged.
        </p>
      </section>

      <section id="guest" className="space-y-2">
        <h2 className="text-lg font-bold text-slate-900">3. Guest Listing Terms</h2>
        <p>
          Guest listings are managed via cryptographic ownership tokens sent privately to the
          provided contact channel. Tokens expire automatically and are never exposed in public URLs
          or analytics.
        </p>
      </section>

      <section id="property" className="space-y-2">
        <h2 className="text-lg font-bold text-slate-900">4. Property & High-Value Asset Notice</h2>
        <p>
          {BRAND.name} does not perform legal title transfer. Uploading ownership documents does not
          constitute legal verification. Users must engage qualified legal professionals and follow
          applicable land-registration laws.
        </p>
      </section>

      <section id="contact" className="space-y-2">
        <h2 className="text-lg font-bold text-slate-900">5. Official Contact & Data Requests</h2>
        <p>
          For privacy requests, account or data deletion, child-safeguarding enquiries, or legal
          notices, please contact our official team at{' '}
          <a
            href={`mailto:${BRAND.supportEmail}`}
            className="font-semibold text-teal-700 underline hover:text-teal-800"
          >
            {BRAND.supportEmail}
          </a>
          .
        </p>
      </section>
    </div>
  );
}
