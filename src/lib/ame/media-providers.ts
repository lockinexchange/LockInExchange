export interface MediaProviderInfo {
  id: string;
  name: string;
  capabilities: Array<'static_image' | 'animated_motion' | 'video' | 'audio' | 'image_edit'>;
  models: string[];
  estimatedCostPerAssetUsd: number;
  status: 'active' | 'not_configured';
  requiredEnvVars: string[];
  notes: string;
}

export function getMediaProvidersRegistry(): MediaProviderInfo[] {
  const hasGemini = Boolean(process.env.GEMINI_API_KEY);
  const hasFal = Boolean(process.env.FAL_KEY);
  const hasVpsWorker = Boolean(process.env.AME_VPS_WORKER_URL);

  return [
    {
      id: 'babbal_svg_studio',
      name: 'Babbal Deterministic Brand & Motion Studio',
      capabilities: ['static_image', 'animated_motion'],
      models: ['brand-layout-v2', 'kinetic-motion-svg-v1'],
      estimatedCostPerAssetUsd: 0,
      status: 'active',
      requiredEnvVars: [],
      notes: '100% brand-locked Concept B logo, exact 12-placement dimensions, animated motion SVGs — $0 per asset.',
    },
    {
      id: 'gemini_imagen',
      name: 'Google Gemini Visual & Copy Engine',
      capabilities: ['static_image', 'image_edit'],
      models: ['gemini-3.5-flash-lite', 'gemini-3.1-flash-lite-image'],
      estimatedCostPerAssetUsd: 0.03,
      status: hasGemini ? 'active' : 'not_configured',
      requiredEnvVars: ['GEMINI_API_KEY'],
      notes: 'Photorealistic campaign visuals & background generation (text always overlaid deterministically).',
    },
    {
      id: 'fal_video',
      name: 'fal.ai Video & Audio Studio',
      capabilities: ['video', 'audio'],
      models: ['kling-video-v2', 'kokoro-tts'],
      estimatedCostPerAssetUsd: 0.25,
      status: hasFal ? 'active' : 'not_configured',
      requiredEnvVars: ['FAL_KEY'],
      notes: 'Short-form Reels/Shorts AI video & voiceover narration (gated behind budget cap).',
    },
    {
      id: 'ffmpeg_vps_worker',
      name: 'Self-Hosted FFmpeg Video Worker (VPS)',
      capabilities: ['video', 'animated_motion', 'audio'],
      models: ['ffmpeg-h264-vertical-9x16'],
      estimatedCostPerAssetUsd: 0,
      status: hasVpsWorker ? 'active' : 'not_configured',
      requiredEnvVars: ['AME_VPS_WORKER_URL'],
      notes: 'Renders MP4 Shorts/Reels from branded slides + subtitles on your VPS with $0 SaaS fees.',
    },
  ];
}

export interface CreativeQuality7D {
  visualQuality: number;
  brandConsistency: number;
  messageClarity: number;
  platformSuitability: number;
  technicalQuality: number;
  accessibility: number;
  campaignRelevance: number;
  overallScore: number;
  requiresHumanApproval: boolean;
  warnings: string[];
}

export function evaluateCreativeQuality7D(params: {
  headline: string;
  placementWidth: number;
  placementHeight: number;
  hasLogo: boolean;
  isAnimated: boolean;
  campaignMessage?: string;
}): CreativeQuality7D {
  const warnings: string[] = [];
  const headlineLen = params.headline.trim().length;

  const visualQuality = params.hasLogo ? 94 : 70;
  const brandConsistency = params.hasLogo ? 98 : 60;
  const messageClarity = headlineLen >= 12 && headlineLen <= 90 ? 95 : 72;
  const platformSuitability = params.placementWidth >= 1080 ? 96 : 75;
  const technicalQuality = 97;
  const accessibility = headlineLen <= 110 ? 94 : 78;
  const campaignRelevance = params.campaignMessage ? 95 : 88;

  if (headlineLen > 90) warnings.push('Headline exceeds 90 chars; consider tightening for mobile readability.');
  if (!params.hasLogo) warnings.push('Official Concept B Babbal Exchange logo mark is missing.');

  const overallScore = Math.round(
    (visualQuality +
      brandConsistency +
      messageClarity +
      platformSuitability +
      technicalQuality +
      accessibility +
      campaignRelevance) /
      7
  );

  return {
    visualQuality,
    brandConsistency,
    messageClarity,
    platformSuitability,
    technicalQuality,
    accessibility,
    campaignRelevance,
    overallScore,
    requiresHumanApproval: true,
    warnings,
  };
}
