/**
 * Adapter translating an AME `ame_content_calendar` row into a validated
 * video-studio brief JSON without modifying the Next.js / Vercel app.
 */

const PLATFORM_DEFAULT_ASPECT = {
  instagram: '9:16',
  tiktok: '9:16',
  youtube: '9:16',
  facebook: '1:1',
  linkedin: '16:9',
  gbp: '16:9',
};

const PILLAR_TAGS = {
  education_circular: 'How It Works',
  exchange_giveaway_stories: 'Community Story',
  product_feature_education: 'Feature Spotlight',
  business_csr_partnerships: 'Partner With Us',
  community_ex_changeable: 'Ex-Changeable',
  brand_awareness_campaigns: 'Cashless Exchange',
};

function sanitizeSlug(input) {
  return String(input || 'babbal-reel')
    .toLowerCase()
    .replace(/[^a-z0-9-_]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 64) || 'babbal-reel';
}

function stripUrlsAndHashtags(text) {
  return String(text || '')
    .replace(/https?:\/\/\S+/gi, '')
    .replace(/#[a-z0-9_]+/gi, '')
    .replace(/\s+/g, ' ')
    .trim();
}

export function resolveAspectRatioForItem(item = {}) {
  const raw = String(item.aspect_ratio || '').trim();
  if (raw === '9:16' || raw === '16:9' || raw === '1:1') return raw;
  if (raw === '1.91:1' || raw === '4:3') return '16:9';
  if (raw === '4:5') return '9:16';
  const format = String(item.format || '').toLowerCase();
  if (format === 'reel' || format === 'short' || format === 'story') return '9:16';
  return PLATFORM_DEFAULT_ASPECT[String(item.platform || '').toLowerCase()] || '9:16';
}

function buildBeatsFromItem(title, scriptText, pillarTag) {
  const cleanTitle = stripUrlsAndHashtags(title) || 'Have this. Need that. Exchange it.';
  const sentences = scriptText
    .split(/(?<=[.!?])\s+/)
    .map((s) => s.trim())
    .filter(Boolean);

  const beats = [
    {
      eyebrow: pillarTag,
      headlineHtml: cleanTitle,
      subcopy: sentences[0] || 'Cashless community exchange built on trust.',
    },
  ];

  if (sentences.length >= 2) {
    beats.push({
      eyebrow: 'HOW IT WORKS',
      headlineHtml: 'Zero cash. <span class="accent">100% trust.</span>',
      subcopy: sentences[1],
    });
  }

  beats.push({
    badge: 'Start Today',
    headlineHtml: 'Exchange it on <span class="accent">Babbal</span>.',
    subcopy: 'Earn non-monetary ExP after dual confirmation.',
    ctaDomain: 'www.babbalexchange.com',
    holdEnd: true,
  });

  return beats;
}

/**
 * Converts a row from Supabase `ame_content_calendar` into a `video-studio` brief.
 */
export function ameItemToVideoBrief(item, overrides = {}) {
  if (!item || typeof item !== 'object') {
    throw new Error('ameItemToVideoBrief requires a calendar item object.');
  }

  const idPart = item.id ? String(item.id).slice(0, 8) : 'draft';
  const slug = sanitizeSlug(overrides.slug || `ame-${item.platform || 'social'}-${idPart}`);
  const aspectRatio = overrides.aspectRatio || resolveAspectRatioForItem(item);
  const tag = overrides.tag || PILLAR_TAGS[item.pillar] || 'Cashless Exchange';

  const cleanCaption = stripUrlsAndHashtags(item.caption);
  const cleanTitle = stripUrlsAndHashtags(item.title);
  const script = overrides.script || (
    cleanCaption
      ? `${cleanCaption} Visit babbalexchange.com to start your next cashless exchange.`
      : `${cleanTitle}. Trade what you have for what you need on Babbal Exchange and earn non-monetary ExP after dual confirmation. Visit babbalexchange.com.`
  );

  return {
    slug,
    aspectRatio,
    tag,
    domain: 'www.babbalexchange.com',
    sourceAmeId: item.id || null,
    platform: item.platform || null,
    pillar: item.pillar || null,
    script,
    beats: overrides.beats || buildBeatsFromItem(cleanTitle, script, tag),
  };
}
