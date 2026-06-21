/**
 * Hand-written base database types.
 *
 * IMPORTANT: After running `supabase gen types typescript --project-id <id>`,
 * replace this file with the generated output. The generated `Database` type
 * is the single source of truth for all table row shapes.
 *
 * Run: supabase gen types typescript --project-id <id> > packages/types/src/database.ts
 */

// Placeholder export so the module compiles before generation.
// Replace with generated types after first `supabase db push`.
export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export type IriModeEnum = 'calibration' | 'transition' | 'goal'
export type IriComponentEnum =
  | 'composition'
  | 'strength'
  | 'sleep_recovery'
  | 'cardio'
  | 'habits'

// This type will be replaced by supabase gen types output.
// Keeping it minimal so packages that import it compile now.
export interface Database {
  public: {
    Tables: Record<string, {
      Row: Record<string, unknown>
      Insert: Record<string, unknown>
      Update: Record<string, unknown>
    }>
    Views: Record<string, never>
    Functions: Record<string, never>
    Enums: {
      iri_mode: IriModeEnum
      iri_component: IriComponentEnum
    }
  }
}
