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
  | 'ame_post_published';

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
