export type SocialPlatform = 'instagram' | 'facebook' | 'tiktok' | 'youtube' | 'linkedin';

export type SocialPostStatus =
  | 'draft'
  | 'pending_approval'
  | 'approved'
  | 'scheduled'
  | 'published'
  | 'failed'
  | 'rejected';

export interface ConnectedSocialAccount {
  platform: SocialPlatform;
  displayName: string;
  accountHandle: string;
  connectionStatus: 'connected' | 'not_connected' | 'expired' | 'needs_reconnect' | 'blocked_missing_credentials';
  requiredEnvVars: string[];
  capabilities: string[];
  note?: string;
  lastCheckedAt: string;
}

export interface SocialPostItem {
  id: string;
  idempotencyKey?: string;
  platforms: SocialPlatform[];
  contentType: 'image' | 'carousel' | 'reel' | 'short' | 'story_highlight' | 'text';
  caption: string;
  platformOverrides?: Partial<Record<SocialPlatform, string>>;
  hashtags: string[];
  mediaUrl?: string;
  hasMedia?: boolean;
  status: SocialPostStatus;
  ugcConsentVerified: boolean;
  scheduledFor?: string;
  createdBy: string;
  approvedBy?: string;
  publishLog?: string;
  createdAt: string;
}

export function validateSocialPostForPlatform(
  post: Pick<SocialPostItem, 'contentType' | 'caption' | 'hasMedia'>,
  platform: SocialPlatform
): string[] {
  const errors: string[] = [];
  if (!post.caption.trim()) errors.push(`${platform}: caption is required.`);
  if (platform === 'instagram' && post.contentType === 'text' && !post.hasMedia) {
    errors.push('Instagram Graph API requires an image, carousel, or Reel (plain text-only posts are not supported).');
  }
  if (platform === 'youtube' && !['reel', 'short'].includes(post.contentType)) {
    errors.push('YouTube Data API v3 requires a video or Short format.');
  }
  if (platform === 'tiktok' && post.contentType === 'text') {
    errors.push('TikTok Content Posting API requires video or photo media.');
  }
  return errors;
}

export function getSocialAccountStatuses(): ConnectedSocialAccount[] {
  const now = new Date().toISOString();
  const hasMeta = Boolean(process.env.META_APP_ID && process.env.META_APP_SECRET);
  const hasYoutube = Boolean(process.env.YOUTUBE_CLIENT_ID && process.env.YOUTUBE_CLIENT_SECRET);
  const hasLinkedin = Boolean(
    (process.env.LINKEDIN_ORG_CLIENT_ID && process.env.LINKEDIN_ORG_CLIENT_SECRET) ||
      (process.env.LINKEDIN_CLIENT_ID && process.env.LINKEDIN_CLIENT_SECRET)
  );
  const hasTiktok = Boolean(process.env.TIKTOK_CLIENT_KEY && process.env.TIKTOK_CLIENT_SECRET);

  return [
    {
      platform: 'instagram',
      displayName: 'Instagram Business',
      accountHandle: '@babbalexchange',
      connectionStatus: hasMeta ? 'not_connected' : 'blocked_missing_credentials',
      requiredEnvVars: ['META_APP_ID', 'META_APP_SECRET'],
      capabilities: ['Single Image', 'Carousel', 'Reels (via Meta Graph API)'],
      lastCheckedAt: now,
    },
    {
      platform: 'facebook',
      displayName: 'Facebook Page',
      accountHandle: 'Babbal Exchange',
      connectionStatus: hasMeta ? 'not_connected' : 'blocked_missing_credentials',
      requiredEnvVars: ['META_APP_ID', 'META_APP_SECRET'],
      capabilities: ['Page Posts', 'Photos', 'Videos', 'Event Shares'],
      lastCheckedAt: now,
    },
    {
      platform: 'tiktok',
      displayName: 'TikTok Official',
      accountHandle: '@babbalexchange',
      connectionStatus: hasTiktok ? 'not_connected' : 'blocked_missing_credentials',
      requiredEnvVars: ['TIKTOK_CLIENT_KEY', 'TIKTOK_CLIENT_SECRET'],
      capabilities: ['Video Draft Upload (Content Posting API — requires TikTok app audit)'],
      lastCheckedAt: now,
    },
    {
      platform: 'youtube',
      displayName: 'YouTube Channel',
      accountHandle: 'Babbal Exchange',
      connectionStatus: hasYoutube ? 'not_connected' : 'blocked_missing_credentials',
      requiredEnvVars: ['YOUTUBE_CLIENT_ID', 'YOUTUBE_CLIENT_SECRET'],
      capabilities: ['Shorts', 'Long-form Video (YouTube Data API v3)'],
      lastCheckedAt: now,
    },
    {
      platform: 'linkedin',
      displayName: 'LinkedIn Company Page',
      accountHandle: 'Babbal Exchange',
      connectionStatus: hasLinkedin ? 'not_connected' : 'blocked_missing_credentials',
      requiredEnvVars: ['LINKEDIN_ORG_CLIENT_ID', 'LINKEDIN_ORG_CLIENT_SECRET'],
      capabilities: ['Company Page Posts (w_organization_social via LinkedIn Community Management API)'],
      lastCheckedAt: now,
    },
  ];
}

export const INITIAL_SOCIAL_POSTS: SocialPostItem[] = [
  {
    id: 'sp-1',
    platforms: ['instagram', 'facebook'],
    contentType: 'carousel',
    caption:
      'Have This. Need That. EXCHANGE it. Someone in your city might have exactly what you need — list in 60 seconds without an account.',
    hashtags: ['#LockInExchange', '#ExchangeNotBuy', '#HaveSomethingNeedSomething'],
    status: 'pending_approval',
    ugcConsentVerified: true,
    scheduledFor: '2026-12-05T10:00:00Z',
    createdBy: 'Copywriting Agent (Draft)',
    createdAt: '2026-12-02T09:00:00Z',
  },
  {
    id: 'sp-2',
    platforms: ['instagram', 'youtube'],
    contentType: 'reel',
    caption:
      'EX Changeable Kathmandu is coming to Patan Museum Courtyard! Bring up to 5 clean items and lock in real face-to-face exchanges.',
    hashtags: ['#EXChangeable', '#LockInExchange'],
    status: 'approved',
    ugcConsentVerified: true,
    scheduledFor: '2026-12-10T11:30:00Z',
    createdBy: 'Social Media Manager',
    approvedBy: 'platform_admin',
    createdAt: '2026-12-02T10:15:00Z',
  },
];
