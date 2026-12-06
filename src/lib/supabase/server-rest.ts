/**
 * Lightweight server-only Supabase PostgREST helper using the Service Role key.
 * Returns null in unit-test environments without env vars so Vitest stays isolated.
 */
export function getSupabaseAdminRestConfig(): { url: string; serviceKey: string } | null {
  if (process.env.NODE_ENV === 'test' || process.env.VITEST === 'true') return null;
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !serviceKey) return null;
  return { url: url.replace(/\/$/, ''), serviceKey };
}

export async function sbRest(path: string, init?: RequestInit): Promise<Response | null> {
  const cfg = getSupabaseAdminRestConfig();
  if (!cfg) return null;
  return fetch(`${cfg.url}/rest/v1/${path}`, {
    ...init,
    headers: {
      apikey: cfg.serviceKey,
      Authorization: `Bearer ${cfg.serviceKey}`,
      'Content-Type': 'application/json',
      ...(init?.headers || {}),
    },
    cache: 'no-store',
  });
}
