import { normalizeLocale, t } from "./i18n.js";
import { splitSmsParts } from "./sms-split.js";
import { bindLbiFields, lbiFieldHtml } from "./ui-lbi.js";

const PREF = {
  sidebar: "unifi_sms.sidebar",
  theme: "unifi_sms.theme",
  locale: "unifi_sms.locale",
};

const state = {
  me: null,
  locale: normalizeLocale(localStorage.getItem(PREF.locale) || navigator.language?.slice(0, 2) || "de"),
  theme: localStorage.getItem(PREF.theme) === "light" ? "light" : "dark",
  expanded: localStorage.getItem(PREF.sidebar) !== "0",
  logoutOpen: false,
  logLevel: "ALL",
  logPaused: false,
  logTimer: null,
  statusTimer: null,
  smsStatus: null,
  smsSending: false,
};

function applyChrome() {
  document.documentElement.setAttribute("data-theme", state.theme === "light" ? "light" : "");
  document.documentElement.lang = state.locale;
  localStorage.setItem(PREF.theme, state.theme);
  localStorage.setItem(PREF.locale, state.locale);
}

async function api(path, opts = {}) {
  const res = await fetch(path, {
    credentials: "same-origin",
    headers: { "Content-Type": "application/json", ...(opts.headers || {}) },
    ...opts,
  });
  if (res.status === 401) throw { status: 401 };
  if (!res.ok) {
    let detail = res.statusText;
    try {
      const j = await res.json();
      detail = j.detail || detail;
    } catch {}
    throw new Error(typeof detail === "string" ? detail : JSON.stringify(detail));
  }
  if (res.status === 204) return null;
  return res.json();
}

function toast(msg, isErr = false) {
  const el = document.createElement("div");
  el.className = `toast ${isErr ? "err" : "ok"}`;
  el.textContent = msg;
  document.body.appendChild(el);
  setTimeout(() => el.remove(), 3500);
}

function escapeHtml(s) {
  return String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
}

function fmtTs(ts) {
  try {
    return new Date(ts * 1000).toLocaleString(state.locale === "en" ? "en-GB" : "de-DE");
  } catch {
    return String(ts);
  }
}

function smsUtf8Parts(text, max = 64) {
  return splitSmsParts(text, max).length;
}

function smsFactChip(label, value) {
  if (!value) return "";
  return `
    <div class="modem-chip modem-fact">
      <div class="chip-ico" aria-hidden="true"><svg viewBox="0 0 24 24"><rect x="4" y="4" width="16" height="16" rx="2"/><path d="M8 9h8M8 13h5"/></svg></div>
      <div class="chip-body">
        <div class="chip-k">${escapeHtml(label)}</div>
        <div class="chip-v">${escapeHtml(value)}</div>
      </div>
    </div>`;
}

function measureModemLayout() {
  const values = [...document.querySelectorAll(".modem-fact .chip-v")].map((el) => ({
    text: (el.textContent || "").slice(0, 80),
    clientWidth: el.clientWidth,
    scrollWidth: el.scrollWidth,
    clipped: el.scrollWidth > el.clientWidth + 1,
  }));
  // #region agent log
  fetch("http://127.0.0.1:7458/ingest/617307a5-b9d4-4557-ad01-d7ba8d199fa8",{method:"POST",headers:{"Content-Type":"application/json","X-Debug-Session-Id":"98fb6e"},body:JSON.stringify({sessionId:"98fb6e",runId:"layout",hypothesisId:"A",location:"app.js:measureModemLayout",message:"modem fact overflow",data:{facts:!!document.querySelector(".modem-a-facts"),insideMeta:!!document.querySelector(".modem-a-meta .modem-fact"),values},timestamp:Date.now()})}).catch(()=>{});
  // #endregion
}

function smsStatusLabel(st) {
  if (!st) return "…";
  if (st.last_error) return t(state.locale, "smsDown");
  if (st.dry_run) return t(state.locale, "smsDryRun");
  // SSH is lazy: configured + no last_error ⇒ OK even if connected=false
  if (st.configured) return t(state.locale, "smsConnected");
  return t(state.locale, "smsDown");
}

function smsModemHealthy(st) {
  return !!(st && st.configured && !st.last_error);
}

function navIcon(name) {
  const icons = {
    dashboard:
      '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/></svg>',
    logs: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 6h13M8 12h13M8 18h13"/><path d="M3 6h.01M3 12h.01M3 18h.01"/></svg>',
    logout:
      '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M10 17l5-5-5-5M15 12H4"/><path d="M14 4h4a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2h-4"/></svg>',
  };
  return icons[name] || "";
}

function doLogout() {
  window.location.href = "/auth/logout";
}

function renderLogin() {
  applyChrome();
  document.getElementById("app").innerHTML = `
    <div class="login-shell">
      <div class="login-card">
        <img src="/static/brand/logo.svg" alt="" width="72" height="72" />
        <h1>unifi-sms</h1>
        <p class="hint">${escapeHtml(t(state.locale, "tagline"))}</p>
        <div class="login-actions">
          <a class="btn-oidc" href="/auth/start">
            <img src="/static/brand/authentik.svg" alt="" width="24" height="24" />
            <span>${escapeHtml(t(state.locale, "loginOidc"))}</span>
          </a>
        </div>
        <div class="top-actions" style="justify-content:center;margin-top:1rem">
          <button type="button" class="ghost-btn" id="langBtn" title="${escapeHtml(t(state.locale, "tipLang"))}">${state.locale.toUpperCase()}</button>
          <button type="button" class="icon-btn" id="themeBtn" title="${escapeHtml(t(state.locale, "tipTheme"))}">${state.theme === "light" ? "☀" : "☾"}</button>
        </div>
      </div>
    </div>`;
  document.getElementById("langBtn")?.addEventListener("click", () => {
    state.locale = state.locale === "de" ? "en" : "de";
    renderLogin();
  });
  document.getElementById("themeBtn")?.addEventListener("click", () => {
    state.theme = state.theme === "light" ? "dark" : "light";
    renderLogin();
  });
}

function shell(active, bodyHtml) {
  applyChrome();
  const me = state.me;
  const title = active === "logs" ? t(state.locale, "navLogs") : t(state.locale, "navDashboard");
  const logoutModal = state.logoutOpen
    ? `<div class="modal-backdrop" id="logoutModal" role="presentation">
        <div class="modal-dialog" role="dialog" aria-modal="true" aria-labelledby="logoutTitle">
          <h2 id="logoutTitle">${escapeHtml(t(state.locale, "logoutConfirmTitle"))}</h2>
          <p>${escapeHtml(t(state.locale, "logoutConfirmBody"))}</p>
          <div class="modal-actions">
            <button type="button" class="btn" id="logoutCancel">${escapeHtml(t(state.locale, "cancel"))}</button>
            <button type="button" class="btn danger" id="logoutConfirm">${escapeHtml(t(state.locale, "logout"))}</button>
          </div>
        </div>
      </div>`
    : "";
  document.getElementById("app").innerHTML = `
    <div class="app ${state.expanded ? "expanded" : ""}">
      <aside class="sidebar">
        <div class="brand">
          <img src="/static/brand/logo.svg" alt="" />
          <span class="brand-text">unifi-sms</span>
        </div>
        <nav class="nav">
          <a href="/" class="${active === "dashboard" ? "active" : ""}">${navIcon("dashboard")}<span class="label">${escapeHtml(t(state.locale, "navDashboard"))}</span></a>
          ${
            me?.permissions?.logs
              ? `<a href="/logs" class="${active === "logs" ? "active" : ""}">${navIcon("logs")}<span class="label">${escapeHtml(t(state.locale, "navLogs"))}</span></a>`
              : ""
          }
        </nav>
        <div class="sidebar-foot">
          <button type="button" class="logout-btn" id="logoutBtn" title="${escapeHtml(t(state.locale, "tipLogout"))}" aria-label="${escapeHtml(t(state.locale, "logout"))}">
            ${navIcon("logout")}
            <span class="label">${escapeHtml(t(state.locale, "logout"))}</span>
          </button>
          <button class="collapse-btn" id="toggleSide" type="button" title="${escapeHtml(t(state.locale, state.expanded ? "navCollapse" : "navExpand"))}" aria-label="${escapeHtml(t(state.locale, state.expanded ? "navCollapse" : "navExpand"))}">
            <span aria-hidden="true">${state.expanded ? "«" : "»"}</span>
            <span class="label">${escapeHtml(t(state.locale, state.expanded ? "navCollapse" : "navExpand"))}</span>
          </button>
        </div>
      </aside>
      <div class="main">
        <header class="topbar">
          <div>
            <strong>${escapeHtml(title)}</strong>
            <div class="hint" style="margin:0">${escapeHtml(me?.display_name || me?.username || "")}</div>
          </div>
          <div class="top-actions">
            <button type="button" class="ghost-btn" id="langBtn" title="${escapeHtml(t(state.locale, "tipLang"))}">${state.locale.toUpperCase()}</button>
            <button type="button" class="icon-btn" id="themeBtn" title="${escapeHtml(t(state.locale, "tipTheme"))}">${state.theme === "light" ? "☀" : "☾"}</button>
          </div>
        </header>
        <main class="content">${bodyHtml}</main>
      </div>
    </div>
    ${logoutModal}`;
  document.getElementById("toggleSide")?.addEventListener("click", () => {
    state.expanded = !state.expanded;
    localStorage.setItem(PREF.sidebar, state.expanded ? "1" : "0");
    route();
  });
  document.getElementById("langBtn")?.addEventListener("click", () => {
    state.locale = state.locale === "de" ? "en" : "de";
    route();
  });
  document.getElementById("themeBtn")?.addEventListener("click", () => {
    state.theme = state.theme === "light" ? "dark" : "light";
    route();
  });
  document.getElementById("logoutBtn")?.addEventListener("click", () => {
    state.logoutOpen = true;
    route();
  });
  document.getElementById("logoutCancel")?.addEventListener("click", () => {
    state.logoutOpen = false;
    route();
  });
  document.getElementById("logoutConfirm")?.addEventListener("click", () => doLogout());
  document.getElementById("logoutModal")?.addEventListener("click", (e) => {
    if (e.target.id === "logoutModal") {
      state.logoutOpen = false;
      route();
    }
  });
}

function pageDashboardHtml() {
  const st = state.smsStatus;
  const healthy = smsModemHealthy(st);
  const canSend = !!state.me?.permissions?.send;
  const sent = st ? `${st.sent_today ?? 0} / ${st.daily_cap ?? 0}` : "—";
  const host = st?.host || "—";
  const rate = st?.rate_per_minute != null ? `${st.rate_per_minute}/min` : "—";
  const prefixes = st?.allow_prefixes || "+49";
  const statusCls = healthy ? "ok" : "err";
  const downCls = healthy ? "" : "is-down";
  const facts = [
    smsFactChip(t(state.locale, "smsFirmware"), st?.firmware || ""),
    smsFactChip(t(state.locale, "smsModel"), st?.model || ""),
    smsFactChip(t(state.locale, "smsSim"), st?.sim || ""),
  ].join("");
  return `
    <section id="page-sms" aria-label="${escapeHtml(t(state.locale, "navDashboard"))}">
      <article class="card" id="statusCard">
        <div class="card-head"><h2>${escapeHtml(t(state.locale, "smsModem"))}</h2></div>
        <div class="sms-card-body">
          <div class="modem-a-hero">
            <div class="modem-a-status ${downCls}">
              <div class="signal-icon" aria-hidden="true">
                <svg viewBox="0 0 24 24"><path d="M7 17a5 5 0 0 1 10 0"/><path d="M5 14a8 8 0 0 1 14 0"/><path d="M3 11a11 11 0 0 1 18 0"/><circle cx="12" cy="20" r="1.2" fill="currentColor" stroke="none"/></svg>
              </div>
              <span class="badge-pill"><span class="sms-dot ${statusCls}"></span><span>${escapeHtml(smsStatusLabel(st))}</span></span>
            </div>
            <div class="modem-a-meta">
              <div class="modem-chip">
                <div class="chip-ico" aria-hidden="true"><svg viewBox="0 0 24 24"><rect x="3" y="5" width="18" height="14" rx="2"/><path d="M7 9h4M7 13h10"/></svg></div>
                <div>
                  <div class="chip-k">${escapeHtml(t(state.locale, "smsHost"))}</div>
                  <div class="chip-v">${escapeHtml(host)}</div>
                </div>
              </div>
              <div class="modem-chip">
                <div class="chip-ico" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M4 12h4l2-6 4 12 2-6h4"/></svg></div>
                <div>
                  <div class="chip-k">${escapeHtml(t(state.locale, "smsSentToday"))}</div>
                  <div class="chip-v">${escapeHtml(sent)}</div>
                </div>
              </div>
              <div class="modem-chip">
                <div class="chip-ico" aria-hidden="true"><svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="8"/><path d="M12 8v4l2.5 1.5"/></svg></div>
                <div>
                  <div class="chip-k">${escapeHtml(t(state.locale, "smsRate"))}</div>
                  <div class="chip-v">${escapeHtml(rate)}</div>
                </div>
              </div>
            </div>
          </div>
          ${facts ? `<div class="modem-a-facts">${facts}</div>` : ""}
          ${
            st?.last_error
              ? `<p class="hint" style="margin:0.55rem 0 0;color:var(--danger);padding:0">${escapeHtml(st.last_error)}</p>`
              : ""
          }
          <p class="hint" style="margin:0.55rem 0 0;padding:0">${escapeHtml(t(state.locale, "smsAllowHint", { prefixes }))}</p>
        </div>
      </article>
      ${
        canSend
          ? `<article class="card">
        <div class="card-head"><h2>${escapeHtml(t(state.locale, "smsSendTitle"))}</h2></div>
        <div class="sms-card-body">
          <form class="sms-form" id="smsSendForm">
            <div class="row">
              ${lbiFieldHtml({
                id: "smsTo",
                name: "to",
                label: t(state.locale, "smsTo"),
                type: "tel",
                required: true,
                extraAttrs: 'inputmode="tel" autocomplete="tel"',
                escapeHtml,
              })}
              ${lbiFieldHtml({
                id: "smsMsg",
                name: "message",
                label: t(state.locale, "smsMessage"),
                multiline: true,
                required: true,
                extraAttrs: 'maxlength="480"',
                height: 96,
                escapeHtml,
              })}
              <div class="send-wrap">
                <button class="btn primary" type="submit" id="smsSendBtn" ${state.smsSending ? "disabled" : ""}>
                  ${escapeHtml(t(state.locale, state.smsSending ? "smsSending" : "smsSend"))}
                </button>
              </div>
            </div>
            <p class="hint" id="smsCharHint" style="padding:0;margin:0"></p>
          </form>
        </div>
      </article>`
          : `<article class="card"><p class="hint" style="margin:0">${escapeHtml(t(state.locale, "smsReadOnly"))}</p></article>`
      }
    </section>`;
}

function bindSmsForm() {
  const root = document.getElementById("app") || document;
  bindLbiFields(root);
  const msg = document.getElementById("smsMsg");
  const hint = document.getElementById("smsCharHint");
  const updateHint = () => {
    if (!hint) return;
    const n = (msg?.value || "").length;
    const parts = smsUtf8Parts(msg?.value || "");
    hint.textContent = t(state.locale, "smsCharHint", { n, parts });
  };
  msg?.addEventListener("input", updateHint);
  updateHint();
  document.getElementById("smsSendForm")?.addEventListener("submit", async (e) => {
    e.preventDefault();
    const to = document.getElementById("smsTo")?.value.trim() || "";
    const message = document.getElementById("smsMsg")?.value || "";
    state.smsSending = true;
    const btn = document.getElementById("smsSendBtn");
    if (btn) {
      btn.disabled = true;
      btn.textContent = t(state.locale, "smsSending");
    }
    try {
      const out = await api("/api/v1/ui/send", { method: "POST", body: JSON.stringify({ to, message }) });
      toast(t(state.locale, "smsToastSent", { parts: out.parts ?? 1 }));
      await refreshStatus();
      paintStatusCard();
    } catch (err) {
      toast(err.message || String(err), true);
    } finally {
      state.smsSending = false;
      if (btn) {
        btn.disabled = false;
        btn.textContent = t(state.locale, "smsSend");
      }
    }
  });
}

function paintStatusCard() {
  const card = document.getElementById("statusCard");
  if (!card) return;
  const tmp = document.createElement("div");
  tmp.innerHTML = pageDashboardHtml();
  const next = tmp.querySelector("#statusCard");
  if (next) card.replaceWith(next);
  requestAnimationFrame(measureModemLayout);
}

async function refreshStatus() {
  try {
    state.smsStatus = await api("/api/v1/status");
  } catch (err) {
    if (err?.status === 401) throw err;
    state.smsStatus = {
      configured: false,
      connected: false,
      last_error: String(err.message || err).slice(0, 200) || t(state.locale, "smsLoadError"),
    };
  }
}

async function pageDashboard() {
  await refreshStatus();
  shell("dashboard", pageDashboardHtml());
  requestAnimationFrame(measureModemLayout);
  bindSmsForm();
  clearInterval(state.statusTimer);
  state.statusTimer = setInterval(async () => {
    if (document.hidden || location.pathname.startsWith("/logs")) return;
    try {
      await refreshStatus();
      paintStatusCard();
    } catch (err) {
      if (err?.status === 401) route();
    }
  }, 15000);
}

async function pageLogs() {
  shell(
    "logs",
    `
    <section class="card">
      <div class="log-toolbar">
        <input id="logSearch" placeholder="${escapeHtml(t(state.locale, "logsSearch"))}" />
        ${["ALL", "INFO", "WARN", "ERROR"]
          .map((l) => `<button type="button" class="chip ${state.logLevel === l ? "active" : ""}" data-level="${l}">${l}</button>`)
          .join("")}
        <button type="button" class="btn" id="logPause">${escapeHtml(t(state.locale, state.logPaused ? "resume" : "pause"))}</button>
        ${state.me?.permissions?.send ? `<button type="button" class="btn" id="logClear">${escapeHtml(t(state.locale, "clear"))}</button>` : ""}
      </div>
      <div class="log-box" id="logBox"></div>
    </section>`,
  );
  const box = document.getElementById("logBox");
  const paint = async () => {
    if (state.logPaused) return;
    const data = await api("/api/v1/logs?limit=200");
    const q = (document.getElementById("logSearch")?.value || "").toLowerCase();
    const items = data.items.filter((i) => {
      if (state.logLevel !== "ALL" && i.level !== state.logLevel) return false;
      if (q && !`${i.level} ${i.message}`.toLowerCase().includes(q)) return false;
      return true;
    });
    box.innerHTML =
      items
        .map((i) => {
          const cls = i.level === "ERROR" ? "error" : i.level === "WARN" ? "warn" : "";
          return `<div class="log-line ${cls}">[${fmtTs(i.ts)}] ${i.level} ${escapeHtml(i.message)}</div>`;
        })
        .join("") || `<div class="muted">${escapeHtml(t(state.locale, "logsEmpty"))}</div>`;
    box.scrollTop = box.scrollHeight;
  };
  document.querySelectorAll("[data-level]").forEach((btn) =>
    btn.addEventListener("click", () => {
      state.logLevel = btn.getAttribute("data-level");
      route();
    }),
  );
  document.getElementById("logPause")?.addEventListener("click", () => {
    state.logPaused = !state.logPaused;
    route();
  });
  document.getElementById("logClear")?.addEventListener("click", async () => {
    await api("/api/v1/logs", { method: "DELETE" });
    await paint();
  });
  document.getElementById("logSearch")?.addEventListener("input", () => paint());
  await paint();
  clearInterval(state.logTimer);
  state.logTimer = setInterval(paint, 4000);
}

async function route() {
  clearInterval(state.logTimer);
  clearInterval(state.statusTimer);
  applyChrome();
  try {
    state.me = await api("/api/v1/me");
  } catch (err) {
    if (err?.status === 401) {
      renderLogin();
      return;
    }
    toast(err.message || String(err), true);
    renderLogin();
    return;
  }
  const path = location.pathname;
  if (path.startsWith("/logs")) await pageLogs();
  else await pageDashboard();
}

window.addEventListener("popstate", route);
document.addEventListener("click", (e) => {
  const a = e.target.closest("a[href^='/']");
  if (!a || a.getAttribute("href").startsWith("/auth")) return;
  e.preventDefault();
  history.pushState({}, "", a.getAttribute("href"));
  route();
});
route();
