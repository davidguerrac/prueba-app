// JWT extraction and user validation for user-facing Edge Functions

import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'
import { ApiError } from './errors.ts'

export interface AuthenticatedUser {
  id: string
  email: string | undefined
}

/**
 * Extracts and validates the Supabase JWT from the Authorization header.
 * Throws ApiError 401 if the token is missing, malformed, or expired.
 */
export async function extractUser(req: Request): Promise<AuthenticatedUser> {
  const authorization = req.headers.get('Authorization')
  if (!authorization?.startsWith('Bearer ')) {
    throw ApiError.unauthorized('Missing or malformed Authorization header')
  }

  const token = authorization.slice(7)
  const supabase = createClient(
    Deno.env.get('SUPABASE_URL') ?? '',
    Deno.env.get('SUPABASE_ANON_KEY') ?? '',
    { global: { headers: { Authorization: `Bearer ${token}` } } },
  )

  const { data: { user }, error } = await supabase.auth.getUser()
  if (error || !user) {
    throw ApiError.unauthorized('Invalid or expired token')
  }

  return { id: user.id, email: user.email }
}
