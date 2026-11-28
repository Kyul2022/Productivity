import { isSupabaseConfigured, supabase } from '../lib/supabase'

export function Reglages() {
  const url = import.meta.env.VITE_SUPABASE_URL as string | undefined

  return (
    <section className="page">
      <p className="eyebrow">Compte</p>
      <h1>Réglages</h1>
      <p className="lede">
        Connexion, profil et préférences — stubs pour l’auth Supabase.
      </p>
      <dl className="settings-list">
        <div>
          <dt>Supabase</dt>
          <dd>
            {isSupabaseConfigured && supabase
              ? `Connecté · ${url?.replace(/^https?:\/\//, '')}`
              : 'Non configuré — renseigner .env (voir .env.example)'}
          </dd>
        </div>
        <div>
          <dt>Auth</dt>
          <dd>Bientôt — e-mail / OAuth</dd>
        </div>
        <div>
          <dt>Thème</dt>
          <dd>Shell forêt · clair à venir</dd>
        </div>
      </dl>
    </section>
  )
}
