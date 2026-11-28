import { usePwaInstall } from '../hooks/usePwaInstall'

type Props = {
  /** Compact block under hub tiles vs settings section */
  variant?: 'hub' | 'settings'
}

export function InstallApp({ variant = 'hub' }: Props) {
  const { canPrompt, installed, iosHint, promptInstall } = usePwaInstall()

  if (installed) {
    if (variant === 'settings') {
      return (
        <div className="install-app install-app--done">
          <p className="install-app-title">Application</p>
          <p className="install-app-text">
            Productivité est déjà installée sur cet appareil.
          </p>
        </div>
      )
    }
    return null
  }

  if (canPrompt) {
    return (
      <div className={`install-app install-app--${variant}`}>
        {variant === 'settings' ? (
          <p className="install-app-title">Application</p>
        ) : null}
        <p className="install-app-text">
          Installez Productivité pour l’ouvrir comme une app, hors du navigateur.
        </p>
        <button
          type="button"
          className="install-app-btn"
          onClick={() => {
            void promptInstall()
          }}
        >
          Installer l’application
        </button>
      </div>
    )
  }

  if (iosHint) {
    return (
      <div className={`install-app install-app--${variant}`}>
        {variant === 'settings' ? (
          <p className="install-app-title">Application</p>
        ) : null}
        <p className="install-app-text">
          Sur iPhone ou iPad : touchez <strong>Partager</strong>, puis{' '}
          <strong>Sur l’écran d’accueil</strong>.
        </p>
      </div>
    )
  }

  if (variant === 'settings') {
    return (
      <div className="install-app install-app--settings">
        <p className="install-app-title">Application</p>
        <p className="install-app-text">
          Quand l’installation est disponible, un bouton apparaît ici et sur
          l’accueil. Sinon, utilisez le menu du navigateur (« Installer
          l’application » ou équivalent).
        </p>
      </div>
    )
  }

  return null
}
