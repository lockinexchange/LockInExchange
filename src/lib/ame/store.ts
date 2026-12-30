import { BRAND } from '@/lib/brand/config';
import { PlannedCalendarItem, PublicPageSnapshot } from '@/lib/ame/strategist';
import { SeedTopicOpportunity } from '@/lib/ame/brand-intelligence';

function getSupabaseServerConfig() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !serviceKey) return null;
  return { url, serviceKey };
}

async function sbFetch(path: string, init?: RequestInit) {
  const cfg = getSupabaseServerConfig();
  if (!cfg) return null;
  const res = await fetch(`${cfg.url}/rest/v1/${path}`, {
    ...init,
    headers: {
      apikey: cfg.serviceKey,
      Authorization: `Bearer ${cfg.serviceKey}`,
      'Content-Type': 'application/json',
      ...(init?.headers || {}),
    },
    cache: 'no-store',
  });
  return res;
}

export async function getAmeDashboardState() {
  const [
    settingsRes,
    capRes,
    knowRes,
    topicsRes,
    calRes,
    logsRes,
    alertsRes,
    campRes,
    driveRes,
    perfRes,
    expRes,
    insRes,
  ] = await Promise.all([
    sbFetch('ame_settings?id=eq.default&select=*'),
    sbFetch('ame_platform_capabilities?select=*&order=platform.asc'),
    sbFetch('ame_brand_knowledge?select=*&order=last_synced_at.desc&limit=25'),
    sbFetch('ame_topics?select=*&order=priority_score.desc&limit=25'),
    sbFetch('ame_content_calendar?select=*&order=scheduled_for.asc&limit=80'),
    sbFetch('ame_agent_logs?select=*&order=created_at.desc&limit=20'),
    sbFetch('ame_alerts?resolved=eq.false&select=*&order=created_at.desc&limit=15'),
    sbFetch('ame_campaigns?select=*&order=created_at.desc&limit=20'),
    sbFetch('ame_drive_assets?select=*&order=created_at.desc&limit=40'),
    sbFetch('ame_post_performance?select=*&order=captured_at.desc&limit=30'),
    sbFetch('ame_experiments?select=*&order=created_at.desc&limit=20'),
    sbFetch('ame_learning_insights?select=*&order=created_at.desc&limit=20'),
  ]);

  const settingsRows = settingsRes?.ok ? await settingsRes.json() : [];
  const capabilities = capRes?.ok ? await capRes.json() : [];
  const knowledge = knowRes?.ok ? await knowRes.json() : [];
  const topics = topicsRes?.ok ? await topicsRes.json() : [];
  const calendar = calRes?.ok ? await calRes.json() : [];
  const logs = logsRes?.ok ? await logsRes.json() : [];
  const alerts = alertsRes?.ok ? await alertsRes.json() : [];
  const campaigns = campRes?.ok ? await campRes.json() : [];
  const driveAssets = driveRes?.ok ? await driveRes.json() : [];
  const performance = perfRes?.ok ? await perfRes.json() : [];
  const experiments = expRes?.ok ? await expRes.json() : [];
  const insights = insRes?.ok ? await insRes.json() : [];

  return {
    settings: settingsRows[0] || null,
    capabilities,
    knowledge,
    topics,
    calendar,
    logs,
    alerts,
    campaigns,
    driveAssets,
    performance,
    experiments,
    insights,
  };
}

export async function recordDriveAsset(asset: {
  driveFileId: string;
  driveFolderId: string;
  webViewLink: string;
  filename: string;
  mimeType: string;
  fileSizeBytes: number;
  width?: number;
  height?: number;
  aspectRatio?: string;
  assetType: 'static_image' | 'animated_motion' | 'video' | 'audio' | 'brief_doc' | 'report';
  platform?: string;
  provider?: string;
  model?: string;
  qaDimensions?: Record<string, unknown>;
  checksumSha256?: string;
  estimatedCostUsd?: number;
  createdBy?: string;
  calendarItemId?: string | null;
}) {
  const res = await sbFetch('ame_drive_assets?on_conflict=drive_file_id', {
    method: 'POST',
    headers: { Prefer: 'resolution=merge-duplicates,return=representation' },
    body: JSON.stringify({
      drive_file_id: asset.driveFileId,
      drive_folder_id: asset.driveFolderId,
      web_view_link: asset.webViewLink,
      filename: asset.filename,
      mime_type: asset.mimeType,
      file_size_bytes: asset.fileSizeBytes,
      width: asset.width ?? null,
      height: asset.height ?? null,
      aspect_ratio: asset.aspectRatio ?? null,
      asset_type: asset.assetType,
      platform: asset.platform ?? null,
      provider: asset.provider || 'babbal_svg_studio',
      model: asset.model || 'brand-layout-v2',
      approval_status: 'approved',
      qa_dimensions: asset.qaDimensions || {},
      checksum_sha256: asset.checksumSha256 ?? null,
      estimated_cost_usd: asset.estimatedCostUsd ?? 0,
      created_by: asset.createdBy ?? 'super_admin',
      calendar_item_id: asset.calendarItemId ?? null,
    }),
  });
  if (!res?.ok) throw new Error('Failed to record Drive asset metadata in Supabase.');
  const rows = await res.json();
  return rows[0] || null;
}

export async function createAmeExperiment(input: {
  hypothesis: string;
  variantA: string;
  variantB: string;
  primaryKpi: string;
}) {
  const res = await sbFetch('ame_experiments', {
    method: 'POST',
    headers: { Prefer: 'return=representation' },
    body: JSON.stringify({
      hypothesis: input.hypothesis,
      variant_a: input.variantA,
      variant_b: input.variantB,
      primary_kpi: input.primaryKpi,
      status: 'running',
    }),
  });
  if (!res?.ok) throw new Error('Failed to create experiment.');
  const rows = await res.json();
  return rows[0] || null;
}

export async function updateAmeSettings(patch: Record<string, unknown>) {
  const res = await sbFetch('ame_settings?id=eq.default', {
    method: 'PATCH',
    headers: { Prefer: 'return=representation' },
    body: JSON.stringify({ ...patch, updated_at: new Date().toISOString() }),
  });
  if (!res?.ok) throw new Error('Failed to update AME settings.');
  const rows = await res.json();
  return rows[0] || null;
}

export async function upsertWebsiteKnowledge(
  snapshots: PublicPageSnapshot[],
  topics: SeedTopicOpportunity[]
) {
  let syncedCount = 0;
  for (const snap of snapshots) {
    const r = await sbFetch('ame_brand_knowledge?on_conflict=source_key', {
      method: 'POST',
      headers: { Prefer: 'resolution=merge-duplicates' },
      body: JSON.stringify({
        source_type: 'website_page',
        source_key: snap.sourceKey,
        source_url: snap.sourceUrl,
        title: snap.title,
        summary: snap.summary,
        content_hash: snap.contentHash,
        last_synced_at: new Date().toISOString(),
      }),
    });
    if (r?.ok) syncedCount++;
  }

  for (const t of topics) {
    await sbFetch('ame_topics?on_conflict=topic_key', {
      method: 'POST',
      headers: { Prefer: 'resolution=merge-duplicates' },
      body: JSON.stringify({
        topic_key: t.topicKey,
        topic_type: t.topicType,
        pillar: t.pillar,
        primary_keyword: t.primaryKeyword,
        question: t.question || null,
        destination_path: t.destinationPath,
        target_region: t.targetRegion,
        priority_score: t.priorityScore,
        status: 'active',
      }),
    });
  }

  await updateAmeSettings({ last_website_sync_at: new Date().toISOString() });
  await logAmeAgent('WebsiteIntelligenceAgent', 'sync_public_website', 'ok', {
    pagesSynced: syncedCount,
    topicsSeeded: topics.length,
  });

  return { syncedCount, topicsSeeded: topics.length };
}

export async function upsertCalendarPlan(items: PlannedCalendarItem[]) {
  let inserted = 0;
  for (const item of items) {
    const r = await sbFetch('ame_content_calendar?on_conflict=idempotency_key', {
      method: 'POST',
      headers: { Prefer: 'resolution=merge-duplicates,return=representation' },
      body: JSON.stringify({
        idempotency_key: item.idempotencyKey,
        platform: item.platform,
        pillar: item.pillar,
        format: item.format,
        aspect_ratio: item.aspectRatio,
        template_id: item.templateId,
        title: item.title,
        caption: item.caption,
        hashtags: item.hashtags,
        cta: item.cta,
        destination_url: item.destinationUrl,
        utm_campaign: item.utmCampaign,
        utm_content: item.utmContent,
        status: item.status,
        qa_score: item.qaScore,
        qa_report: item.qaReport,
        scheduled_for: item.scheduledFor,
      }),
    });
    if (r?.ok) {
      inserted++;
      const rows = (await r.json().catch(() => [])) as Array<{ id: string; media_url?: string | null }>;
      const saved = rows[0];
      if (saved && (!saved.media_url || saved.media_url.includes('social-card-square.jpg'))) {
        await sbFetch(`ame_content_calendar?id=eq.${encodeURIComponent(saved.id)}`, {
          method: 'PATCH',
          body: JSON.stringify({
            media_url: `${BRAND.url}/api/ame/render/${encodeURIComponent(saved.id)}.png`,
          }),
        }).catch(() => {});
      }
    }
  }

  await updateAmeSettings({ last_strategy_run_at: new Date().toISOString() });
  await logAmeAgent('MarketingStrategistAgent', 'generate_30d_calendar', 'ok', {
    plannedItems: inserted,
  });
  return { plannedItems: inserted };
}

export async function updateAmeCalendarItem(id: string, patch: Record<string, unknown>) {
  const res = await sbFetch(`ame_content_calendar?id=eq.${encodeURIComponent(id)}`, {
    method: 'PATCH',
    headers: { Prefer: 'return=representation' },
    body: JSON.stringify({ ...patch, updated_at: new Date().toISOString() }),
  });
  if (!res?.ok) throw new Error('Failed to update AME calendar item.');
  const rows = await res.json();
  return rows[0] || null;
}

export async function logAmeAgent(
  agentName: string,
  action: string,
  status: 'ok' | 'warning' | 'error',
  details: Record<string, unknown>
) {
  await sbFetch('ame_agent_logs', {
    method: 'POST',
    body: JSON.stringify({ agent_name: agentName, action, status, details }),
  }).catch(() => {});
}
