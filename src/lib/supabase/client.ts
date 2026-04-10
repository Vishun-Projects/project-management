import { createBrowserClient } from '@supabase/ssr'

export function createClient() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

  // Debugging log to verify variables reached the browser
  console.log('[Supabase Client] Initializing with URL:', url ? (url.substring(0, 20) + '...') : 'MISSING');
  
  if (!url || !anonKey) {
    console.error('[Supabase Client] CRITICAL: Environment variables are missing! Authentication will fail.');
  }

  return createBrowserClient(url!, anonKey!)
}
