import { BRAND } from '@/lib/brand/config';
import { generateCampaignImageWithGemini, getGeminiApiKey } from '@/lib/ame/gemini';
import { logAmeAgent, updateAmeCalendarItem } from '@/lib/ame/store';
import { sbRest } from '@/lib/supabase/server-rest';

const AME_CREATIVE_BUCKET = 'ame-creatives';
const STATIC_FALLBACK_FILENAME = 'social-card-square.jpg';

export interface CalendarCreativeCandidate {
  id: string;
  platform: string;
  pillar: string;
  format: string;
  aspect_ratio?: string | null;
  template_id?: string | null;
  title: string;
  caption?: string;
  media_url?: string | null;
}

const PILLAR_VISUAL_THEMES: Record<string, string> = {
  education_circular:
    'Two community members smiling across a bright minimalist table exchanging a DSLR camera for an acoustic guitar, modern warm lifestyle editorial photography',
  exchange_giveaway_stories:
    'Warm sunlit scene of neatly packed books, board games, and reusable household items handed warmly between neighbours in a sunlit courtyard',
  product_feature_education:
    'Vibrant flat-lay overhead studio photograph of everyday treasures ready for circular reuse: vintage vinyl, cycling helmet, ceramic mugs, design sketchbooks',
  business_csr_partnerships:
    'Contemporary startup and studio founders in a modern bright workspace collaborating beside design laptops, studio lighting gear, and clean wooden desks',
  community_ex_changeable:
    'Outdoor weekend community swap courtyard market in Nepal with vibrant colourful bunting, wooden tables displaying books, crafts, and sports gear under warm sunlight',
  brand_awareness_campaigns:
    'Friendly community courtyard gathering with students and families sharing textbooks, bicycles, and sports equipment under warm natural sunlight',
};

export function buildTier1CreativeUrl(itemId: string): string {
  return `${BRAND.url}/api/ame/render/${encodeURIComponent(itemId)}.png`;
}

export function isStaticFallbackUrl(url?: string | null): boolean {
  if (!url || !url.trim()) return true;
  return url.trim().toLowerCase().includes(STATIC_FALLBACK_FILENAME);
}

export function isDuplicateMediaUrl(
  candidateUrl: string | null | undefined,
  recentPublishedUrls: string[]
): boolean {
  if (!candidateUrl || !candidateUrl.trim()) return true;
  const normalized = candidateUrl.trim().toLowerCase();
  if (isStaticFallbackUrl(normalized)) return true;
  return recentPublishedUrls.some((u) => u.trim().toLowerCase() === normalized);
}

export function buildUniqueVisualPrompt(item: CalendarCreativeCandidate): string {
  const baseScene =
    PILLAR_VISUAL_THEMES[item.pillar] ||
    'Warm modern editorial lifestyle photography of useful everyday items and creative skills shared in a welcoming community hub';
  const focusTopic = (item.title || 'cashless community exchange').replace(/\s+/g, ' ').trim();
  const ratioNote =
    item.aspect_ratio === '9:16'
      ? 'vertical 9:16 portrait composition with clean breathing room at top and bottom'
      : item.aspect_ratio === '1.91:1' || item.aspect_ratio === '16:9'
        ? 'wide horizontal 16:9 editorial framing'
        : 'balanced square/portrait editorial framing';

  return `${baseScene}. Subject inspired by: "${focusTopic}". Composition: ${ratioNote}, authentic natural light, shallow depth of field.`;
}

export async function listRecentlyPublishedMediaUrls(limit = 15): Promise<string[]> {
  const res = await sbRest(
    `ame_content_calendar?status=eq.PUBLISHED&media_url=not.is.null&select=media_url&order=published_at.desc&limit=${limit}`
  );
  if (!res || !res.ok) return [];
  const rows = (await res.json()) as Array<{ media_url?: string | null }>;
  return rows.map((r) => r.media_url || '').filter(Boolean);
}

export async function uploadCreativePngToStorage(
  filename: string,
  buffer: Buffer,
  contentType = 'image/png'
): Promise<string> {
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL?.replace(/\/$/, '');
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY?.trim();
  if (!supabaseUrl || !serviceKey) {
    throw new Error('Supabase URL or service role key missing for Storage upload.');
  }

  const safeName = filename.replace(/[^a-zA-Z0-9._-]/g, '_');
  const uploadRes = await fetch(
    `${supabaseUrl}/storage/v1/object/${AME_CREATIVE_BUCKET}/${safeName}`,
    {
      method: 'POST',
      headers: {
        apikey: serviceKey,
        Authorization: `Bearer ${serviceKey}`,
        'Content-Type': contentType,
        'x-upsert': 'true',
      },
      body: new Uint8Array(buffer),
    }
  );

  if (!uploadRes.ok) {
    const errText = await uploadRes.text().catch(() => '');
    throw new Error(`Supabase Storage upload failed (${uploadRes.status}): ${errText.slice(0, 180)}`);
  }

  return `${supabaseUrl}/storage/v1/object/public/${AME_CREATIVE_BUCKET}/${safeName}`;
}

/**
 * Guarantees every scheduled AME post gets its own unique, designed creative asset
 * (Tier 2 Gemini Image -> Supabase Storage when configured, or Tier 1 per-post PNG renderer).
 * Blocks silent fallback to static social-card-square.jpg or duplicate recent URLs.
 */
export async function ensureUniqueCreativeMediaForItem(
  item: CalendarCreativeCandidate,
  options?: { forceRegenerate?: boolean; skipAi?: boolean }
): Promise<{
  mediaUrl: string;
  source: 'existing' | 'gemini_storage' | 'tier1_dynamic_png';
  model?: string;
}> {
  const recentUrls = await listRecentlyPublishedMediaUrls(15);

  if (
    !options?.forceRegenerate &&
    item.media_url &&
    /^https:\/\//i.test(item.media_url) &&
    !isDuplicateMediaUrl(item.media_url, recentUrls)
  ) {
    return { mediaUrl: item.media_url, source: 'existing' };
  }

  const tier1Url = buildTier1CreativeUrl(item.id);
  const canUseAi = Boolean(getGeminiApiKey()) && !options?.skipAi;

  if (canUseAi) {
    try {
      const prompt = buildUniqueVisualPrompt(item);
      const generated = await generateCampaignImageWithGemini({ prompt });
      const ext = generated.mimeType.includes('jpeg') ? 'jpg' : 'png';
      const storageUrl = await uploadCreativePngToStorage(
        `ame-${item.id}.${ext}`,
        generated.buffer,
        generated.mimeType
      );
      await updateAmeCalendarItem(item.id, { media_url: storageUrl }).catch(() => {});
      await logAmeAgent('CreativeStudioAgent', 'auto_generate_gemini_creative', 'ok', {
        itemId: item.id,
        platform: item.platform,
        model: generated.model,
        mediaUrl: storageUrl,
      });
      return { mediaUrl: storageUrl, source: 'gemini_storage', model: generated.model };
    } catch (err) {
      await logAmeAgent('CreativeStudioAgent', 'gemini_creative_fallback_to_tier1', 'warning', {
        itemId: item.id,
        platform: item.platform,
        reason: err instanceof Error ? err.message : 'Gemini unavailable',
        fallbackUrl: tier1Url,
      });
    }
  }

  // Tier 1 deterministic per-post PNG URL (never repeats static fallback image)
  if (!isDuplicateMediaUrl(tier1Url, recentUrls)) {
    await updateAmeCalendarItem(item.id, { media_url: tier1Url }).catch(() => {});
    return { mediaUrl: tier1Url, source: 'tier1_dynamic_png' };
  }

  // Cache-busted per-post PNG if this exact URL appeared previously
  const versionedTier1 = `${tier1Url}?v=${Date.now()}`;
  await updateAmeCalendarItem(item.id, { media_url: versionedTier1 }).catch(() => {});
  return { mediaUrl: versionedTier1, source: 'tier1_dynamic_png' };
}
