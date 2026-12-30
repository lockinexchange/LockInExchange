import { BRAND } from '@/lib/brand/config';
import { generateCampaignImageWithGemini, getGeminiApiKey } from '@/lib/ame/gemini';
import {
  buildAssetFilename,
  downloadFileFromDrive,
  ensureDriveFolder,
  extractGoogleDriveFileId,
  getActiveGoogleDriveToken,
  getGoogleDriveOAuthConfig,
  uploadAssetToDrive,
} from '@/lib/ame/google-drive';
import { generateReelMp4FromImageUrl } from '@/lib/ame/video-generator';
import { logAmeAgent, recordDriveAsset, updateAmeCalendarItem } from '@/lib/ame/store';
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

export function isVideoAssetUrl(url?: string | null): boolean {
  if (!url) return false;
  return /^https:\/\/.+\.(mp4|mov|m4v|webm)(\?.*)?$/i.test(url.trim());
}

export function needsVideoAsset(item: Pick<CalendarCreativeCandidate, 'platform' | 'format'>): boolean {
  return (
    item.format === 'reel' ||
    item.format === 'short' ||
    item.platform === 'youtube' ||
    item.platform === 'tiktok'
  );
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

async function tryArchiveAssetToDrive(params: {
  item: CalendarCreativeCandidate;
  buffer: Buffer;
  mimeType: string;
  ext: string;
  folderName: '03_IMAGE_LIBRARY' | '04_VIDEO_LIBRARY';
  assetType: 'static_image' | 'video';
  provider: string;
  model: string;
}): Promise<void> {
  try {
    const token = await getActiveGoogleDriveToken();
    if (!token) return;

    const folder = await ensureDriveFolder(
      token,
      getGoogleDriveOAuthConfig().rootFolderId,
      params.folderName
    );
    const filename = buildAssetFilename({
      campaign: params.item.pillar || 'AME',
      platform: params.item.platform,
      format: params.item.format || params.assetType,
      version: 1,
      status: 'READY',
      ext: params.ext,
    });
    const uploaded = await uploadAssetToDrive({
      accessToken: token,
      folderId: folder.id,
      filename,
      mimeType: params.mimeType,
      content: params.buffer,
    });
    await recordDriveAsset({
      driveFileId: uploaded.driveFileId,
      driveFolderId: uploaded.driveFolderId,
      webViewLink: uploaded.webViewLink,
      filename: uploaded.filename,
      mimeType: params.mimeType,
      fileSizeBytes: uploaded.fileSizeBytes,
      aspectRatio: params.item.aspect_ratio || undefined,
      assetType: params.assetType,
      platform: params.item.platform,
      provider: params.provider,
      model: params.model,
      checksumSha256: uploaded.checksumSha256,
      estimatedCostUsd: 0,
      createdBy: 'ame_autonomous',
      calendarItemId: params.item.id,
    });
    await logAmeAgent('CreativeStudioAgent', 'auto_archive_to_drive', 'ok', {
      itemId: params.item.id,
      folder: params.folderName,
      driveFileId: uploaded.driveFileId,
      filename: uploaded.filename,
    });
  } catch (err) {
    await logAmeAgent('CreativeStudioAgent', 'auto_archive_to_drive_failed', 'warning', {
      itemId: params.item.id,
      folder: params.folderName,
      reason: err instanceof Error ? err.message : 'Google Drive archive failed',
    });
  }
}

/**
 * Pulls a linked asset from the connected Google Drive (via `media_url` Drive link
 * or `ame_drive_assets.calendar_item_id`) and mirrors it to public Supabase Storage
 * so Meta, TikTok, and YouTube can publish it autonomously.
 */
async function resolveMediaFromDriveAsset(
  item: CalendarCreativeCandidate
): Promise<{ mediaUrl: string; isVideo: boolean } | null> {
  try {
    let driveFileId = extractGoogleDriveFileId(item.media_url);
    let filename: string | null = null;
    let mimeType: string | null = null;

    if (!driveFileId) {
      const res = await sbRest(
        `ame_drive_assets?calendar_item_id=eq.${encodeURIComponent(item.id)}&select=drive_file_id,filename,mime_type&order=created_at.desc&limit=1`
      );
      if (res?.ok) {
        const rows = (await res.json()) as Array<{
          drive_file_id?: string | null;
          filename?: string | null;
          mime_type?: string | null;
        }>;
        if (rows[0]?.drive_file_id) {
          driveFileId = rows[0].drive_file_id;
          filename = rows[0].filename || null;
          mimeType = rows[0].mime_type || null;
        }
      }
    }

    if (!driveFileId) return null;

    const token = await getActiveGoogleDriveToken();
    if (!token) return null;

    const downloaded = await downloadFileFromDrive(token, driveFileId);
    const resolvedMime =
      downloaded.mimeType && downloaded.mimeType !== 'application/octet-stream'
        ? downloaded.mimeType
        : mimeType || 'application/octet-stream';
    const isVideo = resolvedMime.startsWith('video/');
    const ext = isVideo
      ? resolvedMime.includes('webm')
        ? 'webm'
        : resolvedMime.includes('quicktime')
          ? 'mov'
          : 'mp4'
      : resolvedMime.includes('jpeg')
        ? 'jpg'
        : resolvedMime.includes('webp')
          ? 'webp'
          : 'png';
    const targetName = filename || `drive-${item.id}.${ext}`;
    const publicUrl = await uploadCreativePngToStorage(targetName, downloaded.buffer, resolvedMime);

    await updateAmeCalendarItem(item.id, { media_url: publicUrl }).catch(() => {});
    await logAmeAgent('CreativeStudioAgent', 'auto_mirror_from_drive', 'ok', {
      itemId: item.id,
      driveFileId,
      filename: targetName,
      bytes: downloaded.buffer.length,
      mediaUrl: publicUrl,
    });
    return { mediaUrl: publicUrl, isVideo };
  } catch (err) {
    await logAmeAgent('CreativeStudioAgent', 'auto_mirror_from_drive_failed', 'warning', {
      itemId: item.id,
      reason: err instanceof Error ? err.message : 'Google Drive mirror failed',
    });
    return null;
  }
}

/**
 * Guarantees every scheduled AME post gets its own unique, designed creative asset
 * (Google Drive linked asset -> public Storage mirror, Tier 2 Gemini Image -> Storage,
 * Tier 1 per-post PNG renderer, and automatic 9:16 MP4 encoding for Reels / Shorts / TikTok).
 * Blocks silent fallback to static social-card-square.jpg or duplicate recent URLs.
 */
export async function ensureUniqueCreativeMediaForItem(
  item: CalendarCreativeCandidate,
  options?: { forceRegenerate?: boolean; skipAi?: boolean; skipVideo?: boolean }
): Promise<{
  mediaUrl: string;
  source:
    | 'existing'
    | 'google_drive_mirror'
    | 'gemini_storage'
    | 'tier1_dynamic_png'
    | 'mp4_reel_encoder';
  model?: string;
}> {
  const recentUrls = await listRecentlyPublishedMediaUrls(15);
  const requiresVideo = needsVideoAsset(item) && !options?.skipVideo;
  const isDriveViewUrl = Boolean(extractGoogleDriveFileId(item.media_url));

  // If the slot already has a unique direct HTTPS URL (not a Drive viewer link), reuse it directly
  if (
    !options?.forceRegenerate &&
    !isDriveViewUrl &&
    item.media_url &&
    /^https:\/\//i.test(item.media_url) &&
    !isDuplicateMediaUrl(item.media_url, recentUrls) &&
    (!requiresVideo || isVideoAssetUrl(item.media_url))
  ) {
    return { mediaUrl: item.media_url, source: 'existing' };
  }

  // Pull linked media directly from the connected Google Drive if present
  let driveImageFallback: string | null = null;
  if (!options?.forceRegenerate) {
    const driveMedia = await resolveMediaFromDriveAsset(item);
    if (driveMedia) {
      if (!requiresVideo || driveMedia.isVideo) {
        return { mediaUrl: driveMedia.mediaUrl, source: 'google_drive_mirror' };
      }
      driveImageFallback = driveMedia.mediaUrl;
    }
  }

  // Resolve or generate a unique base PNG image first (skip duplicate video re-download if PNG already exists)
  const tier1Url = buildTier1CreativeUrl(item.id);
  let baseImageUrl: string | null =
    driveImageFallback ||
    (!options?.forceRegenerate &&
    !isDriveViewUrl &&
    item.media_url &&
    /^https:\/\//i.test(item.media_url) &&
    !isStaticFallbackUrl(item.media_url) &&
    !isVideoAssetUrl(item.media_url)
      ? item.media_url
      : null);
  let imageSource: 'existing' | 'gemini_storage' | 'tier1_dynamic_png' = baseImageUrl
    ? 'existing'
    : 'tier1_dynamic_png';
  let imageModel: string | undefined;

  if (!baseImageUrl) {
    const canUseAi = Boolean(getGeminiApiKey()) && !options?.skipAi;
    if (canUseAi) {
      try {
        const prompt = buildUniqueVisualPrompt(item);
        const generated = await generateCampaignImageWithGemini({ prompt });
        const ext = generated.mimeType.includes('jpeg') ? 'jpg' : 'png';
        baseImageUrl = await uploadCreativePngToStorage(
          `ame-${item.id}.${ext}`,
          generated.buffer,
          generated.mimeType
        );
        imageSource = 'gemini_storage';
        imageModel = generated.model;
        await tryArchiveAssetToDrive({
          item,
          buffer: generated.buffer,
          mimeType: generated.mimeType,
          ext,
          folderName: '03_IMAGE_LIBRARY',
          assetType: 'static_image',
          provider: 'gemini_imagen',
          model: generated.model,
        });
        await logAmeAgent('CreativeStudioAgent', 'auto_generate_gemini_creative', 'ok', {
          itemId: item.id,
          platform: item.platform,
          model: generated.model,
          mediaUrl: baseImageUrl,
        });
      } catch (err) {
        await logAmeAgent('CreativeStudioAgent', 'gemini_creative_fallback_to_tier1', 'warning', {
          itemId: item.id,
          platform: item.platform,
          reason: err instanceof Error ? err.message : 'Gemini unavailable',
          fallbackUrl: tier1Url,
        });
      }
    }
  }

  if (!baseImageUrl) {
    baseImageUrl = !isDuplicateMediaUrl(tier1Url, recentUrls)
      ? tier1Url
      : `${tier1Url}?v=${Date.now()}`;
    imageSource = 'tier1_dynamic_png';
  }

  // Convert the unique branded PNG into a 1080x1920 H.264 + AAC MP4 for Reels / Shorts / TikTok
  if (requiresVideo) {
    try {
      const mp4Buffer = await generateReelMp4FromImageUrl({
        itemId: item.id,
        imageUrl: baseImageUrl,
        durationSeconds: 5,
      });
      const mp4Url = await uploadCreativePngToStorage(
        `ame-reel-${item.id}.mp4`,
        mp4Buffer,
        'video/mp4'
      );
      await tryArchiveAssetToDrive({
        item,
        buffer: mp4Buffer,
        mimeType: 'video/mp4',
        ext: 'mp4',
        folderName: '04_VIDEO_LIBRARY',
        assetType: 'video',
        provider: 'ame_ffmpeg_reel',
        model: 'h264-9x16-v1',
      });
      await updateAmeCalendarItem(item.id, { media_url: mp4Url }).catch(() => {});
      await logAmeAgent('CreativeStudioAgent', 'auto_encode_reel_mp4', 'ok', {
        itemId: item.id,
        platform: item.platform,
        format: item.format,
        bytes: mp4Buffer.length,
        mediaUrl: mp4Url,
      });
      return { mediaUrl: mp4Url, source: 'mp4_reel_encoder', model: imageModel };
    } catch (videoErr) {
      await logAmeAgent('CreativeStudioAgent', 'reel_mp4_encoding_failed', 'warning', {
        itemId: item.id,
        platform: item.platform,
        reason: videoErr instanceof Error ? videoErr.message : 'Video encoding failed',
        fallbackImageUrl: baseImageUrl,
      });
    }
  }

  await updateAmeCalendarItem(item.id, { media_url: baseImageUrl }).catch(() => {});
  return { mediaUrl: baseImageUrl, source: imageSource, model: imageModel };
}
