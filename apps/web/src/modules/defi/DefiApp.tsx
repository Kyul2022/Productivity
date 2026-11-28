import { useEffect, useMemo, useState } from 'react'
import { useAuth } from '../../lib/auth'
import { Confetti } from './components/Confetti'
import {
  APP_NAME,
  ENCOURAGEMENTS,
  JOURS_FR,
  JOURS_FR_LONG,
  MILESTONES,
  SEUIL_REUSSITE,
} from './constants'
import { addDays, formatCourt, formatDateFR, parseISO } from './dates'
import {
  getDefiSyncStatus,
  scheduleDefiPush,
  syncDefiOnAuth,
  watchDefiLocalChanges,
} from './lib/supabaseSync'
import {
  loadConfig,
  loadData,
  lireLienPreset,
  saveConfig as persistConfig,
  saveData as persistData,
} from './storage'
import { S } from './styles'
import type {
  DefiConfig,
  DefiData,
  Milestone,
  NoteVal,
  Semaine,
} from './types'
import { AccueilView } from './views/AccueilView'
import { CalendrierView } from './views/CalendrierView'
import { DefiReglages } from './views/DefiReglages'
import { RecompensesView } from './views/RecompensesView'
import { SuiviView } from './views/SuiviView'

type Vue = 'accueil' | 'suivi' | 'calendrier' | 'recompenses'

const NAV: { id: Vue; label: string }[] = [
  { id: 'accueil', label: 'Accueil' },
  { id: 'suivi', label: 'Suivi' },
  { id: 'calendrier', label: 'Calendrier' },
  { id: 'recompenses', label: 'Récompenses' },
]

export function DefiApp() {
  const { user, status: authStatus } = useAuth()
  const [config, setConfig] = useState<DefiConfig | null>(null)
  const [data, setData] = useState<DefiData | null>(null)
  const [loading, setLoading] = useState(true)
  const [jour, setJour] = useState(1)
  const [saving, setSaving] = useState(false)
  const [vue, setVue] = useState<Vue>('accueil')
  const [reglages, setReglages] = useState(false)
  const [celebration, setCelebration] = useState<Milestone | null>(null)
  const [partage, setPartage] = useState<string | null>(null)
  const [copie, setCopie] = useState(false)
  const [preset] = useState(() => lireLienPreset())
  const syncStatus = getDefiSyncStatus(authStatus === 'authenticated')

  useEffect(() => {
    const c = loadConfig()
    if (c) setConfig(c)
    setData(loadData())
    setLoading(false)
  }, [])

  useEffect(() => {
    if (authStatus !== 'authenticated' || !user?.id) return
    let cancelled = false
    void syncDefiOnAuth(user.id).then((res) => {
      if (cancelled || !res.ok || !res.pulled) return
      const c = loadConfig()
      if (c) setConfig(c)
      setData(loadData())
    })
    const stop = watchDefiLocalChanges(user.id)
    return () => {
      cancelled = true
      stop()
    }
  }, [authStatus, user?.id])

  const volets = config?.volets || []
  const hebdo = config?.hebdo || []
  const dateDebut = config ? parseISO(config.dateDebut) : null
  const nbSemaines = config ? config.nbSemaines : 6
  const nbJours = nbSemaines * 7

  const semaines: Semaine[] = useMemo(() => {
    if (!dateDebut) return []
    return Array.from({ length: nbSemaines }, (_, i) => {
      const debut = addDays(dateDebut, i * 7)
      const fin = addDays(debut, 6)
      return {
        id: `S${i + 1}`,
        label: `Semaine ${i + 1} · ${formatCourt(debut)}–${formatCourt(fin)}`,
        jDebut: i * 7 + 1,
        jFin: i * 7 + 7,
      }
    })
  }, [config, dateDebut, nbSemaines])

  const dateDuJour = (j: number) => addDays(dateDebut!, j - 1)

  const numJourAujourdhui = () => {
    if (!dateDebut) return 1
    const t = new Date()
    t.setHours(0, 0, 0, 0)
    const d0 = new Date(dateDebut)
    d0.setHours(0, 0, 0, 0)
    const diff = Math.round((t.getTime() - d0.getTime()) / 86400000) + 1
    if (diff < 1) return 1
    if (diff > nbJours) return nbJours
    return diff
  }

  useEffect(() => {
    if (config) setJour(numJourAujourdhui())
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [config])

  const jeuneActif = (j: number) => {
    if (!config || !config.jeuneDebut || !config.jeuneFin) return false
    return j >= config.jeuneDebut && j <= config.jeuneFin
  }

  const semainePourJour = (j: number) =>
    semaines.find((s) => j >= s.jDebut && j <= s.jFin) || semaines[0]

  const itemsDuJour = (j: number) =>
    volets.flatMap((v) =>
      v.items
        .filter((i) => !i.jeuneSeulement || jeuneActif(j))
        .map((i) => i.id),
    )

  const save = (next: DefiData) => {
    setData(next)
    setSaving(true)
    persistData(next)
    scheduleDefiPush(user?.id)
    setTimeout(() => setSaving(false), 250)
  }

  const saveConfig = (next: DefiConfig) => {
    setConfig(next)
    persistConfig(next)
    scheduleDefiPush(user?.id)
    setReglages(false)
  }

  const noterJour = (j: number, itemId: string, val: NoteVal) => {
    if (!data) return
    const day = { ...(data.days[j] || {}) }
    if (day[itemId] === val) delete day[itemId]
    else day[itemId] = val
    save({ ...data, days: { ...data.days, [j]: day } })
  }

  const noterSemaine = (semId: string, itemId: string, val: NoteVal) => {
    if (!data) return
    const w = { ...(data.weeks[semId] || {}) }
    if (w[itemId] === val) delete w[itemId]
    else w[itemId] = val
    save({ ...data, weeks: { ...data.weeks, [semId]: w } })
  }

  const scoreDuJour = (j: number): number | null => {
    const day = data?.days?.[j]
    if (!day || Object.keys(day).length === 0) return null
    const ids = itemsDuJour(j)
    if (ids.length === 0) return null
    const total = ids.reduce((s, id) => s + (day[id] ?? 0), 0)
    return Math.round((total / (ids.length * 3)) * 100)
  }

  const courbe = useMemo(
    () =>
      data && dateDebut
        ? Array.from({ length: nbJours }, (_, i) => ({
            j: i + 1,
            score: scoreDuJour(i + 1),
          }))
        : [],
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [data, config],
  )

  const { streakActuel, meilleureSerie } = useMemo(() => {
    if (!data || !dateDebut) return { streakActuel: 0, meilleureSerie: 0 }
    let best = 0
    let courant = 0
    for (let j = 1; j <= nbJours; j++) {
      const s = scoreDuJour(j)
      if (s !== null && s >= SEUIL_REUSSITE) {
        courant++
        best = Math.max(best, courant)
      } else courant = 0
    }
    let j = Math.min(numJourAujourdhui(), nbJours)
    while (j >= 1 && scoreDuJour(j) === null) j--
    let actuel = 0
    while (j >= 1) {
      const s = scoreDuJour(j)
      if (s !== null && s >= SEUIL_REUSSITE) {
        actuel++
        j--
      } else break
    }
    return { streakActuel: actuel, meilleureSerie: best }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [data, config])

  useEffect(() => {
    if (!data) return
    const vus = data.milestonesVus || []
    const nouveaux = MILESTONES.filter(
      (m) => meilleureSerie >= m.n && !vus.includes(m.n),
    )
    if (nouveaux.length > 0) {
      const dernier = nouveaux[nouveaux.length - 1]
      const dates = { ...(data.milestonesDates || {}) }
      nouveaux.forEach((m) => {
        dates[m.n] = numJourAujourdhui()
      })
      setCelebration(dernier)
      save({
        ...data,
        milestonesVus: [...vus, ...nouveaux.map((m) => m.n)],
        milestonesDates: dates,
      })
      const t = setTimeout(() => setCelebration(null), 3200)
      return () => clearTimeout(t)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [meilleureSerie])

  const partagerBilan = (j: number) => {
    if (!config || !data || !dateDebut) return
    const date = dateDuJour(j)
    const dayData = data.days[j] || {}
    const sem = semainePourJour(j)
    const semData = data.weeks[sem.id] || {}
    const score = scoreDuJour(j)
    const sym = (v: number | undefined) =>
      v === 3 ? '🟢' : v === 1 ? '🟠' : v === 0 ? '🔴' : '⚪'
    const lignes = [
      `✨ Bilan Jour ${j} — ${JOURS_FR[date.getDay()]} ${formatDateFR(date)} ✨`,
      `Score : ${score === null ? '—' : score + '/100'}`,
      `Série en cours : ${streakActuel} jour${streakActuel > 1 ? 's' : ''}`,
      '',
    ]
    volets.forEach((v) => {
      lignes.push(`*${v.nom}*`)
      v.items
        .filter((i) => !i.jeuneSeulement || jeuneActif(j))
        .forEach((i) => lignes.push(`${sym(dayData[i.id])} ${i.label}`))
      lignes.push('')
    })
    if (hebdo.length > 0) {
      lignes.push(`*Hebdo — ${sem.label}*`)
      hebdo.forEach((h) => lignes.push(`${sym(semData[h.id])} ${h.label}`))
    }
    lignes.push(
      '',
      `${config.nomDefi}${config.prenom ? ' · ' + config.prenom : ''}`,
    )
    const texte = lignes.join('\n')
    setCopie(false)
    if (typeof navigator !== 'undefined' && navigator.share) {
      navigator.share({ text: texte }).catch((e: unknown) => {
        if (e && typeof e === 'object' && 'name' in e && e.name === 'AbortError')
          return
        setPartage(texte)
      })
    } else {
      setPartage(texte)
    }
  }

  const copierBilan = async () => {
    if (!partage) return
    try {
      await navigator.clipboard.writeText(partage)
      setCopie(true)
    } catch {
      const ta = document.getElementById(
        'bilan-texte',
      ) as HTMLTextAreaElement | null
      if (ta) {
        ta.focus()
        ta.select()
        try {
          setCopie(document.execCommand('copy'))
        } catch {
          setCopie(false)
        }
      }
    }
  }

  if (loading || !data) {
    return (
      <div
        className="defi-root"
        style={{
          ...S.page,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        <div style={S.chargement}>Selah…</div>
      </div>
    )
  }

  if (!config || reglages) {
    return (
      <div className="defi-root">
        <DefiReglages
          config={config}
          preset={!config ? preset : null}
          onSave={saveConfig}
          onCancel={config ? () => setReglages(false) : null}
        />
      </div>
    )
  }

  const jourAuj = Math.min(numJourAujourdhui(), nbJours)
  const initiale = (config.prenom || 'S').trim().charAt(0).toUpperCase()

  return (
    <div className="defi-root" style={S.page}>
      {celebration && (
        <Confetti
          milestone={celebration}
          onClose={() => setCelebration(null)}
        />
      )}
      {partage && (
        <div
          onClick={() => setPartage(null)}
          role="presentation"
          style={{
            position: 'fixed',
            inset: 0,
            background: 'rgba(40,30,20,0.55)',
            zIndex: 1000,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: 16,
          }}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            role="dialog"
            aria-label="Bilan à partager"
            style={{
              background: '#FFFDF8',
              borderRadius: 18,
              padding: 18,
              width: '100%',
              maxWidth: 420,
              maxHeight: '88vh',
              display: 'flex',
              flexDirection: 'column',
              gap: 10,
            }}
          >
            <div
              style={{
                fontFamily: "'Jost', sans-serif",
                fontSize: 15,
                fontWeight: 600,
                color: '#4A3826',
              }}
            >
              Ton bilan est prêt
            </div>
            <textarea
              id="bilan-texte"
              readOnly
              value={partage}
              onFocus={(e) => e.target.select()}
              style={{
                flex: 1,
                minHeight: 200,
                resize: 'none',
                borderRadius: 10,
                border: '1px solid #E4D9C4',
                padding: 10,
                fontFamily: "'Jost', sans-serif",
                fontSize: 13,
                color: '#4A3826',
                background: '#FFF',
              }}
            />
            <button
              type="button"
              onClick={copierBilan}
              style={{
                padding: '12px 16px',
                borderRadius: 12,
                border: 'none',
                background: '#4A3826',
                color: '#FFF',
                fontFamily: "'Jost', sans-serif",
                fontSize: 14,
                fontWeight: 500,
                cursor: 'pointer',
              }}
            >
              {copie
                ? 'Copié — colle-le dans WhatsApp'
                : 'Copier le bilan'}
            </button>
            <a
              href={
                'https://wa.me/?text=' + encodeURIComponent(partage)
              }
              target="_blank"
              rel="noopener noreferrer"
              style={{
                textAlign: 'center',
                padding: '12px 16px',
                borderRadius: 12,
                background: '#25D366',
                color: '#FFF',
                fontFamily: "'Jost', sans-serif",
                fontSize: 14,
                fontWeight: 500,
                textDecoration: 'none',
              }}
            >
              Ouvrir WhatsApp
            </a>
            <button
              type="button"
              onClick={() => setPartage(null)}
              style={{
                padding: 8,
                border: 'none',
                background: 'transparent',
                color: '#9C8A6E',
                fontFamily: "'Jost', sans-serif",
                fontSize: 13,
                cursor: 'pointer',
              }}
            >
              Fermer
            </button>
          </div>
        </div>
      )}

      <div style={S.wrap}>
        <header style={S.headerBar}>
          <div>
            <div style={S.eyebrow}>{APP_NAME}</div>
            {vue === 'accueil' ? (
              <>
                <h1 style={S.h1}>Bonjour {config.prenom || ''}</h1>
                <p style={S.sousTitre}>
                  {JOURS_FR_LONG[dateDuJour(jourAuj).getDay()]}{' '}
                  {formatDateFR(dateDuJour(jourAuj))} · {config.nomDefi}
                </p>
              </>
            ) : (
              <>
                <h1 style={S.h1}>{config.nomDefi}</h1>
                <p style={S.sousTitre}>
                  Du {formatDateFR(dateDebut!)} au{' '}
                  {formatDateFR(addDays(dateDebut!, nbJours - 1))}
                </p>
              </>
            )}
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <div style={S.avatar}>{initiale}</div>
            <button
              type="button"
              onClick={() => setReglages(true)}
              style={S.reglagesBtn}
              aria-label="Réglages du défi"
            >
              ⚙
            </button>
          </div>
        </header>

        <nav style={S.tabs} aria-label="Navigation du défi">
          {NAV.map((n) => (
            <button
              key={n.id}
              type="button"
              onClick={() => setVue(n.id)}
              style={{
                ...S.tabBtn,
                ...(vue === n.id ? S.tabActif : {}),
              }}
            >
              {n.label}
            </button>
          ))}
        </nav>

        {vue === 'accueil' && (
          <AccueilView
            jourAuj={jourAuj}
            scoreDuJour={scoreDuJour}
            itemsDuJour={itemsDuJour}
            data={data}
            streakActuel={streakActuel}
            meilleureSerie={meilleureSerie}
            encouragement={ENCOURAGEMENTS[(jourAuj - 1) % ENCOURAGEMENTS.length]}
            onAllerSuivi={() => {
              setJour(jourAuj)
              setVue('suivi')
            }}
            onAllerCalendrier={() => setVue('calendrier')}
            onAllerRecompenses={() => setVue('recompenses')}
          />
        )}

        {vue === 'suivi' && (
          <SuiviView
            jour={jour}
            setJour={setJour}
            nbJours={nbJours}
            dateDuJour={dateDuJour}
            scoreDuJour={scoreDuJour}
            data={data}
            semainePourJour={semainePourJour}
            semaines={semaines}
            jeuneActif={jeuneActif}
            volets={volets}
            hebdo={hebdo}
            onNoterJour={(id, val) => noterJour(jour, id, val)}
            onNoterSemaine={noterSemaine}
            onPartager={() => partagerBilan(jour)}
            courbe={courbe}
            saving={saving}
            streakActuel={streakActuel}
            meilleureSerie={meilleureSerie}
            encouragement={ENCOURAGEMENTS[(jour - 1) % ENCOURAGEMENTS.length]}
          />
        )}

        {vue === 'calendrier' && (
          <CalendrierView
            semaines={semaines}
            dateDebut={dateDebut!}
            nbJours={nbJours}
            jourActif={jour}
            scoreDuJour={scoreDuJour}
            onSelectJour={(j) => {
              setJour(j)
              setVue('suivi')
            }}
          />
        )}

        {vue === 'recompenses' && (
          <RecompensesView
            meilleureSerie={meilleureSerie}
            streakActuel={streakActuel}
            milestonesDates={data.milestonesDates || {}}
            dateDuJour={dateDuJour}
          />
        )}

        <p style={S.syncHint}>
          Stockage : appareil
          {syncStatus === 'ready'
            ? ' · sync cloud active'
            : syncStatus === 'local-only'
              ? ' · connecte-toi dans Réglages pour sync'
              : syncStatus === 'unavailable'
                ? ' · Supabase non configuré'
                : ''}
        </p>

        <footer style={S.footer}>
          « Le feu brûlera continuellement sur l&apos;autel, il ne
          s&apos;éteindra point. » — Lévitique 6:13
        </footer>
      </div>
    </div>
  )
}
