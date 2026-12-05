import { BABBAL_BRAND_DESIGN_SYSTEM } from '@/lib/ame/brand-intelligence';

export type CreativeAspectRatio = '1:1' | '4:5' | '9:16' | '16:9';
export type CreativeTemplateId =
  | 'editorial_card'
  | 'aeo_qa_card'
  | 'giveaway_spotlight'
  | 'infographic_steps'
  | 'event_announcement';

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
    supportedRatios: ['1:1', '4:5', '16:9'],
    theme: 'dark',
  },
  {
    id: 'aeo_qa_card',
    name: 'AEO Question & Answer Explainer',
    description: 'Warm Off-White educational Q&A card designed for saves and shares.',
    supportedRatios: ['1:1', '4:5', '9:16'],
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
    supportedRatios: ['4:5', '1:1', '16:9'],
    theme: 'light',
  },
  {
    id: 'event_announcement',
    name: 'EX Changeable Event Banner',
    description: 'High-contrast announcement graphic for EX Changeable markets & school events.',
    supportedRatios: ['1:1', '16:9', '9:16'],
    theme: 'dark',
  },
];

const DIMENSIONS: Record<CreativeAspectRatio, { w: number; h: number }> = {
  '1:1': { w: 1080, h: 1080 },
  '4:5': { w: 1080, h: 1350 },
  '9:16': { w: 1080, h: 1920 },
  '16:9': { w: 1920, h: 1080 },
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
 * Deterministically renders a brand-locked SVG creative using the official
 * Babbal Exchange Design System & Concept B logo — $0 external image API cost.
 */
export function renderBrandedCreativeSvg(params: {
  templateId: CreativeTemplateId;
  aspectRatio: CreativeAspectRatio;
  pillarLabel: string;
  headline: string;
  subtext: string;
  cta: string;
}): string {
  const { w, h } = DIMENSIONS[params.aspectRatio] || DIMENSIONS['1:1'];
  const c = BABBAL_BRAND_DESIGN_SYSTEM.colors;
  const spec = CREATIVE_TEMPLATES.find((t) => t.id === params.templateId) || CREATIVE_TEMPLATES[0];

  const bg =
    spec.theme === 'dark' ? c.deepNavy : spec.theme === 'teal' ? '#063B37' : c.warmOffWhite;
  const fg = spec.theme === 'light' ? c.deepNavy : c.pureWhite;
  const muted = spec.theme === 'light' ? '#475569' : '#CBD5E1';
  const badgeBg = spec.theme === 'teal' ? c.vibrantTeal : c.electricCoral;

  const pad = Math.round(w * 0.08);
  const headlineSize = params.aspectRatio === '16:9' ? 76 : 68;
  const subSize = params.aspectRatio === '16:9' ? 32 : 30;
  const maxHeadlineChars = params.aspectRatio === '16:9' ? 34 : 22;
  const maxSubChars = params.aspectRatio === '16:9' ? 62 : 42;

  const headlineLines = wrapLines(params.headline, maxHeadlineChars, 4);
  const subLines = wrapLines(params.subtext, maxSubChars, 4);

  const headlineStartY = Math.round(h * 0.34);
  const subStartY = headlineStartY + headlineLines.length * Math.round(headlineSize * 1.18) + 34;

  return `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" fill="none">
  <rect width="${w}" height="${h}" fill="${bg}"/>
  <circle cx="${w - pad}" cy="${pad}" r="${Math.round(w * 0.32)}" fill="${c.vibrantTeal}" fill-opacity="0.08"/>
  <circle cx="${pad}" cy="${h - pad}" r="${Math.round(w * 0.28)}" fill="${c.electricCoral}" fill-opacity="0.09"/>

  <!-- Top Brand Header (Concept B Emblem + Wordmark) -->
  <g transform="translate(${pad}, ${pad})">
    <g transform="scale(1.25)">
      <rect width="64" height="64" rx="16" fill="${spec.theme === 'light' ? c.deepNavy : '#162033'}"/>
      <path d="M13 38C13 26.5 21 18.5 31.5 18.5C35.8 18.5 39.2 20.1 41.6 22.8" stroke="${c.vibrantTeal}" stroke-width="5.2" stroke-linecap="round"/>
      <path d="M17.5 39.5C19.5 34.2 23.2 31.5 27 31.5" stroke="${c.vibrantTeal}" stroke-width="4.4" stroke-linecap="round"/>
      <path d="M51 26C51 37.5 43 45.5 32.5 45.5C28.2 45.5 24.8 43.9 22.4 41.2" stroke="#FFFFFF" stroke-width="5.2" stroke-linecap="round"/>
      <path d="M46.5 24.5C44.5 29.8 40.8 32.5 37 32.5" stroke="#FFFFFF" stroke-width="4.4" stroke-linecap="round"/>
      <rect x="27" y="27" width="10" height="10" rx="2.4" transform="rotate(45 32 32)" fill="${c.electricCoral}"/>
    </g>
    <text x="100" y="38" fill="${fg}" font-family="'Plus Jakarta Sans', Arial, sans-serif" font-size="30" font-weight="800" letter-spacing="3">BABBAL</text>
    <text x="101" y="64" fill="${muted}" font-family="'Plus Jakarta Sans', Arial, sans-serif" font-size="16" font-weight="700" letter-spacing="7">E<tspan fill="${c.electricCoral}">X</tspan>CHANGE</text>
  </g>

  <!-- Pillar Badge -->
  <rect x="${pad}" y="${headlineStartY - 96}" width="360" height="44" rx="22" fill="${badgeBg}"/>
  <text x="${pad + 24}" y="${headlineStartY - 68}" fill="#FFFFFF" font-family="'Plus Jakarta Sans', Arial, sans-serif" font-size="18" font-weight="800" letter-spacing="2.5">${escapeXml(params.pillarLabel.toUpperCase().slice(0, 26))}</text>

  <!-- Headline -->
  ${headlineLines
    .map(
      (line, idx) =>
        `<text x="${pad}" y="${headlineStartY + idx * Math.round(headlineSize * 1.18)}" fill="${fg}" font-family="'Plus Jakarta Sans', Arial, sans-serif" font-size="${headlineSize}" font-weight="800">${escapeXml(line)}</text>`
    )
    .join('\n  ')}

  <!-- Supporting Copy -->
  ${subLines
    .map(
      (line, idx) =>
        `<text x="${pad}" y="${subStartY + idx * Math.round(subSize * 1.45)}" fill="${muted}" font-family="Inter, Arial, sans-serif" font-size="${subSize}" font-weight="500">${escapeXml(line)}</text>`
    )
    .join('\n  ')}

  <!-- Bottom CTA & Domain Footer -->
  <rect x="${pad}" y="${h - pad - 96}" width="${w - pad * 2}" height="96" rx="24" fill="${spec.theme === 'light' ? c.deepNavy : 'rgba(255,255,255,0.08)'}"/>
  <text x="${pad + 34}" y="${h - pad - 39}" fill="#FFFFFF" font-family="'Plus Jakarta Sans', Arial, sans-serif" font-size="26" font-weight="800">${escapeXml(params.cta.slice(0, 40))}</text>
  <text x="${w - pad - 34}" y="${h - pad - 39}" text-anchor="end" fill="${c.vibrantTeal}" font-family="monospace" font-size="22" font-weight="700">babbalexchange.com</text>
</svg>`;
}
