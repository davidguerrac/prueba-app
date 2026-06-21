// Shared response helpers for AthleteOS Edge Functions

const APP_URL = Deno.env.get('NEXT_PUBLIC_APP_URL') ?? 'http://localhost:3000'

export const corsHeaders = {
  'Access-Control-Allow-Origin': APP_URL,
  'Access-Control-Allow-Headers': 'authorization, content-type, idempotency-key',
  'Access-Control-Allow-Methods': 'GET, POST, PATCH, DELETE, OPTIONS',
}

export function json(data: unknown, status = 200): Response {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      'Content-Type': 'application/json',
      ...corsHeaders,
    },
  })
}

export function methodNotAllowed(): Response {
  return json({ error: { code: 'METHOD_NOT_ALLOWED', message: 'Method not allowed' } }, 405)
}

export function noContent(): Response {
  return new Response(null, { status: 204, headers: corsHeaders })
}
