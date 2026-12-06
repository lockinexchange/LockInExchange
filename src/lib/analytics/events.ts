export type FunnelEventName =
  | 'view_item'
  | 'search'
  | 'select_content'
  | 'view_category'
  | 'begin_listing'
  | 'complete_listing'
  | 'guest_listing_published'
  | 'registration_completed'
  | 'login'
  | 'exchange_offer_sent'
  | 'exchange_offer_received'
  | 'exchange_offer_accepted'
  | 'counteroffer_created'
  | 'exchange_completed'
  | 'event_registration'
  | 'social_referral'
  | 'region_selector_opened'
  | 'country_selected'
  | 'language_changed'
  | 'nearby_viewed'
  | 'location_permission_granted'
  | 'location_permission_denied'
  | 'radius_changed'
  | 'map_marker_selected'
  | 'search_this_area'
  | 'giveaway_interest_submitted'
  | 'giveaway_completed'
  | 'share_my_info_confirmed'
  | 'exp_earned'
  | 'listing_saved'
  | 'listing_shared'
  | 'cta_clicked'
  | 'school_application_submitted'
  | 'vault_submission_created'
  | 'ame_creative_saved_to_drive'
  | 'ame_post_published'
  // Visitor, Auth & Onboarding funnel events
  | 'sign_in_prompt_view'
  | 'sign_in_method_selected'
  | 'sign_in_started'
  | 'sign_in_completed'
  | 'sign_in_failed'
  | 'sign_up_started'
  | 'sign_up_completed'
  | 'social_auth_started'
  | 'social_auth_completed'
  | 'account_linking_started'
  | 'account_linking_completed'
  | 'onboarding_started'
  | 'onboarding_completed'
  | 'onboarding_skipped'
  // Interactive Listing Guide funnel events
  | 'listing_guide_started'
  | 'listing_guide_step_view'
  | 'listing_guide_step_completed'
  | 'listing_guide_skipped'
  | 'listing_type_selected'
  | 'listing_category_selected'
  | 'listing_details_completed'
  | 'listing_media_uploaded'
  | 'exchange_preferences_selected'
  | 'listing_location_completed'
  | 'listing_preview_viewed'
  | 'listing_draft_saved'
  | 'listing_draft_resumed'
  | 'listing_publication_started'
  | 'listing_publication_completed'
  | 'listing_publication_failed'
  // Guest journey events
  | 'guest_listing_selected'
  | 'guest_contact_submitted'
  | 'guest_contact_verified'
  | 'guest_listing_created'
  | 'guest_listing_claim_started'
  | 'guest_listing_claim_completed';

const FORBIDDEN_PII_KEYS = new Set([
  'email',
  'contactEmail',
  'phone',
  'contactPhone',
  'token',
  'rawToken',
  'managementToken',
  'password',
  'message',
  'body',
  'address',
  'childName',
  'studentName',
  'lat',
  'lng',
  'latitude',
  'longitude',
  'fullName',
  'displayName',
  'oauthToken',
  'accessToken',
  'refreshToken',
  'coordinates',
]);

export function sanitizeAnalyticsPayload(
  params: Record<string, string | number | boolean | undefined>
): Record<string, string | number | boolean> {
  const clean: Record<string, string | number | boolean> = {};
  for (const [k, v] of Object.entries(params)) {
    if (v === undefined) continue;
    if (FORBIDDEN_PII_KEYS.has(k)) continue;
    clean[k] = v;
  }
  return clean;
}

export function trackEvent(
  eventName: FunnelEventName,
  params: Record<string, string | number | boolean | undefined> = {}
): void {
  const safeParams = sanitizeAnalyticsPayload(params);
  if (typeof window !== 'undefined') {
    const w = window as unknown as {
      gtag?: (...args: unknown[]) => void;
      dataLayer?: Array<Record<string, unknown>>;
    };
    if (typeof w.gtag === 'function') {
      w.gtag('event', eventName, safeParams);
    }
    if (Array.isArray(w.dataLayer)) {
      w.dataLayer.push({ event: eventName, ...safeParams });
    }
  }
}
