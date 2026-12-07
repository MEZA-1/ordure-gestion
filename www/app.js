const API_ROOT = "https://gestions-ordures.onrender.com/api/";
const TOKEN_KEYS = { access: "collecte_access", refresh: "collecte_refresh", user: "collecte_user" };
const DAYS = ["lundi", "mardi", "mercredi", "jeudi", "vendredi"];
const SIZE_LABELS = { PETIT: "Petit", MOYEN: "Moyen", GRAND: "Grand" };
const ROLE_LABELS = { CLIENT: "Client", EBOUEUR: "Agent de collecte", ADMIN: "Administrateur" };
const STATUS_LABELS = {
  ACTIVE: "Actif", EN_ATTENTE: "En attente", EXPIREE: "Expiré", ANNULEE: "Annulé",
  PLANIFIE: "Planifié", SUR_PLACE: "Sur place", EFFECTUE: "Effectué", ECHEC: "Échec",
  OUVERT: "À traiter", CONVERTI_EXPRESS: "Collecte express", TRAITE: "Traité",
  REUSSI: "Réussi", ECHEC_PAIEMENT: "Échec", MOBILE_MONEY: "Mobile Money", CARTE: "Carte"
};
const ICONS = {
  bin: '<path d="M4 7h16M10 11v6m4-6v6M5 7l1 13h12l1-13M9 7V4h6v3"/>',
  home: '<path d="m3 10 9-7 9 7v10a1 1 0 0 1-1 1h-6v-7h-4v7H4a1 1 0 0 1-1-1z"/>',
  calendar: '<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M16 3v4M8 3v4M3 10h18"/>',
  pin: '<path d="M20 10c0 5-8 12-8 12S4 15 4 10a8 8 0 1 1 16 0Z"/><circle cx="12" cy="10" r="2.5"/>',
  bell: '<path d="M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9M10 21h4"/>',
  card: '<rect x="3" y="5" width="18" height="14" rx="2"/><path d="M3 10h18m-14 5h4"/>',
  flag: '<path d="M5 21V5m0 0c5-4 9 4 14 0v11c-5 4-9-4-14 0"/>',
  users: '<path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2m7-10a4 4 0 1 0 0-8 4 4 0 0 0 0 8Zm7-7.5a4 4 0 0 1 0 7.8m6 10.7v-2a4 4 0 0 0-3-3.9"/>',
  chart: '<path d="M3 3v18h18M8 15v-4m5 4V6m5 9v-7"/>',
  list: '<path d="M8 6h13M8 12h13M8 18h13M3 6h.01M3 12h.01M3 18h.01"/>',
  plus: '<path d="M12 5v14m-7-7h14"/>',
  arrow: '<path d="M5 12h14m-7-7 7 7-7 7"/>',
  logout: '<path d="M10 17l5-5-5-5m5 5H3m9-9h7a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2h-7"/>',
  check: '<path d="m5 12 4 4L19 6"/>',
  close: '<path d="m18 6-12 12M6 6l12 12"/>',
  clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
  truck: '<path d="M3 6h11v12H3zM14 10h4l3 3v5h-7z"/><circle cx="7.5" cy="18.5" r="1.5"/><circle cx="17.5" cy="18.5" r="1.5"/>',
  user: '<circle cx="12" cy="8" r="4"/><path d="M5 21a7 7 0 0 1 14 0"/>',
  edit: '<path d="M12 20h9M16.5 3.5a2.1 2.1 0 0 1 3 3L8 18l-4 1 1-4Z"/>',
  trash: '<path d="M3 6h18m-2 0-1 14H6L5 6m4 0V4h6v2m-5 4v6m4-6v6"/>',
  refresh: '<path d="M20 7v5h-5M4 17v-5h5m-4.1-3A8 8 0 0 1 18 6l2 2M4 16l2 2a8 8 0 0 0 13.1-3"/>',
  camera: '<path d="M4 7h3l2-3h6l2 3h3a2 2 0 0 1 2 2v10H2V9a2 2 0 0 1 2-2Z"/><circle cx="12" cy="13" r="3"/>',
  spark: '<path d="m12 3 1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8L12 3Zm7 12 .9 2.1L22 18l-2.1.9L19 21l-.9-2.1L16 18l2.1-.9L19 15Z"/>',
  menu: '<path d="M4 7h16M4 12h16M4 17h16"/>'
};

const state = {
  user: readStored(TOKEN_KEYS.user),
  active: "home",
  notificationCount: 0,
  cachedUsers: [],
  cachedServices: [],
  planningDate: "",
  pendingEmail: "",
  busy: false
};
const app = document.querySelector("#app");
const toastRegion = document.querySelector("#toast-region");

function readStored(key) {
  try { return JSON.parse(localStorage.getItem(key)); } catch { return null; }
}

function icon(name, extra = "") {
  return `<svg ${extra} viewBox="0 0 24 24" aria-hidden="true">${ICONS[name] || ICONS.bin}</svg>`;
}

function esc(value = "") {
  return String(value ?? "").replace(/[&<>"']/g, char => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
  })[char]);
}

function dateLabel(value, withTime = false) {
  if (!value) return "À confirmer";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return esc(value);
  return new Intl.DateTimeFormat("fr-FR", withTime
    ? { day: "2-digit", month: "short", hour: "2-digit", minute: "2-digit" }
    : { day: "2-digit", month: "long", year: "numeric" }).format(date);
}

function money(value) {
  return new Intl.NumberFormat("fr-FR", { maximumFractionDigits: 0 }).format(Number(value) || 0) + " FCFA";
}

function status(value) {
  const key = String(value || "").toUpperCase();
  return `<span class="status ${esc(key)}">${esc(STATUS_LABELS[key] || key.replaceAll("_", " "))}</span>`;
}

function initials(name = "") {
  return name.trim().split(/\s+/).slice(0, 2).map(part => part[0] || "").join("").toUpperCase() || "U";
}

function storedToken(key) {
  return localStorage.getItem(TOKEN_KEYS[key]) || "";
}

function persistSession(data) {
  localStorage.setItem(TOKEN_KEYS.access, data.access);
  if (data.refresh) localStorage.setItem(TOKEN_KEYS.refresh, data.refresh);
  localStorage.setItem(TOKEN_KEYS.user, JSON.stringify(data.user));
  state.user = data.user;
}

function clearSession() {
  Object.values(TOKEN_KEYS).forEach(key => localStorage.removeItem(key));
  state.user = null;
}

class RequestError extends Error {
  constructor(message, statusCode = 0, payload = {}) {
    super(message);
    this.statusCode = statusCode;
    this.payload = payload;
  }
}

async function request(path, { method = "GET", body, auth = true, retry = true } = {}) {
  const headers = { Accept: "application/json" };
  if (body !== undefined) headers["Content-Type"] = "application/json";
  if (auth && storedToken("access")) headers.Authorization = `Bearer ${storedToken("access")}`;
  let response;
  try {
    response = await fetch(API_ROOT + path, {
      method,
      headers,
      body: body === undefined ? undefined : JSON.stringify(body)
    });
  } catch {
    throw new RequestError("Connexion indisponible. Vérifiez votre accès à Internet puis réessayez.");
  }

  if (response.status === 401 && auth && retry && storedToken("refresh")) {
    try {
      const refreshResponse = await fetch(API_ROOT + "auth/refresh/", {
        method: "POST",
        headers: { Accept: "application/json", "Content-Type": "application/json" },
        body: JSON.stringify({ refresh: storedToken("refresh") })
      });
      if (refreshResponse.ok) {
        const refreshed = await refreshResponse.json();
        localStorage.setItem(TOKEN_KEYS.access, refreshed.access);
        return request(path, { method, body, auth, retry: false });
      }
    } catch {
      clearSession();
      throw new RequestError("Votre session a expiré. Connectez-vous à nouveau.", 401);
    }
    clearSession();
    throw new RequestError("Votre session a expiré. Connectez-vous à nouveau.", 401);
  }

  let payload = {};
  try { payload = await response.json(); } catch { /* Certaines réponses ne contiennent pas de données. */ }
  if (!response.ok) {
    const message = payload.erreur || (response.status >= 500
      ? "Le service est temporairement indisponible. Réessayez dans quelques instants."
      : "Cette action n’a pas pu être réalisée. Vérifiez les informations saisies.");
    throw new RequestError(message, response.status, payload);
  }
  return payload;
}

const api = {
  get: path => request(path),
  post: (path, body = {}) => request(path, { method: "POST", body }),
  put: (path, body) => request(path, { method: "PUT", body }),
  delete: path => request(path, { method: "DELETE" })
};

function toast(message, type = "success") {
  const item = document.createElement("div");
  item.className = `toast ${type === "error" ? "error" : ""}`;
  item.innerHTML = `${icon(type === "error" ? "close" : "check")}<span>${esc(message)}</span>`;
  toastRegion.append(item);
  setTimeout(() => item.remove(), 4200);
}

function showAuth(mode = "login", message = "", kind = "error") {
  state.pendingEmail = state.pendingEmail || "";
  const content = mode === "register" ? registerForm()
    : mode === "verify" ? verifyForm()
      : loginForm();
  app.innerHTML = `
    <section class="auth-screen">
      <aside class="auth-aside">
        <div class="brand">
          <div class="brand-mark">${icon("bin")}</div>
          <div><div class="brand-name">Propre & proche</div><div class="brand-subtitle">Gestion des collectes</div></div>
        </div>
        <div class="auth-message">
          <div class="eyebrow">Une ville plus propre, ensemble</div>
          <h1>La collecte, simplement.</h1>
          <p>Suivez vos passages, gérez vos services et signalez un dépôt en quelques gestes.</p>
        </div>
        <div class="auth-foot">Un service local, pensé pour votre quotidien.</div>
      </aside>
      <section class="auth-form-side">
        <div class="auth-card">
          ${message ? `<div class="message-box ${kind === "success" ? "success" : ""}" role="alert">${esc(message)}</div>` : ""}
          ${content}
        </div>
      </section>
    </section>`;
}

function loginForm() {
  return `<h2>Bon retour</h2><p>Connectez-vous pour accéder à votre espace de collecte.</p>
    <form data-form="login">
      <div class="field"><label for="login-email">Adresse e-mail</label><input id="login-email" name="email" type="email" autocomplete="email" required></div>
      <div class="field"><label for="login-password">Mot de passe</label><input id="login-password" name="password" type="password" autocomplete="current-password" required></div>
      <button class="btn btn-primary" type="submit">Se connecter ${icon("arrow")}</button>
    </form>
    <div class="auth-links"><span>Nouveau ici ?</span><button class="text-button" data-action="auth-register">Créer un compte</button></div>`;
}

function registerForm() {
  return `<h2>Créer votre compte</h2><p>Quelques informations pour mettre en place votre espace.</p>
    <form data-form="register">
      <div class="field"><label for="reg-name">Nom complet</label><input id="reg-name" name="nom" autocomplete="name" required></div>
      <div class="field"><label for="reg-email">Adresse e-mail</label><input id="reg-email" name="email" type="email" autocomplete="email" required></div>
      <div class="field"><label for="reg-phone">Téléphone <span class="field-help">(facultatif)</span></label><input id="reg-phone" name="telephone" type="tel" autocomplete="tel"></div>
      <div class="field"><label for="reg-address">Adresse <span class="field-help">(facultatif)</span></label><input id="reg-address" name="adresse" autocomplete="street-address"></div>
      <div class="field"><label for="reg-password">Mot de passe</label><input id="reg-password" name="password" type="password" minlength="8" autocomplete="new-password" required></div>
      <button class="btn btn-primary" type="submit">Continuer ${icon("arrow")}</button>
    </form>
    <div class="auth-links"><span>Déjà inscrit ?</span><button class="text-button" data-action="auth-login">Se connecter</button></div>`;
}

function verifyForm() {
  return `<h2>Vérifier votre adresse</h2><p>Saisissez le code à 6 chiffres envoyé à votre adresse e-mail. Si vous ne le voyez pas, vérifiez les courriers indésirables ou demandez un nouvel envoi.</p>
    <form data-form="verify">
      <div class="field"><label for="verify-email">Adresse e-mail</label><input id="verify-email" name="email" type="email" value="${esc(state.pendingEmail)}" autocomplete="email" required></div>
      <div class="field"><label for="verify-code">Code de vérification</label><input id="verify-code" name="code" inputmode="numeric" pattern="[0-9]{6}" maxlength="6" autocomplete="one-time-code" required></div>
      <button class="btn btn-primary" type="submit">Vérifier mon compte ${icon("arrow")}</button>
    </form>
    <div class="auth-links"><button class="text-button" data-action="auth-resend">Renvoyer le code</button><button class="text-button" data-action="auth-login">Retour à la connexion</button></div>`;
}

function navItems(role) {
  const common = [{ id: "home", label: "Accueil", icon: "home" }, { id: "planning", label: "Collectes", icon: "calendar" }];
  if (role === "CLIENT") return [
    ...common, { id: "points", label: "Mes points", icon: "pin" },
    { id: "services", label: "Services", icon: "card" },
    { id: "subscriptions", label: "Abonnements", icon: "card" },
    { id: "reports", label: "Signalements", icon: "flag" },
    { id: "notifications", label: "Notifications", icon: "bell", badge: state.notificationCount },
    { id: "profile", label: "Mon compte", icon: "user" }
  ];
  if (role === "EBOUEUR") return [
    ...common, { id: "notifications", label: "Notifications", icon: "bell", badge: state.notificationCount },
    { id: "profile", label: "Mon compte", icon: "user" }
  ];
  return [
    { id: "home", label: "Vue d’ensemble", icon: "chart" },
    { id: "users", label: "Utilisateurs", icon: "users" },
    { id: "services", label: "Services", icon: "card" },
    { id: "points", label: "Points de collecte", icon: "pin" },
    { id: "subscriptions", label: "Abonnements", icon: "list" },
    { id: "planning", label: "Planning", icon: "calendar" },
    { id: "reports", label: "Signalements", icon: "flag" },
    { id: "notifications", label: "Notifications", icon: "bell", badge: state.notificationCount },
    { id: "logs", label: "Activité", icon: "chart" },
    { id: "profile", label: "Mon compte", icon: "user" }
  ];
}

function navButton(item, mobile = false) {
  return `<button class="nav-item ${state.active === item.id ? "active" : ""}" data-nav="${esc(item.id)}" ${mobile ? 'aria-label="' + esc(item.label) + '"' : ""}>
    ${icon(item.icon)}<span>${esc(item.label)}</span>${item.badge ? `<span class="nav-badge">${Number(item.badge) > 99 ? "99+" : Number(item.badge)}</span>` : ""}
  </button>`;
}

function renderShell() {
  if (!state.user) return showAuth();
  const items = navItems(state.user.role);
  const roleLabel = ROLE_LABELS[state.user.role] || "Compte";
  app.innerHTML = `
    <div class="app-shell">
      <aside class="sidebar">
        <div class="brand"><div class="brand-mark small">${icon("bin")}</div><div><div class="brand-name">Propre & proche</div><div class="brand-subtitle">Gestion des collectes</div></div></div>
        <div class="nav-label">Espace ${esc(roleLabel)}</div>
        <nav class="nav-list" aria-label="Navigation principale">${items.map(item => navButton(item)).join("")}</nav>
        <div class="sidebar-spacer"></div>
        <div class="account-mini">
          <div class="avatar">${esc(initials(state.user.nom))}</div>
          <div style="min-width:0"><div class="account-name">${esc(state.user.nom)}</div><div class="account-role">${esc(roleLabel)}</div></div>
          <button class="logout-icon" data-action="logout" aria-label="Se déconnecter">${icon("logout")}</button>
        </div>
      </aside>
      <section class="main-area">
        <header class="topbar">
          <div class="topbar-left"><button class="icon-button mobile-menu" data-action="menu" aria-label="Ouvrir la navigation">${icon("menu")}</button><div><h1 id="page-title">Accueil</h1><div class="topbar-meta">Bonjour ${esc(state.user.nom.split(" ")[0])}, ravi de vous retrouver.</div></div></div>
          <button class="icon-button" data-nav="notifications" aria-label="Voir les notifications">${icon("bell")}${state.notificationCount ? '<span class="notification-dot"></span>' : ""}</button>
        </header>
        <main class="content" id="page-content"><div class="loading"><span class="spinner"></span>Chargement de votre espace…</div></main>
      </section>
      <nav class="mobile-nav" aria-label="Navigation rapide">${items.slice(0, 5).map(item => navButton(item, true)).join("")}</nav>
      <div id="modal-slot"></div>
    </div>`;
  navigate(state.active);
}

const PAGE_META = {
  home: ["Accueil", "Votre espace en un coup d’œil"],
  planning: ["Collectes", "Retrouvez les tournées et les prochaines collectes"],
  points: ["Points de collecte", "Gérez vos emplacements de collecte"],
  subscriptions: ["Abonnements", "Consultez et gérez vos services"],
  services: ["Services disponibles", "Choisissez une formule adaptée à vos besoins"],
  reports: ["Signalements", "Suivez les dépôts signalés et leur traitement"],
  users: ["Utilisateurs", "Gérez les comptes et les accès"],
  notifications: ["Notifications", "Les dernières informations de votre espace"],
  logs: ["Activité", "Suivi des actions récentes"],
  profile: ["Mon compte", "Vos informations personnelles"]
};

function navigate(section) {
  const allowed = navItems(state.user?.role || "CLIENT").map(item => item.id);
  if (!allowed.includes(section)) section = "home";
  state.active = section;
  const title = document.querySelector("#page-title");
  if (title) title.textContent = PAGE_META[section]?.[0] || "Accueil";
  document.querySelectorAll(".nav-item[data-nav]").forEach(node => node.classList.toggle("active", node.dataset.nav === section));
  const content = document.querySelector("#page-content");
  if (!content) return;
  content.innerHTML = '<div class="loading"><span class="spinner"></span>Chargement…</div>';
  const loaders = {
    home: renderHome,
    planning: renderPlanning,
    points: renderPoints,
    subscriptions: renderSubscriptions,
    services: renderServices,
    reports: renderReports,
    users: renderUsers,
    notifications: renderNotifications,
    logs: renderLogs,
    profile: renderProfile
  };
  Promise.resolve(loaders[section]()).catch(error => {
    content.innerHTML = `<div class="inline-error">${esc(error.message || "Impossible de charger cette page.")}<div class="button-row" style="margin-top:12px"><button class="btn btn-secondary btn-small" data-action="reload">${icon("refresh")} Réessayer</button></div></div>`;
    if (error.statusCode === 401) showAuth("login", error.message);
  });
}

function updateNotificationIndicators() {
  document.querySelectorAll('.nav-item[data-nav="notifications"] .nav-badge').forEach(badge => badge.remove());
  if (state.notificationCount) {
    document.querySelectorAll('.nav-item[data-nav="notifications"]').forEach(item => {
      item.insertAdjacentHTML("beforeend", `<span class="nav-badge">${state.notificationCount > 99 ? "99+" : state.notificationCount}</span>`);
    });
  }
  const topButton = document.querySelector('.topbar [data-nav="notifications"]');
  if (topButton) {
    topButton.querySelector(".notification-dot")?.remove();
    if (state.notificationCount) topButton.insertAdjacentHTML("beforeend", '<span class="notification-dot"></span>');
  }
}

function emptyState(message, action = "") {
  return `<div class="empty-state"><div class="empty-icon">${icon("bin")}</div>${esc(message)}${action ? `<div style="margin-top:13px">${action}</div>` : ""}</div>`;
}

function sectionHeader(title, description = "", action = "") {
  return `<div class="section-heading"><div><h3>${esc(title)}</h3>${description ? `<p>${esc(description)}</p>` : ""}</div>${action}</div>`;
}

function statCard(label, value, symbol, note = "") {
  return `<article class="stat-card"><div class="stat-top"><div class="eyebrow">${esc(label)}</div><div class="stat-icon">${icon(symbol)}</div></div><div class="stat-value">${esc(value)}</div><div class="stat-label">${esc(note)}</div></article>`;
}

function collectionCard(item, role) {
  const point = item.point || {};
  const canAct = role === "EBOUEUR" && ["PLANIFIE", "SUR_PLACE"].includes(item.statut);
  const actions = canAct ? `<div class="button-row">
    ${item.statut === "PLANIFIE" ? `<button class="btn btn-secondary btn-small" data-action="arrival" data-id="${esc(item.id)}">Je suis arrivé</button>` : ""}
    ${item.statut !== "EFFECTUE" ? `<button class="btn btn-primary btn-small" data-action="validate-collection" data-id="${esc(item.id)}">Valider</button><button class="btn btn-danger btn-small" data-action="incident" data-id="${esc(item.id)}">Incident</button>` : ""}
    </div>` : "";
  const map = Number.isFinite(Number(point.latitude)) && Number.isFinite(Number(point.longitude))
    ? `<a class="map-link" href="https://maps.google.com/?q=${encodeURIComponent(`${point.latitude},${point.longitude}`)}" target="_blank" rel="noopener">Ouvrir le plan ↗</a>` : "";
  return `<article class="data-card">
    <div class="data-card-top"><div><h3>${esc(point.adresse || "Point de collecte")}</h3><p>${esc(point.zone || "Zone non précisée")} · passage ${esc(item.ordre_passage ?? "—")}</p></div>${status(item.statut)}</div>
    <div class="details-row"><span>${icon("calendar")} ${dateLabel(item.date_tournee)}</span><span>${icon("user")} ${esc(role === "EBOUEUR" ? point.client_nom || "Client" : item.eboueur_nom || "Équipe de collecte")}</span><span>${esc(item.type_service || "Collecte")}</span></div>
    <div class="details-row">${map}</div>${actions}
  </article>`;
}

async function renderHome() {
  const role = state.user.role;
  const content = document.querySelector("#page-content");
  const greet = `<div class="welcome"><div><div class="eyebrow">${new Intl.DateTimeFormat("fr-FR", { weekday: "long", day: "numeric", month: "long" }).format(new Date())}</div><h2>Bonjour, ${esc(state.user.nom.split(" ")[0])}.</h2><p>${role === "ADMIN" ? "Voici l’état actuel de votre service." : role === "EBOUEUR" ? "Retrouvez votre tournée et les actions du jour." : "Tout ce qu’il faut pour une collecte sans souci."}</p></div>${role === "CLIENT" ? `<button class="btn btn-primary" data-action="new-report">${icon("plus")} Signaler un dépôt</button>` : ""}</div>`;
  if (role === "ADMIN") {
    const [stats, notifications, plans] = await Promise.all([api.get("dashboard/"), api.get("notifications/"), api.get("planning/")]);
    state.notificationCount = notifications.non_lues || 0;
    content.innerHTML = `${greet}
      <section class="hero-card"><div class="hero-copy"><div class="eyebrow">Tableau de pilotage</div><h2>Un service plus propre, bien coordonné.</h2><p>Suivez les collectes, les équipes et les signalements depuis un seul espace.</p><div class="hero-actions"><button class="btn btn-primary" data-nav="planning">${icon("calendar")} Voir le planning</button><button class="btn btn-secondary" data-nav="reports">Signalements</button></div></div><div class="hero-illustration">${icon("truck")}</div></section>
      <div class="stats-grid">${statCard("Utilisateurs", stats.utilisateurs, "users", "comptes enregistrés")}${statCard("Abonnements actifs", stats.abonnements_actifs, "card", "services en cours")}${statCard("Collectes réalisées", `${stats.taux_collecte}%`, "chart", `${stats.tonnage_kg} kg collectés`)}${statCard("Revenus", money(stats.revenus), "card", "paiements confirmés")}${statCard("Signalements ouverts", stats.signalements_ouverts, "flag", "à traiter")}</div>
      ${sectionHeader("Collectes du jour", "Tournées prévues aujourd’hui", `<button class="btn btn-secondary btn-small" data-action="generate-planning">${icon("refresh")} Générer les tournées</button>`)}
      <div class="data-grid">${plans.items.length ? plans.items.map(item => collectionCard(item, role)).join("") : emptyState("Aucune tournée n’est prévue pour le moment.")}</div>`;
    return;
  }
  if (role === "EBOUEUR") {
    const [plans, notifications] = await Promise.all([api.get("planning/"), api.get("notifications/")]);
    state.notificationCount = notifications.non_lues || 0;
    const todo = plans.items.filter(item => ["PLANIFIE", "SUR_PLACE"].includes(item.statut));
    content.innerHTML = `${greet}<section class="hero-card"><div class="hero-copy"><div class="eyebrow">Votre journée</div><h2>${todo.length ? `${todo.length} collecte${todo.length > 1 ? "s" : ""} à effectuer` : "Votre tournée est à jour."}</h2><p>Consultez les points de passage et confirmez chaque collecte au fur et à mesure.</p><div class="hero-actions"><button class="btn btn-primary" data-nav="planning">${icon("calendar")} Ouvrir ma tournée</button></div></div><div class="hero-illustration">${icon("truck")}</div></section>
      <div class="stats-grid">${statCard("À effectuer", todo.length, "calendar", "dans votre tournée")}${statCard("Terminées", plans.items.filter(item => item.statut === "EFFECTUE").length, "check", "collectes confirmées")}</div>
      ${sectionHeader("Prochains passages")}<div class="data-grid">${plans.items.length ? plans.items.slice(0, 4).map(item => collectionCard(item, role)).join("") : emptyState("Votre tournée n’est pas encore disponible.")}</div>`;
    return;
  }
  const [points, subscriptions, plans, notifications] = await Promise.all([
    api.get("points/"), api.get("souscriptions/"), api.get("planning/"), api.get("notifications/")
  ]);
  state.notificationCount = notifications.non_lues || 0;
  const active = subscriptions.items.filter(item => item.statut === "ACTIVE");
  const next = plans.items.find(item => ["PLANIFIE", "SUR_PLACE"].includes(item.statut));
  content.innerHTML = `${greet}
    <section class="hero-card"><div class="hero-copy"><div class="eyebrow">Un geste utile, chaque semaine</div><h2>Votre quartier mérite le meilleur.</h2><p>Consultez vos passages, gérez vos abonnements et gardez un œil sur vos signalements.</p><div class="hero-actions"><button class="btn btn-primary" data-nav="planning">${icon("calendar")} Mes collectes</button><button class="btn btn-secondary" data-nav="subscriptions">Mes services</button></div></div><div class="hero-illustration">${icon("bin")}</div></section>
    <div class="stats-grid">${statCard("Mes points", points.items.length, "pin", "lieux enregistrés")}${statCard("Abonnements actifs", active.length, "card", "services en cours")}${statCard("Prochaine collecte", next ? dateLabel(next.date_tournee) : "—", "calendar", next ? next.point?.adresse || "Passage planifié" : "aucun passage planifié")}${statCard("Notifications", notifications.non_lues || 0, "bell", "à consulter")}</div>
    <div class="grid-two"><section>${sectionHeader("À venir")}<div class="list">${next ? collectionCard(next, role) : emptyState("Votre prochaine collecte apparaîtra ici.")}</div></section>
      <section>${sectionHeader("Un raccourci")}<div class="panel"><div class="list">
        <button class="list-item" data-nav="points"><span class="round-icon">${icon("pin")}</span><span class="list-item-main"><span class="list-item-title">Gérer mes points de collecte</span><span class="list-item-subtitle">Ajouter ou mettre à jour une adresse</span></span>${icon("arrow")}</button>
        <button class="list-item" data-nav="reports"><span class="round-icon">${icon("flag")}</span><span class="list-item-main"><span class="list-item-title">Signaler un dépôt sauvage</span><span class="list-item-subtitle">Aider à garder le quartier propre</span></span>${icon("arrow")}</button>
      </div></div></section></div>`;
}

async function renderPlanning() {
  const content = document.querySelector("#page-content");
  const role = state.user.role;
  const data = await api.get(`planning/${state.planningDate ? `?date=${encodeURIComponent(state.planningDate)}` : ""}`);
  const items = data.items || [];
  content.innerHTML = `<div class="welcome"><div><div class="eyebrow">Organisation</div><h2>${role === "EBOUEUR" ? "Ma tournée" : "Planning des collectes"}</h2><p>${role === "EBOUEUR" ? "Confirmez votre arrivée, une collecte ou un incident." : "Consultez les passages prévus pour votre compte."}</p></div>${role === "ADMIN" ? `<button class="btn btn-primary" data-action="generate-planning">${icon("refresh")} Générer le planning</button>` : ""}</div>
    ${role === "EBOUEUR" && queuedOperations().length ? `<div class="panel" style="margin-bottom:14px"><div class="panel-head"><div><h3>Actions en attente de synchronisation</h3><p>${queuedOperations().length} action(s) enregistrée(s) sur cet appareil.</p></div><button class="btn btn-secondary btn-small" data-action="sync-planning">${icon("refresh")} Synchroniser</button></div></div>` : ""}
    <div class="toolbar"><label class="field" style="display:flex;align-items:center;gap:8px"><span class="field-help">Date des collectes</span><input type="date" data-planning-date value="${esc(state.planningDate || new Date().toISOString().slice(0, 10))}"></label>${role === "ADMIN" ? `<button class="btn btn-secondary btn-small" data-action="express-planning">${icon("spark")} Ajouter une collecte express</button>` : ""}</div>
    ${items.length ? `<div class="data-grid">${items.map(item => collectionCard(item, role)).join("")}</div>` : emptyState("Aucune collecte n’est prévue pour cette période.")}`;
}

async function renderPoints() {
  const content = document.querySelector("#page-content");
  const isAdmin = state.user.role === "ADMIN";
  const [data, users] = await Promise.all([api.get("points/"), isAdmin ? api.get("users/?role=CLIENT") : Promise.resolve({ items: [] })]);
  state.cachedUsers = users.items || state.cachedUsers;
  const action = `<button class="btn btn-primary" data-action="new-point">${icon("plus")} Ajouter un point</button>`;
  content.innerHTML = `<div class="welcome"><div><div class="eyebrow">Emplacements</div><h2>${isAdmin ? "Points de collecte" : "Mes points de collecte"}</h2><p>${isAdmin ? "Consultez les lieux enregistrés par les clients." : "Enregistrez les endroits où vos déchets doivent être collectés."}</p></div>${action}</div>
    ${data.items.length ? `<div class="data-grid">${data.items.map(point => {
      const map = `https://maps.google.com/?q=${encodeURIComponent(`${point.latitude},${point.longitude}`)}`;
      return `<article class="data-card"><div class="data-card-top"><div><h3>${esc(point.adresse || "Adresse non renseignée")}</h3><p>${esc(point.zone || "Zone générale")}${isAdmin ? ` · ${esc(point.client_nom || "Client")}` : ""}</p></div><span class="pill">${esc(SIZE_LABELS[point.taille] || point.taille)}</span></div>
        <div class="details-row"><span>${Number(point.poids_estime || 0)} kg estimés</span><span>${Number(point.latitude).toFixed(4)}, ${Number(point.longitude).toFixed(4)}</span></div><div class="button-row" style="margin-top:14px"><a class="btn btn-secondary btn-small" href="${map}" target="_blank" rel="noopener">${icon("pin")} Voir sur la carte</a>
        <button class="btn btn-quiet btn-small" data-action="edit-point" data-id="${esc(point.id)}">${icon("edit")} Modifier</button><button class="btn btn-danger btn-small" data-action="delete-point" data-id="${esc(point.id)}">${icon("trash")} Supprimer</button></div></article>`;
    }).join("")}</div>` : emptyState("Vous n’avez pas encore de point de collecte.", action)}`;
}

async function renderSubscriptions() {
  const content = document.querySelector("#page-content");
  const role = state.user.role;
  const [subscriptions, payments] = await Promise.all([api.get("souscriptions/"), api.get("paiements/")]);
  const action = role === "CLIENT" ? `<button class="btn btn-primary" data-action="new-subscription">${icon("plus")} Choisir un service</button>` : "";
  content.innerHTML = `<div class="welcome"><div><div class="eyebrow">Services</div><h2>${role === "CLIENT" ? "Mes abonnements" : "Abonnements"}</h2><p>${role === "CLIENT" ? "Vos formules et l’historique de vos paiements." : "Abonnements et paiements enregistrés."}</p></div>${action}</div>
    ${subscriptions.items.length ? `<div class="data-grid">${subscriptions.items.map(item => `<article class="data-card"><div class="data-card-top"><div><h3>Service ${esc(item.service_type)}</h3><p>${dateLabel(item.date_debut)} — ${dateLabel(item.date_fin)}</p></div>${status(item.statut)}</div>
      <div class="details-row"><span>${esc(item.jours_choisis?.join(", ") || "À la demande")}</span><span>${Number(item.poids_estime || 0)} kg · ${esc(SIZE_LABELS[item.taille] || item.taille)}</span></div>
      ${item.mois_gratuits_restants ? `<p>${Number(item.mois_gratuits_restants)} mois offerts restants</p>` : ""}
      ${item.statut === "EN_ATTENTE" && role === "CLIENT" ? `<div class="button-row" style="margin-top:13px"><button class="btn btn-primary btn-small" data-action="pay-subscription" data-id="${esc(item.id)}">Régler maintenant</button></div>` : ""}
      </article>`).join("")}</div>` : emptyState("Aucun abonnement pour le moment.", action)}
    ${sectionHeader("Paiements", "Les règlements associés à vos services")}
    ${payments.items.length ? `<div class="table-wrap"><table><thead><tr><th>Date</th><th>Mode</th><th>Montant</th><th>État</th><th>Référence</th></tr></thead><tbody>${payments.items.map(payment => `<tr><td>${dateLabel(payment.date_paiement, true)}</td><td>${esc(STATUS_LABELS[payment.mode] || payment.mode)}</td><td>${money(payment.montant)}</td><td>${status(payment.statut)}</td><td>${esc(payment.reference_api || "—")}</td></tr>`).join("")}</tbody></table></div>` : emptyState("Aucun paiement enregistré.")}`;
}

async function renderServices() {
  const content = document.querySelector("#page-content");
  const data = await api.get("services/");
  state.cachedServices = data.items || [];
  const isAdmin = state.user.role === "ADMIN";
  const action = isAdmin ? `<button class="btn btn-primary" data-action="new-service">${icon("plus")} Ajouter un service</button>` : "";
  content.innerHTML = `<div class="welcome"><div><div class="eyebrow">Formules</div><h2>Services disponibles</h2><p>Choisissez le niveau de collecte adapté à votre foyer.</p></div>${action}</div>
    ${data.items.length ? `<div class="data-grid">${data.items.map(service => `<article class="data-card"><div class="data-card-top"><div><h3>Collecte ${esc(service.type)}</h3><p>Jusqu’à ${Number(service.poids_max_kg || 0)} kg · bac ${esc(SIZE_LABELS[service.taille_max] || service.taille_max)}</p></div><span class="pill">Priorité ${esc(service.priorite)}</span></div>
      <div class="price">${money(service.tarif_mensuel)} <small>/ mois</small></div>
      ${isAdmin ? `<div class="button-row"><button class="btn btn-quiet btn-small" data-action="edit-service" data-id="${esc(service.id)}">${icon("edit")} Modifier</button><button class="btn btn-danger btn-small" data-action="delete-service" data-id="${esc(service.id)}">${icon("trash")} Supprimer</button></div>` : `<div class="button-row"><button class="btn btn-primary btn-small" data-action="choose-service" data-id="${esc(service.id)}">Choisir cette formule ${icon("arrow")}</button></div>`}
      </article>`).join("")}</div>` : emptyState("Aucune formule n’est disponible pour l’instant.")}`;
}

async function renderReports() {
  const content = document.querySelector("#page-content");
  const isAdmin = state.user.role === "ADMIN";
  const data = await api.get("signalements/");
  const action = !isAdmin ? `<button class="btn btn-primary" data-action="new-report">${icon("plus")} Faire un signalement</button>` : "";
  content.innerHTML = `<div class="welcome"><div><div class="eyebrow">Propreté citoyenne</div><h2>${isAdmin ? "Signalements reçus" : "Mes signalements"}</h2><p>${isAdmin ? "Examinez les dépôts rapportés par les habitants." : "Tenez-vous informé de la prise en charge de vos signalements."}</p></div>${action}</div>
    ${data.items.length ? `<div class="data-grid">${data.items.map(item => {
      const image = safeImage(item.photo_url);
      const map = `https://maps.google.com/?q=${encodeURIComponent(`${item.latitude},${item.longitude}`)}`;
      return `<article class="data-card"><div class="data-card-top"><div><h3>${esc(item.description || "Dépôt à vérifier")}</h3><p>${dateLabel(item.date_creation, true)}${isAdmin ? ` · ${esc(item.client_nom || "")}` : ""}</p></div>${status(item.statut)}</div>
        ${image ? `<img src="${image}" alt="Photo du dépôt signalé" style="width:100%;max-height:180px;object-fit:cover;margin-top:12px;border-radius:12px">` : ""}
        <div class="details-row"><a class="map-link" href="${map}" target="_blank" rel="noopener">Voir l’emplacement ↗</a></div>
        ${isAdmin && item.statut === "OUVERT" ? `<div class="button-row" style="margin-top:13px"><button class="btn btn-primary btn-small" data-action="convert-report" data-id="${esc(item.id)}">Créer une collecte express</button><button class="btn btn-secondary btn-small" data-action="treat-report" data-id="${esc(item.id)}">Marquer traité</button></div>` : ""}
      </article>`;
    }).join("")}</div>` : emptyState("Aucun signalement enregistré.", action)}`;
}

function safeImage(value) {
  if (!value) return "";
  const candidate = String(value).trim();
  if (/^data:image\/(?:jpeg|png|webp);base64,[a-z0-9+/=]+$/i.test(candidate)) return esc(candidate);
  try {
    const url = new URL(candidate);
    return url.protocol === "https:" ? esc(url.href) : "";
  } catch { return ""; }
}

async function renderUsers() {
  const content = document.querySelector("#page-content");
  const data = await api.get("users/");
  state.cachedUsers = data.items || [];
  content.innerHTML = `<div class="welcome"><div><div class="eyebrow">Administration</div><h2>Utilisateurs</h2><p>Gérez les accès des clients, agents et administrateurs.</p></div><button class="btn btn-primary" data-action="new-user">${icon("plus")} Ajouter un compte</button></div>
    ${data.items.length ? `<div class="table-wrap"><table><thead><tr><th>Nom</th><th>E-mail</th><th>Rôle</th><th>Statut</th><th>Contact</th><th>Actions</th></tr></thead><tbody>${data.items.map(user => `<tr><td>${esc(user.nom)}</td><td>${esc(user.email)}</td><td>${esc(ROLE_LABELS[user.role] || user.role)}</td><td>${user.is_active ? '<span class="pill">Actif</span>' : '<span class="status ECHEC">Inactif</span>'}</td><td>${esc(user.telephone || "—")}</td><td><div class="button-row"><button class="btn btn-quiet btn-small" data-action="edit-user" data-id="${esc(user.id)}" aria-label="Modifier">${icon("edit")}</button><button class="btn btn-danger btn-small" data-action="delete-user" data-id="${esc(user.id)}" aria-label="Supprimer">${icon("trash")}</button></div></td></tr>`).join("")}</tbody></table></div>` : emptyState("Aucun compte disponible.")}`;
}

async function renderNotifications() {
  const content = document.querySelector("#page-content");
  const data = await api.get("notifications/");
  state.notificationCount = data.non_lues || 0;
  updateNotificationIndicators();
  const action = data.non_lues ? `<button class="btn btn-secondary btn-small" data-action="read-all">Tout marquer comme lu</button>` : "";
  content.innerHTML = `<div class="welcome"><div><div class="eyebrow">Votre espace</div><h2>Notifications</h2><p>${data.non_lues ? `${data.non_lues} message(s) à consulter.` : "Vous êtes à jour."}</p></div>${action}</div>
    ${data.items.length ? `<div class="list">${data.items.map(item => `<article class="list-item"><span class="round-icon">${icon(item.type === "RAPPEL" ? "clock" : item.type === "ARRIVEE_EBOUEUR" ? "truck" : "bell")}</span><div class="list-item-main"><div class="list-item-title">${esc(item.titre)}</div><div class="list-item-subtitle">${esc(item.message)}</div><div class="field-help" style="margin-top:5px">${dateLabel(item.date_envoi, true)}</div></div>${!item.est_lue ? `<button class="btn btn-secondary btn-small" data-action="read-notification" data-id="${esc(item.id)}">Marquer lue</button>` : '<span class="pill">Lue</span>'}</article>`).join("")}</div>` : emptyState("Vos nouvelles informations apparaîtront ici.")}`;
}

async function renderLogs() {
  const content = document.querySelector("#page-content");
  const data = await api.get("logs/");
  content.innerHTML = `<div class="welcome"><div><div class="eyebrow">Administration</div><h2>Activité récente</h2><p>Les dernières actions réalisées sur la plateforme.</p></div></div>
    ${data.items.length ? `<div class="table-wrap"><table><thead><tr><th>Date</th><th>Compte</th><th>Action</th><th>Résultat</th></tr></thead><tbody>${data.items.map(item => `<tr><td>${dateLabel(item.timestamp, true)}</td><td>${esc(item.utilisateur)}</td><td>${esc(item.action)}</td><td>${Number(item.statut_http) < 400 ? '<span class="pill">Terminé</span>' : '<span class="status ECHEC">À vérifier</span>'}</td></tr>`).join("")}</tbody></table></div>` : emptyState("Aucune activité récente.")}`;
}

async function renderProfile() {
  const content = document.querySelector("#page-content");
  const user = await api.get("auth/me/");
  state.user = user;
  localStorage.setItem(TOKEN_KEYS.user, JSON.stringify(user));
  const profileLines = [
    ["Nom complet", user.nom], ["Adresse e-mail", user.email], ["Téléphone", user.telephone || "Non renseigné"],
    ["Rôle", ROLE_LABELS[user.role] || user.role], ["Adresse", user.adresse || "Non renseignée"],
    ["Zone affectée", user.zone_affectee || ""], ["Statut du compte", user.is_active ? "Actif" : "Inactif"],
    ["Code de collecte", user.qr_code_unique || ""]
  ].filter(([, value]) => value !== "");
  content.innerHTML = `<div class="welcome"><div><div class="eyebrow">Vos informations</div><h2>Mon compte</h2><p>Les informations associées à votre profil.</p></div></div>
    <section class="panel" style="max-width:680px"><div class="panel-head"><div class="avatar" style="width:52px;height:52px;font-size:17px">${esc(initials(user.nom))}</div><div style="flex:1"><h3>${esc(user.nom)}</h3><p>${esc(ROLE_LABELS[user.role] || user.role)}</p></div>${user.is_verified ? '<span class="pill">Compte vérifié</span>' : status("EN_ATTENTE")}</div>
      ${profileLines.map(([label, value]) => `<div class="details-row" style="justify-content:space-between;padding:11px 0;border-bottom:1px solid var(--line)"><strong style="color:#536157">${esc(label)}</strong><span>${esc(value)}</span></div>`).join("")}
      <div class="button-row" style="margin-top:18px"><button class="btn btn-danger" data-action="logout">${icon("logout")} Se déconnecter</button></div></section>`;
}

function openModal(title, subtitle, body, options = {}) {
  const slot = document.querySelector("#modal-slot");
  if (!slot) return;
  slot.innerHTML = `<div class="modal-backdrop" data-backdrop><section class="modal" role="dialog" aria-modal="true" aria-labelledby="modal-title">
    <header class="modal-header"><div><h2 id="modal-title">${esc(title)}</h2>${subtitle ? `<p>${esc(subtitle)}</p>` : ""}</div><button class="close-button" data-close aria-label="Fermer">${icon("close")}</button></header>
    <div class="modal-body">${body}${options.footer === false ? "" : `<div class="modal-footer"><button class="btn btn-quiet" data-close>Annuler</button>${options.submitLabel ? `<button class="btn btn-primary" data-submit="${esc(options.formId || "")}">${esc(options.submitLabel)}</button>` : ""}</div>`}</div>
    </section></div>`;
  slot.querySelector(".modal-backdrop").addEventListener("click", event => {
    if (event.target === event.currentTarget || event.target.closest("[data-close]")) slot.innerHTML = "";
  });
  if (options.formId) {
    slot.querySelector(`[data-submit="${CSS.escape(options.formId)}"]`)?.addEventListener("click", () => {
      slot.querySelector(`#${CSS.escape(options.formId)}`)?.requestSubmit();
    });
  }
}

function formField(label, name, value = "", type = "text", required = false, extra = "") {
  const id = `f-${name}`;
  const input = type === "textarea"
    ? `<textarea id="${id}" name="${name}" ${required ? "required" : ""} ${extra}>${esc(value)}</textarea>`
    : `<input id="${id}" name="${name}" type="${type}" value="${esc(value)}" ${required ? "required" : ""} ${extra}>`;
  return `<div class="field"><label for="${id}">${esc(label)}</label>${input}</div>`;
}

function selectField(label, name, options, value, required = false, multiple = false) {
  return `<div class="field"><label for="f-${name}">${esc(label)}</label><select id="f-${name}" name="${name}" ${required ? "required" : ""} ${multiple ? "multiple" : ""}>${options.map(([key, text]) => `<option value="${esc(key)}" ${multiple ? "" : String(value) === String(key) ? "selected" : ""}>${esc(text)}</option>`).join("")}</select></div>`;
}

function openPointForm(point = null) {
  const isAdmin = state.user.role === "ADMIN";
  const clientOptions = [["", "Choisir un client"], ...state.cachedUsers.filter(user => user.role === "CLIENT").map(user => [user.id, `${user.nom} · ${user.email}`])];
  const formId = "point-form";
  const body = `<form id="${formId}" data-form="point" data-id="${esc(point?.id || "")}"><div class="form-grid">
    ${isAdmin && !point ? selectField("Client", "client", clientOptions, "", true) : ""}
    ${formField("Adresse ou repère", "adresse", point?.adresse || "", "text", false, 'placeholder="Ex. Rue principale, près du marché"')}
    ${formField("Zone", "zone", point?.zone || "GENERALE")}
    ${formField("Latitude", "latitude", point?.latitude ?? "", "number", true, 'step="any" min="-90" max="90"')}
    ${formField("Longitude", "longitude", point?.longitude ?? "", "number", true, 'step="any" min="-180" max="180"')}
    ${formField("Poids estimé (kg)", "poids_estime", point?.poids_estime ?? 20, "number", true, 'min="0" step="0.1"')}
    ${selectField("Taille du bac", "taille", [["PETIT", "Petit"], ["MOYEN", "Moyen"], ["GRAND", "Grand"]], point?.taille || "MOYEN", true)}
    ${formField("Capacité maximale (kg)", "capacite_max", point?.capacite_max ?? 100, "number", true, 'min="0" step="0.1"')}
    <div class="field full"><button type="button" class="btn btn-secondary btn-small" data-action="get-location">${icon("pin")} Utiliser ma position actuelle</button></div>
    </div></form>`;
  openModal(point ? "Modifier le point" : "Ajouter un point de collecte", "Indiquez le lieu et les caractéristiques du bac.", body, { formId, submitLabel: point ? "Enregistrer" : "Ajouter" });
}

function openServiceForm(service = null) {
  const formId = "service-form";
  const body = `<form id="${formId}" data-form="service" data-id="${esc(service?.id || "")}"><div class="form-grid">
    ${selectField("Type de service", "type", [["STANDARD", "Standard"], ["EXPRESS", "Express"], ["VIP", "VIP"]], service?.type || "STANDARD", true)}
    ${formField("Tarif mensuel (FCFA)", "tarif_mensuel", service?.tarif_mensuel ?? "", "number", true, 'min="0" step="1"')}
    ${formField("Poids maximal (kg)", "poids_max_kg", service?.poids_max_kg ?? "", "number", true, 'min="0" step="0.1"')}
    ${selectField("Taille maximale", "taille_max", [["PETIT", "Petit"], ["MOYEN", "Moyen"], ["GRAND", "Grand"]], service?.taille_max || "MOYEN", true)}
    </div></form>`;
  openModal(service ? "Modifier le service" : "Ajouter un service", "Définissez la formule proposée aux clients.", body, { formId, submitLabel: service ? "Enregistrer" : "Ajouter" });
}

function openUserForm(user = null) {
  const formId = "user-form";
  const body = `<form id="${formId}" data-form="user" data-id="${esc(user?.id || "")}"><div class="form-grid">
    ${formField("Nom complet", "nom", user?.nom || "", "text", true)}
    ${formField("Adresse e-mail", "email", user?.email || "", "email", !user)}
    ${user ? "" : selectField("Rôle", "role", [["CLIENT", "Client"], ["EBOUEUR", "Agent de collecte"], ["ADMIN", "Administrateur"]], "CLIENT", true)}
    ${formField("Téléphone", "telephone", user?.telephone || "", "tel")}
    ${!user ? formField("Mot de passe", "password", "", "password", true, 'minlength="8" autocomplete="new-password"') : ""}
    ${user?.role === "CLIENT" || !user ? formField("Adresse", "adresse", user?.adresse || "") : ""}
    ${user?.role === "EBOUEUR" || !user ? formField("Zone affectée", "zone_affectee", user?.zone_affectee || "") : ""}
    ${user ? `<label class="check-row field full"><input type="checkbox" name="is_active" ${user.is_active ? "checked" : ""}> Compte actif</label>` : ""}
    </div></form>`;
  openModal(user ? "Modifier le compte" : "Créer un compte", "Les données sont associées au profil sélectionné.", body, { formId, submitLabel: user ? "Enregistrer" : "Créer" });
}

function openSubscriptionForm(serviceId = "") {
  const clientPoints = state._points || [];
  const options = [["", "Choisir une formule"], ...state.cachedServices.map(service => [service.id, `Collecte ${service.type} — ${money(service.tarif_mensuel)}/mois`])];
  const formId = "subscription-form";
  const body = `<form id="${formId}" data-form="subscription"><div class="form-grid">
    ${selectField("Formule", "service", options, serviceId, true)}
    ${formField("Durée (mois)", "duree_mois", 3, "number", true, 'min="1" max="24" step="1"')}
    ${formField("Poids estimé (kg)", "poids_estime", clientPoints[0]?.poids_estime || 20, "number", true, 'min="0" step="0.1"')}
    ${selectField("Taille du bac", "taille", [["PETIT", "Petit"], ["MOYEN", "Moyen"], ["GRAND", "Grand"]], clientPoints[0]?.taille || "MOYEN", true)}
    <div class="field full"><label>Jours de collecte (du lundi au vendredi)</label><div class="button-row">${DAYS.map(day => `<label class="check-row"><input type="checkbox" name="jours_choisis" value="${day}"> ${day[0].toUpperCase() + day.slice(1)}</label>`).join("")}</div><span class="field-help">Choisissez deux jours pour Standard et VIP ; Express accepte jusqu’à deux jours.</span></div>
    ${selectField("Mode de paiement", "mode_paiement", [["MOBILE_MONEY", "Mobile Money"], ["CARTE", "Carte bancaire"]], "MOBILE_MONEY", true)}
    <label class="check-row field"><input type="checkbox" name="renouvellement_auto"> Renouvellement automatique</label>
    </div><div id="subscription-estimate"></div></form>`;
  openModal("Choisir un service", "Une estimation sera affichée avant la confirmation.", body, { formId, submitLabel: "Estimer le coût" });
}

function openReportForm() {
  const formId = "report-form";
  const body = `<form id="${formId}" data-form="report"><div class="form-grid">
    ${formField("Latitude", "latitude", "", "number", true, 'step="any" min="-90" max="90"')}
    ${formField("Longitude", "longitude", "", "number", true, 'step="any" min="-180" max="180"')}
    ${formField("Description", "description", "", "textarea", false, 'placeholder="Décrivez brièvement le dépôt observé."')}
    <div class="field full"><label for="f-photo">Photo (facultative)</label><input id="f-photo" name="photo" type="file" accept="image/*"><span class="field-help">Formats image uniquement, taille maximale 10 Mo.</span></div>
    <div class="field full"><button type="button" class="btn btn-secondary btn-small" data-action="get-location">${icon("pin")} Utiliser ma position actuelle</button></div>
    </div></form>`;
  openModal("Signaler un dépôt", "Votre signalement aidera l’équipe à intervenir.", body, { formId, submitLabel: "Envoyer" });
}

async function openLocationDateForm() {
  openModal("Générer le planning", "Choisissez la date pour organiser les tournées.", `<form id="date-form" data-form="generate-planning">${formField("Date", "date", new Date().toISOString().slice(0, 10), "date", true)}</form>`, { formId: "date-form", submitLabel: "Générer" });
}

async function openExpressForm() {
  const points = await api.get("points/");
  const opts = [["", "Choisir un point de collecte"], ...points.items.map(point => [point.id, `${point.adresse || point.zone} · ${point.client_nom || ""}`])];
  const formId = "express-form";
  openModal("Collecte express", "Ajoutez un point existant à une tournée prioritaire.", `<form id="${formId}" data-form="express-planning">${selectField("Point de collecte", "point_id", opts, "", true)}</form>`, { formId, submitLabel: "Ajouter" });
}

function openIncidentForm(id) {
  const formId = "incident-form";
  openModal("Signaler un incident", "Précisez la raison pour informer le client.", `<form id="${formId}" data-form="incident" data-id="${esc(id)}">${formField("Motif", "motif", "", "textarea", true, 'placeholder="Bac absent, accès bloqué…"')}</form>`, { formId, submitLabel: "Envoyer" });
}

function openValidationForm(id) {
  const formId = "validation-form";
  openModal("Confirmer la collecte", "Saisissez le code du client ou utilisez votre position.", `<form id="${formId}" data-form="validate" data-id="${esc(id)}">
    ${formField("Code de collecte", "qr", "", "text", false, 'placeholder="Ex. BIN-AB12CD34EF56" autocomplete="off"')}
    <div class="separator"></div><p class="field-help">Vous pouvez aussi confirmer la collecte si vous êtes à proximité du point de collecte (150 m maximum).</p>
    <button class="btn btn-secondary btn-small" type="button" data-action="validate-gps" data-id="${esc(id)}">${icon("pin")} Utiliser ma position</button></form>`, { formId, submitLabel: "Confirmer avec le code" });
}

function queueOperation(operation) {
  const operations = queuedOperations();
  operations.push(operation);
  localStorage.setItem("collecte_pending_operations", JSON.stringify(operations));
}

function queuedOperations() {
  try { return JSON.parse(localStorage.getItem("collecte_pending_operations") || "[]"); } catch { return []; }
}

async function syncOperations() {
  const operations = queuedOperations();
  if (!operations.length) return toast("Aucune action en attente.");
  const result = await api.post("planning/sync/", { operations });
  const failed = (result.resultats || []).filter(item => !item.ok);
  const succeeded = (result.resultats || []).filter(item => item.ok);
  localStorage.setItem("collecte_pending_operations", JSON.stringify(failed.map(item => {
    const original = operations.find(op => op.id === item.id && op.action === item.action);
    return original || { id: item.id, action: item.action };
  })));
  if (failed.length) toast(`${succeeded.length} action(s) synchronisée(s). ${failed.length} reste(nt) à corriger.`, "error");
  else toast(`${succeeded.length} action(s) synchronisée(s).`);
  navigate("planning");
}

async function submitForm(form) {
  const data = new FormData(form);
  const formType = form.dataset.form;
  const id = form.dataset.id;
  const button = form.closest(".modal")?.querySelector(`[data-submit="${CSS.escape(form.id)}"]`) || form.querySelector('[type="submit"]');
  if (button) button.disabled = true;
  try {
    if (formType === "login") {
      try {
        const response = await request("auth/login/", { method: "POST", auth: false, body: { email: data.get("email"), password: data.get("password") } });
        persistSession(response);
        state.active = "home";
        await refreshNotifications();
        renderShell();
        toast(`Bienvenue, ${response.user.nom.split(" ")[0]}.`);
      } catch (error) {
        if (error.statusCode === 403 && error.payload.non_verifie) {
          state.pendingEmail = String(data.get("email") || "");
          showAuth("verify", error.message);
          return;
        }
        throw error;
      }
    } else if (formType === "register") {
      const payload = Object.fromEntries(data.entries());
      const response = await request("auth/register/", { method: "POST", auth: false, body: payload });
      state.pendingEmail = payload.email;
      const sent = response.email_envoye !== false;
      showAuth("verify", sent
        ? "Un code de vérification a été envoyé à votre adresse."
        : "Votre compte est créé, mais l’envoi du code a échoué. Vérifiez votre adresse puis demandez un nouvel envoi.",
      sent ? "success" : "error");
    } else if (formType === "verify") {
      const response = await request("auth/verify-otp/", { method: "POST", auth: false, body: { email: data.get("email"), code: data.get("code") } });
      persistSession(response);
      state.active = "home";
      await refreshNotifications();
      renderShell();
      toast("Votre compte est vérifié. Bienvenue !");
    } else if (formType === "point") {
      const payload = Object.fromEntries(data.entries());
      delete payload.photo;
      if (id) await api.put(`points/${id}/`, payload);
      else await api.post("points/", payload);
      closeModal();
      toast(id ? "Point mis à jour." : "Point ajouté.");
      navigate("points");
    } else if (formType === "service") {
      const payload = Object.fromEntries(data.entries());
      if (id) await api.put(`services/${id}/`, payload);
      else await api.post("services/", payload);
      closeModal();
      toast(id ? "Service mis à jour." : "Service ajouté.");
      navigate("services");
    } else if (formType === "user") {
      const payload = Object.fromEntries(data.entries());
      payload.is_active = data.has("is_active");
      if (id) {
        delete payload.email;
        delete payload.role;
        await api.put(`users/${id}/`, payload);
      } else {
        await api.post("users/", payload);
      }
      closeModal();
      toast(id ? "Compte mis à jour." : "Compte créé.");
      navigate("users");
    } else if (formType === "subscription") {
      const days = data.getAll("jours_choisis");
      const payload = {
        service: data.get("service"), duree_mois: Number(data.get("duree_mois")),
        poids_estime: Number(data.get("poids_estime")), taille: data.get("taille"),
        jours_choisis: days, renouvellement_auto: data.has("renouvellement_auto"),
        mode_paiement: data.get("mode_paiement")
      };
      if (!payload.service) throw new RequestError("Choisissez une formule pour continuer.");
      const estimate = await api.post("souscriptions/simuler/", payload);
      const estimateNode = form.querySelector("#subscription-estimate");
      estimateNode.innerHTML = `<div class="panel" style="margin-top:15px"><div class="panel-head"><div><h3>Estimation</h3><p>${estimate.gratuit ? "Votre formule bénéficie de mois offerts." : `${Number(estimate.mois)} mois de service`}</p></div></div><div class="details-row"><strong>Tarif mensuel : ${money(estimate.tarif_mensuel)}</strong><strong>Total estimé : ${money(estimate.montant_total)}</strong></div><button type="button" class="btn btn-primary btn-small" style="margin-top:13px" data-action="confirm-subscription">Confirmer et souscrire ${icon("arrow")}</button></div>`;
      const submit = document.querySelector('.modal [data-submit="subscription-form"]');
      if (submit) submit.textContent = "Mettre à jour l’estimation";
      const confirmButton = estimateNode.querySelector('[data-action="confirm-subscription"]');
      confirmButton.addEventListener("click", async () => {
        confirmButton.disabled = true;
        try {
          await api.post("souscriptions/", payload);
          closeModal();
          toast("Votre abonnement est confirmé.");
          navigate("subscriptions");
        } catch (error) {
          toast(error.message, "error");
          confirmButton.disabled = false;
        }
      });
    } else if (formType === "report") {
      const file = data.get("photo");
      let photo_url = "";
      if (file instanceof File && file.size > 0) {
        if (!file.type.startsWith("image/")) throw new RequestError("Sélectionnez un fichier image.");
        if (file.size > 10 * 1024 * 1024) throw new RequestError("La photo doit faire moins de 10 Mo.");
        photo_url = await fileToDataUrl(file);
      }
      await api.post("signalements/", {
        latitude: Number(data.get("latitude")), longitude: Number(data.get("longitude")),
        description: data.get("description") || "", photo_url
      });
      closeModal();
      toast("Votre signalement a bien été envoyé.");
      navigate("reports");
    } else if (formType === "generate-planning") {
      const result = await api.post("planning/generer/", { date: data.get("date") });
      closeModal();
      toast(`${result.crees || 0} collecte(s) planifiée(s) pour ${result.eboueurs || 0} agent(s).`);
      navigate("planning");
    } else if (formType === "express-planning") {
      await api.post("planning/express/", { point_id: data.get("point_id") });
      closeModal();
      toast("La collecte express a été ajoutée.");
      navigate("planning");
    } else if (formType === "incident") {
      await performPlanningAction(id, "incident", { motif: data.get("motif") });
      closeModal();
      navigate("planning");
    } else if (formType === "validate") {
      const qr = String(data.get("qr") || "").trim();
      if (!qr) throw new RequestError("Saisissez le code de collecte ou utilisez votre position.");
      await performPlanningAction(id, "valider", { qr });
      closeModal();
      navigate("planning");
    }
  } catch (error) {
    toast(error.message || "Une erreur est survenue. Réessayez.", "error");
    if (error.statusCode === 401 && !state.user) showAuth("login", error.message);
  } finally {
    if (button?.isConnected) button.disabled = false;
  }
}

function fileToDataUrl(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ""));
    reader.onerror = () => reject(new RequestError("La photo n’a pas pu être lue."));
    reader.readAsDataURL(file);
  });
}

function closeModal() {
  const slot = document.querySelector("#modal-slot");
  if (slot) slot.innerHTML = "";
}

async function performPlanningAction(id, action, payload = {}) {
  const paths = { arrivee: "arrivee", valider: "valider", incident: "incident" };
  try {
    await api.post(`planning/${id}/${paths[action]}/`, payload);
    toast(action === "arrivee" ? "Votre arrivée a été signalée." : action === "valider" ? "Collecte confirmée." : "Incident transmis.");
  } catch (error) {
    if (error.statusCode !== 0 && !/Connexion indisponible/i.test(error.message)) throw error;
    queueOperation({ id, action, ...payload });
    toast("Action enregistrée sur cet appareil. Elle sera synchronisée dès que la connexion sera rétablie.");
  }
}

async function refreshNotifications() {
  if (!storedToken("access")) return;
  try {
    const data = await api.get("notifications/");
    state.notificationCount = data.non_lues || 0;
    updateNotificationIndicators();
  } catch { state.notificationCount = 0; }
}

async function getLocation() {
  if (!navigator.geolocation) throw new RequestError("La position n’est pas disponible sur cet appareil.");
  return new Promise((resolve, reject) => navigator.geolocation.getCurrentPosition(
    position => resolve({ latitude: position.coords.latitude, longitude: position.coords.longitude }),
    () => reject(new RequestError("La position n’a pas pu être déterminée. Vérifiez les autorisations de localisation.")),
    { enableHighAccuracy: true, timeout: 12000, maximumAge: 30000 }
  ));
}

async function act(action, button) {
  const id = button?.dataset.id;
  if (action === "auth-login") return showAuth("login");
  if (action === "auth-register") return showAuth("register");
  if (action === "logout") {
    clearSession();
    state.active = "home";
    return showAuth("login", "Vous êtes déconnecté.", "success");
  }
  if (action === "auth-resend") {
    try {
      await request("auth/resend-otp/", { method: "POST", auth: false, body: { email: state.pendingEmail || document.querySelector('[name="email"]')?.value || "" } });
      toast("Si ce compte peut recevoir un code, un nouvel e-mail vient d’être envoyé.");
    } catch (error) { toast(error.message, "error"); }
    return;
  }
  if (action === "reload") return navigate(state.active);
  if (action === "menu") {
    const items = navItems(state.user.role);
    return openModal("Navigation", "Accédez aux rubriques de votre espace.", `<div class="nav-list">${items.map(item => navButton(item)).join("")}</div>`, { footer: false });
  }
  if (action === "new-point") {
    if (state.user.role === "ADMIN" && !state.cachedUsers.length) {
      const users = await api.get("users/?role=CLIENT");
      state.cachedUsers = users.items || [];
    }
    return openPointForm();
  }
  if (action === "edit-point") {
    const point = await api.get(`points/${id}/`);
    openPointForm(point);
    return;
  }
  if (action === "delete-point") {
    if (!window.confirm("Supprimer ce point de collecte ?")) return;
    await api.delete(`points/${id}/`);
    toast("Point supprimé.");
    return navigate("points");
  }
  if (action === "new-service") return openServiceForm();
  if (action === "edit-service") {
    const service = await api.get(`services/${id}/`);
    openServiceForm(service);
    return;
  }
  if (action === "delete-service") {
    if (!window.confirm("Supprimer ce service ?")) return;
    await api.delete(`services/${id}/`);
    toast("Service supprimé.");
    return navigate("services");
  }
  if (action === "new-user") return openUserForm();
  if (action === "edit-user") {
    const user = await api.get(`users/${id}/`);
    openUserForm(user);
    return;
  }
  if (action === "delete-user") {
    if (!window.confirm("Supprimer ce compte ? Cette action est définitive.")) return;
    await api.delete(`users/${id}/`);
    toast("Compte supprimé.");
    return navigate("users");
  }
  if (action === "new-report") return openReportForm();
  if (action === "new-subscription") {
    const services = await api.get("services/");
    state.cachedServices = services.items || [];
    const points = await api.get("points/");
    state._points = points.items || [];
    return openSubscriptionForm();
  }
  if (action === "choose-service") {
    const services = await api.get("services/");
    state.cachedServices = services.items || [];
    const points = await api.get("points/");
    state._points = points.items || [];
    return openSubscriptionForm(id);
  }
  if (action === "pay-subscription") {
    const options = [["MOBILE_MONEY", "Mobile Money"], ["CARTE", "Carte bancaire"]];
    openModal("Régler l’abonnement", "Sélectionnez votre moyen de paiement.", `<form id="pay-form" data-form="pay" data-id="${esc(id)}">${selectField("Moyen de paiement", "mode_paiement", options, "MOBILE_MONEY", true)}</form>`, { formId: "pay-form", submitLabel: "Confirmer le paiement" });
    return;
  }
  if (action === "generate-planning") return openLocationDateForm();
  if (action === "express-planning") return openExpressForm();
  if (action === "arrival") {
    await performPlanningAction(id, "arrivee");
    return navigate("planning");
  }
  if (action === "validate-collection") return openValidationForm(id);
  if (action === "incident") return openIncidentForm(id);
  if (action === "validate-gps") {
    const location = await getLocation();
    await performPlanningAction(id, "valider", location);
    closeModal();
    return navigate("planning");
  }
  if (action === "sync-planning") return syncOperations();
  if (action === "convert-report") {
    if (!window.confirm("Créer une collecte express pour ce signalement ?")) return;
    await api.post(`signalements/${id}/convertir/`, {});
    toast("Le signalement a été converti en collecte express.");
    return navigate("reports");
  }
  if (action === "treat-report") {
    await api.post(`signalements/${id}/traiter/`, {});
    toast("Le signalement a été marqué comme traité.");
    return navigate("reports");
  }
  if (action === "read-notification") {
    await api.post(`notifications/${id}/lire/`, {});
    await refreshNotifications();
    return navigate("notifications");
  }
  if (action === "read-all") {
    await api.post("notifications/lire-tout/", {});
    await refreshNotifications();
    return navigate("notifications");
  }
  if (action === "get-location") {
    const location = await getLocation();
    const form = button.closest("form");
    if (form) {
      form.elements.latitude.value = location.latitude.toFixed(6);
      form.elements.longitude.value = location.longitude.toFixed(6);
      toast("Position ajoutée au formulaire.");
    }
    return;
  }
  if (action === "confirm-subscription") return;
}

document.addEventListener("click", event => {
  const nav = event.target.closest("[data-nav]");
  if (nav) {
    closeModal();
    navigate(nav.dataset.nav);
    return;
  }
  const button = event.target.closest("[data-action]");
  if (!button) return;
  act(button.dataset.action, button).catch(error => toast(error.message || "Cette action n’a pas pu être réalisée.", "error"));
});

document.addEventListener("submit", event => {
  const form = event.target.closest("form[data-form]");
  if (!form) return;
  event.preventDefault();
  if (form.dataset.form === "pay") {
    const id = form.dataset.id;
    const mode = new FormData(form).get("mode_paiement");
    const submit = form.closest(".modal")?.querySelector('[data-submit="pay-form"]');
    if (submit) submit.disabled = true;
    api.post(`souscriptions/${id}/payer/`, { mode_paiement: mode }).then(() => {
      closeModal();
      toast("Votre paiement a été confirmé.");
      navigate("subscriptions");
    }).catch(error => toast(error.message, "error")).finally(() => { if (submit?.isConnected) submit.disabled = false; });
    return;
  }
  submitForm(form);
});

document.addEventListener("change", event => {
  if (event.target.matches("[data-planning-date]")) {
    state.planningDate = event.target.value;
    navigate("planning");
  }
});

async function boot() {
  if (!state.user || !storedToken("access")) return showAuth();
  try {
    state.user = await api.get("auth/me/");
    localStorage.setItem(TOKEN_KEYS.user, JSON.stringify(state.user));
    await refreshNotifications();
    renderShell();
  } catch (error) {
    clearSession();
    showAuth("login", error.message || "Connectez-vous pour continuer.");
  }
}

boot();
