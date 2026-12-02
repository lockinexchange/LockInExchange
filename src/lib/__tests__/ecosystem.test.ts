import { describe, it, expect } from 'vitest';
import { assertNoMonetaryFields } from '@/lib/validation/no-cash';
import { store } from '@/lib/data/store';
import { hasPermission } from '@/lib/auth/rbac';
import { renderExNotification } from '@/lib/notifications/templates';
import { getUnlockedAchievements } from '@/lib/ex-rewards/ledger';
import { sanitizeAnalyticsPayload } from '@/lib/analytics/events';
import { getSocialAccountStatuses } from '@/lib/social/manager';

describe('LOCK IN EXCHANGE — Core Business Rules & End-to-End Journeys', () => {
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
    // Token is revoked after claiming
    expect(store.verifyGuestTokenForListing(listing.id, rawManagementToken)).toBeNull();
  });

  it('prevents self-exchange and credits EXs only after dual confirmation', () => {
    expect(() =>
      store.createProposal({
        targetListingId: 'lst-1', // owned by usr-aarav
        proposerId: 'usr-aarav',
        proposerName: 'Aarav Shrestha',
        offeredItems: [{ title: 'Self Offer' }],
      })
    ).toThrow(/Self-exchange is not permitted/i);

    const beforeMayaEx = store.getExBalance('usr-maya');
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

    // First party confirms -> not yet completed, 0 EXs awarded
    const first = store.confirmCompletion(prop.id, 'usr-maya');
    expect(first.proposal.status).toBe('agreed');
    expect(first.exsAwarded).toBe(0);

    // Second party confirms -> completed & both earn +100 EXs
    const second = store.confirmCompletion(prop.id, 'usr-aarav');
    expect(second.proposal.status).toBe('completed');
    expect(second.exsAwarded).toBe(100);
    expect(store.getExBalance('usr-maya')).toBe(beforeMayaEx + 100);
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

  it('enforces granular 14-role RBAC permissions and EX achievements', () => {
    expect(hasPermission(['listing_moderator'], 'listings:moderate')).toBe(true);
    expect(hasPermission(['listing_moderator'], 'ex_ledger:adjust')).toBe(false);
    expect(hasPermission(['ex_rewards_manager'], 'ex_ledger:adjust')).toBe(true);
    expect(hasPermission(['data_analyst'], 'users:suspend')).toBe(false);

    const ach = getUnlockedAchievements(350);
    expect(ach.map((a) => a.name)).toEqual(['First EX', 'EX Explorer']);
  });

  it('renders branded EX notification templates', () => {
    const notif = renderExNotification('ex_points', { points: 100 });
    expect(notif.title).toBe('EXs Earned!');
    expect(notif.body).toContain('100 EXs');
  });

  it('strips all PII fields before analytics dispatch and reports honest social OAuth status', () => {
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
});
