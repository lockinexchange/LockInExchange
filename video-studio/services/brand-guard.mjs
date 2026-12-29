import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const STUDIO_ROOT = path.resolve(__dirname, '..');

export async function loadBrandConfig() {
  const raw = await fs.readFile(path.join(STUDIO_ROOT, 'config/brand.json'), 'utf8');
  return JSON.parse(raw);
}

const DEFAULT_PATTERNS = [
  { term: 'Lock In Exchange', regex: /\block\s*in\s*exchange\b/i },
  { term: 'EXs', regex: /\bEXs\b/ },
  { term: 'buy', regex: /\b(buy|buying|buyer|buyers)\b/i },
  { term: 'sell', regex: /\b(sell|selling|seller|sellers)\b/i },
  { term: 'asking price', regex: /(?<!\b(?:zero|no)\s)\basking\s+prices?\b/i },
  { term: 'cash top-up', regex: /(?<!\b(?:zero|no)\s)\bcash\s+top[-\s]?ups?\b/i },
  { term: 'payment gateway', regex: /\bpayment\s+gateways?\b/i },
];

/**
 * Validates any narration script, headline, or CTA text against Babbal Exchange
 * brand rules (no "Lock In Exchange", no "EXs", no buying/selling/cash language).
 */
export function validateBrandSafety(input, brandConfig = null) {
  const texts = Array.isArray(input) ? input : [String(input ?? '')];
  const combined = texts.filter(Boolean).join('\n');
  const violations = [];

  for (const { term, regex } of DEFAULT_PATTERNS) {
    const match = combined.match(regex);
    if (match) {
      violations.push({ term, matched: match[0] });
    }
  }

  if (brandConfig?.restrictedTerms) {
    const covered = new Set(DEFAULT_PATTERNS.map((p) => p.term.toLowerCase()));
    for (const term of brandConfig.restrictedTerms) {
      if (covered.has(term.toLowerCase())) continue;
      const escaped = term.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      const regex = new RegExp(`\\b${escaped}\\b`, 'i');
      const match = combined.match(regex);
      if (match) {
        violations.push({ term, matched: match[0] });
      }
    }
  }

  return {
    ok: violations.length === 0,
    violations,
  };
}

export async function assertBrandSafe(input) {
  const brand = await loadBrandConfig();
  const result = validateBrandSafety(input, brand);
  if (!result.ok) {
    const detail = result.violations.map((v) => `"${v.matched}" (rule: ${v.term})`).join(', ');
    throw new Error(`Brand safety check failed: ${detail}`);
  }
  return brand;
}
