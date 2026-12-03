import { z } from 'zod';

/**
 * Non-Negotiable Business Rule:
 * Never introduce a price field, estimated monetary value, or cash top-up
 * anywhere in listings, proposals, APIs, or schemas.
 */
const FORBIDDEN_MONETARY_KEYS = [
  'price',
  'asking_price',
  'askingPrice',
  'monetary_value',
  'monetaryValue',
  'estimated_value',
  'estimatedValue',
  'cash_topup',
  'cashTopup',
  'price_range',
  'priceRange',
  'currency',
  'amount_money',
];

export function assertNoMonetaryFields(payload: Record<string, unknown>): void {
  for (const key of Object.keys(payload)) {
    if (FORBIDDEN_MONETARY_KEYS.includes(key)) {
      throw new Error(
        `Business Rule Violation: Monetary field "${key}" is strictly forbidden on LOCK IN EXCHANGE.`
      );
    }
    const val = payload[key];
    if (val && typeof val === 'object' && !Array.isArray(val)) {
      assertNoMonetaryFields(val as Record<string, unknown>);
    }
  }
}

export const preferredOptionSchema = z.object({
  slotNumber: z.union([z.literal(1), z.literal(2), z.literal(3)]),
  categorySlug: z.string().min(1, 'Category is required'),
  subcategorySlug: z.string().optional(),
  targetTitle: z.string().min(2, 'Specify what you want in exchange').max(120),
  description: z.string().max(400).optional(),
  referenceImageUrl: z.string().url().optional().or(z.literal('')),
});

export const createListingSchema = z.object({
  title: z.string().min(3, 'Title must be at least 3 characters').max(140),
  description: z.string().min(10, 'Please describe your item or service').max(3000),
  categorySlug: z.string().min(1, 'Main category is required'),
  subcategorySlug: z.string().optional(),
  division: z.enum(['community', 'business']).default('community'),
  listingIntention: z.enum(['EXCHANGE', 'GIVE_AWAY']).default('EXCHANGE'),
  giveawayAllocationMethod: z
    .enum([
      'first_come_first_served',
      'owner_selects_recipient',
      'prioritise_schools',
      'prioritise_verified_orgs',
      'community_only',
      'ex_changeable_event',
      'direct_collection',
    ])
    .optional(),
  collectionInstructions: z.string().max(400).optional(),
  listingType: z.enum([
    'physical_product',
    'household_possession',
    'professional_service',
    'personal_skill',
    'business_service',
    'equipment',
    'land',
    'house',
    'commercial_property',
    'agricultural_asset',
    'other_asset',
  ]),
  condition: z.string().max(80).optional(),
  countryCode: z.string().length(2).default('NP'),
  province: z.string().max(80).optional(),
  city: z.string().min(2, 'City is required').max(80),
  locality: z.string().max(100).optional(),
  availability: z.string().max(200).optional(),
  preferences: z
    .array(preferredOptionSchema)
    .max(3, 'Maximum 3 preferred exchange options allowed'),
  openToOtherOffers: z.boolean().default(true),
  excludedPreferences: z.string().max(400).optional(),
  mediaUrls: z.array(z.string().min(1)).max(10).default([]),
});

export const guestListingSchema = createListingSchema
  .extend({
    contactEmail: z.string().email('Valid email required').optional().or(z.literal('')),
    contactPhone: z.string().min(7).max(20).optional().or(z.literal('')),
    preferredChannel: z.enum(['email', 'phone']).default('email'),
    acceptedTerms: z.literal(true, {
      errorMap: () => ({ message: 'You must accept Terms & Privacy Notice' }),
    }),
    captchaToken: z.string().min(1, 'Bot verification is required'),
  })
  .refine((data) => Boolean(data.contactEmail || data.contactPhone), {
    message: 'Provide at least an email address or phone number',
    path: ['contactEmail'],
  });

export const createProposalSchema = z.object({
  targetListingId: z.string().min(1),
  offeredListingIds: z.array(z.string()).default([]),
  customOfferTitle: z.string().max(140).optional(),
  customOfferDescription: z.string().max(1000).optional(),
  message: z.string().max(1500).optional(),
});

export const shareContactSchema = z.object({
  conversationId: z.string().min(1),
  sharePhone: z.boolean(),
  shareEmail: z.boolean(),
  otherInfo: z.string().max(250).optional(),
  explicitConfirmation: z.literal(true),
});
