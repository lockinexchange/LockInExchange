import Link from 'next/link';
import { BrandLogo } from '@/components/BrandLogo';
import { BRAND } from '@/lib/brand/config';

export function Footer() {
  return (
    <footer className="border-t border-slate-800 bg-[#0B1120] pb-24 text-slate-300 lg:pb-10">
      <div className="mx-auto grid max-w-7xl gap-8 px-4 py-14 md:grid-cols-4">
        <div>
          <BrandLogo variant="horizontal" theme="dark" />
          <p className="mt-4 font-mono text-[11px] font-bold uppercase tracking-widest text-[#FF5733]">
            {BRAND.tagline}
          </p>
          <p className="mt-2 text-xs leading-relaxed text-slate-400">
            Make Every Exchange Babbal. An exchange-first community ecosystem rooted in Nepal and
            built for the world.
          </p>
          <p className="mt-3 text-xs text-slate-400">
            Official Contact:{' '}
            <a
              href={`mailto:${BRAND.supportEmail}`}
              className="font-semibold text-teal-400 hover:text-teal-300 hover:underline"
            >
              {BRAND.supportEmail}
            </a>
          </p>
        </div>

        <div>
          <h4 className="text-xs font-bold uppercase tracking-wider text-white">Ecosystem</h4>
          <ul className="mt-3 space-y-2 text-xs">
            <li><Link href="/community-exchange" className="hover:text-white">Community Exchange</Link></li>
            <li><Link href="/business-exchange" className="hover:text-white">Business Exchange</Link></li>
            <li><Link href="/exchange-vault" className="hover:text-white">The Exchange Vault</Link></li>
            <li><Link href="/ex-changeable" className="hover:text-white">EX Changeable Events</Link></li>
            <li><Link href="/ex-changeable#school" className="hover:text-white">EX Changeable School</Link></li>
            <li><Link href="/exp" className="hover:text-white">ExP — Exchange Points</Link></li>
          </ul>
        </div>

        <div>
          <h4 className="text-xs font-bold uppercase tracking-wider text-white">Learn & Discover</h4>
          <ul className="mt-3 space-y-2 text-xs">
            <li><Link href="/how-it-works" className="hover:text-white">How It Works & FAQs</Link></li>
            <li><Link href="/matches" className="hover:text-white">Your Potential Matches</Link></li>
            <li><Link href="/csr" className="hover:text-white">CSR & Community Impact</Link></li>
            <li><Link href="/about" className="hover:text-white">About {BRAND.name}</Link></li>
            <li><Link href="/founding-exchangers" className="hover:text-white">First 1,000 Founding Exchangers</Link></li>
          </ul>
        </div>

        <div>
          <h4 className="text-xs font-bold uppercase tracking-wider text-white">Trust & Legal</h4>
          <ul className="mt-3 space-y-2 text-xs">
            <li><Link href="/legal#terms" className="hover:text-white">Terms of Service</Link></li>
            <li><Link href="/legal#privacy" className="hover:text-white">Privacy Policy</Link></li>
            <li><Link href="/legal#guest" className="hover:text-white">Guest Listing Terms</Link></li>
            <li><Link href="/legal#property" className="hover:text-white">Property Due-Diligence Notice</Link></li>
          </ul>
        </div>
      </div>

      <div className="border-t border-slate-800 px-4 py-5 text-center text-[11px] text-slate-500">
        © {new Date().getFullYear()} {BRAND.name} ({BRAND.domain}). Non-custodial barter ecosystem.
        No cash buying, selling, or monetary settlement.
      </div>
    </footer>
  );
}
