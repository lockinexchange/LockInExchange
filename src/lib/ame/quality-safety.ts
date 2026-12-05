import { SocialPlatform } from '@/lib/social/manager';

export interface AmeQaInput {
  platform: SocialPlatform;
  format: string;
  title: string;
  caption: string;
  hashtags: string[];
  mediaUrl?: string | null;
  ugcConsentVerified?: boolean;
  existingCaptions?: string[];
}

export interface AmeQaResult {
  passed: boolean;
  score: number;
  issues: string[];
  recommendedStatus: 'READY' | 'VALIDATION_FAILED' | 'PLATFORM_RESTRICTED';
}

const FORBIDDEN_BRAND_PATTERNS: Array<{ pattern: RegExp; reason: string }> = [
  { pattern: /\block\s*in\s*exchange\b/i, reason: 'Uses deprecated brand name "Lock In Exchange" instead of "Babbal Exchange".' },
  { pattern: /\bEXs\b/, reason: 'Uses deprecated points term "EXs" instead of "ExP".' },
];

const FORBIDDEN_MONETARY_PATTERNS: Array<{ pattern: RegExp; reason: string }> = [
  { pattern: /\b(asking price|cash top-?up|buy now|sell for|price tag|cash equivalent|redeem for cash|paid listing)\b/i, reason: 'Violates zero-cash policy with monetary or buy/sell language.' },
  { pattern: /(\$|USD|NPR|Rs\.?)\s*\d+/i, reason: 'Contains monetary currency pricing, which is strictly prohibited on Babbal Exchange.' },
];

const PII_PATTERNS: Array<{ pattern: RegExp; reason: string }> = [
  { pattern: /[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/, reason: 'Contains an email address (PII exposure risk).' },
  { pattern: /(\+?\d[\d\s-]{8,}\d)/, reason: 'Contains a phone number (PII exposure risk).' },
  { pattern: /\/guest\/manage\?token=/i, reason: 'Contains a private guest listing management link.' },
];

/**
 * Autonomous Quality, Brand & Safety Engine (replaces routine manual approval).
 */
export function runAutonomousQaChecks(input: AmeQaInput): AmeQaResult {
  const issues: string[] = [];
  let score = 100;
  const combinedText = `${input.title}\n${input.caption}\n${input.hashtags.join(' ')}`;

  // 1. Brand identity checks
  for (const rule of FORBIDDEN_BRAND_PATTERNS) {
    if (rule.pattern.test(combinedText)) {
      issues.push(rule.reason);
      score -= 35;
    }
  }

  // 2. Zero-cash rule enforcement
  for (const rule of FORBIDDEN_MONETARY_PATTERNS) {
    if (rule.pattern.test(combinedText)) {
      issues.push(rule.reason);
      score -= 40;
    }
  }

  // 3. Privacy & PII checks (strip URLs & ISO dates like 2026-12-06 before phone check)
  const textWithoutUrlsAndDates = combinedText
    .replace(/https?:\/\/\S+/gi, ' ')
    .replace(/\b\d{4}-\d{2}-\d{2}\b/g, ' ');

  for (const rule of PII_PATTERNS) {
    const target = rule.reason.includes('phone number') ? textWithoutUrlsAndDates : combinedText;
    if (rule.pattern.test(target)) {
      issues.push(rule.reason);
      score -= 50;
    }
  }

  // 4. Consent check
  if (input.ugcConsentVerified === false) {
    issues.push('UGC & safeguarding consent is not verified.');
    score -= 35;
  }

  // 5. Length & substance check
  if (input.caption.trim().length < 35) {
    issues.push('Caption is too short (< 35 chars) to provide genuine value.');
    score -= 25;
  }

  // 6. Duplicate detection
  if (input.existingCaptions?.length) {
    const normalized = input.caption.trim().toLowerCase();
    const isDuplicate = input.existingCaptions.some(
      (c) => c.trim().toLowerCase() === normalized
    );
    if (isDuplicate) {
      issues.push('Exact duplicate caption detected in recent content calendar.');
      score -= 30;
    }
  }

  // 7. Platform technical format requirements
  let platformRestricted = false;
  if (input.platform === 'instagram' && input.format === 'text' && !input.mediaUrl) {
    issues.push('Instagram requires an image, carousel, or Reel (text-only unsupported).');
    score -= 25;
    platformRestricted = true;
  }
  if ((input.platform === 'youtube' || input.platform === 'tiktok') && !['video', 'reel', 'short'].includes(input.format)) {
    issues.push(`${input.platform} requires video/short format.`);
    score -= 25;
    platformRestricted = true;
  }

  const clampedScore = Math.max(0, Math.min(100, score));
  const passed = issues.length === 0 && clampedScore >= 75;

  return {
    passed,
    score: clampedScore,
    issues,
    recommendedStatus: passed
      ? 'READY'
      : platformRestricted
        ? 'PLATFORM_RESTRICTED'
        : 'VALIDATION_FAILED',
  };
}
