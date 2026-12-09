import { ImageResponse } from 'next/og';
import { NextRequest, NextResponse } from 'next/server';
import { BRAND } from '@/lib/brand/config';
import { sbRest } from '@/lib/supabase/server-rest';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

type TemplateKey =
  | 'editorial_card'
  | 'aeo_qa_card'
  | 'giveaway_spotlight'
  | 'infographic_steps'
  | 'event_announcement';

interface CalendarRenderRow {
  id: string;
  platform: string;
  pillar: string;
  format: string;
  aspect_ratio: string | null;
  template_id: string | null;
  title: string;
  caption: string;
  cta: string | null;
}

const DIMENSIONS: Record<string, { width: number; height: number }> = {
  '1:1': { width: 1080, height: 1080 },
  '4:5': { width: 1080, height: 1350 },
  '9:16': { width: 1080, height: 1920 },
  '16:9': { width: 1280, height: 720 },
  '1.91:1': { width: 1200, height: 630 },
};

const PILLAR_LABELS: Record<string, string> = {
  exchange_education: 'HOW EXCHANGE WORKS',
  giveaway_generosity: 'FREE GIVE AWAY',
  exchange_giveaway_stories: 'COMMUNITY SPOTLIGHT',
  business_exchange: 'BUSINESS EXCHANGE',
  community_ex_changeable: 'EX CHANGEABLE',
  school_campaign: 'EX CHANGEABLE SCHOOL',
  vault_showcase: 'THE EXCHANGE VAULT',
};

function sanitizeSnippet(input: string, maxLen: number): string {
  const cleaned = input.replace(/https?:\/\/\S+/gi, '').replace(/\s+/g, ' ').trim();
  if (cleaned.length <= maxLen) return cleaned;
  return `${cleaned.slice(0, maxLen - 1).trim()}…`;
}

function getThemePalette(template: TemplateKey) {
  switch (template) {
    case 'aeo_qa_card':
      return {
        bg: '#F8F7F4',
        cardBg: '#FFFFFF',
        fg: '#0B1120',
        muted: '#475569',
        accent: '#0D9488',
        secondary: '#FF5733',
        border: '#E2E8F0',
        footerBg: '#0B1120',
        footerFg: '#FFFFFF',
      };
    case 'giveaway_spotlight':
      return {
        bg: '#063B37',
        cardBg: 'rgba(255,255,255,0.08)',
        fg: '#FFFFFF',
        muted: '#CCFBF1',
        accent: '#14B8A6',
        secondary: '#F59E0B',
        border: 'rgba(20,184,166,0.35)',
        footerBg: 'rgba(11,17,32,0.55)',
        footerFg: '#FFFFFF',
      };
    case 'infographic_steps':
      return {
        bg: '#FFFBF5',
        cardBg: '#FFFFFF',
        fg: '#0B1120',
        muted: '#334155',
        accent: '#FF5733',
        secondary: '#0D9488',
        border: '#FED7AA',
        footerBg: '#0B1120',
        footerFg: '#FFFFFF',
      };
    case 'event_announcement':
      return {
        bg: '#1E1B4B',
        cardBg: 'rgba(255,255,255,0.08)',
        fg: '#FFFFFF',
        muted: '#E0E7FF',
        accent: '#FF5733',
        secondary: '#14B8A6',
        border: 'rgba(255,87,51,0.4)',
        footerBg: '#0B1120',
        footerFg: '#FFFFFF',
      };
    case 'editorial_card':
    default:
      return {
        bg: '#0B1120',
        cardBg: 'rgba(255,255,255,0.06)',
        fg: '#FFFFFF',
        muted: '#CBD5E1',
        accent: '#FF5733',
        secondary: '#14B8A6',
        border: 'rgba(255,255,255,0.14)',
        footerBg: 'rgba(255,255,255,0.1)',
        footerFg: '#FFFFFF',
      };
  }
}

export async function GET(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  const cleanId = id.replace(/\.png$/i, '');
  const sp = req.nextUrl.searchParams;

  let row: CalendarRenderRow | null = null;
  const uuidRe = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
  if (uuidRe.test(cleanId)) {
    const dbRes = await sbRest(
      `ame_content_calendar?id=eq.${encodeURIComponent(cleanId)}&select=id,platform,pillar,format,aspect_ratio,template_id,title,caption,cta&limit=1`
    );
    if (dbRes && dbRes.ok) {
      const rows = (await dbRes.json()) as CalendarRenderRow[];
      row = rows[0] || null;
    }
  }

  const template = (sp.get('template') ||
    row?.template_id ||
    'editorial_card') as TemplateKey;
  const ratio = sp.get('ratio') || row?.aspect_ratio || '4:5';
  const dim = DIMENSIONS[ratio] || DIMENSIONS['4:5'];

  const rawPillar = sp.get('pillar') || row?.pillar || 'exchange_education';
  const pillarLabel =
    PILLAR_LABELS[rawPillar] || rawPillar.replace(/_/g, ' ').toUpperCase();
  const headline = sanitizeSnippet(
    sp.get('headline') || row?.title || BRAND.tagline,
    110
  );
  const subtext = sanitizeSnippet(
    sp.get('subtext') ||
      row?.caption ||
      'List what you have, discover what you need, and connect cashlessly — zero asking prices, dual-confirmed ExP.',
    180
  );
  const cta = sanitizeSnippet(
    sp.get('cta') || row?.cta || 'Explore Babbal Exchange',
    38
  );
  const platformTag = (sp.get('platform') || row?.platform || 'social').toUpperCase();
  const formatTag = (sp.get('format') || row?.format || 'post').toUpperCase();

  const palette = getThemePalette(template);
  const isTall = dim.height > dim.width * 1.4;
  const isWide = dim.width > dim.height;
  const padX = isWide ? 68 : 76;
  const padTop = isTall ? 170 : isWide ? 48 : 76;
  const padBottom = isTall ? 220 : isWide ? 48 : 72;
  const headlineSize = isWide ? 46 : isTall ? 58 : 54;
  const subSize = isWide ? 24 : 28;

  const stepsForInfographic = [
    { num: '01', title: 'List in 60s', desc: 'Choose Exchange or Give Away — zero prices.' },
    { num: '02', title: 'Match & Chat', desc: 'Private messaging with SHARE MY INFO control.' },
    { num: '03', title: 'Earn ExP', desc: 'Both parties confirm completion to earn ExP.' },
  ];

  try {
    return new ImageResponse(
      (
        <div
          style={{
            width: `${dim.width}px`,
            height: `${dim.height}px`,
            backgroundColor: palette.bg,
            color: palette.fg,
            display: 'flex',
            flexDirection: 'column',
            justifyContent: 'space-between',
            paddingTop: `${padTop}px`,
            paddingBottom: `${padBottom}px`,
            paddingLeft: `${padX}px`,
            paddingRight: `${padX}px`,
            fontFamily: 'sans-serif',
            position: 'relative',
          }}
        >
          {/* Top Brand Row */}
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              width: '100%',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: '18px' }}>
              <div
                style={{
                  width: '62px',
                  height: '62px',
                  borderRadius: '16px',
                  backgroundColor: template === 'aeo_qa_card' || template === 'infographic_steps' ? '#0B1120' : '#162033',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  fontSize: '30px',
                  fontWeight: 900,
                  color: '#14B8A6',
                  border: `2px solid ${palette.accent}`,
                }}
              >
                B
              </div>
              <div style={{ display: 'flex', flexDirection: 'column' }}>
                <span
                  style={{
                    fontSize: '26px',
                    fontWeight: 900,
                    letterSpacing: '2px',
                    color: palette.fg,
                  }}
                >
                  BABBAL
                </span>
                <span
                  style={{
                    fontSize: '14px',
                    fontWeight: 800,
                    letterSpacing: '5px',
                    color: palette.muted,
                  }}
                >
                  EXCHANGE
                </span>
              </div>
            </div>

            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '10px',
                padding: '10px 20px',
                borderRadius: '999px',
                backgroundColor: palette.cardBg,
                border: `1.5px solid ${palette.border}`,
                fontSize: '16px',
                fontWeight: 800,
                letterSpacing: '1.5px',
                color: palette.secondary,
              }}
            >
              {`${platformTag} · ${formatTag}`}
            </div>
          </div>

          {/* Main Content Card (Template-Specific Composition) */}
          <div
            style={{
              display: 'flex',
              flexDirection: 'column',
              gap: isWide ? '18px' : '26px',
              backgroundColor: palette.cardBg,
              border: `2px solid ${palette.border}`,
              borderRadius: '34px',
              padding: isWide ? '34px 40px' : '48px',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
              <div
                style={{
                  display: 'flex',
                  padding: '10px 22px',
                  borderRadius: '999px',
                  backgroundColor: palette.accent,
                  color: '#FFFFFF',
                  fontSize: '18px',
                  fontWeight: 900,
                  letterSpacing: '2px',
                }}
              >
                {template === 'aeo_qa_card' ? `Q&A · ${pillarLabel}` : pillarLabel}
              </div>
            </div>

            <div
              style={{
                display: 'flex',
                fontSize: `${headlineSize}px`,
                fontWeight: 900,
                lineHeight: 1.15,
                letterSpacing: '-0.5px',
                color: palette.fg,
              }}
            >
              {headline}
            </div>

            {template === 'infographic_steps' && !isWide ? (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '14px', marginTop: '6px' }}>
                {stepsForInfographic.map((st) => (
                  <div
                    key={st.num}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: '18px',
                      padding: '16px 20px',
                      borderRadius: '18px',
                      backgroundColor: '#F1F5F9',
                    }}
                  >
                    <span style={{ fontSize: '24px', fontWeight: 900, color: '#FF5733' }}>
                      {st.num}
                    </span>
                    <div style={{ display: 'flex', flexDirection: 'column' }}>
                      <span style={{ fontSize: '22px', fontWeight: 800, color: '#0B1120' }}>
                        {st.title}
                      </span>
                      <span style={{ fontSize: '18px', color: '#475569' }}>{st.desc}</span>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div
                style={{
                  display: 'flex',
                  fontSize: `${subSize}px`,
                  fontWeight: 500,
                  lineHeight: 1.45,
                  color: palette.muted,
                }}
              >
                {subtext}
              </div>
            )}

            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '12px',
                marginTop: '6px',
                fontSize: '20px',
                fontWeight: 800,
                color: palette.secondary,
              }}
            >
              {`Have This. Need That. EXCHANGE it.`}
            </div>
          </div>

          {/* Bottom CTA Bar */}
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              padding: isWide ? '20px 28px' : '26px 34px',
              borderRadius: '24px',
              backgroundColor: palette.footerBg,
              color: palette.footerFg,
              border: `1.5px solid ${palette.border}`,
            }}
          >
            <span style={{ fontSize: isWide ? '22px' : '25px', fontWeight: 800 }}>
              {cta}
            </span>
            <span
              style={{
                fontSize: isWide ? '20px' : '22px',
                fontWeight: 800,
                color: '#14B8A6',
              }}
            >
              babbalexchange.com
            </span>
          </div>
        </div>
      ),
      {
        width: dim.width,
        height: dim.height,
        headers: {
          'Cache-Control': 'public, max-age=300, s-maxage=3600',
        },
      }
    );
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Failed to render PNG creative' },
      { status: 500 }
    );
  }
}
