import crypto from 'crypto';

function getPepper(): string {
  const pepper = process.env.GUEST_TOKEN_PEPPER?.trim();
  if (pepper) return pepper;

  if (process.env.NODE_ENV === 'test' || process.env.VITEST === 'true') {
    return 'vitest-only-guest-token-pepper';
  }
  throw new Error('GUEST_TOKEN_PEPPER is required and not configured.');
}

/**
 * Generates an unguessable 32-byte hex token and its SHA-256 hash.
 * Only the hash is stored in the database; the raw token is sent privately
 * to the guest's chosen contact channel and never logged or placed in public URLs.
 */
export function generateGuestToken(): { rawToken: string; tokenHash: string } {
  const rawToken = crypto.randomBytes(32).toString('hex');
  const tokenHash = hashGuestToken(rawToken);
  return { rawToken, tokenHash };
}

export function hashGuestToken(rawToken: string): string {
  return crypto
    .createHmac('sha256', getPepper())
    .update(rawToken)
    .digest('hex');
}

export function isGuestTokenValid(record: {
  tokenHash: string;
  expiresAt: string;
  revokedAt: string | null;
}, candidateRawToken: string): boolean {
  if (record.revokedAt) return false;
  if (new Date(record.expiresAt).getTime() <= Date.now()) return false;
  const candidateHash = hashGuestToken(candidateRawToken);
  const a = Buffer.from(record.tokenHash, 'hex');
  const b = Buffer.from(candidateHash, 'hex');
  if (a.length !== b.length) return false;
  return crypto.timingSafeEqual(a, b);
}
