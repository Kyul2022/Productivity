import { useEffect, useRef } from 'react'
import './planner.css'
import { getPlannerSyncStatus } from './lib/supabaseSync'

/**
 * Port Infinity Planner (vanilla) monté dans le shell Productivité.
 * Même clé localStorage / IndexedDB que l'app standalone.
 */
export function PlannerApp() {
  const hostRef = useRef<HTMLDivElement>(null)
  const syncStatus = getPlannerSyncStatus()

  useEffect(() => {
    const host = hostRef.current
    if (!host) return

    let destroy: (() => void) | undefined
    let cancelled = false

    void import('./legacy/boot.js').then((mod) => {
      if (cancelled || !hostRef.current) return
      destroy = mod.startPlanner(hostRef.current)
      // Indicateur discret sync (data-attr pour debug / futurs réglages)
      hostRef.current.dataset.sync = syncStatus
    })

    return () => {
      cancelled = true
      destroy?.()
    }
  }, [syncStatus])

  return (
    <div
      className="planner-root"
      ref={hostRef}
      data-skin="rose"
      aria-label="Infinity Planner"
    />
  )
}
