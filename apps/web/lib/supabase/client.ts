import { createBrowserClient } from '@supabase/ssr'
import type { Database } from '@athleteos/types'

// Browser Supabase client — uses publishable anon key only.
// Safe to include in the browser bundle.
// Used for: auth.signIn, auth.signOut, auth.getSession,
//           real-time subscriptions, and direct Data API reads through RLS.
let client: ReturnType<typeof createBrowserClient<Database>> | null = null

export function getSupabaseBrowserClient() {
  if (client) return client
  client = createBrowserClient<Database>(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
  )
  return client
}
