export type UserType =
  | 'individual'
  | 'household'
  | 'student'
  | 'freelancer'
  | 'small_business'
  | 'registered_company'
  | 'community_organiser'
  | 'school_coordinator'
  | 'partner_business'
  | 'platform_admin';

export type AdminRole =
  | 'super_admin'
  | 'platform_admin'
  | 'operations_manager'
  | 'content_manager'
  | 'listing_moderator'
  | 'exchange_manager'
  | 'giveaway_manager'
  | 'community_manager'
  | 'event_manager'
  | 'vault_manager'
  | 'vault_inventory_officer'
  | 'csr_campaign_manager'
  | 'ex_rewards_manager'
  | 'exp_manager'
  | 'business_verification_manager'
  | 'school_programme_manager'
  | 'school_programme_coordinator'
  | 'customer_support'
  | 'data_analyst'
  | 'social_media_manager'
  | 'ai_agent_supervisor';

export type ListingIntention = 'EXCHANGE' | 'GIVE_AWAY';

export type GiveawayAllocationMethod =
  | 'first_come_first_served'
  | 'owner_selects_recipient'
  | 'prioritise_schools'
  | 'prioritise_verified_orgs'
  | 'community_only'
  | 'ex_changeable_event'
  | 'direct_collection';

export type CustodyStatus =
  | 'NOT_APPLICABLE'
  | 'AWAITING_INTAKE'
  | 'RECEIVED'
  | 'STORED'
  | 'ALLOCATED'
  | 'EXCHANGED'
  | 'RETURNED';

export type ListingType =
  | 'physical_product'
  | 'household_possession'
  | 'professional_service'
  | 'personal_skill'
  | 'business_service'
  | 'equipment'
  | 'land'
  | 'house'
  | 'commercial_property'
  | 'agricultural_asset'
  | 'other_asset';

export type ListingStatus =
  | 'draft'
  | 'pending_moderation'
  | 'active'
  | 'paused'
  | 'reserved'
  | 'exchange_in_progress'
  | 'exchanged'
  | 'expired'
  | 'removed';

export type ExchangeDivision = 'community' | 'business';

export type ProposalStatus =
  | 'pending'
  | 'counteroffered'
  | 'accepted'
  | 'rejected'
  | 'withdrawn'
  | 'expired'
  | 'agreed'
  | 'completed'
  | 'cancelled'
  | 'disputed';

export type PropertyVerificationStatus =
  | 'ownership_declared'
  | 'documents_submitted'
  | 'documents_reviewed'
  | 'verification_pending'
  | 'verification_completed';

export interface PreferredExchangeOption {
  slotNumber: 1 | 2 | 3;
  categorySlug: string;
  subcategorySlug?: string;
  targetTitle: string;
  description?: string;
  referenceImageUrl?: string;
}

export interface Listing {
  id: string;
  ownerId: string | null;
  ownerDisplayName: string;
  ownerBadge?: string;
  isGuestListing: boolean;
  division: ExchangeDivision;
  listingIntention?: ListingIntention;
  giveawayAllocationMethod?: GiveawayAllocationMethod;
  collectionInstructions?: string;
  custodyStatus?: CustodyStatus;
  title: string;
  description: string;
  categorySlug: string;
  categoryName: string;
  subcategoryName?: string;
  listingType: ListingType;
  condition?: string;
  specifications: Record<string, string>;
  countryCode: string;
  province?: string;
  city: string;
  locality?: string;
  availability?: string;
  mediaUrls: string[];
  videoUrl?: string;
  preferences: PreferredExchangeOption[];
  openToOtherOffers: boolean;
  excludedPreferences?: string;
  status: ListingStatus;
  viewCount: number;
  createdAt: string;
}

export interface ExchangeProposal {
  id: string;
  targetListingId: string;
  targetListingTitle: string;
  proposerId: string;
  proposerName: string;
  receiverId: string;
  receiverName: string;
  offeredItems: Array<{
    listingId?: string;
    title: string;
    description?: string;
  }>;
  message?: string;
  status: ProposalStatus;
  proposerConfirmedAt: string | null;
  receiverConfirmedAt: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface ExLedgerEntry {
  id: string;
  userId: string;
  delta: number;
  activityType: string;
  referenceId?: string;
  reason: string;
  status: 'posted' | 'reversed';
  adjustedBy?: string;
  createdAt: string;
}

export interface CommunitySpace {
  id: string;
  slug: string;
  name: string;
  description: string;
  categorySlug: string;
  division: ExchangeDivision;
  isOfficial: boolean;
  memberCount: number;
  activeListingsCount: number;
}

export interface ExChangeableEvent {
  id: string;
  slug: string;
  title: string;
  edition: string;
  category: string;
  description: string;
  eventDate: string;
  venue: string;
  city: string;
  countryCode: string;
  capacity: number;
  registeredCount: number;
  isOfficial: boolean;
  approvalStatus: 'pending' | 'approved' | 'rejected' | 'completed';
}
