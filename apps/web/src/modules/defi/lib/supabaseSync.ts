/**
 * Sync Supabase (schema `defi`) — localStorage d'abord, cloud si session.
 *
 * Mapping :
 * - config  → defi.configs (title + payload)
 * - days    → defi.daily_scores (day date + score + payload notes)
 * - weeks   → defi.weekly_scores (week_key + payload)
 * - jalons  → defi.progress.payload
 *
 * Prérequis : migrations + schémas `defi` exposés + Auth e-mail.
 * Client : clé publishable uniquement (jamais service_role).
 */

import { isSupabaseConfigured, supabase } from '../../../lib/supabase'
import { CONFIG_KEY, DATA_KEY } from '../constants'
import { emptyData, loadConfig, loadData, saveConfig, saveData } from '../storage'
import type { DefiConfig, DefiData, DayNotes } from '../types'

export type SyncStatus = 'local-only' | 'ready' | 'unavailable'

const CLOUD_CONFIG_ID_KEY = 'selah-infinity-cloud-id'

let pushTimer: ReturnType<typeof setTimeout> | null = null

export function getDefiSyncStatus(hasSession: boolean): SyncStatus {
  if (!isSupabaseConfigured || !supabase) return 'unavailable'
  if (!hasSession) return 'local-only'
  return 'ready'
}

export function defiClient() {
  if (!supabase) return null
  return supabase.schema('defi')
}

function getStoredConfigId(): string | null {
  try {
    return window.localStorage.getItem(CLOUD_CONFIG_ID_KEY)
  } catch {
    return null
  }
}

function setStoredConfigId(id: string) {
  try {
    window.localStorage.setItem(CLOUD_CONFIG_ID_KEY, id)
  } catch {
    /* ignore quota */
  }
}

function dayNumberToIso(dateDebut: string, dayNum: number): string {
  const d = new Date(`${dateDebut}T12:00:00`)
  d.setDate(d.getDate() + (dayNum - 1))
  const y = d.getFullYear()
  const m = String(d.getMonth() + 1).padStart(2, '0')
  const day = String(d.getDate()).padStart(2, '0')
  return `${y}-${m}-${day}`
}

function scoreFromNotes(notes: DayNotes): number | null {
  const vals = Object.values(notes) as number[]
  if (vals.length === 0) return null
  const sum = vals.reduce((a, b) => a + b, 0)
  return Math.round((sum / (vals.length * 3)) * 10000) / 100
}

async function requireSessionUserId(): Promise<string | null> {
  if (!supabase) return null
  const { data } = await supabase.auth.getSession()
  return data.session?.user?.id ?? null
}

/** Upsert config ; retourne l'id cloud. */
export async function pushConfigToSupabase(
  userId: string,
  config: DefiConfig,
): Promise<{ ok: boolean; configId?: string; reason?: string }> {
  const client = defiClient()
  if (!client) return { ok: false, reason: 'supabase-non-configure' }

  const sessionUid = await requireSessionUserId()
  if (!sessionUid || sessionUid !== userId) {
    return { ok: false, reason: 'non-connecte' }
  }

  const existingId = getStoredConfigId()
  if (existingId) {
    const { error } = await client
      .from('configs')
      .update({
        title: config.nomDefi,
        payload: config,
        updated_at: new Date().toISOString(),
      })
      .eq('id', existingId)
      .eq('user_id', userId)
    if (error) return { ok: false, reason: error.message }
    return { ok: true, configId: existingId }
  }

  const { data: rows, error: selErr } = await client
    .from('configs')
    .select('id')
    .eq('user_id', userId)
    .order('updated_at', { ascending: false })
    .limit(1)
  if (selErr) return { ok: false, reason: selErr.message }

  const found = rows?.[0]?.id as string | undefined
  if (found) {
    const { error } = await client
      .from('configs')
      .update({
        title: config.nomDefi,
        payload: config,
        updated_at: new Date().toISOString(),
      })
      .eq('id', found)
    if (error) return { ok: false, reason: error.message }
    setStoredConfigId(found)
    return { ok: true, configId: found }
  }

  const { data: inserted, error } = await client
    .from('configs')
    .insert({
      user_id: userId,
      title: config.nomDefi,
      payload: config,
    })
    .select('id')
    .single()
  if (error) return { ok: false, reason: error.message }
  const id = inserted.id as string
  setStoredConfigId(id)
  return { ok: true, configId: id }
}

export async function pushDataToSupabase(
  userId: string,
  configId: string,
  config: DefiConfig,
  data: DefiData,
): Promise<{ ok: boolean; reason?: string }> {
  const client = defiClient()
  if (!client) return { ok: false, reason: 'supabase-non-configure' }

  const sessionUid = await requireSessionUserId()
  if (!sessionUid || sessionUid !== userId) {
    return { ok: false, reason: 'local-only' }
  }

  const dayRows = Object.entries(data.days).map(([j, notes]) => {
    const dayNum = Number(j)
    return {
      user_id: userId,
      config_id: configId,
      day: dayNumberToIso(config.dateDebut, dayNum),
      score: scoreFromNotes(notes),
      payload: { jour: dayNum, notes },
    }
  })

  if (dayRows.length > 0) {
    const { error } = await client.from('daily_scores').upsert(dayRows, {
      onConflict: 'config_id,day',
    })
    if (error) return { ok: false, reason: error.message }
  }

  const weekRows = Object.entries(data.weeks).map(([week_key, notes]) => ({
    user_id: userId,
    config_id: configId,
    week_key,
    payload: notes,
    updated_at: new Date().toISOString(),
  }))
  if (weekRows.length > 0) {
    const { error } = await client.from('weekly_scores').upsert(weekRows, {
      onConflict: 'config_id,week_key',
    })
    if (error) return { ok: false, reason: error.message }
  }

  const { error: progErr } = await client.from('progress').upsert(
    {
      user_id: userId,
      config_id: configId,
      payload: {
        milestonesVus: data.milestonesVus ?? [],
        milestonesDates: data.milestonesDates ?? {},
      },
      updated_at: new Date().toISOString(),
    },
    { onConflict: 'config_id' },
  )
  if (progErr) return { ok: false, reason: progErr.message }

  return { ok: true }
}

export async function pullDefiFromSupabase(
  userId: string,
): Promise<{
  ok: boolean
  config?: DefiConfig
  data?: DefiData
  configId?: string
  reason?: string
}> {
  const client = defiClient()
  if (!client) return { ok: false, reason: 'supabase-non-configure' }

  const { data: rows, error } = await client
    .from('configs')
    .select('id, payload, title')
    .eq('user_id', userId)
    .order('updated_at', { ascending: false })
    .limit(1)
  if (error) return { ok: false, reason: error.message }
  const row = rows?.[0]
  if (!row) return { ok: true }

  const configId = row.id as string
  setStoredConfigId(configId)
  const payload = (row.payload ?? {}) as Partial<DefiConfig>
  const config: DefiConfig = {
    prenom: payload.prenom ?? '',
    nomDefi: payload.nomDefi ?? (row.title as string) ?? 'Mon défi',
    dateDebut: payload.dateDebut ?? new Date().toISOString().slice(0, 10),
    nbSemaines: payload.nbSemaines ?? 6,
    jeuneDebut: payload.jeuneDebut ?? null,
    jeuneFin: payload.jeuneFin ?? null,
    volets: payload.volets ?? [],
    hebdo: payload.hebdo ?? [],
  }

  const data = emptyData()

  const { data: days } = await client
    .from('daily_scores')
    .select('day, payload, score')
    .eq('config_id', configId)
  for (const d of days ?? []) {
    const p = (d.payload ?? {}) as { jour?: number; notes?: DayNotes }
    const jour = p.jour
    if (jour != null && p.notes) data.days[String(jour)] = p.notes
  }

  const { data: weeks } = await client
    .from('weekly_scores')
    .select('week_key, payload')
    .eq('config_id', configId)
  for (const w of weeks ?? []) {
    data.weeks[w.week_key as string] = (w.payload ?? {}) as DefiData['weeks'][string]
  }

  const { data: prog } = await client
    .from('progress')
    .select('payload')
    .eq('config_id', configId)
    .maybeSingle()
  if (prog?.payload) {
    const p = prog.payload as {
      milestonesVus?: number[]
      milestonesDates?: Record<string, number>
    }
    data.milestonesVus = p.milestonesVus ?? []
    data.milestonesDates = p.milestonesDates ?? {}
  }

  return { ok: true, config, data, configId }
}

/**
 * Au login : si local vide et cloud rempli → pull ; sinon push local.
 * Ne bloque jamais le flux localStorage.
 */
export async function syncDefiOnAuth(userId: string): Promise<{
  ok: boolean
  pulled?: boolean
  reason?: string
}> {
  const localConfig = loadConfig()
  const localData = loadData()
  const localEmpty = !localConfig

  if (localEmpty) {
    const pulled = await pullDefiFromSupabase(userId)
    if (!pulled.ok) return { ok: false, reason: pulled.reason }
    if (pulled.config) {
      saveConfig(pulled.config)
      if (pulled.data) saveData(pulled.data)
      return { ok: true, pulled: true }
    }
    return { ok: true, pulled: false }
  }

  const pushed = await pushConfigToSupabase(userId, localConfig)
  if (!pushed.ok || !pushed.configId) {
    return { ok: false, reason: pushed.reason }
  }
  const dataRes = await pushDataToSupabase(
    userId,
    pushed.configId,
    localConfig,
    localData,
  )
  return dataRes.ok
    ? { ok: true, pulled: false }
    : { ok: false, reason: dataRes.reason }
}

/** Debounce push après une sauvegarde locale. */
export function scheduleDefiPush(userId: string | null | undefined) {
  if (!userId) return
  if (pushTimer) clearTimeout(pushTimer)
  pushTimer = setTimeout(() => {
    void (async () => {
      const config = loadConfig()
      if (!config) return
      const pushed = await pushConfigToSupabase(userId, config)
      if (!pushed.ok || !pushed.configId) return
      await pushDataToSupabase(userId, pushed.configId, config, loadData())
    })()
  }, 800)
}

/** Écoute storage pour sync depuis un autre onglet (même origine). */
export function watchDefiLocalChanges(userId: string | null | undefined) {
  if (!userId) return () => {}
  const onStorage = (e: StorageEvent) => {
    if (e.key === CONFIG_KEY || e.key === DATA_KEY) {
      scheduleDefiPush(userId)
    }
  }
  window.addEventListener('storage', onStorage)
  return () => window.removeEventListener('storage', onStorage)
}
