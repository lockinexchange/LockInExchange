/**
 * Central Brand Configuration System — Babbal Exchange
 *
 * Official Brand: Babbal Exchange
 * Official Domain: https://www.babbalexchange.com (canonical)
 * Legacy Redirect Domain: lockinexchange.com (HTTP 301 permanent redirect)
 */
export const BRAND = {
  /** Official public-facing brand name */
  name: 'Babbal Exchange',
  /** Compact wordmark used on small screens */
  shortName: 'Babbal',
  /** Standalone symbol letter */
  symbolLetter: 'B',
  /** Core philosophy tagline */
  tagline: 'Have Something. Need Something. Exchange Something.',
  /** Supporting Babbal brand line */
  subTagline:
    "Discover what others have, find what you need, and give useful things a new home. That's the Babbal way.",
  /** Closing brand signature */
  signature: 'Make every exchange Babbal.',
  /** Short SEO description */
  description:
    "Discover what others have, find what you need, and give useful things a new home. Exchange products, services, skills, and assets—the Babbal way.",
  /** Official canonical domain & URL */
  domain: 'babbalexchange.com',
  url: 'https://www.babbalexchange.com',
  legacyDomain: 'lockinexchange.com',
  supportEmail: 'hello@babbalexchange.com',
  socialHandle: '@babbalexchange',
  /** Official points terminology */
  points: {
    shortName: 'ExP',
    fullName: 'Exchange Points',
  },
  /** Ecosystem programme names */
  programmes: {
    community: 'Community Exchange',
    business: 'Business Exchange',
    events: 'EX Changeable',
    school: 'EX Changeable School',
    vault: 'The Exchange Vault',
    csr: 'CSR & Community Impact',
  },
  /** Official hashtags */
  hashtags: [
    '#BabbalExchange',
    '#EXChangeable',
    '#EXChangeableSchool',
    '#ExchangeNotBuy',
    '#HaveSomethingNeedSomething',
  ],
} as const;
