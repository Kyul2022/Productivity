import { useEffect, useRef, useState, type FormEvent, type ReactNode } from "react";
import { Link, Navigate, NavLink, Route, Routes, useLocation, useNavigate, useParams } from "react-router-dom";
import {
  acceptJoinInvitation,
  acceptPinReset,
  ApiError,
  createHabit,
  createInvitation,
  createPinReset,
  fetchHabits,
  fetchInvitation,
  fetchMe,
  fetchMembers,
  login,
  logout,
  registerCoach,
  type GroupMember,
  type Habit,
  type Me,
} from "./api";
import { validateHabitFields, type HabitFieldErrors } from "./habitValidation";
import { validateCoachRegistrationFields, type RegistrationFieldErrors } from "./registerValidation";

function Shell({ user, children }: { user: Me | null; children: ReactNode }) {
  return (
    <div className={user ? "app-shell app-shell-tabs" : "app-shell"}>
      <header className="app-header">
        <img className="brand-logo" src="/achieve-logo.svg" alt="Achieve" />
      </header>
      <main className="app-main">{children}</main>
      {user ? (
        <nav className="app-tabbar" aria-label="Sections">
          <NavLink className={({ isActive }) => (isActive ? "app-tab app-tab-active" : "app-tab")} to="/accueil">
            Accueil
          </NavLink>
          {user.role === "member" ? (
            <NavLink className={({ isActive }) => (isActive ? "app-tab app-tab-active" : "app-tab")} to="/habitudes">
              Habitudes
            </NavLink>
          ) : null}
          <NavLink className={({ isActive }) => (isActive ? "app-tab app-tab-active" : "app-tab")} to="/profil">
            Profil
          </NavLink>
        </nav>
      ) : null}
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

function HomePage({ user }: { user: Me | null }) {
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
          : "Proposez vos habitudes. Elles restent en attente jusqu'à validation par le coach."}
      </p>
      {user.role === "member" ? (
        <p>Ouvrez Habitudes pour proposer ce que vous voulez suivre.</p>
      ) : null}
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
    </section>
  );
}

function ProfilePage({
  user,
  onLoggedOut,
}: {
  user: Me | null;
  onLoggedOut: () => void;
}) {
  const navigate = useNavigate();
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");

  if (!user) {
    return <Navigate to="/connexion" replace />;
  }

  async function onLogout() {
    setPending(true);
    setError("");
    try {
      await logout();
      onLoggedOut();
      navigate("/connexion");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Déconnexion impossible.");
    } finally {
      setPending(false);
    }
  }

  return (
    <section className="hero-card">
      <h1>Profil</h1>
      <p>
        {user.displayName}
        <br />
        {user.role === "coach" ? "Coach du groupe" : "Membre du groupe"}
      </p>
      {error ? <p className="form-error">{error}</p> : null}
      <button type="button" className="secondary-button" onClick={onLogout} disabled={pending}>
        Déconnexion
      </button>
    </section>
  );
}

function statusLabel(status: Habit["status"]): string {
  if (status === "pending") return "en attente";
  if (status === "active") return "active";
  if (status === "rejected") return "refusée";
  return "archivée";
}

function habitSummary(habit: Habit): string {
  if (habit.type === "quantity") {
    return `${habit.targetValue ?? ""} ${habit.unit ?? ""}`.trim();
  }
  if (habit.type === "time") {
    return habit.targetTime ?? "";
  }
  return "Oui / non";
}

const DOMAIN_CHOICES = ["Santé", "Famille", "Sport", "Travail", "Foi", "Autre"];
const WEEKDAY_CHOICES = [
  { id: 1, short: "Lun", label: "Lundi" },
  { id: 2, short: "Mar", label: "Mardi" },
  { id: 3, short: "Mer", label: "Mercredi" },
  { id: 4, short: "Jeu", label: "Jeudi" },
  { id: 5, short: "Ven", label: "Vendredi" },
  { id: 6, short: "Sam", label: "Samedi" },
  { id: 7, short: "Dim", label: "Dimanche" },
];

function scheduleLabel(habit: Habit): string {
  if (habit.repeatMode === "daily") return "Tous les jours";
  return WEEKDAY_CHOICES.filter((day) => habit.weekdays.includes(day.id))
    .map((day) => day.short)
    .join(" ");
}

function HabitsPage({ user }: { user: Me | null }) {
  const [habits, setHabits] = useState<Habit[]>([]);
  const [domainChoice, setDomainChoice] = useState("Santé");
  const [customDomain, setCustomDomain] = useState("");
  const [name, setName] = useState("");
  const [type, setType] = useState("quantity");
  const [targetValue, setTargetValue] = useState("");
  const [unit, setUnit] = useState("");
  const [targetTime, setTargetTime] = useState("");
  const [repeatMode, setRepeatMode] = useState<"daily" | "weekdays">("daily");
  const [weekdays, setWeekdays] = useState<number[]>([1, 2, 3, 4, 5]);
  const [fieldErrors, setFieldErrors] = useState<HabitFieldErrors>({});
  const [error, setError] = useState("");
  const [pending, setPending] = useState(false);

  const domain = domainChoice === "Autre" ? customDomain : domainChoice;

  useEffect(() => {
    if (!user || user.role !== "member") return;
    fetchHabits()
      .then(setHabits)
      .catch(() => setHabits([]));
  }, [user]);

  if (!user) {
    return <Navigate to="/connexion" replace />;
  }
  if (user.role !== "member") {
    return <Navigate to="/accueil" replace />;
  }

  function toggleWeekday(day: number) {
    setWeekdays((current) =>
      current.includes(day) ? current.filter((item) => item !== day) : [...current, day].sort((a, b) => a - b),
    );
  }

  async function onSubmit(event: FormEvent) {
    event.preventDefault();
    const localErrors = validateHabitFields({
      domain,
      name,
      type,
      targetValue,
      unit,
      targetTime,
      repeatMode,
      weekdays,
    });
    setFieldErrors(localErrors);
    setError("");
    if (Object.keys(localErrors).length > 0) {
      return;
    }

    setPending(true);
    try {
      const payload = {
        domain,
        name,
        type,
        repeatMode,
        weekdays: repeatMode === "weekdays" ? weekdays : undefined,
        ...(type === "quantity"
          ? { targetValue: Number(targetValue.trim().replace(",", ".")), unit }
          : {}),
        ...(type === "time" ? { targetTime } : {}),
      };
      const created = await createHabit(payload);
      setHabits((current) => [...current, created]);
      setName("");
      setTargetValue("");
      setUnit("");
      setTargetTime("");
      setCustomDomain("");
    } catch (err) {
      if (err instanceof ApiError && Object.keys(err.fields).length > 0) {
        setFieldErrors(err.fields);
      } else {
        setError(err instanceof Error ? err.message : "Habitude impossible.");
      }
    } finally {
      setPending(false);
    }
  }

  return (
    <section className="hero-card">
      <h1>Mes habitudes</h1>
      <p>Dites ce que vous voulez suivre. Exemple : boire 1 litre d'eau, ou laisser les enfants à l'école.</p>
      <form className="stack-form" onSubmit={onSubmit} noValidate>
        <label className="field">
          Que voulez-vous suivre ?
          <input
            type="text"
            name="name"
            placeholder="Ex. Boire de l'eau"
            value={name}
            onChange={(event) => setName(event.target.value)}
            aria-invalid={fieldErrors.name ? true : undefined}
          />
          {fieldErrors.name ? <span className="field-error">{fieldErrors.name}</span> : null}
        </label>

        <fieldset className="choice-block">
          <legend>Domaine</legend>
          <div className="chip-row">
            {DOMAIN_CHOICES.map((choice) => (
              <button
                key={choice}
                type="button"
                className={domainChoice === choice ? "chip chip-active" : "chip"}
                onClick={() => setDomainChoice(choice)}
              >
                {choice}
              </button>
            ))}
          </div>
          {domainChoice === "Autre" ? (
            <label className="field">
              Autre domaine
              <input
                type="text"
                name="domain"
                value={customDomain}
                onChange={(event) => setCustomDomain(event.target.value)}
              />
            </label>
          ) : null}
          {fieldErrors.domain ? <span className="field-error">{fieldErrors.domain}</span> : null}
        </fieldset>

        <fieldset className="choice-block">
          <legend>Comment le mesurer ?</legend>
          <div className="measure-grid">
            <button
              type="button"
              className={type === "quantity" ? "measure-card measure-card-active" : "measure-card"}
              onClick={() => setType("quantity")}
            >
              <strong>Une quantité</strong>
              <span>Ex. 1 litre d'eau</span>
            </button>
            <button
              type="button"
              className={type === "time" ? "measure-card measure-card-active" : "measure-card"}
              onClick={() => setType("time")}
            >
              <strong>Une heure</strong>
              <span>Ex. se coucher à 23:00</span>
            </button>
            <button
              type="button"
              className={type === "boolean" ? "measure-card measure-card-active" : "measure-card"}
              onClick={() => setType("boolean")}
            >
              <strong>Oui ou non</strong>
              <span>Ex. laisser les enfants à l'école</span>
            </button>
          </div>
        </fieldset>

        {type === "quantity" ? (
          <>
            <label className="field">
              Combien ?
              <input
                type="text"
                name="targetValue"
                inputMode="decimal"
                placeholder="Ex. 1"
                value={targetValue}
                onChange={(event) => setTargetValue(event.target.value)}
                aria-invalid={fieldErrors.targetValue ? true : undefined}
              />
              {fieldErrors.targetValue ? <span className="field-error">{fieldErrors.targetValue}</span> : null}
            </label>
            <label className="field">
              Unité
              <input
                type="text"
                name="unit"
                placeholder="Ex. litre"
                value={unit}
                onChange={(event) => setUnit(event.target.value)}
                aria-invalid={fieldErrors.unit ? true : undefined}
              />
              {fieldErrors.unit ? <span className="field-error">{fieldErrors.unit}</span> : null}
            </label>
          </>
        ) : null}
        {type === "time" ? (
          <label className="field">
            Heure visée
            <input
              type="time"
              name="targetTime"
              value={targetTime}
              onChange={(event) => setTargetTime(event.target.value)}
              aria-invalid={fieldErrors.targetTime ? true : undefined}
            />
            {fieldErrors.targetTime ? <span className="field-error">{fieldErrors.targetTime}</span> : null}
          </label>
        ) : null}

        <fieldset className="choice-block">
          <legend>À quelle fréquence ?</legend>
          <div className="chip-row">
            <button
              type="button"
              className={repeatMode === "daily" ? "chip chip-active" : "chip"}
              onClick={() => setRepeatMode("daily")}
            >
              Tous les jours
            </button>
            <button
              type="button"
              className={repeatMode === "weekdays" ? "chip chip-active" : "chip"}
              onClick={() => setRepeatMode("weekdays")}
            >
              Certains jours
            </button>
          </div>
          {repeatMode === "weekdays" ? (
            <div className="day-row">
              {WEEKDAY_CHOICES.map((day) => (
                <button
                  key={day.id}
                  type="button"
                  className={weekdays.includes(day.id) ? "day-chip day-chip-active" : "day-chip"}
                  aria-pressed={weekdays.includes(day.id)}
                  aria-label={day.label}
                  onClick={() => toggleWeekday(day.id)}
                >
                  {day.short}
                </button>
              ))}
            </div>
          ) : null}
          {fieldErrors.weekdays ? <span className="field-error">{fieldErrors.weekdays}</span> : null}
        </fieldset>

        {error ? <p className="form-error">{error}</p> : null}
        <button type="submit" className="primary-button" disabled={pending}>
          Proposer au coach
        </button>
      </form>
      {habits.length > 0 ? (
        <ul className="habit-list">
          {habits.map((habit) => (
            <li className="habit-row" key={habit.id}>
              <p className="habit-domain">{habit.domain}</p>
              <p className="habit-name">{habit.name}</p>
              <p className="habit-meta">
                {habitSummary(habit)} · {scheduleLabel(habit)} · {statusLabel(habit.status)}
              </p>
            </li>
          ))}
        </ul>
      ) : (
        <p>Aucune habitude pour l'instant.</p>
      )}
      <p className="switch-auth">
        <Link to="/accueil">Retour à l'accueil</Link>
      </p>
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
  const sessionEpoch = useRef(0);

  function handleLoggedIn(me: Me) {
    sessionEpoch.current += 1;
    setUser(me);
  }

  function handleLoggedOut() {
    sessionEpoch.current += 1;
    setUser(null);
  }

  useEffect(() => {
    let cancelled = false;

    async function refreshSession() {
      const epoch = sessionEpoch.current;
      try {
        const me = await fetchMe();
        if (!cancelled && epoch === sessionEpoch.current) setUser(me);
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
      <Shell user={user}>
        <section className="hero-card">
          <p>Chargement…</p>
        </section>
      </Shell>
    );
  }

  return (
    <Shell user={user}>
      <Routes>
        <Route path="/" element={<WelcomePage user={user} />} />
        <Route path="/inscription" element={<RegisterPage user={user} onLoggedIn={handleLoggedIn} />} />
        <Route path="/connexion" element={<LoginPage user={user} onLoggedIn={handleLoggedIn} />} />
        <Route path="/accueil" element={<HomePage user={user} />} />
        <Route path="/habitudes" element={<HabitsPage user={user} />} />
        <Route path="/profil" element={<ProfilePage user={user} onLoggedOut={handleLoggedOut} />} />
        <Route
          path="/invitation/:token"
          element={<InvitationPage onLoggedIn={handleLoggedIn} onLoggedOut={handleLoggedOut} />}
        />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </Shell>
  );
}
