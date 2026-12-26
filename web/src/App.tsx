export function App() {
  return (
    <div className="app-shell">
      <header className="app-header">
        <img className="brand-logo" src="/achieve-logo.svg" alt="Achieve" />
      </header>
      <main className="app-main">
        <section className="hero-card">
          <img className="brand-icon" src="/achieve-icon.svg" alt="" />
          <h1>Bienvenue sur Achieve</h1>
          <p>
            Le coach suit son groupe. Chaque membre note ses habitudes et envoie
            son bilan du jour.
          </p>
          <button type="button" className="primary-button">
            Commencer
          </button>
        </section>
      </main>
    </div>
  );
}
