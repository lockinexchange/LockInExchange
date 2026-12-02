import {
  CommunitySpace,
  ExChangeableEvent,
  ExLedgerEntry,
  ExchangeProposal,
  Listing,
  ProposalStatus,
} from '@/lib/types';
import { generateGuestToken, isGuestTokenValid } from '@/lib/auth/guest-token';
import {
  assertNotSelfExchange,
  canTransitionProposal,
  isDualConfirmed,
} from '@/lib/proposals/state-machine';
import {
  DEFAULT_EX_REWARD_RULES,
  calculateExBalance,
  hasDuplicateReward,
} from '@/lib/ex-rewards/ledger';
import { renderExNotification } from '@/lib/notifications/templates';

export interface GuestTokenRecord {
  id: string;
  tokenHash: string;
  listingId: string;
  contactEmail?: string;
  contactPhone?: string;
  preferredChannel: 'email' | 'phone';
  claimedBy: string | null;
  expiresAt: string;
  revokedAt: string | null;
}

export interface ChatMessage {
  id: string;
  conversationId: string;
  senderId: string;
  senderName: string;
  messageType: 'text' | 'proposal_card' | 'counteroffer_card' | 'status_update' | 'shared_contact';
  body: string;
  createdAt: string;
}

export interface ContactShareAudit {
  id: string;
  conversationId: string;
  sharerId: string;
  recipientId: string;
  sharedFields: { phone?: string; email?: string; otherInfo?: string };
  confirmedAt: string;
}

export interface AuditLogEntry {
  id: string;
  actorId: string;
  action: string;
  resourceType: string;
  resourceId: string;
  details: Record<string, unknown>;
  createdAt: string;
}

export interface NotificationItem {
  id: string;
  userId?: string;
  guestTokenId?: string;
  templateKey: string;
  title: string;
  body: string;
  channel: string;
  readAt: string | null;
  createdAt: string;
}

const SEED_LISTINGS: Listing[] = [
  {
    id: 'lst-1',
    ownerId: 'usr-aarav',
    ownerDisplayName: 'Aarav Shrestha',
    ownerBadge: 'Founding Exchanger',
    isGuestListing: false,
    division: 'community',
    title: 'MacBook Air M1 (16GB / 512GB) — Excellent Condition',
    description:
      'Used gently for design work. Battery health 92%. Looking to exchange for a mirrorless camera, mountain bike, or iPad Pro for sketching.',
    categorySlug: 'electronics-technology',
    categoryName: 'Electronics and Technology',
    subcategoryName: 'Laptops',
    listingType: 'physical_product',
    condition: 'Like New',
    specifications: { Chip: 'Apple M1', RAM: '16GB', Storage: '512GB SSD' },
    countryCode: 'NP',
    province: 'Bagmati',
    city: 'Kathmandu',
    locality: 'Patan',
    availability: 'Weekends & Evenings',
    mediaUrls: [
      'https://images.unsplash.com/photo-1517336714731-489689fd1ca8?auto=format&fit=crop&w=900&q=80',
    ],
    preferences: [
      { slotNumber: 1, categorySlug: 'electronics-technology', targetTitle: 'Mirrorless Digital Camera' },
      { slotNumber: 2, categorySlug: 'automobiles-mobility', targetTitle: 'Mountain Bicycle (29er)' },
      { slotNumber: 3, categorySlug: 'electronics-technology', targetTitle: 'iPad Pro + Apple Pencil' },
    ],
    openToOtherOffers: true,
    status: 'active',
    viewCount: 142,
    createdAt: '2026-11-28T10:00:00Z',
  },
  {
    id: 'lst-2',
    ownerId: 'usr-maya',
    ownerDisplayName: 'Maya Gurung',
    ownerBadge: 'EX Explorer',
    isGuestListing: false,
    division: 'community',
    title: 'Full-Stack Web & Brand Design (40 Hours)',
    description:
      'Offering 40 hours of Next.js, UI/UX, or brand identity design in exchange for photography gear, studio monitors, or home office furniture.',
    categorySlug: 'it-technology-services',
    categoryName: 'IT and Technology Services',
    subcategoryName: 'Web Development',
    listingType: 'professional_service',
    specifications: { Availability: '40 hrs', Delivery: 'Remote or Kathmandu' },
    countryCode: 'NP',
    city: 'Pokhara',
    locality: 'Lakeside',
    mediaUrls: [
      'https://images.unsplash.com/photo-1498050108023-c5249f4df085?auto=format&fit=crop&w=900&q=80',
    ],
    preferences: [
      { slotNumber: 1, categorySlug: 'musical-instruments', targetTitle: 'Studio Monitor Speakers' },
      { slotNumber: 2, categorySlug: 'home-living', targetTitle: 'Ergonomic Office Chair' },
      { slotNumber: 3, categorySlug: 'creative-services', targetTitle: 'Product Photography Session' },
    ],
    openToOtherOffers: true,
    status: 'active',
    viewCount: 98,
    createdAt: '2026-11-29T12:30:00Z',
  },
  {
    id: 'lst-3',
    ownerId: 'usr-biz-himalaya',
    ownerDisplayName: 'Himalaya Roasters Pvt. Ltd.',
    ownerBadge: 'Verified Business',
    isGuestListing: false,
    division: 'business',
    title: 'Commercial Espresso Machine + Barista Training',
    description:
      '2-group commercial espresso machine serviced last month, plus 2-day staff barista training. Ideal for cafes, hotels, or co-working spaces.',
    categorySlug: 'business-inventory',
    categoryName: 'Business Inventory',
    subcategoryName: 'POS & Cafe Hardware',
    listingType: 'equipment',
    condition: 'Serviced / Good',
    specifications: { Groups: '2-Group', Power: '220V' },
    countryCode: 'NP',
    city: 'Kathmandu',
    locality: 'Thamel',
    mediaUrls: [
      'https://images.unsplash.com/photo-1514432324607-a09d9b4aefdd?auto=format&fit=crop&w=900&q=80',
    ],
    preferences: [
      { slotNumber: 1, categorySlug: 'creative-services', targetTitle: 'Commercial Video Production' },
      { slotNumber: 2, categorySlug: 'events-entertainment', targetTitle: 'Pop-up Event Venue Access' },
      { slotNumber: 3, categorySlug: 'business-inventory', targetTitle: 'Eco-Friendly Packaging Stock' },
    ],
    openToOtherOffers: true,
    status: 'active',
    viewCount: 215,
    createdAt: '2026-11-30T08:15:00Z',
  },
  {
    id: 'lst-4',
    ownerId: 'usr-kiran',
    ownerDisplayName: 'Kiran Adhikari',
    ownerBadge: 'Property Declared',
    isGuestListing: false,
    division: 'community',
    title: '4 Aana Residential Plot — Peaceful Valley View (Lalitpur)',
    description:
      '4 Aana residential land with 13ft graveled road access, electricity, and municipal water line. Seeking agricultural land in Chitwan or commercial space.',
    categorySlug: 'land-property',
    categoryName: 'Land and Property',
    subcategoryName: 'Residential Land',
    listingType: 'land',
    specifications: { Area: '4 Aana', RoadAccess: '13 ft Graveled', Verification: 'Ownership Declared' },
    countryCode: 'NP',
    province: 'Bagmati',
    city: 'Lalitpur',
    locality: 'Godawari',
    mediaUrls: [
      'https://images.unsplash.com/photo-1500382017468-9049fed747ef?auto=format&fit=crop&w=900&q=80',
    ],
    preferences: [
      { slotNumber: 1, categorySlug: 'land-property', targetTitle: 'Agricultural Land in Chitwan' },
      { slotNumber: 2, categorySlug: 'land-property', targetTitle: 'Commercial Ground-Floor Space' },
    ],
    openToOtherOffers: false,
    status: 'active',
    viewCount: 310,
    createdAt: '2026-12-01T09:00:00Z',
  },
  {
    id: 'lst-5',
    ownerId: 'usr-sita',
    ownerDisplayName: 'Sita Tamang',
    ownerBadge: 'EX Changeable School',
    isGuestListing: false,
    division: 'community',
    title: 'A-Level Physics, Chemistry & Calculus Textbook Bundle',
    description:
      'Complete 6-book set with clean margins and past-paper workbook. Looking to exchange for acoustic guitar, scientific calculator, or sports shoes.',
    categorySlug: 'books-education',
    categoryName: 'Books and Education',
    subcategoryName: 'Textbooks',
    listingType: 'household_possession',
    condition: 'Good',
    specifications: { Books: '6 Volumes', Edition: '2025' },
    countryCode: 'NP',
    city: 'Kathmandu',
    locality: 'Baneshwor',
    mediaUrls: [
      'https://images.unsplash.com/photo-1495446815901-a7297e633e8d?auto=format&fit=crop&w=900&q=80',
    ],
    preferences: [
      { slotNumber: 1, categorySlug: 'musical-instruments', targetTitle: 'Acoustic Guitar' },
      { slotNumber: 2, categorySlug: 'electronics-technology', targetTitle: 'Scientific Graphing Calculator' },
      { slotNumber: 3, categorySlug: 'sports-fitness', targetTitle: 'Badminton Racket Set' },
    ],
    openToOtherOffers: true,
    status: 'active',
    viewCount: 64,
    createdAt: '2026-12-01T14:20:00Z',
  },
  {
    id: 'lst-6',
    ownerId: 'usr-rohan',
    ownerDisplayName: 'Rohan Joshi',
    isGuestListing: false,
    division: 'community',
    title: 'Trek Marlin 7 Mountain Bike (29-inch)',
    description:
      'Well-maintained trail bike with hydraulic disc brakes and recent tune-up. Looking for a mirrorless camera or laptop.',
    categorySlug: 'automobiles-mobility',
    categoryName: 'Automobiles and Mobility',
    subcategoryName: 'Bicycles',
    listingType: 'physical_product',
    condition: 'Very Good',
    specifications: { Frame: 'Medium Aluminum', Wheel: '29-inch' },
    countryCode: 'NP',
    city: 'Kathmandu',
    locality: 'Jhamsikhel',
    mediaUrls: [
      'https://images.unsplash.com/photo-1532298229144-0ec0c57515c7?auto=format&fit=crop&w=900&q=80',
    ],
    preferences: [
      { slotNumber: 1, categorySlug: 'electronics-technology', targetTitle: 'MacBook or Ultrabook' },
      { slotNumber: 2, categorySlug: 'electronics-technology', targetTitle: 'Sony/Fuji Camera' },
    ],
    openToOtherOffers: true,
    status: 'active',
    viewCount: 189,
    createdAt: '2026-12-02T07:45:00Z',
  },
];

const SEED_COMMUNITIES: CommunitySpace[] = [
  {
    id: 'com-1',
    slug: 'ex-electronics',
    name: 'EX Electronics',
    description: 'Swap laptops, cameras, audio gear, and tech accessories with local makers.',
    categorySlug: 'electronics-technology',
    division: 'community',
    isOfficial: true,
    memberCount: 1420,
    activeListingsCount: 312,
  },
  {
    id: 'com-2',
    slug: 'ex-student-community',
    name: 'EX Student Community',
    description: 'Textbooks, study gear, musical instruments, and campus essentials.',
    categorySlug: 'books-education',
    division: 'community',
    isOfficial: true,
    memberCount: 980,
    activeListingsCount: 204,
  },
  {
    id: 'com-3',
    slug: 'ex-business-network',
    name: 'EX Business Network',
    description: 'B2B service-for-service, surplus inventory, and equipment partnerships.',
    categorySlug: 'business-inventory',
    division: 'business',
    isOfficial: true,
    memberCount: 410,
    activeListingsCount: 95,
  },
  {
    id: 'com-4',
    slug: 'ex-property',
    name: 'EX Property',
    description: 'Transparent, due-diligence-first land and property exchange discussions.',
    categorySlug: 'land-property',
    division: 'community',
    isOfficial: true,
    memberCount: 325,
    activeListingsCount: 47,
  },
];

const SEED_EVENTS: ExChangeableEvent[] = [
  {
    id: 'evt-1',
    slug: 'ex-changeable-kathmandu-household',
    title: 'EX Changeable Kathmandu — Household & Tech Market',
    edition: 'EX Changeable Household',
    category: 'Household & Electronics',
    description: 'Bring up to 5 clean, working items and swap face-to-face with neighbours. Zero cash allowed.',
    eventDate: '2026-12-19T10:00:00Z',
    venue: 'Patan Museum Courtyard',
    city: 'Lalitpur',
    countryCode: 'NP',
    capacity: 250,
    registeredCount: 184,
    isOfficial: true,
    approvalStatus: 'approved',
  },
  {
    id: 'evt-2',
    slug: 'ex-changeable-student-pokhara',
    title: 'EX Changeable Student — Book & Gear Drive',
    edition: 'EX Changeable Student',
    category: 'Books & Sports',
    description: 'Supervised inter-school book, uniform, and sports equipment exchange.',
    eventDate: '2026-12-26T09:30:00Z',
    venue: 'Pokhara Community Hall',
    city: 'Pokhara',
    countryCode: 'NP',
    capacity: 180,
    registeredCount: 112,
    isOfficial: true,
    approvalStatus: 'approved',
  },
];

class LockInExchangeStore {
  listings: Listing[] = [...SEED_LISTINGS];
  guestTokens: GuestTokenRecord[] = [];
  proposals: ExchangeProposal[] = [];
  messages: ChatMessage[] = [];
  contactShareAudits: ContactShareAudit[] = [];
  exLedger: ExLedgerEntry[] = [
    {
      id: 'led-1',
      userId: 'usr-aarav',
      delta: 100,
      activityType: 'exchange_completed',
      referenceId: 'seed-ex-1',
      reason: 'Completed verified exchange',
      status: 'posted',
      createdAt: '2026-11-25T10:00:00Z',
    },
    {
      id: 'led-2',
      userId: 'usr-aarav',
      delta: 50,
      activityType: 'event_participation',
      referenceId: 'evt-1',
      reason: 'EX Changeable Kathmandu early volunteer',
      status: 'posted',
      createdAt: '2026-11-26T10:00:00Z',
    },
  ];
  communities: CommunitySpace[] = [...SEED_COMMUNITIES];
  events: ExChangeableEvent[] = [...SEED_EVENTS];
  notifications: NotificationItem[] = [];
  auditLogs: AuditLogEntry[] = [];
  foundingExchangersCount = 342;

  createGuestListing(
    listingInput: Omit<Listing, 'id' | 'ownerId' | 'isGuestListing' | 'viewCount' | 'createdAt' | 'status'>,
    contact: { contactEmail?: string; contactPhone?: string; preferredChannel: 'email' | 'phone' }
  ): { listing: Listing; rawManagementToken: string; tokenId: string } {
    const id = `lst-guest-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    const { rawToken, tokenHash } = generateGuestToken();
    const tokenId = `gt-${Date.now()}`;

    const listing: Listing = {
      ...listingInput,
      id,
      ownerId: null,
      isGuestListing: true,
      status: 'active',
      viewCount: 0,
      createdAt: new Date().toISOString(),
    };
    this.listings.unshift(listing);

    this.guestTokens.push({
      id: tokenId,
      tokenHash,
      listingId: id,
      contactEmail: contact.contactEmail || undefined,
      contactPhone: contact.contactPhone || undefined,
      preferredChannel: contact.preferredChannel,
      claimedBy: null,
      expiresAt: new Date(Date.now() + 90 * 24 * 60 * 60 * 1000).toISOString(),
      revokedAt: null,
    });

    this.auditLogs.push({
      id: `aud-${Date.now()}`,
      actorId: 'guest',
      action: 'guest_listing_created',
      resourceType: 'listing',
      resourceId: id,
      details: { preferredChannel: contact.preferredChannel },
      createdAt: new Date().toISOString(),
    });

    return { listing, rawManagementToken: rawToken, tokenId };
  }

  verifyGuestTokenForListing(listingId: string, rawToken: string): GuestTokenRecord | null {
    const rec = this.guestTokens.find((t) => t.listingId === listingId);
    if (!rec) return null;
    return isGuestTokenValid(rec, rawToken) ? rec : null;
  }

  claimGuestListings(userId: string, email: string): number {
    let claimed = 0;
    for (const token of this.guestTokens) {
      if (!token.claimedBy && token.contactEmail?.toLowerCase() === email.toLowerCase() && !token.revokedAt) {
        token.claimedBy = userId;
        token.revokedAt = new Date().toISOString();
        const listing = this.listings.find((l) => l.id === token.listingId);
        if (listing) {
          listing.ownerId = userId;
          listing.isGuestListing = false;
          claimed += 1;
        }
      }
    }
    return claimed;
  }

  createProposal(params: {
    targetListingId: string;
    proposerId: string;
    proposerName: string;
    offeredItems: Array<{ listingId?: string; title: string; description?: string }>;
    message?: string;
  }): ExchangeProposal {
    const target = this.listings.find((l) => l.id === params.targetListingId);
    if (!target) throw new Error('Target listing not found');
    const receiverId = target.ownerId ?? `guest:${target.id}`;
    assertNotSelfExchange(params.proposerId, receiverId);

    const proposal: ExchangeProposal = {
      id: `prop-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      targetListingId: target.id,
      targetListingTitle: target.title,
      proposerId: params.proposerId,
      proposerName: params.proposerName,
      receiverId,
      receiverName: target.ownerDisplayName,
      offeredItems: params.offeredItems,
      message: params.message,
      status: 'pending',
      proposerConfirmedAt: null,
      receiverConfirmedAt: null,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
    this.proposals.unshift(proposal);

    const rendered = renderExNotification('new_ex');
    this.notifications.unshift({
      id: `notif-${Date.now()}`,
      userId: target.ownerId ?? undefined,
      templateKey: 'new_ex',
      title: rendered.title,
      body: rendered.body,
      channel: target.isGuestListing ? 'email' : 'in_app',
      readAt: null,
      createdAt: new Date().toISOString(),
    });

    return proposal;
  }

  transitionProposal(
    proposalId: string,
    actorId: string,
    nextStatus: ProposalStatus,
    counterItems?: Array<{ listingId?: string; title: string; description?: string }>
  ): ExchangeProposal {
    const prop = this.proposals.find((p) => p.id === proposalId);
    if (!prop) throw new Error('Proposal not found');
    if (prop.proposerId !== actorId && prop.receiverId !== actorId) {
      throw new Error('Unauthorized proposal action');
    }
    if (!canTransitionProposal(prop.status, nextStatus)) {
      throw new Error(`Invalid transition from ${prop.status} to ${nextStatus}`);
    }

    prop.status = nextStatus;
    if (counterItems && nextStatus === 'counteroffered') {
      prop.offeredItems = counterItems;
    }
    prop.updatedAt = new Date().toISOString();

    if (nextStatus === 'counteroffered') {
      const rendered = renderExNotification('counteroffer');
      this.notifications.unshift({
        id: `notif-${Date.now()}`,
        userId: actorId === prop.proposerId ? prop.receiverId : prop.proposerId,
        templateKey: 'counteroffer',
        title: rendered.title,
        body: rendered.body,
        channel: 'in_app',
        readAt: null,
        createdAt: new Date().toISOString(),
      });
    }

    return prop;
  }

  confirmCompletion(proposalId: string, actorId: string): { proposal: ExchangeProposal; exsAwarded: number } {
    const prop = this.proposals.find((p) => p.id === proposalId);
    if (!prop) throw new Error('Proposal not found');
    if (prop.proposerId !== actorId && prop.receiverId !== actorId) {
      throw new Error('Unauthorized confirmation');
    }
    if (prop.status !== 'agreed' && prop.status !== 'accepted') {
      throw new Error('Exchange must be accepted/agreed before confirming completion');
    }

    const now = new Date().toISOString();
    if (actorId === prop.proposerId) prop.proposerConfirmedAt = now;
    if (actorId === prop.receiverId) prop.receiverConfirmedAt = now;
    prop.status = 'agreed';
    prop.updatedAt = now;

    let exsAwarded = 0;
    if (isDualConfirmed(prop.proposerConfirmedAt, prop.receiverConfirmedAt)) {
      prop.status = 'completed';
      const points = DEFAULT_EX_REWARD_RULES.exchange_completed;
      for (const uid of [prop.proposerId, prop.receiverId]) {
        if (!uid.startsWith('guest:') && !hasDuplicateReward(this.exLedger, uid, 'exchange_completed', prop.id)) {
          this.exLedger.unshift({
            id: `led-${Date.now()}-${uid.slice(0, 4)}`,
            userId: uid,
            delta: points,
            activityType: 'exchange_completed',
            referenceId: prop.id,
            reason: `Completed exchange: ${prop.targetListingTitle}`,
            status: 'posted',
            createdAt: now,
          });
          exsAwarded = points;

          const rendered = renderExNotification('ex_points', { points });
          this.notifications.unshift({
            id: `notif-${Date.now()}-${uid.slice(0, 4)}`,
            userId: uid,
            templateKey: 'ex_points',
            title: rendered.title,
            body: rendered.body,
            channel: 'in_app',
            readAt: null,
            createdAt: now,
          });
        }
      }
    }

    return { proposal: prop, exsAwarded };
  }

  shareContactInfo(params: {
    conversationId: string;
    sharerId: string;
    sharerName: string;
    recipientId: string;
    phone?: string;
    email?: string;
    otherInfo?: string;
  }): ContactShareAudit {
    const audit: ContactShareAudit = {
      id: `csa-${Date.now()}`,
      conversationId: params.conversationId,
      sharerId: params.sharerId,
      recipientId: params.recipientId,
      sharedFields: {
        ...(params.phone ? { phone: params.phone } : {}),
        ...(params.email ? { email: params.email } : {}),
        ...(params.otherInfo ? { otherInfo: params.otherInfo } : {}),
      },
      confirmedAt: new Date().toISOString(),
    };
    this.contactShareAudits.push(audit);

    this.messages.push({
      id: `msg-${Date.now()}`,
      conversationId: params.conversationId,
      senderId: params.sharerId,
      senderName: params.sharerName,
      messageType: 'shared_contact',
      body: JSON.stringify(audit.sharedFields),
      createdAt: audit.confirmedAt,
    });

    this.auditLogs.push({
      id: `aud-${Date.now()}`,
      actorId: params.sharerId,
      action: 'contact_info_shared',
      resourceType: 'conversation',
      resourceId: params.conversationId,
      details: { recipientId: params.recipientId, fields: Object.keys(audit.sharedFields) },
      createdAt: audit.confirmedAt,
    });

    return audit;
  }

  getExBalance(userId: string): number {
    return calculateExBalance(this.exLedger.filter((e) => e.userId === userId));
  }
}

const globalForStore = globalThis as unknown as { __lockInStore?: LockInExchangeStore };
export const store = globalForStore.__lockInStore ?? new LockInExchangeStore();
if (process.env.NODE_ENV !== 'production') {
  globalForStore.__lockInStore = store;
}
