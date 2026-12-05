import { BRAND } from '@/lib/brand/config';

export interface BrandDesignSystem {
  brandName: string;
  officialDomain: string;
  tagline: string;
  coreProposition: string;
  pointsSystem: {
    shortName: string;
    fullName: string;
    nonMonetaryRule: string;
  };
  colors: {
    deepNavy: string;
    electricCoral: string;
    vibrantTeal: string;
    deepTeal: string;
    warmOffWhite: string;
    pureWhite: string;
  };
  typography: {
    display: string;
    body: string;
  };
  logoAssets: {
    symbolSvg: string;
    primaryPng1024: string;
    horizontalLightSvg: string;
    horizontalDarkSvg: string;
  };
  personality: string[];
  approvedClaims: string[];
  restrictedClaims: string[];
}

export const BABBAL_BRAND_DESIGN_SYSTEM: BrandDesignSystem = {
  brandName: BRAND.name,
  officialDomain: BRAND.url,
  tagline: 'Make Every Exchange Babbal.',
  coreProposition: 'Have Something. Need Something. Exchange Something.',
  pointsSystem: {
    shortName: 'ExP',
    fullName: 'Exchange Points',
    nonMonetaryRule:
      'ExP are non-monetary community recognition points earned through verified exchanges and Give Aways. They can never be purchased, redeemed for cash, or assigned monetary value.',
  },
  colors: {
    deepNavy: '#0B1120',
    electricCoral: '#FF5733',
    vibrantTeal: '#14B8A6',
    deepTeal: '#0D9488',
    warmOffWhite: '#F8F7F4',
    pureWhite: '#FFFFFF',
  },
  typography: {
    display: 'Plus Jakarta Sans',
    body: 'Inter',
  },
  logoAssets: {
    symbolSvg: '/brand/logo-symbol.svg',
    primaryPng1024: '/Logo/png/babbal-exchange-symbol-primary-1024px.png',
    horizontalLightSvg: '/Logo/svg/babbal-exchange-horizontal-light.svg',
    horizontalDarkSvg: '/Logo/svg/babbal-exchange-horizontal-dark.svg',
  },
  personality: [
    'Energetic',
    'Approachable',
    'Trustworthy',
    'Modern',
    'Community-oriented',
    'Optimistic',
    'Innovative',
    'Sustainable',
    'Inclusive',
  ],
  approvedClaims: [
    '100% cashless community exchange and Give Away platform',
    'Zero asking prices, zero cash top-ups, zero listing fees',
    'Guest listing available in under 60 seconds without requiring an account first',
    'Two core intentions: EXCHANGE (offer and receive) and GIVE AWAY (free, no exchange required)',
    'Privacy-first nearby discovery using approximate neighborhood zones',
    'Private contact details remain hidden until explicit SHARE MY INFO confirmation',
    'Dual completion confirmation before non-monetary ExP (Exchange Points) are recorded',
    'EX Changeable physical community markets and supervised EX Changeable School programmes',
    'The Exchange Vault offers staff-verified QR-tracked custody for event items',
  ],
  restrictedClaims: [
    'Never refer to the active brand as Lock In Exchange',
    'Never refer to Exchange Points as EXs — always use ExP',
    'Never mention buying, selling, asking prices, cash top-ups, payment gateways, or cash-equivalent ExP',
    'Never fabricate user counts, completed exchange numbers, environmental CO2 savings, or unverified partnerships',
    'Never expose private emails, phone numbers, exact residential addresses, guest tokens, or property documents',
  ],
};

export interface SeedTopicOpportunity {
  topicKey: string;
  topicType: 'seo_cluster' | 'aeo_question' | 'geo_entity' | 'website_change';
  pillar:
    | 'education_circular'
    | 'exchange_giveaway_stories'
    | 'product_feature_education'
    | 'community_ex_changeable'
    | 'business_csr_partnerships'
    | 'brand_awareness_campaigns';
  primaryKeyword: string;
  question?: string;
  destinationPath: string;
  targetRegion: string;
  priorityScore: number;
}

export const INITIAL_SEO_AEO_GEO_TOPICS: SeedTopicOpportunity[] = [
  {
    topicKey: 'aeo-what-is-barter-exchange',
    topicType: 'aeo_question',
    pillar: 'education_circular',
    primaryKeyword: 'online barter exchange platform',
    question: 'What is barter exchange and how does a cashless exchange platform work?',
    destinationPath: '/how-it-works',
    targetRegion: 'GLOBAL',
    priorityScore: 95,
  },
  {
    topicKey: 'aeo-exchange-vs-giveaway',
    topicType: 'aeo_question',
    pillar: 'exchange_giveaway_stories',
    primaryKeyword: 'give away unused items online',
    question: 'What is the difference between exchanging an item and giving it away on Babbal Exchange?',
    destinationPath: '/nepal/give-away',
    targetRegion: 'NP',
    priorityScore: 92,
  },
  {
    topicKey: 'seo-nearby-exchanges-map',
    topicType: 'seo_cluster',
    pillar: 'product_feature_education',
    primaryKeyword: 'find nearby exchanges privacy first',
    question: 'How can I discover nearby exchanges safely without sharing my home address?',
    destinationPath: '/nearby',
    targetRegion: 'NP',
    priorityScore: 94,
  },
  {
    topicKey: 'geo-babbal-entity-identity',
    topicType: 'geo_entity',
    pillar: 'brand_awareness_campaigns',
    primaryKeyword: 'Babbal Exchange cashless ecosystem',
    question: 'What is Babbal Exchange?',
    destinationPath: '/about',
    targetRegion: 'GLOBAL',
    priorityScore: 90,
  },
  {
    topicKey: 'seo-business-inventory-exchange',
    topicType: 'seo_cluster',
    pillar: 'business_csr_partnerships',
    primaryKeyword: 'business surplus inventory exchange',
    question: 'How can businesses exchange surplus equipment or services without cash?',
    destinationPath: '/business-exchange',
    targetRegion: 'GLOBAL',
    priorityScore: 88,
  },
  {
    topicKey: 'aeo-ex-changeable-events',
    topicType: 'aeo_question',
    pillar: 'community_ex_changeable',
    primaryKeyword: 'EX Changeable community exchange market',
    question: 'How do EX Changeable physical markets and school sharing campaigns work?',
    destinationPath: '/ex-changeable',
    targetRegion: 'NP',
    priorityScore: 91,
  },
  {
    topicKey: 'seo-exchange-vault-custody',
    topicType: 'seo_cluster',
    pillar: 'product_feature_education',
    primaryKeyword: 'Exchange Vault QR tracked items',
    question: 'How does The Exchange Vault keep event items verified and tracked?',
    destinationPath: '/exchange-vault',
    targetRegion: 'NP',
    priorityScore: 85,
  },
  {
    topicKey: 'aeo-circular-economy-reuse',
    topicType: 'aeo_question',
    pillar: 'education_circular',
    primaryKeyword: 'circular economy community reuse',
    question: 'How does community reuse reduce waste in a circular economy?',
    destinationPath: '/csr',
    targetRegion: 'GLOBAL',
    priorityScore: 89,
  },
  {
    topicKey: 'seo-exp-exchange-points',
    topicType: 'seo_cluster',
    pillar: 'product_feature_education',
    primaryKeyword: 'ExP Exchange Points recognition',
    question: 'How do ExP (Exchange Points) work on Babbal Exchange?',
    destinationPath: '/exp',
    targetRegion: 'GLOBAL',
    priorityScore: 84,
  },
  {
    topicKey: 'seo-guest-listing-60s',
    topicType: 'seo_cluster',
    pillar: 'exchange_giveaway_stories',
    primaryKeyword: 'list items for exchange without account',
    question: 'Can I list something to exchange or give away without creating an account first?',
    destinationPath: '/list',
    targetRegion: 'GLOBAL',
    priorityScore: 87,
  },
];
