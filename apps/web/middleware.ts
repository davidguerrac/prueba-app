import { type NextRequest, NextResponse } from 'next/server'
import { updateSupabaseSession } from '@/lib/supabase/middleware'

// Routes that require authentication but NOT a complete profile
const ONBOARDING_ROUTES = ['/onboarding']

// Public routes — no authentication required
const PUBLIC_ROUTES = ['/sign-in', '/auth/callback']

export async function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl

  // Allow public routes and static assets through immediately
  if (
    PUBLIC_ROUTES.some((r) => pathname.startsWith(r)) ||
    pathname.startsWith('/_next') ||
    pathname.startsWith('/favicon')
  ) {
    return NextResponse.next()
  }

  // Demo mode: bypass auth so the dashboard is visible with mock data
  if (process.env.NEXT_PUBLIC_DEMO === 'true') {
    return NextResponse.next()
  }

  const { supabaseResponse, user } = await updateSupabaseSession(request)

  // No valid session — redirect to sign-in
  if (!user) {
    const signIn = new URL('/sign-in', request.url)
    signIn.searchParams.set('redirect', pathname)
    return NextResponse.redirect(signIn)
  }

  // Onboarding routes only require authentication (no profile check)
  if (ONBOARDING_ROUTES.some((r) => pathname.startsWith(r))) {
    return supabaseResponse
  }

  // Root redirect — Next.js will redirect based on session state in page.tsx
  return supabaseResponse
}

export const config = {
  matcher: [
    /*
     * Match all request paths except:
     * - _next/static (static files)
     * - _next/image (image optimization files)
     * - favicon.ico (favicon file)
     * - api routes (handled separately)
     */
    '/((?!_next/static|_next/image|favicon.ico|api/).*)',
  ],
}
