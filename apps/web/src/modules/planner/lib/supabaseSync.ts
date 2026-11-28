/**
 * Sync Supabase (schema `planner`) — localStorage d'abord, cloud si session.
 *
 * Mapping (état local → tables) :
 * - profile + view + year     → planner.years.payload
 * - years[Y] (parcours ∞)     → planner.years.payload.parcours
 * - months['YYYY-MM']         → planner.months (month 1-12, payload)
 * - weeks['YYYY-MM-DD']       → planner.weeks (week_key = lundi ISO, payload)
 * - days['YYYY-MM-DD']        → planner.days (day, payload)
 * - images vision board       → Storage (à venir) ; IndexedDB en local
 *
 * Prérequis : migrations + schémas `planner` exposés + Auth e-mail.
 * Client : clé publishable uniquement (jamais service_role).
 */

import { isSupabaseConfigured, supabase } from '../../../lib/supabase'
import {
  PLANNER_STORAGE_KEY,
  type PlannerState,
} from '../types'

export type SyncStatus = 'local-only' | 'ready' | 'unavailable'

let pushTimer: ReturnType<typeof setTimeout> | null = null

export function getPlannerSyncStatus(hasSession: boolean): SyncStatus {
  if (!isSupabaseConfigured || !supabase) return 'unavailable'
  if (!hasSession) return 'local-only'
  return 'ready'
}

export function plannerClient() {
  if (!supabase) return null
  return supabase.schema('planner')
}

function blankState(): PlannerState {
  return {
    v: 2,
    profile: {
      name: '',
      skin: 'rose',
      verse: true,
      started: false,
      weekLayout: 'vertical',
      devise: 'FCFA',
      owner: {},
    },
    view: 'parcours',
    step: 0,
    moisTab: 'objectifs',
    years: {},
    months: {},
    weeks: {},
    days: {},
  }
}

export function readPlannerLocal(): PlannerState {
  try {
    const raw = window.localStorage.getItem(PLANNER_STORAGE_KEY)
    if (!raw) return blankState()
    const parsed = JSON.parse(raw) as PlannerState
    if (!parsed?.profile) return blankState()
    return parsed
  } catch {
    return blankState()
  }
}

export function writePlannerLocal(state: PlannerState) {
  try {
    window.localStorage.setItem(PLANNER_STORAGE_KEY, JSON.stringify(state))
  } catch {
    /* ignore */
  }
}

function isPlannerLocalEmpty(state: PlannerState): boolean {
  return (
    !state.profile?.started &&
    Object.keys(state.years || {}).length === 0 &&
    Object.keys(state.months || {}).length === 0 &&
    Object.keys(state.weeks || {}).length === 0 &&
    Object.keys(state.days || {}).length === 0
  )
}

async function requireSessionUserId(): Promise<string | null> {
  if (!supabase) return null
  const { data } = await supabase.auth.getSession()
  return data.session?.user?.id ?? null
}

function currentYear(state: PlannerState): number {
  return state.year ?? new Date().getFullYear()
}

export async function pushYearToSupabase(
  userId: string,
  year: number,
  state: PlannerState,
): Promise<{ ok: boolean; yearId?: string; reason?: string }> {
  const client = plannerClient()
  if (!client) return { ok: false, reason: 'supabase-non-configure' }

  const sessionUid = await requireSessionUserId()
  if (!sessionUid || sessionUid !== userId) {
    return { ok: false, reason: 'non-connecte' }
  }

  const yearPayload = state.years?.[String(year)] ?? {}
  const { data, error } = await client
    .from('years')
    .upsert(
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
    .select('id')
    .single()

  if (error) return { ok: false, reason: error.message }
  return { ok: true, yearId: data.id as string }
}

export async function pushAgendaToSupabase(
  userId: string,
  yearId: string,
  year: number,
  state: PlannerState,
): Promise<{ ok: boolean; reason?: string }> {
  const client = plannerClient()
  if (!client) return { ok: false, reason: 'supabase-non-configure' }

  const sessionUid = await requireSessionUserId()
  if (!sessionUid || sessionUid !== userId) {
    return { ok: false, reason: 'local-only' }
  }

  const prefix = `${year}-`
  const monthRows = Object.entries(state.months || {})
    .filter(([k]) => k.startsWith(prefix))
    .map(([k, payload]) => {
      const month = Number(k.slice(5, 7))
      return {
        user_id: userId,
        year_id: yearId,
        month,
        payload,
        updated_at: new Date().toISOString(),
      }
    })
  if (monthRows.length > 0) {
    const { error } = await client.from('months').upsert(monthRows, {
      onConflict: 'year_id,month',
    })
    if (error) return { ok: false, reason: error.message }
  }

  const weekRows = Object.entries(state.weeks || {})
    .filter(([k]) => k.startsWith(String(year)))
    .map(([week_key, payload]) => ({
      user_id: userId,
      year_id: yearId,
      week_key,
      payload,
      updated_at: new Date().toISOString(),
    }))
  if (weekRows.length > 0) {
    const { error } = await client.from('weeks').upsert(weekRows, {
      onConflict: 'year_id,week_key',
    })
    if (error) return { ok: false, reason: error.message }
  }

  const dayRows = Object.entries(state.days || {})
    .filter(([k]) => k.startsWith(String(year)))
    .map(([day, payload]) => ({
      user_id: userId,
      year_id: yearId,
      day,
      payload,
      updated_at: new Date().toISOString(),
    }))
  if (dayRows.length > 0) {
    const { error } = await client.from('days').upsert(dayRows, {
      onConflict: 'year_id,day',
    })
    if (error) return { ok: false, reason: error.message }
  }

  return { ok: true }
}

export async function pushPlannerState(
  userId: string,
  state: PlannerState = readPlannerLocal(),
): Promise<{ ok: boolean; reason?: string }> {
  const year = currentYear(state)
  const yearRes = await pushYearToSupabase(userId, year, state)
  if (!yearRes.ok || !yearRes.yearId) {
    return { ok: false, reason: yearRes.reason }
  }
  return pushAgendaToSupabase(userId, yearRes.yearId, year, state)
}

export async function pullPlannerFromSupabase(
  userId: string,
  year?: number,
): Promise<{ ok: boolean; state?: PlannerState; reason?: string }> {
  const client = plannerClient()
  if (!client) return { ok: false, reason: 'supabase-non-configure' }

  const y = year ?? new Date().getFullYear()
  const { data: yearRow, error } = await client
    .from('years')
    .select('id, year, payload')
    .eq('user_id', userId)
    .eq('year', y)
    .maybeSingle()
  if (error) return { ok: false, reason: error.message }
  if (!yearRow) return { ok: true }

  const payload = (yearRow.payload ?? {}) as {
    profile?: PlannerState['profile']
    view?: PlannerState['view']
    step?: number
    moisTab?: string
    parcours?: Record<string, unknown>
  }

  const state = blankState()
  if (payload.profile) state.profile = { ...state.profile, ...payload.profile }
  if (payload.view) state.view = payload.view
  if (typeof payload.step === 'number') state.step = payload.step
  if (payload.moisTab) state.moisTab = payload.moisTab
  state.year = yearRow.year as number
  state.years[String(yearRow.year)] = payload.parcours ?? {}

  const yearId = yearRow.id as string

  const { data: months } = await client
    .from('months')
    .select('month, payload')
    .eq('year_id', yearId)
  for (const m of months ?? []) {
    const mm = String(m.month as number).padStart(2, '0')
    state.months[`${yearRow.year}-${mm}`] = (m.payload ?? {}) as Record<
      string,
      unknown
    >
  }

  const { data: weeks } = await client
    .from('weeks')
    .select('week_key, payload')
    .eq('year_id', yearId)
  for (const w of weeks ?? []) {
    state.weeks[w.week_key as string] = (w.payload ?? {}) as Record<
      string,
      unknown
    >
  }

  const { data: days } = await client
    .from('days')
    .select('day, payload')
    .eq('year_id', yearId)
  for (const d of days ?? []) {
    state.days[d.day as string] = (d.payload ?? {}) as Record<string, unknown>
  }

  return { ok: true, state }
}

/**
 * Au login : si local vide et cloud rempli → pull ; sinon push local.
 */
export async function syncPlannerOnAuth(userId: string): Promise<{
  ok: boolean
  pulled?: boolean
  reason?: string
}> {
  const local = readPlannerLocal()
  if (isPlannerLocalEmpty(local)) {
    const pulled = await pullPlannerFromSupabase(userId)
    if (!pulled.ok) return { ok: false, reason: pulled.reason }
    if (pulled.state && !isPlannerLocalEmpty(pulled.state)) {
      writePlannerLocal(pulled.state)
      return { ok: true, pulled: true }
    }
    return { ok: true, pulled: false }
  }
  const pushed = await pushPlannerState(userId, local)
  return pushed.ok
    ? { ok: true, pulled: false }
    : { ok: false, reason: pushed.reason }
}

export function schedulePlannerPush(userId: string | null | undefined) {
  if (!userId) return
  if (pushTimer) clearTimeout(pushTimer)
  pushTimer = setTimeout(() => {
    void pushPlannerState(userId)
  }, 1000)
}

export function watchPlannerLocalChanges(userId: string | null | undefined) {
  if (!userId) return () => {}
  const onStorage = (e: StorageEvent) => {
    if (e.key === PLANNER_STORAGE_KEY) schedulePlannerPush(userId)
  }
  // Même onglet : le boot vanilla écrit localStorage sans event storage.
  // On poll discrètement pendant que le module est monté.
  const interval = window.setInterval(() => {
    schedulePlannerPush(userId)
  }, 15000)
  window.addEventListener('storage', onStorage)
  const onHide = () => {
    if (document.hidden) void pushPlannerState(userId)
  }
  document.addEventListener('visibilitychange', onHide)
  window.addEventListener('pagehide', onHide)

  return () => {
    window.clearInterval(interval)
    window.removeEventListener('storage', onStorage)
    document.removeEventListener('visibilitychange', onHide)
    window.removeEventListener('pagehide', onHide)
  }
}
