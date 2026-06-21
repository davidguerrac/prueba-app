import { type NextRequest, NextResponse } from 'next/server'
import { getSupabaseServerClient } from '@/lib/supabase/server'

// Handles the magic-link callback from Supabase.
// Exchanges the code for a session and redirects to the app.
export async function GET(request: NextRequest) {
  const { searchParams, origin } = new URL(request.url)
  const code = searchParams.get('code')
  const redirect = searchParams.get('redirect') ?? '/today'

  if (code) {
    const supabase = await getSupabaseServerClient()
    const { error } = await supabase.auth.exchangeCodeForSession(code)

    if (!error) {
      // Successful sign-in — redirect to the intended destination
      return NextResponse.redirect(`${origin}${redirect}`)
    }
  }

  // Auth failure — redirect to sign-in with error hint
  const signIn = new URL('/sign-in', origin)
  signIn.searchParams.set('error', 'auth_failed')
  return NextResponse.redirect(signIn)
}
