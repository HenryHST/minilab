/**
 * Message-in-a-bottle scene for the Podcraft SMS page.
 * Pier + beacon = modem status, gauge = daily quota, bottles drift to the phone on the shore.
 */

const SVG_NS = "http://www.w3.org/2000/svg";
const W = 960;
const H = 320;
const SKY = 150;
const PART_BYTES = 64;
const DRIFT_MS = 2200;
const STAGGER_MS = 350;
const DELIVERED_MS = 4000;
const DRIFT_PATH = "M 208 186 Q 470 136 752 206";
const GAUGE_H = 92;

/**
 * Split text into SMS parts of at most `max` UTF-8 bytes without cutting code points.
 * @param {string} text
 * @param {number} max
 * @returns {string[]}
 */
export function splitUtf8Parts(text, max = PART_BYTES) {
  const parts = [];
  let cur = "";
  let bytes = 0;
  for (const ch of String(text || "")) {
    const cp = ch.codePointAt(0);
    const n = cp < 0x80 ? 1 : cp < 0x800 ? 2 : cp < 0x10000 ? 3 : 4;
    if (bytes + n > max && cur) {
      parts.push(cur);
      cur = "";
      bytes = 0;
    }
    cur += ch;
    bytes += n;
  }
  if (cur) parts.push(cur);
  return parts;
}

/**
 * @param {string} s
 */
export function utf8Bytes(s) {
  let n = 0;
  for (const ch of String(s || "")) {
    const cp = ch.codePointAt(0);
    n += cp < 0x80 ? 1 : cp < 0x800 ? 2 : cp < 0x10000 ? 3 : 4;
  }
  return n;
}

/**
 * Daily quota level.
 * @param {unknown} sent
 * @param {unknown} cap
 * @returns {{ ratio: number, tone: "idle"|"ok"|"warn"|"bad" }}
 */
export function quotaLevel(sent, cap) {
  const s = Number(sent);
  const c = Number(cap);
  if (!Number.isFinite(c) || c <= 0 || !Number.isFinite(s)) return { ratio: 0, tone: "idle" };
  const ratio = Math.max(0, Math.min(1, s / c));
  const tone = ratio >= 0.9 ? "bad" : ratio >= 0.7 ? "warn" : "ok";
  return { ratio, tone };
}

/**
 * Modem status → beacon tone.
 * @param {object|null} st
 * @returns {"idle"|"ok"|"warn"|"bad"}
 */
export function beaconTone(st) {
  if (!st || !st.bridge_configured) return "idle";
  if (st.last_error) return "bad";
  if (st.dry_run) return "warn";
  return "ok";
}

function wavePath(y, amp, len) {
  let d = `M -60 ${y} q${len / 2},-${amp} ${len},0`;
  for (let x = -60 + len; x < W + 60; x += len) d += ` t${len},0`;
  return d;
}

function esc(s) {
  return String(s ?? "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}

function bottleMarkup(cls) {
  return `<g class="sms-bottle ${cls}"><g class="tm-float d1"><g class="body" transform="rotate(-14)">
    <rect class="glass" x="-24" y="-7" width="36" height="14" rx="6"/>
    <rect class="glass neck" x="10" y="-3.6" width="13" height="7.2" rx="2"/>
    <rect class="paper" x="-17" y="-4" width="20" height="8" rx="1.2"/>
    <line class="ink" x1="-14" y1="-1.5" x2="0" y2="-1.5"/><line class="ink" x1="-14" y1="1.5" x2="-4" y2="1.5"/>
    <rect class="cork" x="21" y="-4.2" width="6" height="8.4" rx="1.5"/>
    <path class="shine" d="M-19 -4 h14"/>
  </g></g></g>`;
}

/**
 * Scene markup (SVG + phone overlay). Static parts only; dynamic bits are filled by bindSmsScene.
 * @param {Record<string,string>} labels
 */
export function smsSceneHtml(labels = {}) {
  const L = {
    sceneAria: labels.sceneAria || "SMS scene",
    recipient: labels.recipient || "Recipient",
    previewEmpty: labels.previewEmpty || "Your message appears here…",
    quota: labels.quota || "Daily quota",
  };
  const stars = [
    [0.3, 44, 1.1, ""],
    [0.4, 70, 1, " s2"],
    [0.5, 36, 1.3, " s3"],
    [0.58, 84, 1, ""],
    [0.66, 52, 1.1, " s2"],
    [0.88, 96, 1, " s3"],
  ]
    .map(([fx, y, r, c]) => `<circle class="tm-star${c}" cx="${W * fx}" cy="${y}" r="${r}"/>`)
    .join("");
  const mx = W * 0.72;
  const ticks = [0.25, 0.5, 0.75, 1]
    .map((f) => `<line class="tick" x1="6" y1="${GAUGE_H - f * GAUGE_H}" x2="11" y2="${GAUGE_H - f * GAUGE_H}"/>`)
    .join("");
  const planks = Array.from({ length: 9 }, (_, i) => `<line class="plank" x1="${12 + i * 22}" y1="146" x2="${12 + i * 22}" y2="154"/>`).join("");
  return `
  <div class="sms-scene" data-sms-scene>
    <svg class="sms-sea" viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc(L.sceneAria)}">
      <defs>
        <linearGradient id="sms-sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" class="tm-g-sky-top"/><stop offset="1" class="tm-g-sky-bot"/></linearGradient>
        <linearGradient id="sms-sea" x1="0" y1="0" x2="0" y2="1"><stop offset="0" class="tm-g-sea-top"/><stop offset="1" class="tm-g-sea-deep"/></linearGradient>
        <radialGradient id="sms-moonglow"><stop offset="0" class="tm-g-moon"/><stop offset="1" class="tm-g-moon-out"/></radialGradient>
        <filter id="sms-glow" x="-120%" y="-120%" width="340%" height="340%"><feGaussianBlur stdDeviation="2.4" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge></filter>
        <filter id="sms-blur" x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation="1.2"/></filter>
      </defs>
      <rect class="tm-skyfill sky" x="0" y="0" width="${W}" height="${SKY}"/>
      <rect class="tm-seafill sea" x="0" y="${SKY}" width="${W}" height="${H - SKY}"/>
      <circle class="tm-moonglow moonglow" cx="${mx}" cy="40" r="110"/>
      <path class="tm-moon" d="M${mx - 10} 26 a16 16 0 1 0 14 23 a12.5 12.5 0 1 1 -14 -23 z"/>
      ${stars}
      <path class="tm-gull" d="M${W * 0.5} 78 q5 -5 10 0 q5 -5 10 0"/>
      <path class="tm-gull g2" d="M${W * 0.55} 62 q4 -4 8 0 q4 -4 8 0"/>
      <line class="tm-horizon" x1="0" y1="${SKY + 2}" x2="${W}" y2="${SKY + 2}"/>
      <line class="tm-shimmer" x1="${mx - 50}" y1="${SKY + 24}" x2="${mx + 50}" y2="${SKY + 24}"/>
      <path class="tm-wave back" d="${wavePath(172, 4, 16)}"/>

      <path class="sms-lane" d="${DRIFT_PATH}"/>
      <path class="sms-lane-measure" data-drift d="${DRIFT_PATH}"/>

      <g class="sms-shore">
        <path class="sand" d="M 726 ${H} Q 752 214 850 206 L ${W} 203 L ${W} ${H} Z"/>
        <path class="sand dark" d="M 748 ${H} Q 770 236 850 232 L ${W} 230 L ${W} ${H} Z"/>
        <ellipse class="rock" cx="790" cy="214" rx="16" ry="6"/>
        <ellipse class="rock r2" cx="820" cy="222" rx="10" ry="4"/>
        <path class="grass" d="M900 206 q-2 -10 2 -16 M906 206 q2 -9 -1 -15 M912 206 q-1 -8 3 -13"/>
        <circle class="ripple" data-ripple cx="752" cy="208" r="4"/>
        <circle class="ripple r2" data-ripple cx="752" cy="208" r="4"/>
      </g>

      <g class="sms-pier">
        <g class="tm-reflect"><rect class="piling" x="32" y="150" width="8" height="40"/><rect class="piling" x="82" y="150" width="8" height="40"/><rect class="piling" x="132" y="150" width="8" height="40"/><rect class="piling" x="182" y="150" width="8" height="40"/></g>
        <rect class="piling" x="32" y="120" width="8" height="72" rx="1"/>
        <rect class="piling" x="82" y="120" width="8" height="76" rx="1"/>
        <rect class="piling" x="132" y="120" width="8" height="74" rx="1"/>
        <rect class="piling" x="182" y="120" width="8" height="78" rx="1"/>
        <rect class="deck" x="0" y="142" width="206" height="11" rx="2"/>
        ${planks}
        <rect class="post" x="194" y="86" width="4" height="56" rx="1"/>
        <rect class="lamp-house" x="186" y="70" width="20" height="18" rx="3"/>
        <path class="lamp-roof" d="M184 70 L196 60 L208 70 Z"/>
        <circle class="ring" data-ring cx="196" cy="79" r="6"/>
        <circle class="ring r2" data-ring cx="196" cy="79" r="6"/>
        <circle class="sms-beacon idle" data-beacon cx="196" cy="79" r="5"/>
        <g class="sms-gauge" transform="translate(60 96)" data-gauge>
          <title data-gauge-title>${esc(L.quota)}</title>
          <rect class="staff" x="-6" y="0" width="12" height="${GAUGE_H + 4}" rx="3"/>
          <rect class="fill idle" data-gauge-fill x="-4" y="${GAUGE_H}" width="8" height="0" rx="2"/>
          ${ticks}
          <text class="val" data-gauge-val x="0" y="-9" text-anchor="middle">—</text>
          <text class="cap" x="16" y="${GAUGE_H + 2}">0</text>
          <text class="cap" x="16" y="6">100%</text>
        </g>
      </g>

      <path class="tm-wave mid" d="${wavePath(214, 6, 20)}"/>
      <g data-layer="bottles"></g>
      <g class="sms-idle-bottle" data-idle-bottle transform="translate(214 184)">${bottleMarkup("idle")}</g>
      <path class="tm-wave front" d="${wavePath(256, 9, 27)}"/>
      <path class="tm-wave fore" d="${wavePath(H - 6, 10, 30)}"/>
    </svg>
    <div class="sms-status-pill badge-pill" data-status-pill><span class="sms-dot" data-status-dot></span><span data-status-text>…</span></div>
    <div class="sms-phone" data-phone>
      <div class="sms-phone-head"><span class="k">${esc(L.recipient)}</span><span class="v" data-phone-to>—</span></div>
      <div class="sms-phone-body" data-phone-body><div class="sms-bubble empty">${esc(L.previewEmpty)}</div></div>
      <div class="sms-phone-foot" data-phone-foot hidden></div>
    </div>
  </div>`;
}

/**
 * Bind the scene controller.
 * @param {HTMLElement} root element containing `[data-sms-scene]`
 * @param {{ reduceMotion?: boolean, labels?: Record<string,string> }} opts
 */
export function bindSmsScene(root, opts = {}) {
  const { reduceMotion = false, labels = {} } = opts;
  const L = {
    previewEmpty: labels.previewEmpty || "Your message appears here…",
    previewPart: labels.previewPart || "Part {i}/{n} · {b}/64 B",
    delivered: labels.delivered || "Delivered",
    failed: labels.failed || "Not delivered",
    quota: labels.quota || "Daily quota",
    quotaOf: labels.quotaOf || "{sent} / {cap}",
  };
  const scene = root.querySelector("[data-sms-scene]");
  if (!scene) return null;
  const q = (sel) => scene.querySelector(sel);
  const beacon = q("[data-beacon]");
  const rings = scene.querySelectorAll("[data-ring]");
  const gauge = q("[data-gauge]");
  const gaugeFill = q("[data-gauge-fill]");
  const gaugeVal = q("[data-gauge-val]");
  const gaugeTitle = q("[data-gauge-title]");
  const statusDot = q("[data-status-dot]");
  const statusText = q("[data-status-text]");
  const phoneTo = q("[data-phone-to]");
  const phoneBody = q("[data-phone-body]");
  const phoneFoot = q("[data-phone-foot]");
  const bottles = q('[data-layer="bottles"]');
  const idleBottle = q("[data-idle-bottle]");
  const drift = q("[data-drift]");
  const ripples = scene.querySelectorAll("[data-ripple]");

  let phase = "idle";
  let raf = 0;
  let resetTimer = 0;
  let active = [];
  let draft = { to: "", message: "" };

  const fmt = (s, vars) => s.replace(/\{(\w+)\}/g, (_, k) => String(vars[k] ?? ""));

  function setPhase(p) {
    phase = p;
    scene.dataset.phase = p;
  }

  /**
   * @param {object|null} st
   * @param {string} [label]
   */
  function setStatus(st, label) {
    const tone = beaconTone(st);
    beacon.setAttribute("class", `sms-beacon ${tone}`);
    rings.forEach((r) => r.setAttribute("class", `ring${r.classList.contains("r2") ? " r2" : ""} ${tone}`));
    statusDot.className = `sms-dot ${tone === "ok" ? "ok" : tone === "idle" ? "" : tone === "warn" ? "warn" : "err"}`;
    if (label != null) statusText.textContent = label;
    const sent = st?.sent_today ?? 0;
    const cap = st?.daily_cap ?? 0;
    const { ratio, tone: qt } = quotaLevel(sent, cap);
    const h = Math.round(ratio * GAUGE_H);
    gaugeFill.setAttribute("class", `fill ${qt}`);
    gaugeFill.setAttribute("y", String(GAUGE_H - h));
    gaugeFill.setAttribute("height", String(h));
    gaugeVal.textContent = cap > 0 ? fmt(L.quotaOf, { sent, cap }) : "—";
    gaugeTitle.textContent = `${L.quota}: ${cap > 0 ? fmt(L.quotaOf, { sent, cap }) : "—"}`;
    gauge.setAttribute("data-tone", qt);
  }

  /**
   * @param {{ to?: string, message?: string }} d
   */
  function setDraft(d) {
    draft = { to: d.to ?? draft.to, message: d.message ?? draft.message };
    if (phase === "failed" || phase === "delivered") reset();
    phoneTo.textContent = draft.to.trim() || "—";
    const parts = splitUtf8Parts(draft.message);
    phoneBody.replaceChildren();
    if (!parts.length) {
      const b = document.createElement("div");
      b.className = "sms-bubble empty";
      b.textContent = L.previewEmpty;
      phoneBody.appendChild(b);
    } else {
      parts.forEach((p, i) => {
        const b = document.createElement("div");
        b.className = "sms-bubble";
        const txt = document.createElement("div");
        txt.className = "txt";
        txt.textContent = p;
        const meta = document.createElement("small");
        meta.textContent = fmt(L.previewPart, { i: i + 1, n: parts.length, b: utf8Bytes(p) });
        b.append(txt, meta);
        phoneBody.appendChild(b);
      });
    }
    phoneBody.scrollTop = phoneBody.scrollHeight;
  }

  /**
   * Launch `n` bottles; resolves when the last one reaches the shore.
   * @param {number} n
   * @returns {Promise<void>}
   */
  function send(n) {
    clearTimeout(resetTimer);
    cancelAnimationFrame(raf);
    clearBottles();
    phoneFoot.hidden = true;
    setPhase("sending");
    const count = Math.max(1, Number(n) || 1);
    if (reduceMotion || !drift.getTotalLength) {
      return Promise.resolve();
    }
    const len = drift.getTotalLength();
    const t0 = performance.now();
    for (let i = 0; i < count; i++) {
      const g = document.createElementNS(SVG_NS, "g");
      g.setAttribute("class", "sms-bottle-wrap");
      g.innerHTML = bottleMarkup("drift");
      bottles.appendChild(g);
      active.push({ g, start: t0 + i * STAGGER_MS, done: false });
    }
    idleBottle.classList.add("away");
    return new Promise((resolve) => {
      const tick = (now) => {
        if (phase !== "sending") return resolve();
        let pending = false;
        for (const b of active) {
          if (b.done) continue;
          const k = (now - b.start) / DRIFT_MS;
          if (k < 0) {
            pending = true;
            continue;
          }
          const e = k < 0.5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2;
          const p = drift.getPointAtLength(Math.min(1, e) * len);
          const bob = Math.sin(now / 260 + b.start) * 2;
          g_set(b.g, p.x, p.y + bob, k);
          if (k >= 1) {
            b.done = true;
            b.g.classList.add("landed");
          } else pending = true;
        }
        if (pending) raf = requestAnimationFrame(tick);
        else resolve();
      };
      raf = requestAnimationFrame(tick);
    });
  }

  function g_set(g, x, y, k) {
    const s = k >= 0.92 ? Math.max(0.6, 1 - (k - 0.92) * 5) : 1;
    g.setAttribute("transform", `translate(${x.toFixed(1)} ${y.toFixed(1)}) scale(${s.toFixed(3)})`);
  }

  /**
   * @param {{ parts?: number, silent?: boolean }} info
   */
  function delivered(info = {}) {
    cancelAnimationFrame(raf);
    setPhase("delivered");
    if (!info.silent) clearBottles();
    idleBottle.classList.remove("away");
    phoneFoot.hidden = false;
    phoneFoot.className = "sms-phone-foot ok";
    phoneFoot.textContent = info.parts ? `${L.delivered} · ${info.parts}×` : L.delivered;
    ripples.forEach((r) => {
      r.classList.remove("go");
      void r.getBoundingClientRect();
      r.classList.add("go");
    });
    clearTimeout(resetTimer);
    resetTimer = setTimeout(() => {
      if (phase === "delivered") {
        phoneFoot.hidden = true;
        setPhase("idle");
      }
    }, DELIVERED_MS);
  }

  /**
   * @param {string} [msg]
   */
  function failed(msg) {
    cancelAnimationFrame(raf);
    setPhase("failed");
    for (const b of active) b.g.classList.add("sink");
    if (!active.length) {
      const g = document.createElementNS(SVG_NS, "g");
      g.setAttribute("class", "sms-bottle-wrap sink");
      g.innerHTML = bottleMarkup("drift");
      g.setAttribute("transform", "translate(330 176)");
      bottles.appendChild(g);
      active.push({ g, start: 0, done: true });
    }
    idleBottle.classList.remove("away");
    phoneFoot.hidden = false;
    phoneFoot.className = "sms-phone-foot bad";
    phoneFoot.textContent = msg ? `${L.failed} · ${msg}` : L.failed;
  }

  function clearBottles() {
    for (const b of active) b.g.remove();
    active = [];
  }

  function reset() {
    cancelAnimationFrame(raf);
    clearTimeout(resetTimer);
    clearBottles();
    idleBottle.classList.remove("away");
    phoneFoot.hidden = true;
    setPhase("idle");
  }

  function destroy() {
    reset();
  }

  setPhase("idle");
  return { setStatus, setDraft, send, delivered, failed, reset, destroy, get phase() { return phase; } };
}
