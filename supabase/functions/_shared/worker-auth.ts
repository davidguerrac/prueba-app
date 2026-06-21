// Worker invocation secret validation
// Called at the top of every worker Edge Function.

import { ApiError } from './errors.ts'
import { getSecret } from './vault.ts'

/**
 * Validates the Authorization header against the worker_invocation_secret
 * stored in Vault. Throws ApiError 403 if invalid.
 *
 * pg_cron sends the secret as a Bearer token via pg_net.
 */
export async function validateWorkerSecret(req: Request): Promise<void> {
  const authorization = req.headers.get('Authorization')
  if (!authorization?.startsWith('Bearer ')) {
    throw ApiError.forbidden('Worker invocation requires Authorization header')
  }

  const provided = authorization.slice(7)
  const expected = await getSecret('worker_invocation_secret')

  if (provided !== expected) {
    throw ApiError.forbidden('Invalid worker invocation secret')
  }
}
