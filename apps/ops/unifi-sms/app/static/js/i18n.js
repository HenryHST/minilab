const STRINGS = {
  de: {
    tagline: "UniFi U5G SMS-Bridge für Authentik — OTP, Events, Test-SMS.",
    loginOidc: "Mit Authentik anmelden",
    tipTheme: "Theme umschalten",
    tipLang: "Sprache umschalten",
    tipLogout: "Abmelden",
    navDashboard: "Dashboard",
    navLogs: "Logs",
    navExpand: "Sidebar erweitern",
    navCollapse: "Sidebar einklappen",
    logout: "Abmelden",
    logoutConfirmTitle: "Abmelden?",
    logoutConfirmBody: "Die Authentik-Sitzung wird beendet.",
    cancel: "Abbrechen",
    smsModem: "Modem",
    smsHost: "Host",
    smsSentToday: "Heute gesendet",
    smsRate: "Rate",
    smsAllowHint: "Erlaubte Prefixe: {prefixes} · max. 64 UTF-8-Bytes pro SMS-Teil",
    smsSendTitle: "SMS senden",
    smsTo: "An",
    smsMessage: "Nachricht",
    smsSend: "Senden",
    smsSending: "Senden…",
    smsCharHint: "{n} / 480 · ~{parts} SMS-Teil(e)",
    smsConnected: "verbunden",
    smsDown: "offline",
    smsDryRun: "dry-run",
    smsToastSent: "Gesendet ({parts} Teil)",
    smsReadOnly: "Nur Lesen — zum Senden brauchst du unifi_sms_admins.",
    smsLoadError: "Modem-Status konnte nicht geladen werden.",
    logsSearch: "Suchen…",
    pause: "Pause",
    resume: "Weiter",
    clear: "Leeren",
    logsEmpty: "Keine Log-Einträge",
  },
  en: {
    tagline: "UniFi U5G SMS bridge for Authentik — OTP, events, test SMS.",
    loginOidc: "Sign in with Authentik",
    tipTheme: "Toggle theme",
    tipLang: "Toggle language",
    tipLogout: "Sign out",
    navDashboard: "Dashboard",
    navLogs: "Logs",
    navExpand: "Expand sidebar",
    navCollapse: "Collapse sidebar",
    logout: "Logout",
    logoutConfirmTitle: "Sign out?",
    logoutConfirmBody: "Your Authentik session will end.",
    cancel: "Cancel",
    smsModem: "Modem",
    smsHost: "Host",
    smsSentToday: "Sent today",
    smsRate: "Rate",
    smsAllowHint: "Allowed prefixes: {prefixes} · max 64 UTF-8 bytes per SMS part",
    smsSendTitle: "Send SMS",
    smsTo: "To",
    smsMessage: "Message",
    smsSend: "Send",
    smsSending: "Sending…",
    smsCharHint: "{n} / 480 · ~{parts} SMS part(s)",
    smsConnected: "connected",
    smsDown: "offline",
    smsDryRun: "dry-run",
    smsToastSent: "Sent ({parts} part)",
    smsReadOnly: "Read-only — need unifi_sms_admins to send.",
    smsLoadError: "Could not load modem status.",
    logsSearch: "Search…",
    pause: "Pause",
    resume: "Resume",
    clear: "Clear",
    logsEmpty: "No log entries",
  },
};

export function normalizeLocale(raw) {
  return raw === "en" ? "en" : "de";
}

export function t(locale, key, vars = {}) {
  const table = STRINGS[normalizeLocale(locale)] || STRINGS.de;
  let s = table[key] || STRINGS.en[key] || key;
  for (const [k, v] of Object.entries(vars)) {
    s = s.replaceAll(`{${k}}`, String(v));
  }
  return s;
}
