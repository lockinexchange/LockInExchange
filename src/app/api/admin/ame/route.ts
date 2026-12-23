import { NextRequest, NextResponse } from 'next/server';
import { getServerAdminSession, requireAdminPermission } from '@/lib/auth/admin-session';
import { hasPermission } from '@/lib/auth/rbac';
import {
  BABBAL_BRAND_DESIGN_SYSTEM,
  INITIAL_SEO_AEO_GEO_TOPICS,
} from '@/lib/ame/brand-intelligence';
import {
  CREATIVE_TEMPLATES,
  CreativeTemplateId,
  PLATFORM_FORMAT_REGISTRY,
  renderBrandedCreativeSvg,
} from '@/lib/ame/creative-templates';
import {
  buildPublicWebsiteSnapshots,
  generateRolling30DayPlan,
} from '@/lib/ame/strategist';
import {
  createAmeExperiment,
  getAmeDashboardState,
  logAmeAgent,
  recordDriveAsset,
  updateAmeCalendarItem,
  updateAmeSettings,
  upsertCalendarPlan,
  upsertWebsiteKnowledge,
} from '@/lib/ame/store';
import { getPublishingProvider, PostizProvider } from '@/lib/ame/provider';
import { ensureUniqueCreativeMediaForItem } from '@/lib/ame/creative-pipeline';
import {
  bootstrapAmeDriveLibrary,
  buildAssetFilename,
  ensureDriveFolder,
  getActiveGoogleDriveToken,
  getGoogleDriveOAuthConfig,
  uploadAssetToDrive,
} from '@/lib/ame/google-drive';
import {
  evaluateCreativeQuality7D,
  getMediaProvidersRegistry,
} from '@/lib/ame/media-providers';
import {
  generateCampaignCopyWithGemini,
  generateCampaignImageWithGemini,
} from '@/lib/ame/gemini';
import { runAutonomousQaChecks } from '@/lib/ame/quality-safety';
import { listStoredSocialConnections } from '@/lib/social/connections-store';
import { SocialPlatform, SocialPostItem } from '@/lib/social/manager';

export const maxDuration = 60;

export async function GET() {
  const session = await getServerAdminSession();
  if (!session) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }
  if (!hasPermission(session.roles, 'social:manage') && !hasPermission(session.roles, 'ai_agents:supervise')) {
    return NextResponse.json({ error: 'Forbidden: AME access requires social:manage or ai_agents:supervise.' }, { status: 403 });
  }

  const [state, connections] = await Promise.all([
    getAmeDashboardState(),
    listStoredSocialConnections(),
  ]);
  const postiz = new PostizProvider();
  const driveCfg = getGoogleDriveOAuthConfig();
  const driveConn = connections.find(
    (c) => c.platform === 'google_drive' && c.connection_status === 'connected'
  );

  return NextResponse.json({
    ...state,
    brandSystem: BABBAL_BRAND_DESIGN_SYSTEM,
    templates: CREATIVE_TEMPLATES,
    placements: PLATFORM_FORMAT_REGISTRY,
    mediaProviders: getMediaProvidersRegistry(),
    googleDrive: {
      isConfigured: driveCfg.isConfigured,
      isConnected: Boolean(driveConn),
      rootFolderId: driveCfg.rootFolderId,
      rootFolderUrl: driveCfg.rootFolderUrl,
      redirectUri: driveCfg.redirectUri,
    },
    providers: {
      directOfficial: { available: true, label: 'Direct Official APIs (Meta, LinkedIn, YouTube, TikTok)' },
      postiz: {
        available: postiz.isConfigured(),
        label: postiz.isConfigured()
          ? 'Self-Hosted Postiz Connected'
          : 'Self-Hosted Postiz (Deploy infra/ame-vps/docker-compose.yml to activate)',
      },
    },
  });
}

export async function POST(req: NextRequest) {
  const auth = await requireAdminPermission('social:manage');
  if (auth.errorResponse) return auth.errorResponse;
  const session = auth.session;

  const body = (await req.json()) as {
    action?:
      | 'complete_setup'
      | 'sync_website'
      | 'generate_30d_calendar'
      | 'toggle_emergency_pause'
      | 'toggle_autonomous'
      | 'publish_calendar_item'
      | 'cancel_calendar_item'
      | 'bootstrap_drive_folders'
      | 'save_creative_to_drive'
      | 'create_experiment'
      | 'gemini_generate_copy'
      | 'gemini_generate_image';
    itemId?: string;
    templateId?: CreativeTemplateId;
    placementId?: string;
    headline?: string;
    animated?: boolean;
    campaignSlug?: string;
    topic?: string;
    platform?: SocialPlatform;
    visualPrompt?: string;
    hypothesis?: string;
    variantA?: string;
    variantB?: string;
    primaryKpi?: string;
    weeklyFrequency?: Partial<Record<SocialPlatform, number>>;
    aiMode?: 'LOCAL_FIRST' | 'HYBRID' | 'EXTERNAL_FALLBACK';
    monthlyAiBudgetUsd?: number;
    targetRegions?: string[];
    platforms?: SocialPlatform[];
  };

  try {
    if (body.action === 'sync_website') {
      const snapshots = buildPublicWebsiteSnapshots();
      const res = await upsertWebsiteKnowledge(snapshots, INITIAL_SEO_AEO_GEO_TOPICS);
      return NextResponse.json({ ok: true, ...res });
    }

    if (body.action === 'generate_30d_calendar') {
      const state = await getAmeDashboardState();
      const platforms: SocialPlatform[] = body.platforms?.length
        ? body.platforms
        : ['instagram', 'facebook', 'linkedin', 'youtube', 'tiktok'];
      const plan = generateRolling30DayPlan({
        platforms,
        weeklyFrequency: body.weeklyFrequency || state.settings?.weekly_frequency,
      });
      const res = await upsertCalendarPlan(plan);
      return NextResponse.json({ ok: true, ...res });
    }

    if (body.action === 'complete_setup') {
      const weeklyFrequency = body.weeklyFrequency || {
        instagram: 3,
        facebook: 3,
        tiktok: 3,
        youtube: 3,
        linkedin: 3,
      };
      await updateAmeSettings({
        is_initialized: true,
        autonomous_enabled: true,
        emergency_paused: false,
        ai_mode: body.aiMode || 'LOCAL_FIRST',
        monthly_ai_budget_usd: Number(body.monthlyAiBudgetUsd ?? 0),
        target_regions: body.targetRegions?.length ? body.targetRegions : ['NP', 'GLOBAL'],
        weekly_frequency: weeklyFrequency,
      });

      const snapshots = buildPublicWebsiteSnapshots();
      const syncRes = await upsertWebsiteKnowledge(snapshots, INITIAL_SEO_AEO_GEO_TOPICS);
      const plan = generateRolling30DayPlan({
        platforms: ['instagram', 'facebook', 'linkedin', 'youtube', 'tiktok'],
        weeklyFrequency,
      });
      const calRes = await upsertCalendarPlan(plan);
      await logAmeAgent('SystemHealthAgent', 'initial_setup_completed', 'ok', {
        by: session.email,
        pagesSynced: syncRes.syncedCount,
        plannedItems: calRes.plannedItems,
      });

      return NextResponse.json({ ok: true, ...syncRes, ...calRes });
    }

    if (body.action === 'toggle_emergency_pause') {
      const state = await getAmeDashboardState();
      const nextPaused = !Boolean(state.settings?.emergency_paused);
      const updated = await updateAmeSettings({ emergency_paused: nextPaused });
      await logAmeAgent('SystemHealthAgent', nextPaused ? 'emergency_pause' : 'emergency_resume', nextPaused ? 'warning' : 'ok', {
        by: session.email,
      });
      return NextResponse.json({ ok: true, settings: updated });
    }

    if (body.action === 'toggle_autonomous') {
      const state = await getAmeDashboardState();
      const nextAuto = !Boolean(state.settings?.autonomous_enabled);
      const updated = await updateAmeSettings({ autonomous_enabled: nextAuto });
      return NextResponse.json({ ok: true, settings: updated });
    }

    if (body.action === 'cancel_calendar_item' && body.itemId) {
      const updated = await updateAmeCalendarItem(body.itemId, { status: 'CANCELLED' });
      await logAmeAgent('PublishingAgent', 'cancel_calendar_item', 'ok', {
        itemId: body.itemId,
        by: session.email,
      });
      return NextResponse.json({ ok: true, item: updated });
    }

    if (body.action === 'publish_calendar_item' && body.itemId) {
      const state = await getAmeDashboardState();
      if (state.settings?.emergency_paused) {
        return NextResponse.json(
          { error: 'AME is currently under Emergency Pause. Resume the engine first.' },
          { status: 409 }
        );
      }
      const row = (state.calendar || []).find((c: { id: string }) => c.id === body.itemId);
      if (!row) {
        return NextResponse.json({ error: 'Calendar item not found.' }, { status: 404 });
      }
      if (!['READY', 'SCHEDULED', 'RETRY_PENDING', 'FAILED'].includes(row.status)) {
        return NextResponse.json(
          { error: `Cannot publish item in status "${row.status}". Must pass QA first.` },
          { status: 409 }
        );
      }

      const preparedMedia = await ensureUniqueCreativeMediaForItem({
        id: row.id,
        platform: row.platform,
        pillar: row.pillar,
        format: row.format,
        aspect_ratio: row.aspect_ratio,
        template_id: row.template_id,
        title: row.title,
        caption: row.caption,
        media_url: row.media_url,
      });

      const provider = getPublishingProvider(state.settings?.preferred_provider || 'direct_official');
      const postPayload: SocialPostItem = {
        id: row.id,
        platforms: [row.platform as SocialPlatform],
        contentType: row.format as SocialPostItem['contentType'],
        caption: row.caption,
        hashtags: row.hashtags || [],
        mediaUrl: preparedMedia.mediaUrl,
        status: 'approved',
        ugcConsentVerified: true,
        createdBy: 'ame_autonomous',
        createdAt: row.created_at,
      };

      const pubRes = await provider.publishNow(postPayload);
      const nextStatus = pubRes.ok ? 'PUBLISHED' : 'FAILED';
      const updated = await updateAmeCalendarItem(row.id, {
        status: nextStatus,
        published_at: pubRes.ok ? new Date().toISOString() : null,
        external_post_id: pubRes.externalPostId || null,
        provider_used: pubRes.provider,
        media_url: preparedMedia.mediaUrl,
        qa_report: {
          ...(row.qa_report || {}),
          creativeSource: preparedMedia.source,
          lastPublishError: pubRes.error || null,
        },
      });
      await logAmeAgent('PublishingAgent', 'publish_calendar_item', pubRes.ok ? 'ok' : 'error', {
        itemId: row.id,
        platform: row.platform,
        externalPostId: pubRes.externalPostId,
        error: pubRes.error,
      });

      if (!pubRes.ok) {
        return NextResponse.json({ error: pubRes.error || 'Publish failed', item: updated }, { status: 409 });
      }
      return NextResponse.json({ ok: true, item: updated, externalPostId: pubRes.externalPostId });
    }

    if (body.action === 'bootstrap_drive_folders') {
      const token = await getActiveGoogleDriveToken();
      if (!token) {
        return NextResponse.json(
          { error: 'Google Drive is not connected yet. Click "Connect Google Drive" first.' },
          { status: 409 }
        );
      }
      const res = await bootstrapAmeDriveLibrary(token);
      await logAmeAgent('MarketingOperationsAgent', 'bootstrap_drive_folders', 'ok', {
        rootFolderId: res.rootFolderId,
        folderCount: res.folders.length,
      });
      return NextResponse.json({ ok: true, ...res });
    }

    if (body.action === 'save_creative_to_drive') {
      const token = await getActiveGoogleDriveToken();
      if (!token) {
        return NextResponse.json(
          { error: 'Google Drive is not connected yet. Click "Connect Google Drive" first.' },
          { status: 409 }
        );
      }
      const placement =
        PLATFORM_FORMAT_REGISTRY.find((p) => p.id === body.placementId) ||
        PLATFORM_FORMAT_REGISTRY[0];
      const templateId: CreativeTemplateId = body.templateId || 'editorial_card';
      const headline = (body.headline || 'Have This. Need That. EXCHANGE it.').trim();
      const animated = Boolean(body.animated);

      const svg = renderBrandedCreativeSvg({
        templateId,
        placementId: placement.id,
        pillarLabel: animated ? 'Motion Creative' : 'Brand Campaign',
        headline,
        subtext: '100% cashless community exchanges & Give Aways — zero asking prices.',
        cta: 'Explore Babbal Exchange',
        animated,
      });

      const qa7d = evaluateCreativeQuality7D({
        headline,
        placementWidth: placement.width,
        placementHeight: placement.height,
        hasLogo: true,
        isAnimated: animated,
        campaignMessage: headline,
      });

      const targetFolder = await ensureDriveFolder(
        token,
        getGoogleDriveOAuthConfig().rootFolderId,
        animated ? '04_VIDEO_LIBRARY' : '03_IMAGE_LIBRARY'
      );
      const filename = buildAssetFilename({
        campaign: body.campaignSlug || 'BABBAL',
        platform: placement.platform,
        format: animated ? 'MOTION' : placement.id.replace(`${placement.platform}_`, ''),
        version: 1,
        status: 'APPROVED',
        ext: 'svg',
      });

      const uploaded = await uploadAssetToDrive({
        accessToken: token,
        folderId: targetFolder.id,
        filename,
        mimeType: 'image/svg+xml',
        content: svg,
      });

      const record = await recordDriveAsset({
        driveFileId: uploaded.driveFileId,
        driveFolderId: uploaded.driveFolderId,
        webViewLink: uploaded.webViewLink,
        filename: uploaded.filename,
        mimeType: 'image/svg+xml',
        fileSizeBytes: uploaded.fileSizeBytes,
        width: placement.width,
        height: placement.height,
        aspectRatio: placement.aspectRatio,
        assetType: animated ? 'animated_motion' : 'static_image',
        platform: placement.platform,
        provider: 'babbal_svg_studio',
        model: animated ? 'kinetic-motion-svg-v1' : 'brand-layout-v2',
        qaDimensions: qa7d as unknown as Record<string, unknown>,
        checksumSha256: uploaded.checksumSha256,
        estimatedCostUsd: 0,
        createdBy: session.email,
      });

      await logAmeAgent('CreativeProductionAgent', 'save_creative_to_drive', 'ok', {
        driveFileId: uploaded.driveFileId,
        filename: uploaded.filename,
      });

      return NextResponse.json({ ok: true, asset: record, webViewLink: uploaded.webViewLink, qa7d });
    }

    if (body.action === 'create_experiment') {
      if (!body.hypothesis || !body.variantA || !body.variantB) {
        return NextResponse.json(
          { error: 'Hypothesis, Variant A, and Variant B are required.' },
          { status: 400 }
        );
      }
      const exp = await createAmeExperiment({
        hypothesis: body.hypothesis,
        variantA: body.variantA,
        variantB: body.variantB,
        primaryKpi: body.primaryKpi || 'website_sessions',
      });
      await logAmeAgent('ExperimentationAgent', 'create_experiment', 'ok', {
        experimentId: exp?.id,
      });
      return NextResponse.json({ ok: true, experiment: exp });
    }

    if (body.action === 'gemini_generate_copy') {
      const topic = (body.topic || 'Cashless community exchange & Give Away').trim();
      const platform: SocialPlatform = body.platform || 'instagram';
      const generated = await generateCampaignCopyWithGemini({ topic, platform });
      const qa = runAutonomousQaChecks({
        platform,
        format: platform === 'linkedin' ? 'text' : 'image',
        title: generated.headline,
        caption: generated.caption,
        hashtags: generated.hashtags,
        mediaUrl: 'https://www.babbalexchange.com/api/admin/ame/creative',
        ugcConsentVerified: true,
      });
      await logAmeAgent('CopywritingAgent', 'gemini_generate_copy', qa.passed ? 'ok' : 'warning', {
        model: generated.model,
        platform,
        qaScore: qa.score,
      });
      return NextResponse.json({ ok: true, generated, qa });
    }

    if (body.action === 'gemini_generate_image') {
      const prompt = (
        body.visualPrompt ||
        body.headline ||
        'Two community members happily exchanging a mirrorless camera and books in a bright modern space'
      ).trim();
      const img = await generateCampaignImageWithGemini({ prompt });
      const dataUrl = `data:${img.mimeType};base64,${img.buffer.toString('base64')}`;

      let driveAsset = null;
      const driveToken = await getActiveGoogleDriveToken();
      if (driveToken) {
        const folder = await ensureDriveFolder(
          driveToken,
          getGoogleDriveOAuthConfig().rootFolderId,
          '03_IMAGE_LIBRARY'
        );
        const filename = buildAssetFilename({
          campaign: body.campaignSlug || 'GEMINI',
          platform: body.platform || 'MULTI',
          format: 'AIVISUAL',
          version: 1,
          status: 'DRAFT',
          ext: img.mimeType.includes('jpeg') ? 'jpg' : 'png',
        });
        const uploaded = await uploadAssetToDrive({
          accessToken: driveToken,
          folderId: folder.id,
          filename,
          mimeType: img.mimeType,
          content: img.buffer,
        });
        driveAsset = await recordDriveAsset({
          driveFileId: uploaded.driveFileId,
          driveFolderId: uploaded.driveFolderId,
          webViewLink: uploaded.webViewLink,
          filename: uploaded.filename,
          mimeType: img.mimeType,
          fileSizeBytes: uploaded.fileSizeBytes,
          assetType: 'static_image',
          platform: body.platform || 'instagram',
          provider: 'gemini_imagen',
          model: img.model,
          checksumSha256: uploaded.checksumSha256,
          estimatedCostUsd: 0,
          createdBy: session.email,
        });
      }

      await logAmeAgent('ImageGenerationAgent', 'gemini_generate_image', 'ok', {
        model: img.model,
        bytes: img.buffer.byteLength,
        savedToDrive: Boolean(driveAsset),
      });

      return NextResponse.json({
        ok: true,
        model: img.model,
        previewDataUrl: dataUrl,
        driveAsset,
      });
    }

    return NextResponse.json({ error: 'Unknown AME action.' }, { status: 400 });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'AME operation failed.' },
      { status: 500 }
    );
  }
}
