export interface CsrCampaign {
  id: string;
  slug: string;
  title: string;
  description: string;
  objectives: string[];
  organisingPartners: string[];
  targetBeneficiaries: string;
  location: string;
  startDate: string;
  endDate?: string;
  participationInstructions: string;
  verifiedOutcomes: string[];
  status: 'active' | 'completed' | 'upcoming';
}

export const INITIAL_CSR_CAMPAIGNS: CsrCampaign[] = [
  {
    id: 'csr-1',
    slug: 'schools-sports-equipment-sharing',
    title: 'Sports Equipment for Youth Mental Wellbeing',
    description:
      'Connecting community members and clubs who have unused footballs, badminton sets, and athletic gear with participating public schools across Kathmandu Valley.',
    objectives: [
      'Increase access to sports equipment in public schools',
      'Promote active youth recreation and mental wellbeing',
      'Extend the useful life of quality sports gear through direct reuse',
    ],
    organisingPartners: ['EX Changeable Community Volunteers', 'Local School Coordinators'],
    targetBeneficiaries: 'Public secondary schools and youth clubs',
    location: 'Kathmandu & Lalitpur, Nepal',
    startDate: '2026-12-01',
    endDate: '2027-03-31',
    participationInstructions:
      'List eligible sports gear under Give Away with "Prioritise Schools", or bring items to an upcoming EX Changeable event.',
    verifiedOutcomes: [
      'Campaign launched; verified delivery counts will be published only after physical school handovers are documented.',
    ],
    status: 'active',
  },
  {
    id: 'csr-2',
    slug: 'learning-materials-access-drive',
    title: 'Community Learning Materials & Library Sharing Drive',
    description:
      'Facilitating direct sharing of textbooks, reference guides, and study furniture with rural and community reading rooms—completely non-monetary.',
    objectives: [
      'Reduce textbook waste at the end of academic terms',
      'Equip community reading rooms with reusable books and desks',
    ],
    organisingPartners: ['EX Changeable School Network'],
    targetBeneficiaries: 'Community reading rooms and students',
    location: 'Pokhara & Chitwan, Nepal',
    startDate: '2026-12-15',
    participationInstructions:
      'Coordinate with an approved EX Changeable School coordinator or submit books via the Exchange Vault.',
    verifiedOutcomes: ['Upcoming campaign — verified outcomes will be published post-handover.'],
    status: 'upcoming',
  },
];
