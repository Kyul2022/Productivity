import { useEffect, useState, type FormEvent, type ReactNode } from "react";
import { Link, Navigate, Route, Routes, useLocation, useNavigate, useParams } from "react-router-dom";
import {
  acceptJoinInvitation,
  acceptPinReset,
  ApiError,
  createInvitation,
  createPinReset,
  fetchInvitation,
  fetchMe,
  fetchMembers,
  login,
  logout,
  registerCoach,
  type GroupMember,
  type Me,
} from "./api";
import { validateCoachRegistrationFields, type RegistrationFieldErrors } from "./registerValidation";

function Shell({ children }: { children: ReactNode }) {
  return (
    <div className="app-shell">
      <header className="app-header">
        <img className="brand-logo" src="/achieve-logo.svg" alt="Achieve" />
      </header>
      <main className="app-main">{children}</main>
    </div>
  );
}

function PinField({
  value,
  onChange,
  autoComplete,
  error,
}: {
  value: string;
  onChange: (value: string) => void;
  autoComplete: string;
  error?: string;
}) {
  return (
    <label className="field">
      PIN
      <input
        type="password"
        name="pin"
        autoComplete={autoComplete}
        inputMode="numeric"
        pattern="[0-9]*"
        maxLength={6}
        value={value}
        onChange={(event) => onChange(event.target.value.replace(/\D/g, "").slice(0, 6))}
        aria-invalid={error ? true : undefined}
        aria-describedby={error ? "pin-error" : undefined}
      />
      {error ? (
        <span className="field-error" id="pin-error">
          {error}
        </span>
      ) : null}
    </label>
  );
}

function PhoneField({
  value,
  onChange,
  error,
}: {
  value: string;
  onChange: (value: string) => void;
  error?: string;
}) {
  return (
    <label className="field">
      Téléphone
      <input
        type="tel"
        name="phone"
        autoComplete="tel"
        inputMode="tel"
        value={value}
        onChange={(event) => onChange(event.target.value)}
        aria-invalid={error ? true : undefined}
        aria-describedby={error ? "phone-error" : undefined}
      />
      {error ? (
        <span className="field-error" id="phone-error">
          {error}
        </span>
      ) : null}
    </label>
  );
}

function WelcomePage({ user }: { user: Me | null }) {
  const navigate = useNavigate();
  if (user) {
    return <Navigate to="/accueil" replace />;
  }

  return (
    <section className="hero-card">
      <img className="brand-icon" src="/achieve-icon.svg" alt="" />
      <h1>Bienvenue sur Achieve</h1>
      <p>
        Le coach suit son groupe. Chaque membre note ses habitudes et envoie
        son bilan du jour.
      </p>
      <button type="button" className="primary-button" onClick={() => navigate("/inscription")}>
        Commencer
      </button>
    </section>
  );
}

function RegisterPage({
  user,
  onLoggedIn,
}: {
  user: Me | null;
  onLoggedIn: (user: Me) => void;
}) {
  const navigate = useNavigate();
  const [displayName, setDisplayName] = useState("");
  const [phone, setPhone] = useState("");
  const [pin, setPin] = useState("");
  const [fieldErrors, setFieldErrors] = useState<RegistrationFieldErrors>({});
  const [pending, setPending] = useState(false);

  if (user) {
    return <Navigate to="/accueil" replace />;
  }

  async function onSubmit(event: FormEvent) {
    event.preventDefault();
    const localErrors = validateCoachRegistrationFields({ displayName, phone, pin });
    setFieldErrors(localErrors);
    if (localErrors.displayName || localErrors.phone || localErrors.pin) {
      return;
    }

    setPending(true);
    try {
      const me = await registerCoach(displayName, phone, pin);
      onLoggedIn(me);
      navigate("/accueil");
    } catch (err) {
      if (err instanceof ApiError && (err.fields.displayName || err.fields.phone || err.fields.pin)) {
        setFieldErrors(err.fields);
      } else {
        setFieldErrors({
          pin: err instanceof Error ? err.message : "Inscription impossible.",
        });
      }
    } finally {
      setPending(false);
    }
  }

  return (
    <section className="hero-card">
      <img className="brand-icon" src="/achieve-icon.svg" alt="" />
      <h1>Créer un compte coach</h1>
      <p>Choisissez votre nom, votre téléphone et un PIN à 6 chiffres. Votre groupe sera créé avec votre compte.</p>
      <form className="stack-form" onSubmit={onSubmit} noValidate>
        <label className="field">
          Nom
          <input
            type="text"
            name="displayName"
            autoComplete="name"
            value={displayName}
            onChange={(event) => setDisplayName(event.target.value)}
            aria-invalid={fieldErrors.displayName ? true : undefined}
            aria-describedby={fieldErrors.displayName ? "name-error" : undefined}
          />
          {fieldErrors.displayName ? (
            <span className="field-error" id="name-error">
              {fieldErrors.displayName}
            </span>
          ) : null}
        </label>
        <PhoneField value={phone} onChange={setPhone} error={fieldErrors.phone} />
        <PinField value={pin} onChange={setPin} autoComplete="new-password" error={fieldErrors.pin} />
        <button type="submit" className="primary-button" disabled={pending}>
          Créer mon compte
        </button>
      </form>
      <p className="switch-auth">
        Déjà un compte ? <Link to="/connexion">Se connecter</Link>
      </p>
    </section>
  );
}

function LoginPage({
  user,
  onLoggedIn,
}: {
  user: Me | null;
  onLoggedIn: (user: Me) => void;
}) {
  const navigate = useNavigate();
  const location = useLocation();
  const notice = typeof location.state === "object" && location.state && "notice" in location.state
    ? String((location.state as { notice?: string }).notice ?? "")
    : "";
  const [phone, setPhone] = useState("");
  const [pin, setPin] = useState("");
  const [error, setError] = useState("");
  const [pending, setPending] = useState(false);

  if (user) {
    return <Navigate to="/accueil" replace />;
  }

  async function onSubmit(event: FormEvent) {
    event.preventDefault();
    setPending(true);
    setError("");
    try {
      const me = await login(phone, pin);
      onLoggedIn(me);
      navigate("/accueil");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Téléphone ou PIN incorrect.");
    } finally {
      setPending(false);
    }
  }

  return (
    <section className="hero-card">
      <img className="brand-icon" src="/achieve-icon.svg" alt="" />
      <h1>Connexion</h1>
      {notice ? <p>{notice}</p> : null}
      <p>Entrez votre téléphone et votre PIN à 6 chiffres.</p>
      <form className="stack-form" onSubmit={onSubmit}>
        <PhoneField value={phone} onChange={setPhone} />
        <PinField value={pin} onChange={setPin} autoComplete="current-password" />
        {error ? <p className="form-error">{error}</p> : null}
        <button type="submit" className="primary-button" disabled={pending}>
          Entrer
        </button>
      </form>
      <p className="switch-auth">
        Pas encore de compte ? <Link to="/inscription">Créer un compte coach</Link>
      </p>
    </section>
  );
}

function InviteLinkCard({ url, label }: { url: string; label: string }) {
  const [copied, setCopied] = useState(false);

  async function copyLink() {
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
    } catch {
      setCopied(false);
    }
  }

  return (
    <div>
      <p>{label}</p>
      <code className="invite-link">{url}</code>
      <button type="button" className="secondary-button" onClick={copyLink}>
        {copied ? "Lien copié" : "Copier le lien"}
      </button>
    </div>
  );
}

function HomePage({
  user,
  onLoggedOut,
}: {
  user: Me | null;
  onLoggedOut: () => void;
}) {
  const navigate = useNavigate();
  const [pending, setPending] = useState(false);
  const [inviteUrl, setInviteUrl] = useState("");
  const [resetUrl, setResetUrl] = useState("");
  const [members, setMembers] = useState<GroupMember[]>([]);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!user || user.role !== "coach") return;
    fetchMembers()
      .then(setMembers)
      .catch(() => setMembers([]));
  }, [user]);

  if (!user) {
    return <Navigate to="/connexion" replace />;
  }

  async function onLogout() {
    setPending(true);
    try {
      await logout();
      onLoggedOut();
      navigate("/connexion");
    } finally {
      setPending(false);
    }
  }

  async function onInvite() {
    setPending(true);
    setError("");
    try {
      const invitation = await createInvitation();
      setInviteUrl(invitation.url);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Invitation impossible.");
    } finally {
      setPending(false);
    }
  }

  async function onResetPin(memberId: string) {
    setPending(true);
    setError("");
    try {
      const invitation = await createPinReset(memberId);
      setResetUrl(invitation.url);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Réinitialisation impossible.");
    } finally {
      setPending(false);
    }
  }

  return (
    <section className="hero-card">
      <img className="brand-icon" src="/achieve-icon.svg" alt="" />
      <h1>Bonjour {user.displayName}</h1>
      <p>
        {user.role === "coach"
          ? "Invitez un membre de votre groupe, ou réinitialisez son PIN."
          : "Votre espace membre sera disponible après validation des habitudes."}
      </p>
      {user.role === "coach" ? (
        <div className="home-actions">
          <button type="button" className="primary-button" onClick={onInvite} disabled={pending}>
            Inviter un membre
          </button>
          {inviteUrl ? <InviteLinkCard url={inviteUrl} label="Envoyez ce lien au membre. Il expire dans 7 jours." /> : null}
          {members.length > 0 ? (
            <ul className="member-list">
              {members.map((member) => (
                <li className="member-row" key={member.id}>
                  <p className="member-name">{member.displayName}</p>
                  <button
                    type="button"
                    className="secondary-button"
                    onClick={() => onResetPin(member.id)}
                    disabled={pending}
                  >
                    Réinitialiser le PIN
                  </button>
                </li>
              ))}
            </ul>
          ) : null}
          {resetUrl ? (
            <InviteLinkCard url={resetUrl} label="Envoyez ce lien au membre pour qu'il choisisse un nouveau PIN." />
          ) : null}
          {error ? <p className="form-error">{error}</p> : null}
        </div>
      ) : null}
      <button type="button" className="secondary-button" onClick={onLogout} disabled={pending}>
        Déconnexion
      </button>
    </section>
  );
}

function InvitationPage({
  onLoggedIn,
  onLoggedOut,
}: {
  onLoggedIn: (user: Me) => void;
  onLoggedOut: () => void;
}) {
  const navigate = useNavigate();
  const { token = "" } = useParams();
  const [purpose, setPurpose] = useState<"join" | "pin_reset" | null>(null);
  const [loadError, setLoadError] = useState("");
  const [displayName, setDisplayName] = useState("");
  const [phone, setPhone] = useState("");
  const [pin, setPin] = useState("");
  const [fieldErrors, setFieldErrors] = useState<RegistrationFieldErrors>({});
  const [pending, setPending] = useState(false);

  useEffect(() => {
    fetchInvitation(token)
      .then((info) => setPurpose(info.purpose))
      .catch(() => setLoadError("Ce lien n'est plus utilisable."));
  }, [token]);

  async function onJoin(event: FormEvent) {
    event.preventDefault();
    const localErrors = validateCoachRegistrationFields({ displayName, phone, pin });
    setFieldErrors(localErrors);
    if (localErrors.displayName || localErrors.phone || localErrors.pin) {
      return;
    }
    setPending(true);
    try {
      const me = await acceptJoinInvitation(token, displayName, phone, pin);
      onLoggedIn(me);
      navigate("/accueil");
    } catch (err) {
      if (err instanceof ApiError && (err.fields.displayName || err.fields.phone || err.fields.pin)) {
        setFieldErrors(err.fields);
      } else {
        setFieldErrors({
          pin: err instanceof Error ? err.message : "Inscription impossible.",
        });
      }
    } finally {
      setPending(false);
    }
  }

  async function onReset(event: FormEvent) {
    event.preventDefault();
    if (!/^\d{6}$/.test(pin)) {
      setFieldErrors({ pin: "Le PIN doit contenir exactement 6 chiffres." });
      return;
    }
    setPending(true);
    try {
      await acceptPinReset(token, pin);
      onLoggedOut();
      navigate("/connexion", {
        replace: true,
        state: { notice: "Votre PIN a été modifié. Reconnectez-vous." },
      });
    } catch (err) {
      setFieldErrors({
        pin: err instanceof Error ? err.message : "Réinitialisation impossible.",
      });
    } finally {
      setPending(false);
    }
  }

  if (loadError) {
    return (
      <section className="hero-card">
        <img className="brand-icon" src="/achieve-icon.svg" alt="" />
        <h1>Lien inutilisable</h1>
        <p>{loadError}</p>
        <Link to="/connexion">Aller à la connexion</Link>
      </section>
    );
  }

  if (!purpose) {
    return (
      <section className="hero-card">
        <p>Chargement…</p>
      </section>
    );
  }

  if (purpose === "pin_reset") {
    return (
      <section className="hero-card">
        <img className="brand-icon" src="/achieve-icon.svg" alt="" />
        <h1>Nouveau PIN</h1>
        <p>Choisissez un PIN à 6 chiffres. L'ancien PIN ne fonctionnera plus.</p>
        <form className="stack-form" onSubmit={onReset} noValidate>
          <PinField value={pin} onChange={setPin} autoComplete="new-password" error={fieldErrors.pin} />
          <button type="submit" className="primary-button" disabled={pending}>
            Enregistrer le PIN
          </button>
        </form>
      </section>
    );
  }

  return (
    <section className="hero-card">
      <img className="brand-icon" src="/achieve-icon.svg" alt="" />
      <h1>Rejoindre le groupe</h1>
      <p>Choisissez votre nom, votre téléphone et un PIN à 6 chiffres.</p>
      <form className="stack-form" onSubmit={onJoin} noValidate>
        <label className="field">
          Nom
          <input
            type="text"
            name="displayName"
            autoComplete="name"
            value={displayName}
            onChange={(event) => setDisplayName(event.target.value)}
            aria-invalid={fieldErrors.displayName ? true : undefined}
            aria-describedby={fieldErrors.displayName ? "invite-name-error" : undefined}
          />
          {fieldErrors.displayName ? (
            <span className="field-error" id="invite-name-error">
              {fieldErrors.displayName}
            </span>
          ) : null}
        </label>
        <PhoneField value={phone} onChange={setPhone} error={fieldErrors.phone} />
        <PinField value={pin} onChange={setPin} autoComplete="new-password" error={fieldErrors.pin} />
        <button type="submit" className="primary-button" disabled={pending}>
          Rejoindre
        </button>
      </form>
    </section>
  );
}

export function App() {
  const [user, setUser] = useState<Me | null>(null);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    let cancelled = false;

    async function refreshSession() {
      try {
        const me = await fetchMe();
        if (!cancelled) setUser(me);
      } catch {
        // Keep the current session on a transient network error.
      }
    }

    refreshSession().finally(() => {
      if (!cancelled) setReady(true);
    });

    function onVisible() {
      if (document.visibilityState === "visible") {
        void refreshSession();
      }
    }

    window.addEventListener("focus", onVisible);
    document.addEventListener("visibilitychange", onVisible);
    const timer = window.setInterval(() => {
      void refreshSession();
    }, 3000);

    return () => {
      cancelled = true;
      window.removeEventListener("focus", onVisible);
      document.removeEventListener("visibilitychange", onVisible);
      window.clearInterval(timer);
    };
  }, []);

  if (!ready) {
    return (
      <Shell>
        <section className="hero-card">
          <p>Chargement…</p>
        </section>
      </Shell>
    );
  }

  return (
    <Shell>
      <Routes>
        <Route path="/" element={<WelcomePage user={user} />} />
        <Route path="/inscription" element={<RegisterPage user={user} onLoggedIn={setUser} />} />
        <Route path="/connexion" element={<LoginPage user={user} onLoggedIn={setUser} />} />
        <Route path="/accueil" element={<HomePage user={user} onLoggedOut={() => setUser(null)} />} />
        <Route
          path="/invitation/:token"
          element={<InvitationPage onLoggedIn={setUser} onLoggedOut={() => setUser(null)} />}
        />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </Shell>
  );
}
