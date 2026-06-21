// Service-role Supabase client factory for worker functions
// NEVER use in user-facing functions — always use extractUser() + anon key there.

import { createClient, SupabaseClient } from 'https://esm.sh/@supabase/supabase-js@2'

let _client: SupabaseClient | null = null

/**
 * Returns a singleton service-role Supabase client.
 * This client bypasses RLS. Only for workers invoked by pg_cron.
 */
export function getServiceClient(): SupabaseClient {
  if (_client) return _client
  _client = createClient(
    Deno.env.get('SUPABASE_URL') ?? '',
    Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? '',
    { auth: { persistSession: false } },
  )
  return _client
}
