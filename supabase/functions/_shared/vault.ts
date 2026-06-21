// Supabase Vault secret retrieval for Edge Functions

import { getServiceClient } from './db.ts'

/**
 * Retrieves a decrypted secret from Supabase Vault by name.
 * Throws if the secret is not found.
 */
export async function getSecret(name: string): Promise<string> {
  const db = getServiceClient()
  const { data, error } = await db
    .from('vault.decrypted_secrets')
    .select('decrypted_secret')
    .eq('name', name)
    .single()

  if (error || !data) {
    throw new Error(`Vault secret '${name}' not found: ${error?.message ?? 'no data'}`)
  }

  return data.decrypted_secret as string
}
