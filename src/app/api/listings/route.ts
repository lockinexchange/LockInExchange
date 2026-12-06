import { NextRequest, NextResponse } from 'next/server';
import { store } from '@/lib/data/store';
import { INITIAL_CATEGORIES } from '@/lib/data/categories';
import {
  assertNoMonetaryFields,
  createListingSchema,
  guestListingSchema,
} from '@/lib/validation/no-cash';
import { checkRateLimit, verifyCaptchaToken } from '@/lib/security/rate-limit';
import { getServerAdminSession } from '@/lib/auth/admin-session';

export async function GET(req: NextRequest) {
  const { searchParams } = req.nextUrl;
  const q = searchParams.get('q')?.toLowerCase().trim() || '';
  const division = searchParams.get('division');
  const category = searchParams.get('category');
  const intention = searchParams.get('intention');
  const city = searchParams.get('city')?.toLowerCase().trim() || '';

  const filtered = store.listings.filter((l) => {
    if (l.status !== 'active') return false;
    if (division && l.division !== division) return false;
    if (category && l.categorySlug !== category) return false;
    if (intention && (l.listingIntention || 'EXCHANGE') !== intention) return false;
    if (city && !l.city.toLowerCase().includes(city)) return false;
    if (q) {
      const hay = `${l.title} ${l.description} ${l.categoryName} ${l.preferences.map((p) => p.targetTitle).join(' ')}`.toLowerCase();
      if (!hay.includes(q)) return false;
    }
    return true;
  });

  return NextResponse.json({ listings: filtered, total: filtered.length });
}

export async function POST(req: NextRequest) {
  try {
    const ip = req.headers.get('x-forwarded-for') || 'local';
    const rl = checkRateLimit(`listing:${ip}`, 15, 60_000);
    if (!rl.allowed) {
      return NextResponse.json({ error: 'Rate limit exceeded. Please wait.' }, { status: 429 });
    }

    const body = (await req.json()) as Record<string, unknown>;
    assertNoMonetaryFields(body);

    const isGuest = Boolean(body.isGuest);

    if (isGuest) {
      const parsed = guestListingSchema.safeParse(body);
      if (!parsed.success) {
        return NextResponse.json(
          { error: parsed.error.issues[0]?.message || 'Validation failed' },
          { status: 400 }
        );
      }

      const captchaOk = await verifyCaptchaToken(parsed.data.captchaToken);
      if (!captchaOk) {
        return NextResponse.json({ error: 'Bot verification failed' }, { status: 403 });
      }

      const cat = INITIAL_CATEGORIES.find((c) => c.slug === parsed.data.categorySlug);
      const { listing, rawManagementToken } = store.createGuestListing(
        {
          ownerDisplayName: 'Guest Exchanger',
          division: parsed.data.division,
          listingIntention: parsed.data.listingIntention,
          giveawayAllocationMethod: parsed.data.giveawayAllocationMethod,
          collectionInstructions: parsed.data.collectionInstructions,
          custodyStatus: 'NOT_APPLICABLE',
          title: parsed.data.title,
          description: parsed.data.description,
          categorySlug: parsed.data.categorySlug,
          categoryName: cat?.nameEn || parsed.data.categorySlug,
          listingType: parsed.data.listingType,
          condition: parsed.data.condition,
          specifications: {},
          countryCode: parsed.data.countryCode,
          province: parsed.data.province,
          city: parsed.data.city,
          locality: parsed.data.locality,
          availability: parsed.data.availability,
          mediaUrls: parsed.data.mediaUrls,
          preferences: parsed.data.preferences,
          openToOtherOffers: parsed.data.openToOtherOffers,
          excludedPreferences: parsed.data.excludedPreferences,
        },
        {
          contactEmail: parsed.data.contactEmail || undefined,
          contactPhone: parsed.data.contactPhone || undefined,
          preferredChannel: parsed.data.preferredChannel,
        }
      );

      // Note: In production, rawManagementToken is sent ONLY via private email, never returned in public listing feeds.
      return NextResponse.json(
        {
          listing,
          guestNotice:
            parsed.data.preferredChannel === 'email' && parsed.data.contactEmail
              ? 'Listing published. A private management link has been dispatched to your email.'
              : 'Listing published. Save your private management link securely (SMS delivery is not active).',
          managementLinkPreview: `/guest/manage?listingId=${listing.id}&token=${rawManagementToken}`,
        },
        { status: 201 }
      );
    }

    const parsed = createListingSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || 'Validation failed' },
        { status: 400 }
      );
    }

    const ownerId = typeof body.ownerId === 'string' && body.ownerId ? body.ownerId : 'usr-demo';
    const ownerDisplayName =
      typeof body.ownerDisplayName === 'string' && body.ownerDisplayName
        ? body.ownerDisplayName
        : 'Demo Exchanger';
    const cat = INITIAL_CATEGORIES.find((c) => c.slug === parsed.data.categorySlug);

    const newListing = {
      id: `lst-${Date.now()}`,
      ownerId,
      ownerDisplayName,
      isGuestListing: false,
      division: parsed.data.division,
      listingIntention: parsed.data.listingIntention,
      giveawayAllocationMethod: parsed.data.giveawayAllocationMethod,
      collectionInstructions: parsed.data.collectionInstructions,
      custodyStatus: 'NOT_APPLICABLE' as const,
      title: parsed.data.title,
      description: parsed.data.description,
      categorySlug: parsed.data.categorySlug,
      categoryName: cat?.nameEn || parsed.data.categorySlug,
      listingType: parsed.data.listingType,
      condition: parsed.data.condition,
      specifications: {},
      countryCode: parsed.data.countryCode,
      province: parsed.data.province,
      city: parsed.data.city,
      locality: parsed.data.locality,
      availability: parsed.data.availability,
      mediaUrls: parsed.data.mediaUrls,
      preferences: parsed.data.preferences,
      openToOtherOffers: parsed.data.openToOtherOffers,
      excludedPreferences: parsed.data.excludedPreferences,
      status: 'active' as const,
      viewCount: 0,
      createdAt: new Date().toISOString(),
    };

    store.listings.unshift(newListing);
    return NextResponse.json({ listing: newListing }, { status: 201 });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Server error';
    return NextResponse.json({ error: message }, { status: 400 });
  }
}

export async function PATCH(req: NextRequest) {
  const admin = await getServerAdminSession();
  if (!admin) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }
  try {
    const body = (await req.json()) as Record<string, unknown>;
    assertNoMonetaryFields(body);
    const updated = store.switchListingIntention({
      listingId: String(body.listingId || ''),
      actorId: String(body.actorId || admin.email),
      targetIntention: body.targetIntention === 'GIVE_AWAY' ? 'GIVE_AWAY' : 'EXCHANGE',
      preferences: Array.isArray(body.preferences) ? body.preferences : undefined,
      giveawayAllocationMethod: body.giveawayAllocationMethod as
        | 'first_come_first_served'
        | 'owner_selects_recipient'
        | 'prioritise_schools'
        | 'prioritise_verified_orgs'
        | 'community_only'
        | 'ex_changeable_event'
        | 'direct_collection'
        | undefined,
    });
    return NextResponse.json({ listing: updated });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Could not switch listing intention' },
      { status: 400 }
    );
  }
}
