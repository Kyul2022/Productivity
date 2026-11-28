import { createClient, type SupabaseClient } from '@supabase/supabase-js'

const url = import.meta.env.VITE_SUPABASE_URL as string | undefined
const publishableKey = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY as
  | string
  | undefined

export const isSupabaseConfigured = Boolean(url && publishableKey)

/**
 * Client navigateur Supabase (clé publishable uniquement).
 * Les secrets service_role ne doivent jamais apparaître côté front.
 */
export const supabase: SupabaseClient | null = isSupabaseConfigured
  ? createClient(url!, publishableKey!)
  : null
