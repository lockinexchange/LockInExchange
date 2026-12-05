import { NextRequest, NextResponse } from 'next/server';
import { getServerAdminSession } from '@/lib/auth/admin-session';
import {
  BABBAL_BRAND_DESIGN_SYSTEM,
  INITIAL_SEO_AEO_GEO_TOPICS,
} from '@/lib/ame/brand-intelligence';
import { CREATIVE_TEMPLATES } from '@/lib/ame/creative-templates';
import {
  buildPublicWebsiteSnapshots,
  generateRolling30DayPlan,
} from '@/lib/ame/strategist';
import {
  getAmeDashboardState,
  logAmeAgent,
  updateAmeSettings,
  upsertCalendarPlan,
  upsertWebsiteKnowledge,
} from '@/lib/ame/store';
import { PostizProvider } from '@/lib/ame/provider';
import { SocialPlatform } from '@/lib/social/manager';

export async function GET() {
  const session = await getServerAdminSession();
  if (!session) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const state = await getAmeDashboardState();
  const postiz = new PostizProvider();

  return NextResponse.json({
    ...state,
    brandSystem: BABBAL_BRAND_DESIGN_SYSTEM,
    templates: CREATIVE_TEMPLATES,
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
  const session = await getServerAdminSession();
  if (!session) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const body = (await req.json()) as {
    action?:
      | 'complete_setup'
      | 'sync_website'
      | 'generate_30d_calendar'
      | 'toggle_emergency_pause'
      | 'toggle_autonomous';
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

    return NextResponse.json({ error: 'Unknown AME action.' }, { status: 400 });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'AME operation failed.' },
      { status: 500 }
    );
  }
}
