import { NavLink, Outlet } from 'react-router-dom'

const nav: { to: string; label: string; end?: boolean }[] = [
  { to: '/', label: 'Accueil', end: true },
  { to: '/planner', label: 'Planner' },
  { to: '/defi', label: 'Défi' },
  { to: '/reglages', label: 'Réglages' },
]

export function AppShell() {
  return (
    <div className="shell">
      <header className="shell-header">
        <div className="brand">
          <span className="brand-mark" aria-hidden="true" />
          <span className="brand-name">Productivité</span>
        </div>
      </header>

      <main className="shell-main">
        <Outlet />
      </main>

      <nav className="shell-nav" aria-label="Navigation principale">
        {nav.map((item) => (
          <NavLink
            key={item.to}
            to={item.to}
            end={item.end}
            className={({ isActive }) =>
              isActive ? 'nav-link is-active' : 'nav-link'
            }
          >
            {item.label}
          </NavLink>
        ))}
      </nav>
    </div>
  )
}
