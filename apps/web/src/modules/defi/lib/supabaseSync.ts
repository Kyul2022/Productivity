/**
 * Chemin vers la sync Supabase (schema `defi`).
 *
 * Aujourd'hui le module Défi persiste en localStorage
 * (`selah-infinity-config` / `selah-infinity-data`).
 * Quand Auth sera branchée (Réglages), appeler ces helpers
 * avec le client publishable — jamais service_role.
 *
 * Prérequis SQL : migrations + schémas `defi` exposés dans
 * Dashboard → Settings → API → Exposed schemas.
 *
 * Mapping :
 * - config  → defi.configs (title + payload)
 * - days    → defi.daily_scores (day + score + payload notes)
 * - weeks   → defi.weekly_scores (week_key + payload)
 * - jalons  → defi.progress.payload
 */

import { supabase, isSupabaseConfigured } from '../../../lib/supabase'
import type { DefiConfig, DefiData } from '../types'

export type SyncStatus = 'local-only' | 'ready' | 'unavailable'

export function getDefiSyncStatus(): SyncStatus {
  if (!isSupabaseConfigured || !supabase) return 'unavailable'
  return 'ready'
}

/** Client typé sur le schema defi (à utiliser après connexion). */
export function defiClient() {
  if (!supabase) return null
  return supabase.schema('defi')
}

/**
 * Esquisse d'upsert config — no-op tant qu'il n'y a pas de session.
 * Ne bloque pas le flux localStorage.
 */
export async function pushConfigToSupabase(
  userId: string,
  config: DefiConfig,
): Promise<{ ok: boolean; reason?: string }> {
  const client = defiClient()
  if (!client) return { ok: false, reason: 'supabase-non-configure' }

  const { data: session } = await supabase!.auth.getSession()
  if (!session.session) return { ok: false, reason: 'non-connecte' }

  const { error } = await client.from('configs').upsert(
    {
      user_id: userId,
      title: config.nomDefi,
      payload: config,
      updated_at: new Date().toISOString(),
    },
    { onConflict: 'id' },
  )

  if (error) return { ok: false, reason: error.message }
  return { ok: true }
}

/**
 * Esquisse de push progression — à câbler après Auth.
 * Pour l'instant retourne local-only.
 */
export async function pushDataToSupabase(
  _userId: string,
  _configId: string,
  _data: DefiData,
): Promise<{ ok: boolean; reason?: string }> {
  if (!defiClient()) return { ok: false, reason: 'supabase-non-configure' }
  const { data: session } = await supabase!.auth.getSession()
  if (!session.session) return { ok: false, reason: 'local-only' }
  // Implémentation complète : upsert daily_scores / weekly_scores / progress
  return { ok: false, reason: 'sync-a-venir' }
}
