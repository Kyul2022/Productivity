export function Accueil() {
  return (
    <section className="page page--home">
      <p className="eyebrow">Bienvenue</p>
      <h1>Un espace pour planifier et tenir le cap.</h1>
      <p className="lede">
        Productivité réunit le Planner Infinity et le Défi Selah dans une PWA
        unique, synchronisée avec Supabase.
      </p>
      <ul className="home-modules">
        <li>
          <strong>Planner</strong> — Infinity (parcours ∞, mois / semaine / jour ;
          localStorage + IndexedDB).
        </li>
        <li>
          <strong>Défi</strong> — Selah Infinity Challenge (suivi, séries, jalons ; localStorage).
        </li>
        <li>
          <strong>Réglages</strong> — profil, thème, sync.
        </li>
      </ul>
    </section>
  )
}
