/**
 * Validates that a post-authentication redirect target is strictly a safe relative path
 * on this origin (blocks open redirects to untrusted external domains).
 */
export function sanitizeAuthRedirectPath(rawNext: string | null | undefined): string {
  if (!rawNext) return '/';
  const trimmed = rawNext.trim();
  if (!trimmed.startsWith('/') || trimmed.startsWith('//') || trimmed.includes('\\')) {
    return '/';
  }
  return trimmed;
}
