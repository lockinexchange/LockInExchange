import crypto from 'crypto';
import { BRAND } from '@/lib/brand/config';
import { INITIAL_SEO_AEO_GEO_TOPICS, SeedTopicOpportunity } from '@/lib/ame/brand-intelligence';
import { runAutonomousQaChecks } from '@/lib/ame/quality-safety';
import { CreativeAspectRatio, CreativeTemplateId } from '@/lib/ame/creative-templates';
import { SocialPlatform } from '@/lib/social/manager';

export interface PublicPageSnapshot {
  sourceKey: string;
  sourceUrl: string;
  title: string;
  summary: string;
  contentHash: string;
}

const PUBLIC_DISCOVERY_PAGES: Array<{ path: string; title: string; summary: string }> = [
  { path: '/', title: 'Babbal Exchange Homepage', summary: 'Have This. Need That. EXCHANGE it. Cashless Exchange and Give Away ecosystem.' },
  { path: '/how-it-works', title: 'How Babbal Exchange Works', summary: 'Four simple steps: list in 60 seconds, discover via Babbal Match, chat privately with SHARE MY INFO, dual-confirm to earn ExP.' },
  { path: '/nearby', title: 'Find Nearby Exchanges Map', summary: 'Privacy-first interactive map with Exchange and Give Away pins using approximate neighborhood zones.' },
  { path: '/nepal/exchanges', title: 'Nepal Exchange Catalog', summary: 'Regional cashless exchange discovery across Kathmandu, Lalitpur, Pokhara and Nepal.' },
  { path: '/nepal/give-away', title: 'Nepal Give Away Catalog', summary: 'Free useful items shared with neighbours, students, and schools — no exchange required.' },
  { path: '/ex-changeable', title: 'EX Changeable Events & School Campaign', summary: 'Physical community exchange markets and supervised EX Changeable School sharing programmes.' },
  { path: '/exchange-vault', title: 'The Exchange Vault', summary: 'Staff-verified QR-tracked item intake and custody for EX Changeable events.' },
  { path: '/business-exchange', title: 'Business Exchange', summary: 'B2B equipment, services, and surplus inventory exchange without cash settlement.' },
  { path: '/csr', title: 'CSR & Community Impact', summary: 'Verified circular reuse and school sharing initiatives.' },
  { path: '/exp', title: 'ExP — Exchange Points Ledger', summary: 'Non-monetary recognition points earned on dual-confirmed exchanges and Give Aways.' },
];

/**
 * Generates deterministic SHA-256 content hashes for public Babbal pages (excludes /admin, /profile, /api, /guest/manage).
 */
export function buildPublicWebsiteSnapshots(): PublicPageSnapshot[] {
  return PUBLIC_DISCOVERY_PAGES.map((p) => {
    const sourceUrl = `${BRAND.url}${p.path}`;
    const contentHash = crypto
      .createHash('sha256')
      .update(`${p.path}|${p.title}|${p.summary}`)
      .digest('hex')
      .slice(0, 16);
    return {
      sourceKey: `page:${p.path}`,
      sourceUrl,
      title: p.title,
      summary: p.summary,
      contentHash,
    };
  });
}

export function buildTrackedLandingUrl(params: {
  destinationPath: string;
  platform: SocialPlatform;
  campaign: string;
  contentId: string;
}): string {
  const cleanPath = params.destinationPath.startsWith('/')
    ? params.destinationPath
    : `/${params.destinationPath}`;
  const url = new URL(`${BRAND.url}${cleanPath}`);
  url.searchParams.set('utm_source', params.platform);
  url.searchParams.set('utm_medium', 'social');
  url.searchParams.set('utm_campaign', params.campaign);
  url.searchParams.set('utm_content', params.contentId);
  return url.toString();
}

export interface PlannedCalendarItem {
  idempotencyKey: string;
  platform: SocialPlatform;
  pillar: string;
  format: string;
  aspectRatio: CreativeAspectRatio;
  templateId: CreativeTemplateId;
  title: string;
  caption: string;
  hashtags: string[];
  cta: string;
  destinationUrl: string;
  utmCampaign: string;
  utmContent: string;
  status: string;
  qaScore: number;
  qaReport: { passed: boolean; issues: string[] };
  scheduledFor: string;
}

const ROTATING_HOOKS = [
  'Did you know?',
  'Community spotlight:',
  'Circular tip of the week:',
  'Why pay cash when you can exchange?',
];

const ROTATING_TEMPLATES: CreativeTemplateId[] = [
  'editorial_card',
  'aeo_qa_card',
  'infographic_steps',
  'giveaway_spotlight',
  'event_announcement',
];

function pickTemplateForSlot(
  topic: SeedTopicOpportunity,
  slotIndex: number
): CreativeTemplateId {
  if (topic.pillar === 'exchange_giveaway_stories') {
    return slotIndex % 2 === 0 ? 'giveaway_spotlight' : 'editorial_card';
  }
  if (topic.pillar === 'community_ex_changeable') {
    return slotIndex % 2 === 0 ? 'event_announcement' : 'infographic_steps';
  }
  if (topic.pillar === 'education_circular' || topic.pillar === 'product_feature_education') {
    return slotIndex % 2 === 0 ? 'aeo_qa_card' : 'infographic_steps';
  }
  return ROTATING_TEMPLATES[slotIndex % ROTATING_TEMPLATES.length];
}

function adaptForPlatform(
  topic: SeedTopicOpportunity,
  platform: SocialPlatform,
  trackedUrl: string,
  slotIndex: number
): {
  format: string;
  aspectRatio: CreativeAspectRatio;
  templateId: CreativeTemplateId;
  caption: string;
  hashtags: string[];
  cta: string;
} {
  const hook = ROTATING_HOOKS[slotIndex % ROTATING_HOOKS.length];
  const baseQuestion = topic.question || `Discover ${topic.primaryKeyword} on Babbal Exchange.`;
  const chosenTemplate = pickTemplateForSlot(topic, slotIndex);

  if (platform === 'linkedin') {
    return {
      format: 'text',
      aspectRatio: '4:5',
      templateId: slotIndex % 2 === 0 ? 'infographic_steps' : 'aeo_qa_card',
      caption: `${hook} ${baseQuestion}\n\nAt Babbal Exchange, individuals and businesses put idle assets, skills, and equipment back into circulation — 100% cashless, with zero asking prices and dual-confirmed ExP recognition.\n\nExplore how it works: ${trackedUrl}`,
      hashtags: ['#BabbalExchange', '#CircularEconomy', '#CashlessExchange', '#Sustainability'],
      cta: 'Explore Business & Community Exchange',
    };
  }

  if (platform === 'instagram') {
    const isReelSlot = slotIndex % 2 === 0;
    if (isReelSlot) {
      return {
        format: 'reel',
        aspectRatio: '9:16',
        templateId: chosenTemplate,
        caption: `${hook} ${baseQuestion}\n\nHave This. Need That. EXCHANGE it. — watch how 100% cashless exchanges & Give Aways work on Babbal Exchange (auto-shared to Facebook too).\n\nExplore live exchanges at babbalexchange.com.`,
        hashtags: ['#BabbalExchange', '#Reels', '#HaveThisNeedThat', '#CircularLiving'],
        cta: 'Watch Reel & Explore Babbal Exchange',
      };
    }
    return {
      format: 'carousel',
      aspectRatio: '4:5',
      templateId: chosenTemplate,
      caption: `${hook} ${baseQuestion}\n\nHave This. Need That. EXCHANGE it. — or pass useful items forward through Give Away with zero cash involved.\n\nSave this post and explore live exchanges at babbalexchange.com.`,
      hashtags: ['#BabbalExchange', '#HaveThisNeedThat', '#GiveAway', '#CircularLiving'],
      cta: 'Swipe & Explore Babbal Exchange',
    };
  }

  if (platform === 'facebook') {
    const isReelSlot = slotIndex % 2 === 0;
    if (isReelSlot) {
      return {
        format: 'reel',
        aspectRatio: '9:16',
        templateId: chosenTemplate,
        caption: `${hook} ${baseQuestion}\n\nWatch & share! List an item for 100% cashless Exchange or Give Away in under 60 seconds — private contact details stay hidden until you choose SHARE MY INFO.\n\nSee what's happening near you: ${trackedUrl}`,
        hashtags: ['#BabbalExchange', '#FacebookReels', '#CommunityExchange', '#HaveThisNeedThat'],
        cta: 'Watch Reel & Discover Nearby Exchanges',
      };
    }
    return {
      format: 'image',
      aspectRatio: '1:1',
      templateId: chosenTemplate,
      caption: `${hook} ${baseQuestion}\n\nWhat sits unused at home could be someone's next great find. List an item for Exchange or Give Away in under 60 seconds — private contact details stay hidden until you choose SHARE MY INFO.\n\nSee what's happening near you: ${trackedUrl}`,
      hashtags: ['#BabbalExchange', '#CommunityExchange', '#HaveThisNeedThat'],
      cta: 'Discover Nearby Exchanges',
    };
  }

  if (platform === 'youtube') {
    return {
      format: 'short',
      aspectRatio: '9:16',
      templateId: 'aeo_qa_card',
      caption: `${hook} ${baseQuestion} Here is how Babbal Exchange makes 100% cashless exchanges and Give Aways simple, safe, and community-first. Try it at ${trackedUrl} #Shorts`,
      hashtags: ['#Shorts', '#BabbalExchange', '#CircularEconomy', '#BarterExchange'],
      cta: 'Watch & Try Babbal Exchange',
    };
  }

  // TikTok
  return {
    format: 'reel',
    aspectRatio: '9:16',
    templateId: 'editorial_card',
    caption: `${hook} ${baseQuestion} Zero cash, zero listing fees — just real people exchanging useful things or giving them a second life on Babbal Exchange!`,
    hashtags: ['#BabbalExchange', '#HaveThisNeedThat', '#ZeroCash', '#CommunityReuse'],
    cta: 'Try Babbal Exchange Today',
  };
}

/**
 * Generates a conservative, diverse 30-day rolling content plan across connected/enabled platforms,
 * running every item through the Autonomous QA & Safety Engine before marking READY/SCHEDULED.
 */
export function generateRolling30DayPlan(params: {
  platforms: SocialPlatform[];
  startDate?: Date;
  weeklyFrequency?: Partial<Record<SocialPlatform, number>>;
  topics?: SeedTopicOpportunity[];
}): PlannedCalendarItem[] {
  const start = params.startDate ? new Date(params.startDate) : new Date();
  const topics = params.topics?.length ? params.topics : INITIAL_SEO_AEO_GEO_TOPICS;
  // Schedule before Vercel daily cron (05:00 UTC / 10:45 AM NPT) so every day's batch publishes on its intended date
  const slotMinutesUtc: Array<[number, number]> = [
    [4, 15], // 10:00 AM NPT
    [4, 30], // 10:15 AM NPT
    [4, 45], // 10:30 AM NPT
  ];
  const items: PlannedCalendarItem[] = [];
  const usedCaptions: string[] = [];

  let topicCursor = 0;

  for (const platform of params.platforms) {
    const perWeek = Math.min(4, Math.max(1, params.weeklyFrequency?.[platform] ?? 3));
    const totalFor30Days = perWeek * 4; // 4 weeks conservative cycle
    const dayStep = Math.max(1, Math.floor(28 / totalFor30Days));

    for (let i = 0; i < totalFor30Days; i++) {
      const topic = topics[topicCursor % topics.length];
      topicCursor++;

      const sched = new Date(start.getTime() + (i * dayStep + 1) * 86400_000);
      const [utcH, utcM] = slotMinutesUtc[i % slotMinutesUtc.length];
      sched.setUTCHours(utcH, utcM, 0, 0);

      const dateTag = sched.toISOString().slice(0, 10);
      const utmCampaign = `ame_${topic.pillar}`;
      const utmContent = `${platform}_${topic.topicKey}_${dateTag}`;
      const idempotencyKey = `ame:${platform}:${topic.topicKey}:${dateTag}`;

      const destinationUrl = buildTrackedLandingUrl({
        destinationPath: topic.destinationPath,
        platform,
        campaign: utmCampaign,
        contentId: utmContent,
      });

      const adapted = adaptForPlatform(topic, platform, destinationUrl, i);

      // Run Autonomous Quality, Brand & Safety Engine
      const qa = runAutonomousQaChecks({
        platform,
        format: adapted.format,
        title: topic.question || topic.primaryKeyword,
        caption: adapted.caption,
        hashtags: adapted.hashtags,
        mediaUrl:
          platform === 'instagram'
            ? `${BRAND.url}/api/admin/ame/creative?template=${adapted.templateId}&ratio=${adapted.aspectRatio}`
            : null,
        ugcConsentVerified: true,
        existingCaptions: usedCaptions,
      });

      usedCaptions.push(adapted.caption);

      items.push({
        idempotencyKey,
        platform,
        pillar: topic.pillar,
        format: adapted.format,
        aspectRatio: adapted.aspectRatio,
        templateId: adapted.templateId,
        title: topic.question || topic.primaryKeyword,
        caption: adapted.caption,
        hashtags: adapted.hashtags,
        cta: adapted.cta,
        destinationUrl,
        utmCampaign,
        utmContent,
        status: qa.passed ? 'SCHEDULED' : qa.recommendedStatus,
        qaScore: qa.score,
        qaReport: { passed: qa.passed, issues: qa.issues },
        scheduledFor: sched.toISOString(),
      });
    }
  }

  return items.sort(
    (a, b) => new Date(a.scheduledFor).getTime() - new Date(b.scheduledFor).getTime()
  );
}
