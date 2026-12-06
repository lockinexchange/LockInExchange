'use client';

import { createBrowserClient } from '@supabase/ssr';
import type { SupabaseClient } from '@supabase/supabase-js';

let cachedClient: SupabaseClient | null = null;

/**
 * Returns a singleton browser Supabase client configured for PKCE auth flows.
 * Returns null gracefully if NEXT_PUBLIC_SUPABASE_* env vars are absent (e.g. in unit tests).
 */
export function getSupabaseBrowserClient(): SupabaseClient | null {
  if (cachedClient) return cachedClient;
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !anonKey) return null;

  cachedClient = createBrowserClient(url, anonKey);
  return cachedClient;
}
