import { BABBAL_BRAND_DESIGN_SYSTEM } from '@/lib/ame/brand-intelligence';
import { SocialPlatform } from '@/lib/social/manager';

export type CreativeAspectRatio = '1:1' | '4:5' | '9:16' | '16:9' | '1.91:1';
export type CreativeTemplateId =
  | 'editorial_card'
  | 'aeo_qa_card'
  | 'giveaway_spotlight'
  | 'infographic_steps'
  | 'event_announcement';

export interface PlatformPlacementSpec {
  id: string;
  platform: SocialPlatform;
  label: string;
  aspectRatio: CreativeAspectRatio;
  width: number;
  height: number;
  safeTopPct: number;
  safeBottomPct: number;
  safeRightPct: number;
}

/**
 * Dynamic Platform-Specific Format Registry (configurable without rewriting templates).
 */
export const PLATFORM_FORMAT_REGISTRY: PlatformPlacementSpec[] = [
  { id: 'instagram_square', platform: 'instagram', label: 'Instagram Feed Square (1:1)', aspectRatio: '1:1', width: 1080, height: 1080, safeTopPct: 8, safeBottomPct: 8, safeRightPct: 8 },
  { id: 'instagram_portrait', platform: 'instagram', label: 'Instagram Feed Portrait (4:5)', aspectRatio: '4:5', width: 1080, height: 1350, safeTopPct: 8, safeBottomPct: 8, safeRightPct: 8 },
  { id: 'instagram_landscape', platform: 'instagram', label: 'Instagram Feed Landscape (1.91:1)', aspectRatio: '1.91:1', width: 1080, height: 566, safeTopPct: 10, safeBottomPct: 10, safeRightPct: 8 },
  { id: 'instagram_reel_story', platform: 'instagram', label: 'Instagram Reel / Story (9:16)', aspectRatio: '9:16', width: 1080, height: 1920, safeTopPct: 14, safeBottomPct: 22, safeRightPct: 15 },
  { id: 'facebook_square', platform: 'facebook', label: 'Facebook Feed Square (1:1)', aspectRatio: '1:1', width: 1080, height: 1080, safeTopPct: 8, safeBottomPct: 8, safeRightPct: 8 },
  { id: 'facebook_landscape', platform: 'facebook', label: 'Facebook Feed / Link (1.91:1)', aspectRatio: '1.91:1', width: 1200, height: 630, safeTopPct: 10, safeBottomPct: 10, safeRightPct: 8 },
  { id: 'facebook_reel', platform: 'facebook', label: 'Facebook Reel (9:16)', aspectRatio: '9:16', width: 1080, height: 1920, safeTopPct: 14, safeBottomPct: 22, safeRightPct: 15 },
  { id: 'tiktok_vertical', platform: 'tiktok', label: 'TikTok Vertical Video (9:16)', aspectRatio: '9:16', width: 1080, height: 1920, safeTopPct: 14, safeBottomPct: 24, safeRightPct: 18 },
  { id: 'youtube_short', platform: 'youtube', label: 'YouTube Shorts (9:16)', aspectRatio: '9:16', width: 1080, height: 1920, safeTopPct: 14, safeBottomPct: 24, safeRightPct: 16 },
  { id: 'youtube_thumbnail', platform: 'youtube', label: 'YouTube Thumbnail (16:9)', aspectRatio: '16:9', width: 1280, height: 720, safeTopPct: 9, safeBottomPct: 12, safeRightPct: 10 },
  { id: 'linkedin_square', platform: 'linkedin', label: 'LinkedIn Square (1:1)', aspectRatio: '1:1', width: 1200, height: 1200, safeTopPct: 8, safeBottomPct: 8, safeRightPct: 8 },
  { id: 'linkedin_portrait', platform: 'linkedin', label: 'LinkedIn Portrait (4:5)', aspectRatio: '4:5', width: 1080, height: 1350, safeTopPct: 8, safeBottomPct: 8, safeRightPct: 8 },
  { id: 'linkedin_landscape', platform: 'linkedin', label: 'LinkedIn Landscape (1.91:1)', aspectRatio: '1.91:1', width: 1200, height: 627, safeTopPct: 10, safeBottomPct: 10, safeRightPct: 8 },
];

export interface CreativeTemplateSpec {
  id: CreativeTemplateId;
  name: string;
  description: string;
  supportedRatios: CreativeAspectRatio[];
  theme: 'dark' | 'light' | 'teal';
}

export const CREATIVE_TEMPLATES: CreativeTemplateSpec[] = [
  {
    id: 'editorial_card',
    name: 'Babbal Editorial Card',
    description: 'Deep Navy editorial layout with Electric Coral accent & Concept B emblem.',
    supportedRatios: ['1:1', '4:5', '16:9', '1.91:1', '9:16'],
    theme: 'dark',
  },
  {
    id: 'aeo_qa_card',
    name: 'AEO Question & Answer Explainer',
    description: 'Warm Off-White educational Q&A card designed for saves and shares.',
    supportedRatios: ['1:1', '4:5', '9:16', '1.91:1'],
    theme: 'light',
  },
  {
    id: 'giveaway_spotlight',
    name: 'Give Away Community Spotlight',
    description: 'Vibrant Teal spotlight for free community Give Aways — no exchange required.',
    supportedRatios: ['1:1', '4:5', '9:16'],
    theme: 'teal',
  },
  {
    id: 'infographic_steps',
    name: '3-Step Circular Exchange Infographic',
    description: 'Clean structured steps card for LinkedIn, Instagram carousels & Facebook.',
    supportedRatios: ['4:5', '1:1', '16:9', '1.91:1'],
    theme: 'light',
  },
  {
    id: 'event_announcement',
    name: 'EX Changeable Event Banner',
    description: 'High-contrast announcement graphic for EX Changeable markets & school events.',
    supportedRatios: ['1:1', '16:9', '9:16', '1.91:1'],
    theme: 'dark',
  },
];

const FALLBACK_DIMENSIONS: Record<CreativeAspectRatio, { w: number; h: number }> = {
  '1:1': { w: 1080, h: 1080 },
  '4:5': { w: 1080, h: 1350 },
  '9:16': { w: 1080, h: 1920 },
  '16:9': { w: 1920, h: 1080 },
  '1.91:1': { w: 1200, h: 630 },
};

function escapeXml(str: string): string {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

function wrapLines(text: string, maxChars: number, maxLines: number): string[] {
  const words = text.trim().split(/\s+/);
  const lines: string[] = [];
  let current = '';
  for (const word of words) {
    if ((current + ' ' + word).trim().length <= maxChars) {
      current = (current + ' ' + word).trim();
    } else {
      if (current) lines.push(current);
      current = word;
      if (lines.length >= maxLines - 1) break;
    }
  }
  if (current && lines.length < maxLines) lines.push(current);
  return lines;
}

/**
 * Intelligently composes a responsive, platform-specific branded SVG creative
 * respecting exact dimensions, typography reflow, and platform UI safe zones.
 */
export function renderBrandedCreativeSvg(params: {
  templateId: CreativeTemplateId;
  aspectRatio?: CreativeAspectRatio;
  placementId?: string;
  pillarLabel: string;
  headline: string;
  subtext: string;
  cta: string;
  showSafeZones?: boolean;
  animated?: boolean;
}): string {
  const placement = params.placementId
    ? PLATFORM_FORMAT_REGISTRY.find((p) => p.id === params.placementId)
    : undefined;
  const ratio: CreativeAspectRatio = placement?.aspectRatio || params.aspectRatio || '1:1';
  const w = placement?.width || FALLBACK_DIMENSIONS[ratio].w;
  const h = placement?.height || FALLBACK_DIMENSIONS[ratio].h;

  const c = BABBAL_BRAND_DESIGN_SYSTEM.colors;
  const spec = CREATIVE_TEMPLATES.find((t) => t.id === params.templateId) || CREATIVE_TEMPLATES[0];

  const bg =
    spec.theme === 'dark' ? c.deepNavy : spec.theme === 'teal' ? '#063B37' : c.warmOffWhite;
  const fg = spec.theme === 'light' ? c.deepNavy : c.pureWhite;
  const muted = spec.theme === 'light' ? '#475569' : '#CBD5E1';
  const badgeBg = spec.theme === 'teal' ? c.vibrantTeal : c.electricCoral;

  const isWide = w > h;
  const isTall = h > w * 1.4;
  const padX = Math.round(w * 0.08);
  const safeTop = Math.round((h * (placement?.safeTopPct ?? (isTall ? 14 : 8))) / 100);
  const safeBottom = Math.round((h * (placement?.safeBottomPct ?? (isTall ? 22 : 8))) / 100);
  const safeRight = Math.round((w * (placement?.safeRightPct ?? (isTall ? 16 : 8))) / 100);

  const headlineSize = isWide ? Math.round(h * 0.095) : isTall ? 70 : 66;
  const subSize = isWide ? Math.round(h * 0.042) : 30;
  const maxHeadlineChars = isWide ? 34 : isTall ? 20 : 22;
  const maxSubChars = isWide ? 60 : isTall ? 34 : 40;

  const headlineLines = wrapLines(params.headline, maxHeadlineChars, isWide ? 3 : 4);
  const subLines = wrapLines(params.subtext, maxSubChars, isWide ? 2 : 4);

  const headerScale = isWide ? 0.95 : 1.2;
  const headerY = safeTop;
  const badgeY = headerY + Math.round(headerScale * 76) + (isWide ? 24 : 56);
  const headlineStartY = badgeY + (isWide ? 96 : 112);
  const subStartY = headlineStartY + headlineLines.length * Math.round(headlineSize * 1.16) + 28;
  const footerH = isWide ? 72 : 92;
  const footerY = h - safeBottom - footerH;
  const contentW = w - padX - safeRight;

  return `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" fill="none">
  ${
    params.animated
      ? `<style>
    @keyframes babbalPulse { 0%, 100% { transform: rotate(45deg) scale(1); } 50% { transform: rotate(45deg) scale(1.16); } }
    @keyframes babbalSlideUp { 0% { opacity: 0; transform: translateY(24px); } 100% { opacity: 1; transform: translateY(0); } }
    @keyframes babbalFloat { 0%, 100% { transform: translateY(0); } 50% { transform: translateY(-10px); } }
    .ame-diamond { transform-box: fill-box; transform-origin: center; animation: babbalPulse 2.4s ease-in-out infinite; }
    .ame-headline { animation: babbalSlideUp 0.9s cubic-bezier(0.16, 1, 0.3, 1) forwards; }
    .ame-cta { animation: babbalFloat 3.6s ease-in-out infinite; }
  </style>`
      : ''
  }
  <rect width="${w}" height="${h}" fill="${bg}"/>
  <circle cx="${w - padX}" cy="${safeTop}" r="${Math.round(Math.min(w, h) * 0.34)}" fill="${c.vibrantTeal}" fill-opacity="0.08"/>
  <circle cx="${padX}" cy="${h - safeBottom}" r="${Math.round(Math.min(w, h) * 0.28)}" fill="${c.electricCoral}" fill-opacity="0.09"/>

  ${
    params.showSafeZones
      ? `<rect x="${padX}" y="${safeTop}" width="${contentW}" height="${h - safeTop - safeBottom}" stroke="#14B8A6" stroke-opacity="0.45" stroke-width="2" stroke-dasharray="10 8"/>`
      : ''
  }

  <!-- Top Brand Header (Concept B Emblem + Wordmark) -->
  <g transform="translate(${padX}, ${headerY})">
    <g transform="scale(${headerScale})">
      <rect width="64" height="64" rx="16" fill="${spec.theme === 'light' ? c.deepNavy : '#162033'}"/>
      <path d="M13 38C13 26.5 21 18.5 31.5 18.5C35.8 18.5 39.2 20.1 41.6 22.8" stroke="${c.vibrantTeal}" stroke-width="5.2" stroke-linecap="round"/>
      <path d="M17.5 39.5C19.5 34.2 23.2 31.5 27 31.5" stroke="${c.vibrantTeal}" stroke-width="4.4" stroke-linecap="round"/>
      <path d="M51 26C51 37.5 43 45.5 32.5 45.5C28.2 45.5 24.8 43.9 22.4 41.2" stroke="#FFFFFF" stroke-width="5.2" stroke-linecap="round"/>
      <path d="M46.5 24.5C44.5 29.8 40.8 32.5 37 32.5" stroke="#FFFFFF" stroke-width="4.4" stroke-linecap="round"/>
      <rect class="ame-diamond" x="27" y="27" width="10" height="10" rx="2.4" transform="rotate(45 32 32)" fill="${c.electricCoral}"/>
    </g>
    <text x="${Math.round(headerScale * 78)}" y="${Math.round(headerScale * 30)}" fill="${fg}" font-family="'Plus Jakarta Sans', Arial, sans-serif" font-size="${Math.round(headerScale * 24)}" font-weight="800" letter-spacing="3">BABBAL</text>
    <text x="${Math.round(headerScale * 79)}" y="${Math.round(headerScale * 52)}" fill="${muted}" font-family="'Plus Jakarta Sans', Arial, sans-serif" font-size="${Math.round(headerScale * 13)}" font-weight="700" letter-spacing="6">E<tspan fill="${c.electricCoral}">X</tspan>CHANGE</text>
  </g>

  <!-- Pillar Badge -->
  <rect x="${padX}" y="${badgeY}" width="${Math.min(contentW, 380)}" height="${isWide ? 36 : 44}" rx="20" fill="${badgeBg}"/>
  <text x="${padX + 22}" y="${badgeY + (isWide ? 24 : 28)}" fill="#FFFFFF" font-family="'Plus Jakarta Sans', Arial, sans-serif" font-size="${isWide ? 15 : 18}" font-weight="800" letter-spacing="2">${escapeXml(params.pillarLabel.toUpperCase().slice(0, 26))}</text>

  <!-- Reflowed Headline -->
  <g class="ame-headline">
  ${headlineLines
    .map(
      (line, idx) =>
        `<text x="${padX}" y="${headlineStartY + idx * Math.round(headlineSize * 1.16)}" fill="${fg}" font-family="'Plus Jakarta Sans', Arial, sans-serif" font-size="${headlineSize}" font-weight="800">${escapeXml(line)}</text>`
    )
    .join('\n  ')}
  </g>

  <!-- Supporting Copy -->
  ${subLines
    .map(
      (line, idx) =>
        `<text x="${padX}" y="${subStartY + idx * Math.round(subSize * 1.42)}" fill="${muted}" font-family="Inter, Arial, sans-serif" font-size="${subSize}" font-weight="500">${escapeXml(line)}</text>`
    )
    .join('\n  ')}

  <!-- Bottom CTA Bar (Always inside Platform Safe Zone) -->
  <rect x="${padX}" y="${footerY}" width="${contentW}" height="${footerH}" rx="20" fill="${spec.theme === 'light' ? c.deepNavy : 'rgba(255,255,255,0.09)'}"/>
  <text x="${padX + 28}" y="${footerY + Math.round(footerH * 0.61)}" fill="#FFFFFF" font-family="'Plus Jakarta Sans', Arial, sans-serif" font-size="${isWide ? 20 : 24}" font-weight="800">${escapeXml(params.cta.slice(0, 34))}</text>
  <text x="${padX + contentW - 28}" y="${footerY + Math.round(footerH * 0.61)}" text-anchor="end" fill="${c.vibrantTeal}" font-family="monospace" font-size="${isWide ? 18 : 20}" font-weight="700">babbalexchange.com</text>
</svg>`;
}
