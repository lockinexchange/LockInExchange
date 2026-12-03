/**
 * Central Brand Configuration System
 *
 * The final brand name is currently under review. All user-facing brand strings,
 * wordmarks, points naming (ExP), taglines, and domain references are centralized
 * here so migrating to the approved final brand name requires editing one file.
 */
export const BRAND = {
  /** Active display name built around EXCHANGE (easily swappable when final name is approved) */
  name: 'EXCHANGE',
  /** Compact wordmark used on small screens */
  shortName: 'EXCHANGE',
  /** Standalone symbol letter */
  symbolLetter: 'X',
  /** Core philosophy tagline */
  tagline: 'Have Something. Need Something. Exchange Something.',
  /** Short supporting description */
  description:
    'Discover a smarter way to find what you need. Offer something you have, connect with people who want it, and make an exchange happen.',
  /** Temporary operational domain (do not change DNS/callbacks without approval) */
  domain: 'lockinexchange.com',
  url: 'https://www.lockinexchange.com',
  supportEmail: 'noreply@lockinexchange.com',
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
  },
  /** Default hashtags */
  hashtags: [
    '#EXChangeable',
    '#EXChangeableSchool',
    '#ExchangeNotBuy',
    '#HaveSomethingNeedSomething',
  ],
} as const;
