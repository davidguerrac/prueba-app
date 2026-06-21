// Idempotency helpers — coalesced recompute scheduling

import { getServiceClient } from './db.ts'

/**
 * Schedules (or debounces) a recompute-day job for a given user + date.
 *
 * If a pending job with the same idempotency key already exists, its
 * scheduled_for is bumped to now() + 10 minutes (debounce).
 */
export async function scheduleRecompute(
  userId: string,
  localDate: string,
  calcVersion: string,
): Promise<void> {
  const key = `${userId}:${localDate}:${calcVersion}`
  const scheduledFor = new Date(Date.now() + 10 * 60 * 1000).toISOString()
  const db = getServiceClient()

  const { error } = await db.from('job_run').upsert(
    {
      job_name: 'recompute-day',
      idempotency_key: key,
      status: 'pending',
      scheduled_for: scheduledFor,
      user_id: userId,
      metadata: { local_date: localDate, calculation_version: calcVersion },
    },
    {
      onConflict: 'idempotency_key',
      ignoreDuplicates: false, // update scheduled_for on conflict (debounce effect)
    },
  )

  if (error) throw new Error(`scheduleRecompute failed: ${error.message}`)
}

/**
 * Atomically claims a pending job_run row for processing.
 * Returns null if no claimable job exists (noop).
 *
 * Two-step claim:
 *   1. Transition status → processing (guarded by status + scheduled_for).
 *   2. Increment attempt_count in a separate update on the returned row id.
 * This avoids any dependency on a server-side RPC function and keeps the
 * increment deterministic regardless of the Supabase client version.
 */
export async function claimJob(idempotencyKey: string | null): Promise<Record<string, unknown> | null> {
  if (!idempotencyKey) return null
  const db = getServiceClient()

  const { data, error } = await db
    .from('job_run')
    .update({ status: 'processing', started_at: new Date().toISOString() })
    .eq('idempotency_key', idempotencyKey)
    .eq('status', 'pending')
    .lte('scheduled_for', new Date().toISOString())
    .select()
    .single()

  if (error || !data) return null

  const row = data as Record<string, unknown>
  const currentCount = typeof row['attempt_count'] === 'number' ? row['attempt_count'] : 0

  await db
    .from('job_run')
    .update({ attempt_count: currentCount + 1 })
    .eq('id', row['id'])

  return { ...row, attempt_count: currentCount + 1 }
}

export async function markJobSucceeded(jobId: string): Promise<void> {
  const db = getServiceClient()
  await db.from('job_run').update({
    status: 'succeeded',
    completed_at: new Date().toISOString(),
  }).eq('id', jobId)
}

export async function markJobFailed(jobId: string, errorDetail: string): Promise<void> {
  const db = getServiceClient()

  // Read current attempt count to decide whether to dead-letter
  const { data } = await db
    .from('job_run')
    .select('attempt_count')
    .eq('id', jobId)
    .single()

  const attempts = (data as { attempt_count: number } | null)?.attempt_count ?? 1
  const BACKOFF_MINUTES = [1, 5, 30, 360] // minutes for attempts 2-5
  const MAX_ATTEMPTS = 5

  if (attempts >= MAX_ATTEMPTS) {
    await db.from('job_run').update({
      status: 'dead_letter',
      completed_at: new Date().toISOString(),
      error_detail: errorDetail,
    }).eq('id', jobId)
    return
  }

  const backoffMin = BACKOFF_MINUTES[attempts - 1] ?? 360
  const nextAt = new Date(Date.now() + backoffMin * 60 * 1000).toISOString()

  await db.from('job_run').update({
    status: 'failed',
    scheduled_for: nextAt,
    error_detail: errorDetail,
  }).eq('id', jobId)
}
