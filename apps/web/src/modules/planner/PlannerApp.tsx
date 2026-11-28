import { useEffect, useRef, useState } from 'react'
import { useAuth } from '../../lib/auth'
import './planner.css'
import {
  getPlannerSyncStatus,
  syncPlannerOnAuth,
  watchPlannerLocalChanges,
} from './lib/supabaseSync'

/**
 * Port Infinity Planner (vanilla) monté dans le shell Productivité.
 * Même clé localStorage / IndexedDB que l'app standalone.
 * Sync cloud après Auth (localStorage d'abord).
 */
export function PlannerApp() {
  const hostRef = useRef<HTMLDivElement>(null)
  const { user, status: authStatus } = useAuth()
  const syncStatus = getPlannerSyncStatus(authStatus === 'authenticated')
  const [bootReady, setBootReady] = useState(
    () => authStatus !== 'loading' && authStatus !== 'authenticated',
  )
  const [bootNonce, setBootNonce] = useState(0)

  useEffect(() => {
    if (authStatus === 'loading') return

    if (authStatus !== 'authenticated' || !user?.id) {
      setBootReady(true)
      return
    }

    let cancelled = false
    let stopWatch: (() => void) | undefined

    void syncPlannerOnAuth(user.id).then((res) => {
      if (cancelled) return
      if (res.pulled) setBootNonce((n) => n + 1)
      setBootReady(true)
      stopWatch = watchPlannerLocalChanges(user.id)
    })

    return () => {
      cancelled = true
      stopWatch?.()
    }
  }, [authStatus, user?.id])

  useEffect(() => {
    if (!bootReady) return
    const host = hostRef.current
    if (!host) return

    let destroy: (() => void) | undefined
    let cancelled = false

    void import('./legacy/boot.js').then((mod) => {
      if (cancelled || !hostRef.current) return
      destroy = mod.startPlanner(hostRef.current)
      hostRef.current.dataset.sync = syncStatus
    })

    return () => {
      cancelled = true
      destroy?.()
    }
  }, [bootReady, bootNonce, syncStatus])

  return (
    <div
      className="planner-root"
      ref={hostRef}
      data-skin="rose"
      data-sync={syncStatus}
      aria-label="Infinity Planner"
    />
  )
}
