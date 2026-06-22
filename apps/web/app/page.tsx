import { redirect } from 'next/navigation'
import { getSupabaseServerClient } from '@/lib/supabase/server'

// Root route: redirect to /today if authenticated, /sign-in otherwise.
// Profile check happens in middleware for app routes.
export default async function RootPage() {
  const supabase = await getSupabaseServerClient()
  const { data: { user } } = await supabase.auth.getUser()

  if (!user) {
    redirect('/sign-in')
  }

  // Check whether onboarding is complete
  const { data: profileRow } = await supabase
    .from('user_profile')
    .select('onboarding_completed_at')
    .eq('id', user.id)
    .single()

  const profile = profileRow as { onboarding_completed_at: string | null } | null

  if (!profile?.onboarding_completed_at) {
    redirect('/onboarding')
  }

  redirect('/today')
}
