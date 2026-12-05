import { NextRequest, NextResponse } from 'next/server';
import {
  CreativeAspectRatio,
  CreativeTemplateId,
  renderBrandedCreativeSvg,
} from '@/lib/ame/creative-templates';

export async function GET(req: NextRequest) {
  const sp = req.nextUrl.searchParams;
  const templateId = (sp.get('template') || 'editorial_card') as CreativeTemplateId;
  const aspectRatio = (sp.get('ratio') || '1:1') as CreativeAspectRatio;
  const placementId = sp.get('placement') || undefined;
  const showSafeZones = sp.get('safeZones') === '1';
  const animated = sp.get('animated') === '1';
  const pillar = sp.get('pillar') || 'Circular Exchange';
  const headline =
    sp.get('headline') || 'Have This. Need That. EXCHANGE it.';
  const subtext =
    sp.get('subtext') ||
    '100% cashless community exchanges & Give Aways — zero asking prices, dual-confirmed ExP.';
  const cta = sp.get('cta') || 'Explore Babbal Exchange';

  const svg = renderBrandedCreativeSvg({
    templateId,
    aspectRatio,
    placementId,
    pillarLabel: pillar,
    headline,
    subtext,
    cta,
    showSafeZones,
    animated,
  });

  return new NextResponse(svg, {
    status: 200,
    headers: {
      'Content-Type': 'image/svg+xml; charset=utf-8',
      'Cache-Control': 'public, max-age=300',
    },
  });
}
