import { redirect } from 'next/navigation'
import { getSupabaseServerClient } from '@/lib/supabase/server'
import { BottomNav } from '@/components/layout/BottomNav'

// Layout for authenticated app routes.
// Enforces authentication and redirects to onboarding if profile is incomplete.
export default async function AppLayout({ children }: { children: React.ReactNode }) {
  // Demo mode: render the layout directly with mock data, no auth required
  if (process.env.NEXT_PUBLIC_DEMO === 'true') {
    return (
      <div className="flex min-h-screen flex-col">
        <main className="flex-1 pb-20">{children}</main>
        <BottomNav />
      </div>
    )
  }

  const supabase = await getSupabaseServerClient()
  const { data: { user } } = await supabase.auth.getUser()

  if (!user) {
    redirect('/sign-in')
  }

  const { data: profileRow } = await supabase
    .from('user_profile')
    .select('onboarding_completed_at, display_name')
    .eq('id', user.id)
    .single()

  const profile = profileRow as { onboarding_completed_at: string | null; display_name: string | null } | null

  if (!profile?.onboarding_completed_at) {
    redirect('/onboarding')
  }

  return (
    <div className="flex min-h-screen flex-col">
      <main className="flex-1 pb-20">{children}</main>
      <BottomNav />
    </div>
  )
}
