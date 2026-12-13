import { describe, it, expect } from 'vitest';
import { assertNoMonetaryFields } from '@/lib/validation/no-cash';
import { store } from '@/lib/data/store';
import { hasPermission } from '@/lib/auth/rbac';
import { renderExNotification } from '@/lib/notifications/templates';
import { getUnlockedAchievements } from '@/lib/ex-rewards/ledger';
import { sanitizeAnalyticsPayload } from '@/lib/analytics/events';
import { getSocialAccountStatuses, validateSocialPostForPlatform } from '@/lib/social/manager';
import { BRAND } from '@/lib/brand/config';
import { canTransitionVaultStatus, isPhysicallyInVault } from '@/lib/vault/state-machine';
import { computeExchangeMatches } from '@/lib/matching/engine';
import { GLOBAL_COUNTRIES, WORLD_REGION_GROUPS, getCountryByCode } from '@/lib/regions/config';
import { getCoarsenedPublicCoords, queryNearbyListings } from '@/lib/geo/nearby';
import {
  buildMetaOAuthUrl,
  decryptSecret,
  encryptSecret,
  verifyMetaWebhookSignature,
} from '@/lib/social/meta';
import { runAutonomousQaChecks } from '@/lib/ame/quality-safety';
import { generateRolling30DayPlan } from '@/lib/ame/strategist';
import { renderBrandedCreativeSvg } from '@/lib/ame/creative-templates';
import { buildAssetFilename } from '@/lib/ame/google-drive';
import { evaluateCreativeQuality7D, getMediaProvidersRegistry } from '@/lib/ame/media-providers';
import {
  ALL_NEPAL_PROVINCES,
  computeNepalCoverage,
  parseSchoolRosterCsv,
  SchoolProspectRecord,
  schoolsToCsv,
  TOTAL_NEPAL_DISTRICTS,
} from '@/lib/schools/nepal-geography';
import { renderPersonalizedSchoolEmail } from '@/lib/schools/email-templates';
import { sanitizeAuthRedirectPath } from '@/lib/auth/redirect';
import { sanitizeDraftForStorage } from '@/lib/listings/draft';
import { heuristicAnalyzeThread } from '@/lib/schools/thread-analyzer';
import { buildGoogleCalendarUrl, generateIcsEvent } from '@/lib/schools/ics-generator';
import {
  buildTier1CreativeUrl,
  buildUniqueVisualPrompt,
  isDuplicateMediaUrl,
  isStaticFallbackUrl,
  isVideoAssetUrl,
  needsVideoAsset,
} from '@/lib/ame/creative-pipeline';
import crypto from 'crypto';

describe('EXCHANGE Ecosystem — Core Rules, Vault Custody, ExP & Brand Config', () => {
  it('centralizes brand identity around Babbal Exchange, babbalexchange.com, lockinexchange@gmail.com, and ExP', () => {
    expect(BRAND.name).toBe('Babbal Exchange');
    expect(BRAND.domain).toBe('babbalexchange.com');
    expect(BRAND.supportEmail).toBe('lockinexchange@gmail.com');
    expect(BRAND.name.toLowerCase()).not.toContain('lock in');
    expect(BRAND.points.shortName).toBe('ExP');
    expect(BRAND.points.fullName).toBe('Exchange Points');
  });

  it('enforces the non-negotiable zero-cash rule by rejecting monetary fields', () => {
    expect(() =>
      assertNoMonetaryFields({ title: 'Camera', askingPrice: 500 })
    ).toThrow(/strictly forbidden/i);

    expect(() =>
      assertNoMonetaryFields({ nested: { cash_topup: 100 } })
    ).toThrow(/strictly forbidden/i);

    expect(() =>
      assertNoMonetaryFields({ title: 'Camera', openToOtherOffers: true })
    ).not.toThrow();
  });

  it('supports guest listing creation, token verification, and account claiming', () => {
    const { listing, rawManagementToken } = store.createGuestListing(
      {
        ownerDisplayName: 'Guest Exchanger',
        division: 'community',
        title: 'Vintage Acoustic Guitar',
        description: 'Warm tone acoustic guitar with soft case.',
        categorySlug: 'musical-instruments',
        categoryName: 'Musical Instruments',
        listingType: 'physical_product',
        specifications: {},
        countryCode: 'NP',
        city: 'Kathmandu',
        mediaUrls: [],
        preferences: [{ slotNumber: 1, categorySlug: 'books-education', targetTitle: 'Kindle Paperwhite' }],
        openToOtherOffers: true,
      },
      { contactEmail: 'guest.guitar@example.com', preferredChannel: 'email' }
    );

    expect(listing.isGuestListing).toBe(true);
    expect(store.verifyGuestTokenForListing(listing.id, rawManagementToken)).not.toBeNull();
    expect(store.verifyGuestTokenForListing(listing.id, 'wrong-token')).toBeNull();

    const claimed = store.claimGuestListings('usr-new-owner', 'guest.guitar@example.com');
    expect(claimed).toBe(1);
    expect(listing.isGuestListing).toBe(false);
    expect(listing.ownerId).toBe('usr-new-owner');
    expect(store.verifyGuestTokenForListing(listing.id, rawManagementToken)).toBeNull();
  });

  it('prevents self-exchange and credits ExP only after dual confirmation', () => {
    expect(() =>
      store.createProposal({
        targetListingId: 'lst-1',
        proposerId: 'usr-aarav',
        proposerName: 'Aarav Shrestha',
        offeredItems: [{ title: 'Self Offer' }],
      })
    ).toThrow(/Self-exchange is not permitted/i);

    const beforeMayaExp = store.getExBalance('usr-maya');
    const prop = store.createProposal({
      targetListingId: 'lst-1',
      proposerId: 'usr-maya',
      proposerName: 'Maya Gurung',
      offeredItems: [{ listingId: 'lst-2', title: '40h Web Design' }],
      message: 'Would love to swap!',
    });

    store.transitionProposal(prop.id, 'usr-aarav', 'counteroffered', [
      { title: '40h Web Design + Logo' },
    ]);
    store.transitionProposal(prop.id, 'usr-maya', 'accepted');

    const first = store.confirmCompletion(prop.id, 'usr-maya');
    expect(first.proposal.status).toBe('agreed');
    expect(first.exsAwarded).toBe(0);

    const second = store.confirmCompletion(prop.id, 'usr-aarav');
    expect(second.proposal.status).toBe('completed');
    expect(second.exsAwarded).toBe(100);
    expect(store.getExBalance('usr-maya')).toBe(beforeMayaExp + 100);
  });

  it('enforces Exchange Vault custody transitions and staff-only intake RBAC', () => {
    expect(canTransitionVaultStatus('submission_requested', 'approved')).toBe(true);
    expect(canTransitionVaultStatus('submission_requested', 'exchanged')).toBe(false);
    expect(isPhysicallyInVault('approved')).toBe(false);
    expect(isPhysicallyInVault('physically_received')).toBe(true);

    expect(hasPermission(['vault_inventory_officer'], 'vault:intake')).toBe(true);
    expect(hasPermission(['listing_moderator'], 'vault:intake')).toBe(false);
    expect(hasPermission(['school_programme_manager'], 'schools:manage')).toBe(true);
    expect(hasPermission(['exp_manager'], 'ex_ledger:adjust')).toBe(true);
  });

  it('records an explicit audit log when sharing personal contact info', () => {
    const audit = store.shareContactInfo({
      conversationId: 'conv-test',
      sharerId: 'usr-maya',
      sharerName: 'Maya Gurung',
      recipientId: 'usr-aarav',
      phone: '+977-9800000001',
    });

    expect(audit.sharedFields.phone).toBe('+977-9800000001');
    expect(store.contactShareAudits.some((a) => a.id === audit.id)).toBe(true);
  });

  it('renders ExP notifications, unlocks ExP achievements, strips PII, and reports honest social OAuth', () => {
    const notif = renderExNotification('exp_points', { points: 100 });
    expect(notif.title).toBe('ExP Earned!');
    expect(notif.body).toContain('100 ExP');

    const ach = getUnlockedAchievements(350);
    expect(ach.map((a) => a.name)).toEqual(['First Exchange', 'Exchange Explorer']);

    const clean = sanitizeAnalyticsPayload({
      category: 'electronics',
      email: 'secret@example.com',
      phone: '+977-9800000000',
      rawToken: 'abc123',
      listingId: 'lst-1',
    });
    expect(clean).toEqual({ category: 'electronics', listingId: 'lst-1' });

    const accounts = getSocialAccountStatuses();
    expect(accounts.length).toBe(5);
    expect(accounts.every((a) => a.connectionStatus === 'blocked_missing_credentials')).toBe(true);
  });

  it('supports Give Away workflow, Exchange <-> Give Away switching, reciprocal matching, and social format validation', () => {
    // 1. Reciprocal Direct Match between lst-1 (MacBook wanting Bike) and lst-6 (Bike wanting MacBook)
    const matches = computeExchangeMatches(store.listings);
    const direct = matches.filter((m) => m.matchKind === 'direct_match');
    expect(direct.length).toBeGreaterThanOrEqual(1);

    // 2. Give Away workflow: request -> select recipient (reserves item) -> block intention switch -> dual confirm -> ExP
    const req = store.requestGiveaway({
      listingId: 'lst-give-1',
      requesterId: 'usr-maya',
      requesterName: 'Maya Gurung',
      note: 'For our student study room',
    });
    expect(req.status).toBe('requested');

    const reserved = store.selectGiveawayRecipient(req.id, 'usr-aarav');
    expect(reserved.status).toBe('selected_reserved');

    // Cannot switch intention once reserved!
    expect(() =>
      store.switchListingIntention({
        listingId: 'lst-give-1',
        actorId: 'usr-aarav',
        targetIntention: 'EXCHANGE',
        preferences: [{ slotNumber: 1, categorySlug: 'books-education', targetTitle: 'Books' }],
      })
    ).toThrow(/Cannot switch listing intention/i);

    const c1 = store.confirmGiveawayCompletion(req.id, 'usr-aarav');
    expect(c1.expAwarded).toBe(0);
    const c2 = store.confirmGiveawayCompletion(req.id, 'usr-maya');
    expect(c2.request.status).toBe('completed');
    expect(c2.expAwarded).toBe(100);

    // 3. Exchange -> Give Away switch works cleanly on an active unreserved listing
    const switched = store.switchListingIntention({
      listingId: 'lst-5',
      actorId: 'usr-sita',
      targetIntention: 'GIVE_AWAY',
      giveawayAllocationMethod: 'prioritise_schools',
    });
    expect(switched.listingIntention).toBe('GIVE_AWAY');
    expect(switched.preferences).toEqual([]);

    // 4. Social Media per-platform format validation
    const igErrs = validateSocialPostForPlatform(
      { contentType: 'text', caption: 'Hello', hasMedia: false },
      'instagram'
    );
    expect(igErrs.length).toBe(1);
    const ytErrs = validateSocialPostForPlatform(
      { contentType: 'image', caption: 'Hello', hasMedia: true },
      'youtube'
    );
    expect(ytErrs.length).toBe(1);
  });

  it('supports global regional configuration, privacy-first coarsened geo, and nearby filtering', () => {
    // 1. All 9 world region groups are represented in GLOBAL_COUNTRIES
    const represented = new Set(GLOBAL_COUNTRIES.map((c) => c.regionGroup));
    for (const group of WORLD_REGION_GROUPS) {
      expect(represented.has(group)).toBe(true);
    }

    const nepal = getCountryByCode('NP');
    expect(nepal.slug).toBe('nepal');
    expect(nepal.defaultDistanceUnit).toBe('km');

    // 2. Coarsened public coordinates never expose raw exact coordinates and are deterministic
    const sample = store.listings.find((l) => l.status === 'active')!;
    const coordsA = getCoarsenedPublicCoords(sample);
    const coordsB = getCoarsenedPublicCoords(sample);
    expect(coordsA).toEqual(coordsB);
    expect(typeof coordsA.publicLat).toBe('number');
    expect(typeof coordsA.publicLng).toBe('number');

    // 3. Nearby query filters by country, intention, radius, and returns honest empty array for regions with 0 listings
    const nepalResults = queryNearbyListings({
      listings: store.listings,
      countryCode: 'NP',
      centerLat: nepal.defaultCenter.lat,
      centerLng: nepal.defaultCenter.lng,
      radiusKm: 50,
      intention: 'ALL',
    });
    expect(nepalResults.length).toBeGreaterThan(0);
    expect(nepalResults.every((r) => r.distanceKm <= 50)).toBe(true);

    const japanResults = queryNearbyListings({
      listings: store.listings,
      countryCode: 'JP',
      centerLat: 35.6762,
      centerLng: 139.6503,
      radiusKm: 50,
      intention: 'ALL',
    });
    expect(japanResults).toEqual([]);

    // 4. Analytics PII sanitizer strips raw coordinates (lat, lng, latitude, longitude, coordinates)
    const scrubbed = sanitizeAnalyticsPayload({
      countryCode: 'NP',
      lat: 27.7172,
      lng: 85.324,
      latitude: 27.7,
      longitude: 85.3,
      coordinates: '27.7,85.3',
    });
    expect(scrubbed.countryCode).toBe('NP');
    expect(scrubbed).not.toHaveProperty('lat');
    expect(scrubbed).not.toHaveProperty('lng');
    expect(scrubbed).not.toHaveProperty('latitude');
    expect(scrubbed).not.toHaveProperty('longitude');
    expect(scrubbed).not.toHaveProperty('coordinates');
  });

  it('encrypts Meta OAuth tokens at rest, builds official OAuth URL, and verifies webhook HMAC signatures', () => {
    // 1. AES-256-GCM roundtrip
    const secretKey = 'unit-test-encryption-key-babbal';
    const rawToken = 'EAAGm0PX4ZCpsBA-sample-page-token';
    const encrypted = encryptSecret(rawToken, secretKey);
    expect(encrypted).not.toContain(rawToken);
    expect(decryptSecret(encrypted, secretKey)).toBe(rawToken);

    // 2. OAuth URL builder includes required Meta Graph scopes & callback
    const oauthUrl = buildMetaOAuthUrl('csrf-state-123', '987654321');
    expect(oauthUrl).toContain('client_id=987654321');
    expect(oauthUrl).toContain('pages_manage_posts');
    expect(oauthUrl).toContain('instagram_content_publish');
    expect(oauthUrl).toContain(encodeURIComponent('https://www.babbalexchange.com/api/social/meta/callback'));

    // 3. Webhook X-Hub-Signature-256 HMAC verification
    const appSecret = 'meta-test-secret';
    const payload = JSON.stringify({ object: 'page', entry: [{ id: '123' }] });
    const validSig =
      'sha256=' + crypto.createHmac('sha256', appSecret).update(payload, 'utf8').digest('hex');
    expect(verifyMetaWebhookSignature(payload, validSig, appSecret)).toBe(true);
    expect(verifyMetaWebhookSignature(payload + 'tampered', validSig, appSecret)).toBe(false);
    expect(verifyMetaWebhookSignature(payload, null, appSecret)).toBe(false);
  });

  it('validates AME autonomous QA rules, generates 30-day UTM-tracked calendars, and renders branded SVGs', () => {
    // 1. QA blocks monetary pricing, deprecated branding, and PII
    const badCash = runAutonomousQaChecks({
      platform: 'facebook',
      format: 'image',
      title: 'Sell for $50 on Lock In Exchange',
      caption: 'Contact me at test@example.com for a cash top-up on your bike!',
      hashtags: ['#EXs'],
      ugcConsentVerified: true,
    });
    expect(badCash.passed).toBe(false);
    expect(badCash.issues.length).toBeGreaterThanOrEqual(3);

    // 2. QA passes compliant Babbal Exchange content
    const goodPost = runAutonomousQaChecks({
      platform: 'linkedin',
      format: 'text',
      title: 'How cashless community exchange works',
      caption:
        'Have This. Need That. EXCHANGE it. Babbal Exchange connects people and businesses for 100% cashless exchanges and Give Aways.',
      hashtags: ['#BabbalExchange', '#CircularEconomy'],
      ugcConsentVerified: true,
    });
    expect(goodPost.passed).toBe(true);
    expect(goodPost.recommendedStatus).toBe('READY');

    // 3. 30-day conservative strategist generates unique idempotent UTM-tracked posts across all 5 platforms with 0 QA failures
    const plan = generateRolling30DayPlan({
      platforms: ['instagram', 'facebook', 'linkedin', 'youtube', 'tiktok'],
      weeklyFrequency: { instagram: 3, facebook: 3, linkedin: 3, youtube: 3, tiktok: 3 },
    });
    expect(plan.length).toBe(60);
    const uniqueKeys = new Set(plan.map((p) => p.idempotencyKey));
    expect(uniqueKeys.size).toBe(60);
    expect(plan.every((p) => p.destinationUrl.includes('utm_medium=social'))).toBe(true);
    expect(plan.every((p) => p.status === 'SCHEDULED' && p.qaScore === 100)).toBe(true);
    expect(plan.some((p) => p.platform === 'instagram' && p.format === 'reel' && p.aspectRatio === '9:16')).toBe(true);
    expect(plan.some((p) => p.platform === 'facebook' && p.format === 'reel' && p.aspectRatio === '9:16')).toBe(true);
    expect(plan.some((p) => p.platform === 'youtube' && p.format === 'short' && p.aspectRatio === '9:16')).toBe(true);
    expect(plan.some((p) => p.platform === 'tiktok' && p.format === 'reel' && p.aspectRatio === '9:16')).toBe(true);

    // 4. Deterministic SVG creative template renders exact dimensions & brand colors
    const svg = renderBrandedCreativeSvg({
      templateId: 'editorial_card',
      aspectRatio: '4:5',
      pillarLabel: 'Circular Exchange',
      headline: 'Make Every Exchange Babbal.',
      subtext: 'Zero asking prices. Zero cash top-ups.',
      cta: 'Explore Nearby Exchanges',
    });
    expect(svg).toContain('width="1080" height="1350"');
    expect(svg).toContain('#FF5733');
    expect(svg).toContain('#14B8A6');

    // 5. Animated Motion SVG, 7-dimension QA, Drive filename convention, and Media Providers
    const animatedSvg = renderBrandedCreativeSvg({
      templateId: 'editorial_card',
      placementId: 'tiktok_vertical',
      pillarLabel: 'Motion Creative',
      headline: 'Have This. Need That. EXCHANGE it.',
      subtext: 'Zero asking prices.',
      cta: 'Explore Babbal Exchange',
      animated: true,
    });
    expect(animatedSvg).toContain('width="1080" height="1920"');
    expect(animatedSvg).toContain('@keyframes babbalPulse');

    const fname = buildAssetFilename({
      campaign: 'Founding 1000',
      platform: 'instagram',
      format: 'reel',
      version: 3,
      status: 'approved',
      ext: 'svg',
    });
    expect(fname).toMatch(/^BABBAL_FOUNDING1000_INSTAGRAM_REEL_V03_\d{8}_APPROVED\.svg$/);

    const qa7 = evaluateCreativeQuality7D({
      headline: 'Have This. Need That. EXCHANGE it.',
      placementWidth: 1080,
      placementHeight: 1350,
      hasLogo: true,
      isAnimated: true,
    });
    expect(qa7.overallScore).toBeGreaterThanOrEqual(90);
    expect(qa7.requiresHumanApproval).toBe(true);

    const providers = getMediaProvidersRegistry();
    expect(providers.find((p) => p.id === 'babbal_svg_studio')?.status).toBe('active');
  });

  it('tracks all 7 Provinces and 77 Districts of Nepal, renders EN/NE school emails, and exports CSV', () => {
    expect(ALL_NEPAL_PROVINCES.length).toBe(7);
    expect(TOTAL_NEPAL_DISTRICTS).toBe(77);

    const sampleSchool: SchoolProspectRecord = {
      id: 'sch-1',
      school_code: 'NP-BAG-00001',
      official_name: 'Durbar High School (Bhanu Madhyamik Vidyalaya)',
      alternate_name: null,
      nepali_name: null,
      operational_status: 'active',
      province: 'Bagmati',
      district: 'Kathmandu',
      municipality: 'Kathmandu Metropolitan City',
      municipality_type: 'Metropolitan',
      ward_number: '27',
      locality: 'Rani Pokhari',
      latitude: 27.7076,
      longitude: 85.3155,
      coord_precision: 'exact_verified',
      ownership_type: 'government_community',
      education_levels: ['Secondary'],
      grade_range: '1-12',
      curriculum: 'NEB',
      official_phone: null,
      official_email: 'info@durbarhigh.edu.np',
      official_website: 'https://durbarhigh.edu.np',
      contact_person_name: null,
      contact_person_role: null,
      source_name: 'CEHRD Nepal',
      source_url: null,
      verification_status: 'VERIFIED_OFFICIAL',
      email_verified: true,
      outreach_stage: 'READY_FOR_OUTREACH',
      priority: 'HIGH',
      priority_reason: 'Historic landmark school',
      do_not_contact: false,
      opted_out: false,
      internal_notes: null,
      next_followup_at: null,
      updated_at: new Date().toISOString(),
    };

    const cov = computeNepalCoverage([sampleSchool]);
    expect(cov.totalProvinces).toBe(7);
    expect(cov.totalDistricts).toBe(77);
    expect(cov.coveredProvinces).toBe(1);
    expect(cov.coveredDistricts).toBe(1);
    expect(cov.withOfficialEmailCount).toBe(1);
    expect(cov.withMappedCoordsCount).toBe(1);

    const enMail = renderPersonalizedSchoolEmail('intro_ex_changeable_en', sampleSchool);
    expect(enMail.language).toBe('en');
    expect(enMail.subject).toContain('Durbar High School');
    expect(enMail.body).toContain('Have This. Need That. EXCHANGE it.');
    expect(enMail.body).toContain('lockinexchange@gmail.com');
    expect(enMail.body).toContain('Unsubscribe');

    const neMail = renderPersonalizedSchoolEmail('intro_ex_changeable_ne', sampleSchool);
    expect(neMail.language).toBe('ne');
    expect(neMail.subject).toContain('Durbar High School');
    expect(neMail.body).toContain('Kathmandu Metropolitan City');

    const csv = schoolsToCsv([sampleSchool]);
    expect(csv).toContain('school_code,official_name,province,district');
    expect(csv).toContain('"NP-BAG-00001"');
    expect(csv).toContain('"Durbar High School (Bhanu Madhyamik Vidyalaya)"');

    // Validate CEHRD / municipal CSV roster parser (valid row + mismatched district rejected)
    const parsed = parseSchoolRosterCsv(
      [
        'official_name,province,district,municipality,ownership_type,official_email',
        '"Janahit Model Secondary School, Jomsom",Gandaki,Mustang,Gharapjhong Rural Municipality,government_community,',
        'Bad Row,Gandaki,Kathmandu,Kathmandu Metropolitan City,government_community,',
      ].join('\n')
    );
    expect(parsed.validRows.length).toBe(1);
    expect(parsed.validRows[0].province).toBe('Gandaki');
    expect(parsed.validRows[0].district).toBe('Mustang');
    expect(parsed.validRows[0].official_email).toBeNull();
    expect(parsed.errors.length).toBe(1);
  });

  it('validates safe OAuth redirect paths, sanitizes listing drafts, and strips auth PII from GA4 events', () => {
    expect(sanitizeAuthRedirectPath('/list')).toBe('/list');
    expect(sanitizeAuthRedirectPath('/explore?q=bike')).toBe('/explore?q=bike');
    expect(sanitizeAuthRedirectPath('https://evil.example/phish')).toBe('/');
    expect(sanitizeAuthRedirectPath('//evil.example')).toBe('/');
    expect(sanitizeAuthRedirectPath('/\\evil')).toBe('/');
    expect(sanitizeAuthRedirectPath(null)).toBe('/');

    const safeDraft = sanitizeDraftForStorage({
      listingIntention: 'GIVE_AWAY',
      giveawayAllocationMethod: 'owner_selects_recipient',
      collectionInstructions: 'Public daytime handover',
      division: 'community',
      title: 'Football boots — Size 8',
      description: 'Good condition, used for one season.',
      categorySlug: 'sports-outdoor',
      listingType: 'physical_product',
      condition: 'Good',
      countryCode: 'NP',
      province: 'Bagmati',
      city: 'Kathmandu',
      locality: 'Patan',
      openToOtherOffers: false,
      preferences: [],
      guideStep: 99,
      updatedAt: '',
    });
    expect(safeDraft.listingIntention).toBe('GIVE_AWAY');
    expect(safeDraft.guideStep).toBe(7);

    const cleanAuthEvent = sanitizeAnalyticsPayload({
      authentication_method: 'email',
      user_state: 'authenticated',
      fullName: 'Secret User',
      displayName: 'Secret',
      oauthToken: 'secret-tok',
      accessToken: 'secret-access',
      email: 'user@example.com',
    });
    expect(cleanAuthEvent).toEqual({
      authentication_method: 'email',
      user_state: 'authenticated',
    });
  });

  it('analyzes school outreach threads (intent, opportunity score, dates) and generates ICS + Google Calendar links', () => {
    const meetingThread = heuristicAnalyzeThread(
      [
        {
          direction: 'inbound',
          subject: 'Re: EX Changeable School',
          body: 'We are very interested! Can we schedule a call on 2026-12-15 at 2:30 pm?',
          created_at: '2026-12-06T08:00:00Z',
        },
      ],
      'Budhanilkantha School',
      'Principal'
    );
    expect(meetingThread.intent).toBe('MEETING_REQUESTED');
    expect(meetingThread.opportunity_score).toBeGreaterThanOrEqual(90);
    expect(meetingThread.recommended_stage).toBe('MEETING_REQUESTED');
    expect(meetingThread.detected_dates).toContain('2026-12-15');

    const optOut = heuristicAnalyzeThread(
      [
        {
          direction: 'inbound',
          subject: 'Unsubscribe',
          body: 'Please remove us and do not contact again.',
          created_at: '2026-12-06T08:00:00Z',
        },
      ],
      'Test School'
    );
    expect(optOut.intent).toBe('OPT_OUT');
    expect(optOut.recommended_stage).toBe('DO_NOT_CONTACT');

    const ics = generateIcsEvent({
      id: 'ev-1',
      title: 'Intro Call — Budhanilkantha School',
      start_at: '2026-12-15T09:00:00Z',
      location: 'Google Meet',
    });
    expect(ics).toContain('BEGIN:VCALENDAR');
    expect(ics).toContain('PRODID:-//Babbal Exchange School CRM//EN');
    expect(ics).toContain('END:VCALENDAR');

    const gcal = buildGoogleCalendarUrl({
      id: 'ev-1',
      title: 'Intro Call — Budhanilkantha School',
      start_at: '2026-12-15T09:00:00Z',
    });
    expect(gcal).toContain('https://calendar.google.com/calendar/render');
  });

  it('enforces unique per-post creative URLs and blocks static/duplicate fallback repeats', () => {
    expect(isStaticFallbackUrl('https://www.babbalexchange.com/brand/social-card-square.jpg')).toBe(true);
    expect(isStaticFallbackUrl(null)).toBe(true);
    expect(isDuplicateMediaUrl('https://www.babbalexchange.com/brand/social-card-square.jpg', [])).toBe(true);

    const tier1 = buildTier1CreativeUrl('11111111-1111-1111-1111-111111111111');
    expect(tier1).toBe('https://www.babbalexchange.com/api/ame/render/11111111-1111-1111-1111-111111111111.png');
    expect(isDuplicateMediaUrl(tier1, ['https://www.babbalexchange.com/api/ame/render/22222222.png'])).toBe(false);
    expect(isDuplicateMediaUrl(tier1, [tier1])).toBe(true);

    const prompt = buildUniqueVisualPrompt({
      id: 'item-1',
      platform: 'instagram',
      pillar: 'exchange_giveaway_stories',
      format: 'reel',
      aspect_ratio: '9:16',
      title: 'Free kids storybooks in Patan',
    });
    expect(prompt).toContain('Free kids storybooks in Patan');
    expect(prompt).toContain('9:16');

    const diversePlan = generateRolling30DayPlan({
      platforms: ['instagram', 'facebook'],
      weeklyFrequency: { instagram: 3, facebook: 3 },
    });
    const usedTemplates = new Set(diversePlan.map((p) => p.templateId));
    expect(usedTemplates.size).toBeGreaterThanOrEqual(3);

    expect(needsVideoAsset({ platform: 'youtube', format: 'short' })).toBe(true);
    expect(needsVideoAsset({ platform: 'instagram', format: 'reel' })).toBe(true);
    expect(needsVideoAsset({ platform: 'facebook', format: 'reel' })).toBe(true);
    expect(needsVideoAsset({ platform: 'tiktok', format: 'reel' })).toBe(true);
    expect(needsVideoAsset({ platform: 'instagram', format: 'carousel' })).toBe(false);
    expect(isVideoAssetUrl('https://zsecmcqzlchtgpdqalew.supabase.co/storage/v1/object/public/ame-creatives/ame-reel-1.mp4')).toBe(true);
    expect(isVideoAssetUrl('https://www.babbalexchange.com/api/ame/render/1.png')).toBe(false);
  });
});
