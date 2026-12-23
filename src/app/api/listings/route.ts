import { NextRequest, NextResponse } from 'next/server';
import { revalidatePath } from 'next/cache';
import { store } from '@/lib/data/store';
import { INITIAL_CATEGORIES } from '@/lib/data/categories';
import {
  assertNoMonetaryFields,
  createListingSchema,
  guestListingSchema,
} from '@/lib/validation/no-cash';
import { checkRateLimit, verifyCaptchaToken } from '@/lib/security/rate-limit';
import { requireAdminPermission } from '@/lib/auth/admin-session';
import { requireAuthenticatedUser } from '@/lib/auth/user-session';
import { recordSecurityAudit } from '@/lib/auth/audit';
import { generateGuestToken } from '@/lib/auth/guest-token';
import { sbRest } from '@/lib/supabase/server-rest';
import {
  listActiveDbListings,
  resolveCategoryUuid,
  saveDbListingExtras,
} from '@/lib/data/db-listings';

export async function GET(req: NextRequest) {
  const { searchParams } = req.nextUrl;
  const q = searchParams.get('q')?.toLowerCase().trim() || '';
  const division = searchParams.get('division');
  const category = searchParams.get('category');
  const intention = searchParams.get('intention');
  const city = searchParams.get('city')?.toLowerCase().trim() || '';

  const dbListings = await listActiveDbListings({ q, division, category, intention, city });
  if (dbListings !== null) {
    return NextResponse.json({ listings: dbListings, total: dbListings.length });
  }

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

      const catId = await resolveCategoryUuid(parsed.data.categorySlug);
      if (catId) {
        const { rawToken, tokenHash } = generateGuestToken();
        const tokRes = await sbRest('guest_tokens', {
          method: 'POST',
          headers: { Prefer: 'return=representation' },
          body: JSON.stringify({
            token_hash: tokenHash,
            contact_email: parsed.data.contactEmail || null,
            contact_phone: parsed.data.contactPhone || null,
            preferred_channel: parsed.data.preferredChannel,
          }),
        });
        const tokRows = tokRes && tokRes.ok ? ((await tokRes.json()) as Array<{ id: string }>) : [];
        const guestTokenId = tokRows[0]?.id || null;

        const insRes = await sbRest('listings', {
          method: 'POST',
          headers: { Prefer: 'return=representation' },
          body: JSON.stringify({
            guest_token_id: guestTokenId,
            division: parsed.data.division,
            listing_intention: parsed.data.listingIntention,
            giveaway_allocation_method: parsed.data.giveawayAllocationMethod || null,
            collection_instructions: parsed.data.collectionInstructions || null,
            custody_status: 'NOT_APPLICABLE',
            title: parsed.data.title,
            description: parsed.data.description,
            category_id: catId,
            listing_type: parsed.data.listingType,
            condition: parsed.data.condition,
            specifications: {},
            country_code: parsed.data.countryCode,
            province: parsed.data.province || null,
            city: parsed.data.city,
            locality: parsed.data.locality || null,
            availability: parsed.data.availability || null,
            open_to_other_offers: parsed.data.openToOtherOffers,
            excluded_preferences: parsed.data.excludedPreferences || null,
            status: 'active',
          }),
        });
        if (insRes && insRes.ok) {
          const rows = (await insRes.json()) as Array<{ id: string; title: string }>;
          const created = rows[0];
          await saveDbListingExtras(created.id, parsed.data.mediaUrls, parsed.data.preferences);
          revalidatePath('/');
          revalidatePath('/explore');
          revalidatePath('/community-exchange');
          revalidatePath('/business-exchange');
          return NextResponse.json(
            {
              listing: { id: created.id, title: created.title, isGuestListing: true },
              guestNotice:
                parsed.data.preferredChannel === 'email' && parsed.data.contactEmail
                  ? 'Listing published permanently. Save your private management link securely.'
                  : 'Listing published permanently. Save your private management link securely (SMS delivery is not active).',
              managementLinkPreview: `/guest/manage?listingId=${created.id}&token=${rawToken}`,
            },
            { status: 201 }
          );
        }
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

      return NextResponse.json(
        {
          listing,
          guestNotice: 'Listing published. Save your private management link securely.',
          managementLinkPreview: `/guest/manage?listingId=${listing.id}&token=${rawManagementToken}`,
        },
        { status: 201 }
      );
    }

    const auth = await requireAuthenticatedUser(req);
    if (auth.errorResponse) return auth.errorResponse;
    const { user } = auth;

    const parsed = createListingSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || 'Validation failed' },
        { status: 400 }
      );
    }

    const uuidRe = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
    const ownerUuid = uuidRe.test(user.id) ? user.id : null;
    const catId = await resolveCategoryUuid(parsed.data.categorySlug);

    if (catId) {
      const insRes = await sbRest('listings', {
        method: 'POST',
        headers: { Prefer: 'return=representation' },
        body: JSON.stringify({
          owner_id: ownerUuid,
          division: parsed.data.division,
          listing_intention: parsed.data.listingIntention,
          giveaway_allocation_method: parsed.data.giveawayAllocationMethod || null,
          collection_instructions: parsed.data.collectionInstructions || null,
          custody_status: 'NOT_APPLICABLE',
          title: parsed.data.title,
          description: parsed.data.description,
          category_id: catId,
          listing_type: parsed.data.listingType,
          condition: parsed.data.condition,
          specifications: {},
          country_code: parsed.data.countryCode,
          province: parsed.data.province || null,
          city: parsed.data.city,
          locality: parsed.data.locality || null,
          availability: parsed.data.availability || null,
          open_to_other_offers: parsed.data.openToOtherOffers,
          excluded_preferences: parsed.data.excludedPreferences || null,
          status: 'active',
        }),
      });
      if (insRes && insRes.ok) {
        const rows = (await insRes.json()) as Array<{ id: string; title: string }>;
        await saveDbListingExtras(rows[0].id, parsed.data.mediaUrls, parsed.data.preferences);
        revalidatePath('/');
        revalidatePath('/explore');
        revalidatePath('/community-exchange');
        revalidatePath('/business-exchange');
        return NextResponse.json({ listing: rows[0] }, { status: 201 });
      }
    }

    const ownerId = user.id;
    const ownerDisplayName = user.displayName;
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
  const auth = await requireAdminPermission('listings:moderate');
  if (auth.errorResponse) return auth.errorResponse;
  const admin = auth.session;
  try {
    const body = (await req.json()) as Record<string, unknown>;
    assertNoMonetaryFields(body);
    const listingId = String(body.listingId || '');
    const patchFields: Record<string, unknown> = {
      updated_at: new Date().toISOString(),
    };
    if (body.targetIntention === 'GIVE_AWAY' || body.targetIntention === 'EXCHANGE') {
      patchFields.listing_intention = body.targetIntention;
    }
    if (
      typeof body.status === 'string' &&
      ['active', 'paused', 'completed', 'removed', 'suspended'].includes(body.status)
    ) {
      patchFields.status = body.status;
    }

    const dbRes = await sbRest(`listings?id=eq.${encodeURIComponent(listingId)}`, {
      method: 'PATCH',
      headers: { Prefer: 'return=representation' },
      body: JSON.stringify(patchFields),
    });
    if (dbRes && dbRes.ok) {
      const rows = (await dbRes.json()) as Array<Record<string, unknown>>;
      if (rows[0]) {
        await recordSecurityAudit({
          actorId: admin.userId,
          actorEmail: admin.email,
          actorRole: admin.roles[0],
          action: 'listing.moderated',
          targetType: 'listing',
          targetId: listingId,
          metadata: patchFields,
        });
        revalidatePath('/');
        revalidatePath('/explore');
        revalidatePath(`/listings/${listingId}`);
        return NextResponse.json({ listing: rows[0] });
      }
    }

    const targetIntention = body.targetIntention === 'GIVE_AWAY' ? 'GIVE_AWAY' : 'EXCHANGE';

    const updated = store.switchListingIntention({
      listingId,
      actorId: String(body.actorId || admin.email),
      targetIntention,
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
