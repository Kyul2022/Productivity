import { useEffect, useRef, useState, type FormEvent, type ReactNode } from "react";
import { Link, Navigate, NavLink, Route, Routes, useLocation, useNavigate, useParams, useSearchParams } from "react-router-dom";
import {
  acceptJoinInvitation,
  acceptPinReset,
  ApiError,
  createHabit,
  createInvitation,
  createPinReset,
  deleteHabit,
  fetchHabits,
  fetchInvitation,
  fetchMe,
  fetchMemberHabits,
  fetchMemberReport,
  fetchMemberScore,
  fetchMembers,
  fetchMyScore,
  fetchTodayReport,
  fetchTracker,
  login,
  logout,
  registerCoach,
  rejectHabit,
  saveTodayEntry,
  submitTodayReport,
  validateHabit,
  type GroupMember,
  type Habit,
  type Me,
  type MemberReport,
  type ScoreSummary,
  type TodayHabit,
  type TodayReport,
  type TrackerMember,
  type TrackerWeek,
} from "./api";
import { validateHabitFields, type HabitFieldErrors } from "./habitValidation";
import { validateCoachRegistrationFields, type RegistrationFieldErrors } from "./registerValidation";
import { isIosDevice, isStandaloneDisplay, type BeforeInstallPromptEvent } from "./installPwa";

function InstallAppOption() {
  const [deferredPrompt, setDeferredPrompt] = useState<BeforeInstallPromptEvent | null>(null);
  const [installed, setInstalled] = useState(false);
  const [hint, setHint] = useState("");
  const ios = isIosDevice();

  useEffect(() => {
    setInstalled(isStandaloneDisplay());

    function onPrompt(event: Event) {
      event.preventDefault();
      setDeferredPrompt(event as BeforeInstallPromptEvent);
    }

    function onInstalled() {
      setInstalled(true);
      setDeferredPrompt(null);
      setHint("");
    }

    window.addEventListener("beforeinstallprompt", onPrompt);
    window.addEventListener("appinstalled", onInstalled);
    return () => {
      window.removeEventListener("beforeinstallprompt", onPrompt);
      window.removeEventListener("appinstalled", onInstalled);
    };
  }, []);

  if (installed) return null;

  async function onInstall() {
    if (!deferredPrompt) {
      setHint(
        ios
          ? "Sur iPhone : touchez Partager, puis Sur l’écran d’accueil."
          : "Dans le menu du navigateur, choisissez Installer l’application.",
      );
      return;
    }
    await deferredPrompt.prompt();
    const choice = await deferredPrompt.userChoice;
    setDeferredPrompt(null);
    if (choice.outcome === "accepted") {
      setInstalled(true);
    }
  }

  return (
    <div className="install-app">
      <button type="button" className="secondary-button" onClick={() => void onInstall()}>
        Installer Achieve
      </button>
      {ios ? <p className="install-hint">Sur iPhone : touchez Partager, puis Sur l’écran d’accueil.</p> : null}
      {hint && !ios ? <p className="install-hint">{hint}</p> : null}
    </div>
  );
}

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
          ) : (
            <NavLink className={({ isActive }) => (isActive ? "app-tab app-tab-active" : "app-tab")} to="/groupe">
              Groupe
            </NavLink>
          )}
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
      <InstallAppOption />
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

function FilterBar({
  value,
  options,
  onChange,
}: {
  value: string;
  options: Array<{ id: string; label: string }>;
  onChange: (id: string) => void;
}) {
  return (
    <div className="filter-bar" role="tablist" aria-label="Filtres">
      {options.map((option) => (
        <button
          key={option.id}
          type="button"
          role="tab"
          aria-selected={value === option.id}
          className={value === option.id ? "filter-chip filter-chip-active" : "filter-chip"}
          onClick={() => onChange(option.id)}
        >
          {option.label}
        </button>
      ))}
    </div>
  );
}

function streakLabel(streak: number): string {
  return streak === 1 ? "1 jour" : `${streak} jours`;
}

function ScoreCards({ summary }: { summary: ScoreSummary }) {
  if (summary.score === null) return null;
  return (
    <div className="home-stats score-stats">
      <div className="stat-card">
        <strong>{summary.score} / 100</strong>
        <span>Score</span>
      </div>
      <div className="stat-card">
        <strong>{streakLabel(summary.streak)}</strong>
        <span>Série</span>
      </div>
    </div>
  );
}

function entrySummary(habit: TodayHabit): string {
  if (!habit.entry) return "Non saisi";
  if (habit.type === "quantity") {
    return `${habit.entry.quantityValue ?? ""} ${habit.unit ?? ""}`.trim();
  }
  if (habit.type === "time") {
    return habit.entry.timeValue ?? "Non saisi";
  }
  return habit.entry.booleanValue ? "Oui" : "Non";
}

function ReportDetail({ report }: { report: MemberReport | TodayReport }) {
  return (
    <>
      <p>
        {report.status === "submitted" || report.status === "caught_up"
          ? "Bilan envoyé. Voici le détail."
          : "Bilan pas encore envoyé."}
      </p>
      {report.habits.length === 0 ? <p>Aucune habitude à saisir aujourd'hui.</p> : null}
      {report.habits.length > 0 ? (
        <ul className="today-list">
          {report.habits.map((habit) => (
            <li className="today-row" key={habit.id}>
              <p className="habit-domain">{habit.domain}</p>
              <p className="habit-name">{habit.name}</p>
              <p className="habit-meta">{entrySummary(habit)}</p>
              {habit.entry ? (
                <p className={`habit-color habit-color-${habit.entry.color}`}>{colorLabel(habit.entry.color)}</p>
              ) : null}
            </li>
          ))}
        </ul>
      ) : null}
    </>
  );
}

function colorLabel(color: "green" | "orange" | "red"): string {
  if (color === "green") return "Vert";
  if (color === "orange") return "Orange";
  return "Rouge";
}

const DAY_LABELS = ["Lun", "Mar", "Mer", "Jeu", "Ven", "Sam", "Dim"];
const MONTHS = [
  "janvier",
  "février",
  "mars",
  "avril",
  "mai",
  "juin",
  "juillet",
  "août",
  "septembre",
  "octobre",
  "novembre",
  "décembre",
];

function civilParts(civilDate: string) {
  const [year, month, day] = civilDate.split("-").map(Number);
  return { year, month, day };
}

function weekTitle(weekStart: string, weekEnd: string): string {
  const start = civilParts(weekStart);
  const end = civilParts(weekEnd);
  if (start.month === end.month) {
    return `Semaine du ${start.day} au ${end.day} ${MONTHS[start.month - 1]}`;
  }
  return `Semaine du ${start.day} ${MONTHS[start.month - 1]} au ${end.day} ${MONTHS[end.month - 1]}`;
}

function badgeKind(
  member: TrackerMember,
  date: string,
  today: string,
  punctuality: TrackerMember["badges"][number]["punctuality"],
): "on_time" | "late" | "missed" | "pending" | "empty" {
  if (date > today || date < member.joinedOn) return "empty";
  if (punctuality === "on_time" || punctuality === "late" || punctuality === "missed") return punctuality;
  return "pending";
}

function badgeText(kind: ReturnType<typeof badgeKind>): string {
  if (kind === "on_time") return "À temps";
  if (kind === "late") return "En retard";
  if (kind === "missed") return "Manqué";
  if (kind === "pending") return "En cours";
  return "Aucun bilan";
}

function BadgeDot({
  kind,
  label,
}: {
  kind: ReturnType<typeof badgeKind>;
  label: string;
}) {
  return <span className={`tracker-dot tracker-dot-${kind}`} title={label} aria-hidden="true" />;
}

function WeekNav({
  tracker,
  onChange,
}: {
  tracker: TrackerWeek;
  onChange: (week: string | undefined) => void;
}) {
  return (
    <div className="week-nav">
      <button
        type="button"
        className="week-nav-button"
        disabled={!tracker.previousWeek}
        onClick={() => tracker.previousWeek && onChange(tracker.previousWeek)}
      >
        Semaine précédente
      </button>
      <p className="week-nav-title">{weekTitle(tracker.weekStart, tracker.weekEnd)}</p>
      <button
        type="button"
        className="week-nav-button"
        disabled={!tracker.nextWeek}
        onClick={() => tracker.nextWeek && onChange(tracker.nextWeek)}
      >
        Semaine suivante
      </button>
    </div>
  );
}

function TrackerBoard({
  tracker,
  memberLinks,
  onWeekChange,
}: {
  tracker: TrackerWeek;
  memberLinks: boolean;
  onWeekChange: (week: string | undefined) => void;
}) {
  return (
    <div className="tracker-board">
      <h2>Suivi de la semaine</h2>
      <WeekNav tracker={tracker} onChange={onWeekChange} />
      {tracker.members.length === 0 ? <p>Aucun suivi pour l'instant.</p> : null}
      {tracker.members.length > 0 ? (
        <ul className="tracker-list">
          {tracker.members.map((member) => (
            <li className="tracker-row" key={member.id}>
              {memberLinks ? (
                <Link className="tracker-name" to={`/membres/${member.id}`}>
                  {member.displayName}
                </Link>
              ) : (
                <p className="tracker-name">{member.displayName}</p>
              )}
              <ol className="tracker-days">
                {member.badges.map((badge, index) => {
                  const kind = badgeKind(member, badge.date, tracker.today, badge.punctuality);
                  const label = `${DAY_LABELS[index]} ${civilParts(badge.date).day} : ${badgeText(kind)}`;
                  return (
                    <li key={badge.date}>
                      <span className="tracker-day-label">{DAY_LABELS[index]}</span>
                      <BadgeDot kind={kind} label={label} />
                      <span className="visually-hidden">{label}</span>
                    </li>
                  );
                })}
              </ol>
            </li>
          ))}
        </ul>
      ) : null}
    </div>
  );
}

function TodayHabitRow({
  habit,
  locked,
  onSaved,
}: {
  habit: TodayHabit;
  locked: boolean;
  onSaved: (habitId: string, entry: NonNullable<TodayHabit["entry"]>) => void;
}) {
  const [quantityValue, setQuantityValue] = useState(
    habit.entry?.quantityValue === null || habit.entry?.quantityValue === undefined
      ? ""
      : String(habit.entry.quantityValue),
  );
  const [timeValue, setTimeValue] = useState(habit.entry?.timeValue ?? "");
  const [error, setError] = useState("");
  const [pending, setPending] = useState(false);

  async function save(payload: { quantityValue?: number; timeValue?: string; booleanValue?: boolean }) {
    if (locked) return;
    setPending(true);
    setError("");
    try {
      onSaved(habit.id, await saveTodayEntry(habit.id, payload));
    } catch (err) {
      if (err instanceof ApiError && err.fields.quantityValue) {
        setError(err.fields.quantityValue);
      } else if (err instanceof ApiError && err.fields.timeValue) {
        setError(err.fields.timeValue);
      } else if (err instanceof ApiError && err.fields.booleanValue) {
        setError(err.fields.booleanValue);
      } else {
        setError(err instanceof Error ? err.message : "Saisie impossible.");
      }
    } finally {
      setPending(false);
    }
  }

  return (
    <li className="today-row">
      <p className="habit-domain">{habit.domain}</p>
      <p className="habit-name">{habit.name}</p>
      <p className="habit-meta">
        {habit.type === "quantity"
          ? `Objectif : ${habit.targetValue ?? ""} ${habit.unit ?? ""}`.trim()
          : habit.type === "time"
            ? `Heure visée : ${habit.targetTime ?? ""}`
            : "Oui ou non"}
      </p>
      {habit.type === "quantity" ? (
        <label className="field">
          {habit.name}
          <input
            type="text"
            inputMode="decimal"
            value={quantityValue}
            disabled={pending || locked}
            onChange={(event) => setQuantityValue(event.target.value)}
            onBlur={() => {
              if (quantityValue.trim() === "") return;
              const parsed = Number(quantityValue.trim().replace(",", "."));
              void save({ quantityValue: parsed });
            }}
            aria-invalid={error ? true : undefined}
          />
        </label>
      ) : null}
      {habit.type === "time" ? (
        <label className="field">
          {habit.name}
          <input
            type="time"
            value={timeValue}
            disabled={pending || locked}
            onChange={(event) => {
              const next = event.target.value;
              setTimeValue(next);
              if (next) void save({ timeValue: next });
            }}
            aria-invalid={error ? true : undefined}
          />
        </label>
      ) : null}
      {habit.type === "boolean" ? (
        <div className="today-choice">
          <button
            type="button"
            className={habit.entry?.booleanValue === true ? "chip chip-active" : "chip"}
            aria-label={`Oui : ${habit.name}`}
            disabled={pending || locked}
            onClick={() => void save({ booleanValue: true })}
          >
            Oui
          </button>
          <button
            type="button"
            className={habit.entry?.booleanValue === false ? "chip chip-active" : "chip"}
            aria-label={`Non : ${habit.name}`}
            disabled={pending || locked}
            onClick={() => void save({ booleanValue: false })}
          >
            Non
          </button>
        </div>
      ) : null}
      {habit.entry ? (
        <p className={`habit-color habit-color-${habit.entry.color}`}>{colorLabel(habit.entry.color)}</p>
      ) : null}
      {error ? <p className="field-error">{error}</p> : null}
    </li>
  );
}

function HomePage({ user }: { user: Me | null }) {
  const [members, setMembers] = useState<GroupMember[]>([]);
  const [today, setToday] = useState<TodayReport | null>(null);
  const [score, setScore] = useState<ScoreSummary | null>(null);
  const [todayError, setTodayError] = useState("");
  const [confirmSubmit, setConfirmSubmit] = useState(false);
  const [submitPending, setSubmitPending] = useState(false);
  const [submitError, setSubmitError] = useState("");
  const [tracker, setTracker] = useState<TrackerWeek | null>(null);
  const [trackerError, setTrackerError] = useState("");
  const [trackerWeek, setTrackerWeek] = useState<string | undefined>(undefined);

  useEffect(() => {
    if (!user || user.role !== "coach") return;
    fetchMembers()
      .then(setMembers)
      .catch(() => setMembers([]));
  }, [user?.id, user?.role]);

  useEffect(() => {
    if (!user || user.role !== "coach") {
      setTracker(null);
      setTrackerError("");
      return;
    }
    fetchTracker(trackerWeek)
      .then((week) => {
        setTracker(week);
        setTrackerError("");
      })
      .catch((err) => {
        setTracker(null);
        setTrackerError(err instanceof Error ? err.message : "Suivi indisponible.");
      });
  }, [user?.id, user?.role, trackerWeek]);

  useEffect(() => {
    if (!user || user.role !== "member") return;
    fetchTodayReport()
      .then((report) => {
        setToday(report);
        setTodayError("");
        if (report.status !== "draft") {
          return fetchMyScore().then(setScore);
        }
        setScore(null);
        return undefined;
      })
      .catch((err) => {
        setToday(null);
        setScore(null);
        setTodayError(err instanceof Error ? err.message : "Check-list indisponible.");
      });
  }, [user?.id, user?.role]);

  if (!user) {
    return <Navigate to="/connexion" replace />;
  }

  const pendingHabits = members.reduce((total, member) => total + (member.pendingHabitCount ?? 0), 0);
  const pendingMembers = members.filter((member) => member.pendingHabitCount > 0);
  const pendingHref =
    pendingMembers.length === 1 ? `/membres/${pendingMembers[0].id}?onglet=attente` : "/en-attente";

  function onSaved(habitId: string, entry: NonNullable<TodayHabit["entry"]>) {
    setToday((current) =>
      current
        ? {
            ...current,
            habits: current.habits.map((habit) => (habit.id === habitId ? { ...habit, entry } : habit)),
          }
        : current,
    );
  }

  return (
    <section className="hero-card">
      <img className="brand-icon" src="/achieve-icon.svg" alt="" />
      <h1>Bonjour {user.displayName}</h1>
      {user.role === "coach" ? (
        <div className="home-stats">
          <Link className="stat-card" to="/groupe">
            <strong>{members.length}</strong>
            <span>{members.length === 1 ? "personne à suivre" : "personnes à suivre"}</span>
          </Link>
          <Link className="stat-card" to={pendingHref}>
            <strong>{pendingHabits}</strong>
            <span>{pendingHabits === 1 ? "habitude en attente" : "habitudes en attente"}</span>
          </Link>
        </div>
      ) : (
        <>
          <p>
            {today?.status === "submitted" || today?.status === "caught_up"
              ? "Bilan envoyé. La check-list est figée."
              : "Notez ce que vous avez fait aujourd'hui. La couleur se calcule toute seule."}
          </p>
          {todayError ? <p className="form-error">{todayError}</p> : null}
          {!today && !todayError ? <p>Chargement…</p> : null}
          {today && today.habits.length === 0 ? <p>Aucune habitude à saisir aujourd'hui.</p> : null}
          {today && today.habits.length > 0 ? (
            <ul className="today-list">
              {today.habits.map((habit) => (
                <TodayHabitRow
                  key={`${habit.id}-${habit.entry?.color ?? "empty"}-${today.status}`}
                  habit={habit}
                  locked={today.status !== "draft"}
                  onSaved={onSaved}
                />
              ))}
            </ul>
          ) : null}
          {today && today.status === "draft" ? (
            <div className="submit-actions">
              {confirmSubmit ? (
                <>
                  <p>Le bilan sera figé. Vous ne pourrez plus modifier les saisies.</p>
                  <button
                    type="button"
                    className="primary-button"
                    disabled={submitPending}
                    onClick={() => {
                      setSubmitPending(true);
                      setSubmitError("");
                      submitTodayReport()
                        .then((report) => {
                          setToday(report);
                          setConfirmSubmit(false);
                          return fetchMyScore().then(setScore);
                        })
                        .catch((err) => {
                          setSubmitError(err instanceof Error ? err.message : "Envoi impossible.");
                        })
                        .finally(() => setSubmitPending(false));
                    }}
                  >
                    Confirmer l'envoi
                  </button>
                  <button
                    type="button"
                    className="secondary-button"
                    disabled={submitPending}
                    onClick={() => setConfirmSubmit(false)}
                  >
                    Annuler
                  </button>
                </>
              ) : (
                <button type="button" className="primary-button" onClick={() => setConfirmSubmit(true)}>
                  Envoyer le bilan
                </button>
              )}
              {submitError ? <p className="form-error">{submitError}</p> : null}
            </div>
          ) : null}
          {today && today.status !== "draft" ? <p className="submit-done">Bilan envoyé</p> : null}
          {today && today.status !== "draft" && score ? <ScoreCards summary={score} /> : null}
        </>
      )}
      {user.role === "coach" && trackerError ? <p className="form-error">{trackerError}</p> : null}
      {user.role === "coach" && tracker ? (
        <TrackerBoard tracker={tracker} memberLinks onWeekChange={setTrackerWeek} />
      ) : null}
    </section>
  );
}

function PendingPage({ user }: { user: Me | null }) {
  const [members, setMembers] = useState<GroupMember[]>([]);

  useEffect(() => {
    if (!user || user.role !== "coach") return;
    fetchMembers()
      .then(setMembers)
      .catch(() => setMembers([]));
  }, [user]);

  if (!user) {
    return <Navigate to="/connexion" replace />;
  }
  if (user.role !== "coach") {
    return <Navigate to="/accueil" replace />;
  }

  const pendingMembers = members.filter((member) => member.pendingHabitCount > 0);

  return (
    <section className="hero-card">
      <h1>En attente</h1>
      {pendingMembers.length > 0 ? (
        <ul className="member-list">
          {pendingMembers.map((member) => (
            <li key={member.id}>
              <Link className="member-row member-open" to={`/membres/${member.id}?onglet=attente`}>
                <p className="member-name">{member.displayName}</p>
                <p className="habit-meta">
                  {member.pendingHabitCount === 1
                    ? "1 habitude à valider"
                    : `${member.pendingHabitCount} habitudes à valider`}
                </p>
              </Link>
            </li>
          ))}
        </ul>
      ) : (
        <p>Aucune habitude en attente.</p>
      )}
    </section>
  );
}

function GroupPage({ user }: { user: Me | null }) {
  const [members, setMembers] = useState<GroupMember[]>([]);
  const [inviteUrl, setInviteUrl] = useState("");
  const [copied, setCopied] = useState(false);
  const [pending, setPending] = useState(false);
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
  if (user.role !== "coach") {
    return <Navigate to="/accueil" replace />;
  }

  async function onInvite() {
    setPending(true);
    setError("");
    setCopied(false);
    try {
      const invitation = await createInvitation();
      setInviteUrl(invitation.url);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Invitation impossible.");
    } finally {
      setPending(false);
    }
  }

  async function copyInvite() {
    try {
      await navigator.clipboard.writeText(inviteUrl);
      setCopied(true);
    } catch {
      setError("Copie impossible. Sélectionnez le lien.");
    }
  }

  function closeInvite() {
    setInviteUrl("");
    setCopied(false);
  }

  return (
    <section className="hero-card page-with-fab">
      <h1>Groupe</h1>
      {members.length > 0 ? (
        <ul className="member-list">
          {members.map((member) => (
            <li key={member.id}>
              <Link
                className="member-row member-open"
                to={member.pendingHabitCount > 0 ? `/membres/${member.id}?onglet=attente` : `/membres/${member.id}`}
              >
                <p className="member-name">{member.displayName}</p>
              </Link>
            </li>
          ))}
        </ul>
      ) : (
        <p>Aucun suivi pour l'instant.</p>
      )}
      {error ? <p className="form-error">{error}</p> : null}
      {inviteUrl ? (
        <div className="invite-sheet">
          <div className="invite-sheet-head">
            <p>Envoyez ce lien. Il expire dans 7 jours.</p>
            <button type="button" className="icon-close" aria-label="Fermer" onClick={closeInvite}>
              ×
            </button>
          </div>
          <code className="invite-link">{inviteUrl}</code>
          <button type="button" className="primary-button" onClick={copyInvite}>
            {copied ? "Lien copié" : "Copier le lien"}
          </button>
        </div>
      ) : (
        <button
          type="button"
          className="fab"
          aria-label="Inviter un membre"
          onClick={onInvite}
          disabled={pending}
        >
          +
        </button>
      )}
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
        {user.role === "member" && user.mentorName ? (
          <>
            <br />
            Mentor : {user.mentorName}
          </>
        ) : null}
      </p>
      {error ? <p className="form-error">{error}</p> : null}
      <InstallAppOption />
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
    const time = habit.targetTime ?? "";
    if (habit.toleranceMinutes === null) return time;
    return `${time} · tolérance ${habit.toleranceMinutes} min`;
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
  const [creating, setCreating] = useState(false);
  const [filter, setFilter] = useState<"validees" | "attente" | "rejetees">("validees");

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
      setCreating(false);
      setFilter("attente");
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

  const visibleHabits = habits.filter((habit) => {
    if (filter === "validees") return habit.status === "active";
    if (filter === "attente") return habit.status === "pending";
    return habit.status === "rejected";
  });

  async function onDelete(habitId: string) {
    setError("");
    try {
      await deleteHabit(habitId);
      setHabits((current) => current.filter((habit) => habit.id !== habitId));
    } catch (err) {
      setError(err instanceof Error ? err.message : "Suppression impossible.");
    }
  }

  return (
    <section className="hero-card page-with-fab">
      <h1>Mes habitudes</h1>
      {!creating ? (
        <FilterBar
          value={filter}
          options={[
            { id: "validees", label: "Validées" },
            { id: "attente", label: "En attente" },
            { id: "rejetees", label: "Rejetées" },
          ]}
          onChange={(id) => setFilter(id as "validees" | "attente" | "rejetees")}
        />
      ) : null}
      {creating ? (
        <>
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
        <button type="button" className="secondary-button" onClick={() => setCreating(false)}>
          Annuler
        </button>
      </form>
        </>
      ) : visibleHabits.length > 0 ? (
        <ul className="habit-list">
          {visibleHabits.map((habit) => (
            <li className="habit-row" key={habit.id}>
              <div className="habit-row-head">
                <div>
                  <p className="habit-domain">{habit.domain}</p>
                  <p className="habit-name">{habit.name}</p>
                  <p className="habit-meta">
                    {habitSummary(habit)} · {scheduleLabel(habit)} · {statusLabel(habit.status)}
                  </p>
                </div>
                {habit.status === "rejected" ? (
                  <button
                    type="button"
                    className="icon-close"
                    aria-label={`Supprimer ${habit.name}`}
                    onClick={() => onDelete(habit.id)}
                  >
                    ×
                  </button>
                ) : null}
              </div>
            </li>
          ))}
        </ul>
      ) : (
        <p>
          {filter === "validees"
            ? "Aucune habitude validée."
            : filter === "attente"
              ? "Aucune habitude en attente."
              : "Aucune habitude rejetée."}
        </p>
      )}
      {error && !creating ? <p className="form-error">{error}</p> : null}
      {!creating ? (
        <button
          type="button"
          className="fab"
          aria-label="Nouvelle habitude"
          onClick={() => setCreating(true)}
        >
          +
        </button>
      ) : null}
    </section>
  );
}

function CoachHabitCard({
  habit,
  onUpdated,
  review = false,
}: {
  habit: Habit;
  onUpdated: (habit: Habit) => void;
  review?: boolean;
}) {
  const [targetValue, setTargetValue] = useState(habit.targetValue === null ? "" : String(habit.targetValue));
  const [unit, setUnit] = useState(habit.unit ?? "");
  const [targetTime, setTargetTime] = useState(habit.targetTime ?? "");
  const [toleranceMinutes, setToleranceMinutes] = useState(
    habit.toleranceMinutes === null ? "30" : String(habit.toleranceMinutes),
  );
  const [fieldErrors, setFieldErrors] = useState<HabitFieldErrors>({});
  const [error, setError] = useState("");
  const [pending, setPending] = useState(false);

  async function onValidate() {
    const nextErrors: HabitFieldErrors = {};
    if (habit.type === "quantity") {
      const value = Number(targetValue.trim().replace(",", "."));
      if (!Number.isFinite(value) || value <= 0) {
        nextErrors.targetValue = "L'objectif doit être un nombre supérieur à zéro.";
      }
      if (!unit.trim()) {
        nextErrors.unit = "Indiquez une unité.";
      }
    }
    if (habit.type === "time") {
      if (!/^([01]\d|2[0-3]):[0-5]\d$/.test(targetTime)) {
        nextErrors.targetTime = "Indiquez une heure au format HH:MM.";
      }
      const tolerance = Number(toleranceMinutes.trim());
      if (!Number.isInteger(tolerance) || tolerance < 0) {
        nextErrors.toleranceMinutes = "La tolérance doit être un nombre entier de minutes, zéro ou plus.";
      }
    }
    setFieldErrors(nextErrors);
    setError("");
    if (Object.keys(nextErrors).length > 0) {
      return;
    }

    setPending(true);
    try {
      const payload =
        habit.type === "quantity"
          ? { targetValue: Number(targetValue.trim().replace(",", ".")), unit: unit.trim() }
          : habit.type === "time"
            ? { targetTime, toleranceMinutes: Number(toleranceMinutes.trim()) }
            : {};
      onUpdated(await validateHabit(habit.id, payload));
    } catch (err) {
      if (err instanceof ApiError && Object.keys(err.fields).length > 0) {
        setFieldErrors(err.fields);
      } else {
        setError(err instanceof Error ? err.message : "Validation impossible.");
      }
    } finally {
      setPending(false);
    }
  }

  async function onReject() {
    setPending(true);
    setError("");
    try {
      onUpdated(await rejectHabit(habit.id));
    } catch (err) {
      setError(err instanceof Error ? err.message : "Refus impossible.");
    } finally {
      setPending(false);
    }
  }

  return (
    <li className="habit-row">
      <p className="habit-domain">{habit.domain}</p>
      <p className="habit-name">{habit.name}</p>
      <p className="habit-meta">
        {habitSummary(habit)} · {scheduleLabel(habit)} · {statusLabel(habit.status)}
      </p>
      {review && habit.status === "pending" ? (
        <div className="stack-form habit-review">
          {habit.type === "quantity" ? (
            <>
              <label className="field">
                Objectif
                <input
                  type="text"
                  inputMode="decimal"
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
                  value={unit}
                  onChange={(event) => setUnit(event.target.value)}
                  aria-invalid={fieldErrors.unit ? true : undefined}
                />
                {fieldErrors.unit ? <span className="field-error">{fieldErrors.unit}</span> : null}
              </label>
            </>
          ) : null}
          {habit.type === "time" ? (
            <>
              <label className="field">
                Heure visée
                <input
                  type="time"
                  value={targetTime}
                  onChange={(event) => setTargetTime(event.target.value)}
                  aria-invalid={fieldErrors.targetTime ? true : undefined}
                />
                {fieldErrors.targetTime ? <span className="field-error">{fieldErrors.targetTime}</span> : null}
              </label>
              <label className="field">
                Tolérance (minutes)
                <input
                  type="text"
                  inputMode="numeric"
                  value={toleranceMinutes}
                  onChange={(event) => setToleranceMinutes(event.target.value.replace(/[^\d-]/g, ""))}
                  aria-invalid={fieldErrors.toleranceMinutes ? true : undefined}
                />
                {fieldErrors.toleranceMinutes ? (
                  <span className="field-error">{fieldErrors.toleranceMinutes}</span>
                ) : null}
              </label>
            </>
          ) : null}
          {error ? <p className="form-error">{error}</p> : null}
          <button type="button" className="primary-button" onClick={onValidate} disabled={pending}>
            Valider
          </button>
          <button type="button" className="secondary-button" onClick={onReject} disabled={pending}>
            Refuser
          </button>
        </div>
      ) : null}
    </li>
  );
}

function CoachMemberHabitsPage({ user }: { user: Me | null }) {
  const { id = "" } = useParams();
  const [searchParams] = useSearchParams();
  const [memberName, setMemberName] = useState("");
  const [habits, setHabits] = useState<Habit[]>([]);
  const [section, setSection] = useState<"toutes" | "attente" | "bilan" | "compte">(
    searchParams.get("onglet") === "attente"
      ? "attente"
      : searchParams.get("onglet") === "bilan"
        ? "bilan"
        : "toutes",
  );
  const [error, setError] = useState("");
  const [ready, setReady] = useState(false);
  const [resetUrl, setResetUrl] = useState("");
  const [pendingReset, setPendingReset] = useState(false);
  const [memberScore, setMemberScore] = useState<ScoreSummary | null>(null);
  const [memberReport, setMemberReport] = useState<MemberReport | null>(null);
  const [tracker, setTracker] = useState<TrackerWeek | null>(null);
  const [trackerWeek, setTrackerWeek] = useState<string | undefined>(undefined);
  const [selectedDate, setSelectedDate] = useState("");
  const initialSectionMemberId = useRef("");
  const chosenSectionMemberId = useRef("");
  const selectedDateRef = useRef(selectedDate);
  selectedDateRef.current = selectedDate;

  useEffect(() => {
    setSelectedDate("");
    setTrackerWeek(undefined);
  }, [id]);

  useEffect(() => {
    if (!user || user.role !== "coach" || !id) return;
    let cancelled = false;
    Promise.all([fetchMembers(), fetchMemberHabits(id), fetchMemberScore(id), fetchTracker(trackerWeek)])
      .then(([members, listed, score, week]) => {
        if (cancelled) return;
        const member = members.find((item) => item.id === id);
        const fallbackDate = week.days.includes(week.today) ? week.today : week.weekEnd;
        const currentDate = selectedDateRef.current;
        const reportDate = currentDate && week.days.includes(currentDate) ? currentDate : fallbackDate;
        setMemberName(member?.displayName ?? "Membre");
        setHabits(listed);
        setMemberScore(score);
        setTracker(week);
        setSelectedDate(reportDate);
        if (initialSectionMemberId.current !== id && chosenSectionMemberId.current !== id) {
          initialSectionMemberId.current = id;
          if (searchParams.get("onglet") === "bilan") {
            setSection("bilan");
          } else if (searchParams.get("onglet") === "attente" || listed.some((habit) => habit.status === "pending")) {
            setSection("attente");
          } else {
            setSection("toutes");
          }
        } else {
          initialSectionMemberId.current = id;
        }
        setError("");
      })
      .catch((err) => {
        if (cancelled) return;
        setHabits([]);
        setMemberScore(null);
        setMemberReport(null);
        setTracker(null);
        setError(err instanceof Error ? err.message : "Habitudes introuvables.");
      })
      .finally(() => {
        if (!cancelled) setReady(true);
      });
    return () => {
      cancelled = true;
    };
  }, [user, id, searchParams, trackerWeek]);

  useEffect(() => {
    if (!user || user.role !== "coach" || !id || !selectedDate) return;
    let cancelled = false;
    fetchMemberReport(id, selectedDate)
      .then((report) => {
        if (!cancelled) setMemberReport(report);
      })
      .catch((err) => {
        if (!cancelled) {
          setMemberReport(null);
          setError(err instanceof Error ? err.message : "Habitudes introuvables.");
        }
      });
    return () => {
      cancelled = true;
    };
  }, [user, id, selectedDate]);

  if (!user) {
    return <Navigate to="/connexion" replace />;
  }
  if (user.role !== "coach") {
    return <Navigate to="/accueil" replace />;
  }

  function onUpdated(updated: Habit) {
    setHabits((current) => current.map((habit) => (habit.id === updated.id ? updated : habit)));
  }

  async function onResetPin() {
    setPendingReset(true);
    setError("");
    try {
      const invitation = await createPinReset(id);
      setResetUrl(invitation.url);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Réinitialisation impossible.");
    } finally {
      setPendingReset(false);
    }
  }

  async function copyResetLink() {
    try {
      await navigator.clipboard.writeText(resetUrl);
      setResetUrl("");
    } catch {
      setError("Copie impossible. Sélectionnez le lien.");
    }
  }

  const pendingHabits = habits.filter((habit) => habit.status === "pending");
  const visibleHabits = section === "attente" ? pendingHabits : habits;

  return (
    <section className="hero-card">
      <h1>{memberName || "Suivi"}</h1>
      <FilterBar
        value={section}
        options={[
          { id: "toutes", label: "Toutes" },
          { id: "attente", label: "En attente" },
          { id: "bilan", label: "Bilan" },
          { id: "compte", label: "Compte" },
        ]}
        onChange={(next) => {
          chosenSectionMemberId.current = id;
          setSection(next as "toutes" | "attente" | "bilan" | "compte");
        }}
      />
      {!ready ? <p>Chargement…</p> : null}
      {error ? <p className="form-error">{error}</p> : null}
      {section === "bilan" ? (
        <>
          {tracker ? (
            <>
              <WeekNav
                tracker={tracker}
                onChange={(week) => {
                  setSelectedDate("");
                  setTrackerWeek(week);
                }}
              />
              <div className="bilan-days" role="list">
                {(tracker.members.find((member) => member.id === id)?.badges ?? []).map((badge, index) => {
                  const member = tracker.members.find((item) => item.id === id);
                  if (!member) return null;
                  const kind = badgeKind(member, badge.date, tracker.today, badge.punctuality);
                  const disabled = badge.date > tracker.today || badge.date < member.joinedOn;
                  return (
                    <button
                      key={badge.date}
                      type="button"
                      className={
                        selectedDate === badge.date ? "bilan-day bilan-day-active" : "bilan-day"
                      }
                      disabled={disabled}
                      aria-label={`${DAY_LABELS[index]} ${civilParts(badge.date).day} : ${badgeText(kind)}`}
                      aria-pressed={selectedDate === badge.date}
                      onClick={() => setSelectedDate(badge.date)}
                    >
                      <span>{DAY_LABELS[index]}</span>
                      <BadgeDot kind={kind} label={badgeText(kind)} />
                    </button>
                  );
                })}
              </div>
            </>
          ) : null}
          {selectedDate === tracker?.today && memberScore ? <ScoreCards summary={memberScore} /> : null}
          {selectedDate !== tracker?.today && memberReport && memberReport.score !== null ? (
            <div className="home-stats score-stats">
              <div className="stat-card">
                <strong>{memberReport.score} / 100</strong>
                <span>Score</span>
              </div>
            </div>
          ) : null}
          {selectedDate === tracker?.today && memberScore && memberScore.score === null ? (
            <p>
              Série : {streakLabel(memberScore.streak)}
            </p>
          ) : null}
          {memberReport ? <ReportDetail report={memberReport} /> : null}
        </>
      ) : section === "compte" ? (
        <div className="home-actions">
          <p>Restauration de compte : créez un lien pour que cette personne choisisse un nouveau PIN.</p>
          <button type="button" className="primary-button" onClick={onResetPin} disabled={pendingReset}>
            Réinitialiser le PIN
          </button>
          {resetUrl ? (
            <div className="invite-sheet">
              <p>Envoyez ce lien pour un nouveau PIN.</p>
              <code className="invite-link">{resetUrl}</code>
              <button type="button" className="secondary-button" onClick={copyResetLink}>
                Copier le lien
              </button>
            </div>
          ) : null}
        </div>
      ) : (
        <>
          {ready && !error && visibleHabits.length === 0 ? (
            <p>{section === "attente" ? "Aucune habitude en attente de validation." : "Aucune habitude proposée."}</p>
          ) : null}
          {visibleHabits.length > 0 ? (
            <ul className="habit-list">
              {visibleHabits.map((habit) => (
                <CoachHabitCard
                  key={habit.id}
                  habit={habit}
                  onUpdated={onUpdated}
                  review={section === "attente"}
                />
              ))}
            </ul>
          ) : null}
        </>
      )}
      <p className="switch-auth">
        <Link to="/groupe">Retour au groupe</Link>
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
        <Route path="/groupe" element={<GroupPage user={user} />} />
        <Route path="/en-attente" element={<PendingPage user={user} />} />
        <Route path="/habitudes" element={<HabitsPage user={user} />} />
        <Route path="/membres/:id" element={<CoachMemberHabitsPage user={user} />} />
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
