import { useState, type FormEvent } from 'react'
import { useAuth } from '../lib/auth'

type Mode = 'connexion' | 'inscription' | 'mot-de-passe'

export function Compte() {
  const auth = useAuth()
  const [mode, setMode] = useState<Mode>('connexion')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [displayName, setDisplayName] = useState('')
  const [busy, setBusy] = useState(false)
  const [message, setMessage] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)

  const resetFeedback = () => {
    setMessage(null)
    setError(null)
  }

  const onSubmit = async (e: FormEvent) => {
    e.preventDefault()
    resetFeedback()
    setBusy(true)
    try {
      if (mode === 'connexion') {
        const res = await auth.signIn(email.trim(), password)
        if (res.error) setError(res.error)
        else setMessage('Connecté. La sync Défi et Planner peut démarrer.')
      } else if (mode === 'inscription') {
        const res = await auth.signUp(
          email.trim(),
          password,
          displayName.trim() || undefined,
        )
        if (res.error) setError(res.error)
        else if (res.needsConfirmation) {
          setMessage(
            'Compte créé. Vérifie ta boîte mail pour confirmer, puis reconnecte-toi.',
          )
        } else {
          setMessage('Compte créé et connecté.')
        }
      } else {
        const res = await auth.resetPassword(email.trim())
        if (res.error) setError(res.error)
        else {
          setMessage(
            'E-mail de réinitialisation envoyé (si l’adresse existe). Ouvre le lien, puis reviens ici.',
          )
        }
      }
    } finally {
      setBusy(false)
    }
  }

  const onSignOut = async () => {
    resetFeedback()
    setBusy(true)
    const res = await auth.signOut()
    setBusy(false)
    if (res.error) setError(res.error)
    else setMessage('Déconnecté. Les données restent sur cet appareil.')
  }

  return (
    <section className="page">
      <p className="eyebrow">Compte</p>
      <h1>Connexion</h1>
      <p className="lede">
        Connecte-toi pour synchroniser Défi et Planner entre tes appareils.
        Sans compte, tout reste sur cet appareil.
      </p>

      {auth.status === 'loading' && (
        <p className="auth-hint">Chargement du compte…</p>
      )}

      {auth.status === 'unavailable' && (
        <p className="auth-feedback is-err" role="status">
          La synchronisation n’est pas disponible pour le moment. Tu peux
          continuer à utiliser l’app en local.
        </p>
      )}

      {auth.status === 'authenticated' ? (
        <div className="auth-panel">
          <p className="auth-session">
            Connecté · <strong>{auth.email}</strong>
          </p>
          <p className="auth-hint">
            Défi et Planner restent enregistrés sur l’appareil ; à chaque
            sauvegarde, une copie part vers le cloud (tes données uniquement).
          </p>
          <button
            type="button"
            className="auth-btn auth-btn-secondary"
            disabled={busy}
            onClick={() => void onSignOut()}
          >
            Se déconnecter
          </button>
        </div>
      ) : auth.status === 'anonymous' ? (
        <div className="auth-panel">
          <div className="auth-tabs" role="tablist" aria-label="Mode compte">
            {(
              [
                ['connexion', 'Connexion'],
                ['inscription', 'Inscription'],
                ['mot-de-passe', 'Mot de passe'],
              ] as const
            ).map(([id, label]) => (
              <button
                key={id}
                type="button"
                role="tab"
                aria-selected={mode === id}
                className={mode === id ? 'auth-tab is-active' : 'auth-tab'}
                onClick={() => {
                  setMode(id)
                  resetFeedback()
                }}
              >
                {label}
              </button>
            ))}
          </div>

          <form className="auth-form" onSubmit={(e) => void onSubmit(e)}>
            {mode === 'inscription' && (
              <label className="auth-field">
                <span>Prénom (optionnel)</span>
                <input
                  type="text"
                  autoComplete="nickname"
                  value={displayName}
                  onChange={(e) => setDisplayName(e.target.value)}
                  placeholder="Mireille"
                />
              </label>
            )}
            <label className="auth-field">
              <span>E-mail</span>
              <input
                type="email"
                required
                autoComplete="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="toi@exemple.com"
              />
            </label>
            {mode !== 'mot-de-passe' && (
              <label className="auth-field">
                <span>Mot de passe</span>
                <input
                  type="password"
                  required
                  minLength={6}
                  autoComplete={
                    mode === 'inscription' ? 'new-password' : 'current-password'
                  }
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Au moins 6 caractères"
                />
              </label>
            )}
            <button type="submit" className="auth-btn" disabled={busy}>
              {busy
                ? 'Patiente…'
                : mode === 'connexion'
                  ? 'Se connecter'
                  : mode === 'inscription'
                    ? 'Créer un compte'
                    : 'Envoyer le lien'}
            </button>
          </form>
        </div>
      ) : null}

      {message && (
        <p className="auth-feedback is-ok" role="status">
          {message}
        </p>
      )}
      {error && (
        <p className="auth-feedback is-err" role="alert">
          {error}
        </p>
      )}
    </section>
  )
}
