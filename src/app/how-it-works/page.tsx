import type { Metadata } from 'next';
import Link from 'next/link';
import { ArrowRight } from 'lucide-react';
import { BRAND } from '@/lib/brand/config';

export const metadata: Metadata = {
  title: `How ${BRAND.name} Works & Frequently Asked Questions`,
  description: `Learn how cashless exchange and Give Away work on ${BRAND.name}: list what you have, discover reciprocal matches, negotiate privately, and earn ExP.`,
  alternates: { canonical: `${BRAND.url}/how-it-works` },
};

const FAQS = [
  {
    q: `What is ${BRAND.name}?`,
    a: `${BRAND.name} is a global, cashless exchange and Give Away ecosystem where individuals, students, professionals, and businesses exchange products, services, skills, equipment, and legally exchangeable property—or give away useful items freely—without using money.`,
  },
  {
    q: 'How does a cashless barter marketplace work?',
    a: 'Instead of setting an asking price, you list what you have and specify up to three preferred items or services you would like in return (or stay open to other offers). Interested participants send exchange proposals, negotiate in private chat, arrange the handoff, and independently confirm completion.',
  },
  {
    q: 'Can I exchange services or skills instead of paying with money?',
    a: `Yes. ${BRAND.name} supports products for products, products for services, services for services, and services for products. For example, a designer can exchange web design hours for photography gear or home furniture.`,
  },
  {
    q: 'Can I list something to exchange without creating an account?',
    a: 'Yes. First-time visitors can publish a guest listing by providing at least an email address or phone number. You receive a private cryptographic management link to edit, pause, or remove your listing, and you can claim it into a registered account later.',
  },
  {
    q: 'Can businesses exchange inventory, equipment, and services?',
    a: 'Yes. Business Exchange is built for registered companies, agencies, retailers, and hospitality venues to swap surplus inventory, equipment, venue access, and professional capabilities without cash settlement.',
  },
  {
    q: 'What is the Exchange Vault?',
    a: 'If an item does not find a suitable online exchange partner, owners can request to submit it to the Exchange Vault. After review and physical intake inspection (with QR inventory tagging), eligible items can be displayed at future EX Changeable physical events.',
  },
  {
    q: 'How do ExP (Exchange Points) work? Are ExP money or cryptocurrency?',
    a: 'ExP (Exchange Points) are non-monetary recognition points earned when both parties independently confirm a genuine completed exchange or participate in approved EX Changeable events. ExP are not money, not cryptocurrency, and cannot be bought, sold, or converted into cash.',
  },
  {
    q: 'How can schools participate in EX Changeable School?',
    a: 'EX Changeable School is a nested programme within EX Changeable. Schools register a coordinator to run supervised student book drives, stationery swaps, and sports gear exchanges under strict child-safeguarding and guardian-consent rules.',
  },
];

export default function HowItWorksPage() {
  const faqJsonLd = {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: FAQS.map((item) => ({
      '@type': 'Question',
      name: item.q,
      acceptedAnswer: {
        '@type': 'Answer',
        text: item.a,
      },
    })),
  };

  return (
    <div className="mx-auto max-w-4xl px-4 py-10 space-y-12">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(faqJsonLd) }}
      />

      <div className="space-y-3">
        <span className="text-xs font-bold uppercase tracking-wider text-teal-700">
          Guide & Answer Hub
        </span>
        <h1 className="font-display text-3xl font-extrabold text-slate-900 sm:text-4xl">
          How {BRAND.name} Works
        </h1>
        <p className="text-sm leading-relaxed text-slate-600 sm:text-base">
          An exchange-first economy built around one simple shift: asking{' '}
          <strong>&ldquo;What can we exchange?&rdquo;</strong> instead of{' '}
          <strong>&ldquo;How much does it cost?&rdquo;</strong>
        </p>
      </div>

      <section className="grid gap-4 sm:grid-cols-2">
        {[
          {
            n: '01',
            t: 'List what you have',
            d: 'Add a product, household item, professional service, skill, equipment, or property. No account required for guest listings.',
          },
          {
            n: '02',
            t: 'Tell us what you want',
            d: 'Choose up to three preferred exchange options, or enable "Open to Other Offers" to invite creative proposals.',
          },
          {
            n: '03',
            t: 'Connect and negotiate',
            d: 'Review incoming EX proposals, send counteroffers, and chat privately. Contact info stays hidden until you click SHARE MY INFO.',
          },
          {
            n: '04',
            t: 'Complete & earn EXs',
            d: 'Meet or deliver the service, inspect and accept mutually, and both independently confirm completion to earn EXs.',
          },
        ].map((step) => (
          <div key={step.n} className="rounded-2xl border border-slate-200 bg-white p-6">
            <span className="font-display text-2xl font-black text-teal-600">{step.n}</span>
            <h2 className="mt-2 text-base font-extrabold text-slate-900">{step.t}</h2>
            <p className="mt-1.5 text-xs leading-relaxed text-slate-600">{step.d}</p>
          </div>
        ))}
      </section>

      <section className="space-y-4">
        <h2 className="font-display text-2xl font-extrabold text-slate-900">
          Frequently Asked Questions
        </h2>
        <div className="space-y-3">
          {FAQS.map((item) => (
            <article key={item.q} className="rounded-2xl border border-slate-200 bg-white p-5">
              <h3 className="text-sm font-extrabold text-slate-900">{item.q}</h3>
              <p className="mt-2 text-xs leading-relaxed text-slate-600 sm:text-sm">{item.a}</p>
            </article>
          ))}
        </div>
      </section>

      <div className="rounded-3xl bg-slate-900 p-8 text-center text-white">
        <h2 className="font-display text-xl font-extrabold">Ready to try your first exchange?</h2>
        <div className="mt-4 flex flex-wrap justify-center gap-3">
          <Link
            href="/list"
            className="inline-flex items-center gap-1.5 rounded-xl bg-amber-400 px-5 py-3 text-xs font-extrabold text-slate-950"
          >
            Offer What I Have <ArrowRight className="h-4 w-4" />
          </Link>
          <Link
            href="/explore"
            className="inline-flex items-center gap-1.5 rounded-xl bg-white/10 px-5 py-3 text-xs font-bold text-white"
          >
            Explore Available Exchanges
          </Link>
        </div>
      </div>
    </div>
  );
}
