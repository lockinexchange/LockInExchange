import Link from 'next/link';

export function Footer() {
  return (
    <footer className="border-t border-slate-200 bg-slate-900 pb-24 text-slate-300 lg:pb-10">
      <div className="mx-auto grid max-w-7xl gap-8 px-4 py-12 md:grid-cols-4">
        <div>
          <div className="flex items-center gap-2">
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-teal-500 text-xs font-black text-slate-950">
              EX
            </span>
            <span className="text-sm font-extrabold text-white">LOCK IN EXCHANGE</span>
          </div>
          <p className="mt-3 text-xs leading-relaxed text-slate-400">
            Have Something. Need Something. Lock In an Exchange. A global, cashless barter-first
            ecosystem where value is exchanged directly without money.
          </p>
        </div>

        <div>
          <h4 className="text-xs font-bold uppercase tracking-wider text-white">Ecosystem</h4>
          <ul className="mt-3 space-y-2 text-xs">
            <li><Link href="/community-exchange" className="hover:text-white">Community Exchange</Link></li>
            <li><Link href="/business-exchange" className="hover:text-white">Business Exchange</Link></li>
            <li><Link href="/ex-changeable" className="hover:text-white">EX Changeable Markets</Link></li>
            <li><Link href="/school" className="hover:text-white">EX Changeable School</Link></li>
            <li><Link href="/exs" className="hover:text-white">EXs Rewards Economy</Link></li>
          </ul>
        </div>

        <div>
          <h4 className="text-xs font-bold uppercase tracking-wider text-white">Participate</h4>
          <ul className="mt-3 space-y-2 text-xs">
            <li><Link href="/list" className="hover:text-white">Guest Listing (No Account)</Link></li>
            <li><Link href="/explore" className="hover:text-white">Explore Exchanges</Link></li>
            <li><Link href="/founding-exchangers" className="hover:text-white">First 1,000 Founding Exchangers</Link></li>
            <li><Link href="/admin" className="hover:text-white">Administration Panel</Link></li>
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
        © {new Date().getFullYear()} LOCK IN EXCHANGE (lockinexchange.com). Non-custodial barter
        platform. No cash buying, selling, or monetary settlement.
      </div>
    </footer>
  );
}
