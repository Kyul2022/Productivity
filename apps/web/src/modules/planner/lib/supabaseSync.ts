/**
 * Chemin vers la sync Supabase (schema `planner`).
 *
 * Aujourd'hui le module Planner persiste en localStorage
 * (`infinity-planner-v1`) + IndexedDB (`infinity-images` pour le vision board).
 * Quand Auth sera branchée, appeler ces helpers avec la clé publishable —
 * jamais service_role.
 *
 * Prérequis SQL : migrations + schémas `planner` exposés dans
 * Dashboard → Settings → API → Exposed schemas.
 *
 * Mapping (état local → tables) :
 * - profile + view + year     → planner.years.payload (année courante)
 * - years[Y] (parcours ∞)     → planner.years.payload.parcours
 * - months['YYYY-MM']         → planner.months (month 1-12, payload)
 * - weeks['YYYY-MM-DD']       → planner.weeks (week_key = lundi ISO, payload)
 * - days['YYYY-MM-DD']        → planner.days (day, payload)
 * - images vision board       → Storage (à venir) ; IndexedDB en local
 */

import { isSupabaseConfigured, supabase } from '../../../lib/supabase'
import type { PlannerState } from '../types'

export type SyncStatus = 'local-only' | 'ready' | 'unavailable'

export function getPlannerSyncStatus(): SyncStatus {
  if (!isSupabaseConfigured || !supabase) return 'unavailable'
  return 'ready'
}

export function plannerClient() {
  if (!supabase) return null
  return supabase.schema('planner')
}

/**
 * Esquisse d'upsert année — no-op tant qu'il n'y a pas de session.
 * Ne bloque pas le flux localStorage.
 */
export async function pushYearToSupabase(
  userId: string,
  year: number,
  state: PlannerState,
): Promise<{ ok: boolean; reason?: string }> {
  const client = plannerClient()
  if (!client) return { ok: false, reason: 'supabase-non-configure' }

  const { data: session } = await supabase!.auth.getSession()
  if (!session.session) return { ok: false, reason: 'non-connecte' }

  const yearPayload = state.years?.[String(year)] ?? {}
  const { error } = await client.from('years').upsert(
    {
      user_id: userId,
      year,
      payload: {
        profile: state.profile,
        view: state.view,
        step: state.step,
        moisTab: state.moisTab,
        parcours: yearPayload,
      },
      updated_at: new Date().toISOString(),
    },
    { onConflict: 'user_id,year' },
  )

  if (error) return { ok: false, reason: error.message }
  return { ok: true }
}

/**
 * Esquisse push mois / semaines / jours — à câbler après Auth.
 */
export async function pushAgendaToSupabase(
  _userId: string,
  _yearId: string,
  _state: PlannerState,
): Promise<{ ok: boolean; reason?: string }> {
  if (!plannerClient()) return { ok: false, reason: 'supabase-non-configure' }
  const { data: session } = await supabase!.auth.getSession()
  if (!session.session) return { ok: false, reason: 'local-only' }
  return { ok: false, reason: 'sync-a-venir' }
}
