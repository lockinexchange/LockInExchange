import { BABBAL_BRAND_DESIGN_SYSTEM } from '@/lib/ame/brand-intelligence';
import { SocialPlatform } from '@/lib/social/manager';

const GEMINI_BASE = 'https://generativelanguage.googleapis.com/v1beta/models';

export function getGeminiApiKey(): string {
  return process.env.GEMINI_API_KEY?.trim() || '';
}

export interface GeminiCopyResult {
  headline: string;
  caption: string;
  hashtags: string[];
  visualPrompt: string;
  model: string;
}

/**
 * Generates brand-aligned Babbal Exchange copy & visual direction using Gemini 2.5 Flash.
 */
export async function generateCampaignCopyWithGemini(params: {
  topic: string;
  platform: SocialPlatform;
  objective?: string;
}): Promise<GeminiCopyResult> {
  const apiKey = getGeminiApiKey();
  if (!apiKey) {
    throw new Error('GEMINI_API_KEY is not configured on the server.');
  }

  const systemPrompt = `You are the Creative Copywriter for ${BABBAL_BRAND_DESIGN_SYSTEM.brandName} (${BABBAL_BRAND_DESIGN_SYSTEM.officialDomain}).
Official Main Slogan: "${BABBAL_BRAND_DESIGN_SYSTEM.tagline}"
Brand Positioning: 100% cashless community & business Exchange and Give Away platform. Zero asking prices, zero cash top-ups, zero buying/selling. Points are called ExP (Exchange Points, strictly non-monetary).
NEVER mention "Lock In Exchange", "EXs", prices, dollars, rupees, buying, selling, or fake statistics.
Return ONLY valid JSON with keys: headline (max 65 chars), caption (platform-native for ${params.platform}, 60-320 chars), hashtags (array of 4 strings starting with #), visualPrompt (clean photographic/editorial image prompt with NO text inside the image, matching Deep Navy #0B1120, Teal #14B8A6, and Coral #FF5733 accents).`;

  const userPrompt = `Create a fresh ${params.platform} post for topic: "${params.topic}". Objective: "${params.objective || 'Grow community exchanges and Give Aways'}".`;

  const model = 'gemini-3.5-flash-lite';
  const res = await fetch(`${GEMINI_BASE}/${model}:generateContent?key=${encodeURIComponent(apiKey)}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      systemInstruction: { parts: [{ text: systemPrompt }] },
      contents: [{ role: 'user', parts: [{ text: userPrompt }] }],
      generationConfig: {
        temperature: 0.75,
        responseMimeType: 'application/json',
      },
    }),
  });

  const data = await res.json();
  if (!res.ok) {
    throw new Error(data?.error?.message || `Gemini API error (${res.status})`);
  }

  const rawText = data?.candidates?.[0]?.content?.parts?.[0]?.text;
  if (!rawText) {
    throw new Error('Gemini returned an empty response.');
  }

  const parsed = JSON.parse(rawText) as Partial<GeminiCopyResult>;
  return {
    headline: parsed.headline || 'Have This. Need That. EXCHANGE it.',
    caption:
      parsed.caption ||
      'Have This. Need That. EXCHANGE it. Discover 100% cashless exchanges and Give Aways at babbalexchange.com.',
    hashtags: Array.isArray(parsed.hashtags) && parsed.hashtags.length
      ? parsed.hashtags
      : ['#BabbalExchange', '#HaveThisNeedThat', '#CircularEconomy', '#GiveAway'],
    visualPrompt:
      parsed.visualPrompt ||
      'Warm editorial studio photography of two smiling neighbours exchanging a vintage camera and a stack of design books across a clean wooden table, subtle teal and coral accents, modern natural lighting, no text',
    model,
  };
}

/**
 * Generates a photorealistic/editorial PNG visual using Gemini Image Generation
 * (with automatic model fallback across current Gemini image models).
 */
export async function generateCampaignImageWithGemini(params: {
  prompt: string;
}): Promise<{ buffer: Buffer; mimeType: string; model: string }> {
  const apiKey = getGeminiApiKey();
  if (!apiKey) {
    throw new Error('GEMINI_API_KEY is not configured on the server.');
  }

  const safePrompt = `${params.prompt}. Brand aesthetic: clean modern editorial photography for Babbal Exchange, warm human connection, subtle Deep Navy (#0B1120), Vibrant Teal (#14B8A6), and Electric Coral (#FF5733) accents. IMPORTANT: Do NOT include any text, words, letters, prices, or watermarks in the image.`;

  const modelsToTry = [
    'gemini-3.1-flash-lite-image',
    'gemini-3.1-flash-image',
    'gemini-2.5-flash-image',
  ];
  let lastError = 'Gemini image generation failed.';

  for (const model of modelsToTry) {
    const res = await fetch(
      `${GEMINI_BASE}/${model}:generateContent?key=${encodeURIComponent(apiKey)}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          contents: [{ role: 'user', parts: [{ text: safePrompt }] }],
          generationConfig: {
            responseModalities: ['TEXT', 'IMAGE'],
          },
        }),
      }
    );

    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      lastError = data?.error?.message || `Model ${model} error (${res.status})`;
      continue;
    }

    const parts = data?.candidates?.[0]?.content?.parts || [];
    const imgPart = parts.find(
      (p: { inlineData?: { data?: string; mimeType?: string } }) => p?.inlineData?.data
    );
    if (imgPart?.inlineData?.data) {
      return {
        buffer: Buffer.from(imgPart.inlineData.data, 'base64'),
        mimeType: imgPart.inlineData.mimeType || 'image/png',
        model,
      };
    }
    lastError = `Model ${model} did not return image bytes.`;
  }

  throw new Error(lastError);
}
