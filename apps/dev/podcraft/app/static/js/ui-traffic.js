/**
 * Harbor-style echo traffic map for Podcraft.
 * Browser = lighthouse, pods = sailboats (logo), leaves = buoys; all float on water rows.
 * Overlay lives on document.body so SPA re-renders do not tear it down.
 */

const SVG_NS = "http://www.w3.org/2000/svg";
const ECHO_POLL_MS = 10000;
const ECHO_TIMEOUT_MS = 10000;
const FAST_MS = 50;
const SLOW_MS = 100;
const CROSSING_MS = 400;
const SLOW_CROSSING_MS = 900;
const HISTORY_MAX = 24;

const HARBOR = {
  left: 118,
  right: 96,
  stepMin: 96,
  stepMax: 230,
  sky: 150,
  backOffset: 50,
  rowGap: 100,
  backScale: 0.82,
  bottom: 96,
  minWidth: 320,
};
const LOGO_HULL = "M18 38h28l-3 8H21l-3-8z";
const LOGO_SAIL = "M22 36 30 18l4 10 6-8 3 16H22z";
const HALF_W = { client: 40, pod: 34, backend: 26, leaf: 14 };

/**
 * @param {unknown} ms
 * @returns {string}
 */
export function formatMs(ms) {
  const n = Number(ms);
  if (!Number.isFinite(n) || n < 0) return "—";
  if (n < 10) return `${n.toFixed(1)} ms`;
  if (n < 1000) return `${Math.round(n)} ms`;
  return `${(n / 1000).toFixed(2)} s`;
}

/**
 * Parse duration strings like "0.002134s" to milliseconds.
 * @param {unknown} raw
 * @returns {number|null}
 */
export function durationToMs(raw) {
  if (raw == null) return null;
  if (typeof raw === "number" && Number.isFinite(raw)) return raw * 1000;
  const s = String(raw).trim();
  const m = s.match(/^([0-9]*\.?[0-9]+)\s*s$/i);
  if (m) return Number(m[1]) * 1000;
  const n = Number(s);
  return Number.isFinite(n) ? n : null;
}

/**
 * @param {string|null|undefined} header
 * @returns {number|null}
 */
export function parseServerTimingApp(header) {
  if (!header) return null;
  const m = String(header).match(/app(?:;dur=([0-9]*\.?[0-9]+))?/i);
  if (!m || m[1] == null) return null;
  const n = Number(m[1]);
  return Number.isFinite(n) ? n : null;
}

/**
 * Normalize echo JSON (or leaf text) into a drawable hop tree.
 * @param {object|null} graph
 * @param {{ hostname?: string, status?: number, error?: string, rttMs?: number, serverTimingMs?: number|null }} meta
 */
export function buildCallGraph(graph, meta = {}) {
  const client = {
    key: "client",
    kind: "client",
    label: "browser",
    children: [],
  };
  const rootHost = (graph && graph.hostname) || meta.hostname || "podcraft";
  const root = {
    key: "root",
    kind: "pod",
    label: rootHost,
    hostname: rootHost,
    status: meta.status ?? (graph ? 200 : undefined),
    durationMs: meta.rttMs ?? null,
    networkMs:
      meta.rttMs != null && meta.serverTimingMs != null
        ? Math.max(0, meta.rttMs - meta.serverTimingMs)
        : null,
    error: meta.error || null,
    children: [],
  };
  client.children = [root];
  if (graph && Array.isArray(graph.backends)) {
    root.children = graph.backends.map((b, i) => hopFromBackend(b, `b${i}`));
  }
  return client;
}

/**
 * @param {object} backend
 * @param {string} key
 */
function hopFromBackend(backend, key) {
  const url = String(backend.url || "");
  const host = backend.hostname || serviceName(url) || "backend";
  const hop = {
    key,
    kind: "backend",
    label: host,
    hostname: backend.hostname || null,
    url,
    status: backend.status,
    durationMs: durationToMs(backend.duration),
    error: backend.error || null,
    children: [],
  };
  if (Array.isArray(backend.backends)) {
    hop.children = backend.backends.map((b, i) => hopFromBackend(b, `${key}.${i}`));
  }
  return hop;
}

/**
 * @param {string} url
 */
export function serviceName(url) {
  try {
    const u = new URL(url);
    return u.hostname.split(".")[0] || u.hostname;
  } catch {
    return String(url || "").replace(/^https?:\/\//, "").split(/[/:]/)[0] || "";
  }
}

/**
 * @param {object} root
 * @returns {number}
 */
export function graphDepth(root) {
  let max = 0;
  const walk = (n, d) => {
    max = Math.max(max, d);
    for (const c of n.children || []) walk(c, d + 1);
  };
  walk(root, 0);
  return max;
}

/**
 * Latency tone for a hop: idle (client / no data), ok, warn, bad.
 * @param {{ kind?: string, error?: string|null, status?: number, durationMs?: number|null }} hop
 * @returns {"idle"|"ok"|"warn"|"bad"}
 */
export function latencyTone(hop) {
  if (!hop || hop.kind === "client") return "idle";
  if (hop.error || (typeof hop.status === "number" && hop.status >= 400)) return "bad";
  const d = hop.durationMs;
  if (d == null || !Number.isFinite(d)) return "idle";
  if (d < FAST_MS) return "ok";
  if (d < SLOW_MS) return "warn";
  return "bad";
}

/**
 * Append a finite sample to a bounded history (returns a new array).
 * @param {number[]} arr
 * @param {unknown} value
 * @param {number} max
 * @returns {number[]}
 */
export function pushHistory(arr, value, max = HISTORY_MAX) {
  const base = Array.isArray(arr) ? arr : [];
  const n = Number(value);
  if (!Number.isFinite(n)) return base.slice(-max);
  const out = base.concat([n]);
  return out.length > max ? out.slice(out.length - max) : out;
}

/**
 * Harbor layout: x by preorder index, y by water row (0 = front, 1 = back).
 * @param {object} root
 * @param {number} width available canvas width
 */
export function layoutHarbor(root, width) {
  const nodes = [];
  const place = (node, depth, parentKey, row) => {
    const kids = node.children || [];
    nodes.push({ ...node, depth, parentKey, row, order: nodes.length, children: kids });
    kids.forEach((c, i) => {
      const childRow = kids.length === 1 ? row : (row + i + 1) % 2;
      place(c, depth + 1, node.key, childRow);
    });
  };
  place(root, 0, null, 0);

  const n = nodes.length;
  const avail = Math.max(HARBOR.minWidth, width) - HARBOR.left - HARBOR.right;
  const step = n > 1 ? Math.min(HARBOR.stepMax, Math.max(HARBOR.stepMin, avail / (n - 1))) : 0;
  const totalWidth = Math.max(width, HARBOR.left + HARBOR.right + step * Math.max(0, n - 1));
  const backY = HARBOR.sky + HARBOR.backOffset;
  const frontY = backY + HARBOR.rowGap;

  const hops = nodes.map((h) => {
    const leaf = h.kind === "backend" && !h.children.length;
    const shape = h.kind === "client" ? "client" : h.kind === "pod" ? "pod" : leaf ? "leaf" : "backend";
    const scale = h.row === 0 ? 1 : HARBOR.backScale;
    return {
      ...h,
      shape,
      scale,
      x: HARBOR.left + h.order * step,
      y: h.row === 0 ? frontY : backY,
      halfW: HALF_W[shape] * scale,
    };
  });
  return { width: totalWidth, height: frontY + HARBOR.bottom, backY, frontY, hops };
}

/**
 * @param {SVGElement} parent
 * @param {string} tag
 * @param {Record<string, string|number>} attrs
 */
function svgEl(parent, tag, attrs = {}) {
  const node = document.createElementNS(SVG_NS, tag);
  for (const [k, v] of Object.entries(attrs)) node.setAttribute(k, String(v));
  parent.appendChild(node);
  return node;
}

function wavePath(y, amp, len, width) {
  const half = len / 2;
  let d = `M -60 ${y} q${half},-${amp} ${len},0`;
  for (let x = -60 + len; x < width + 60; x += len) d += ` t${len},0`;
  return d;
}

/**
 * @param {object} opts
 */
export function openTrafficMap(opts) {
  const {
    getBody = () => "hello",
    hostname = "podcraft",
    reduceMotion = false,
    onClose = () => {},
    labels = {},
  } = opts;

  const L = {
    title: labels.title || "Traffic map",
    ping: labels.ping || "Ping",
    close: labels.close || "Close",
    waiting: labels.waiting || "Waiting for echo…",
    failed: labels.failed || "Echo failed",
    empty: labels.empty || "No backends — single hop",
    summary: labels.summary || "{pods} pods · {calls} calls",
    rtt: labels.rtt || "RTT",
    server: labels.server || "Server",
    legendClient: labels.legendClient || "Browser",
    legendPod: labels.legendPod || "Pod / Backend",
    legendLeaf: labels.legendLeaf || "Leaf (202)",
    legendError: labels.legendError || "Error",
    tipDur: labels.tipDur || "Duration",
    tipNet: labels.tipNet || "Network",
    tipErr: labels.tipErr || "Error",
    tipHistory: labels.tipHistory || "last {n} pings · min {min} · max {max}",
  };

  closeTrafficMap();

  const overlay = document.createElement("div");
  overlay.id = "traffic-map-overlay";
  overlay.className = "traffic-map-overlay";
  overlay.setAttribute("role", "dialog");
  overlay.setAttribute("aria-modal", "true");
  overlay.setAttribute("aria-labelledby", "traffic-map-title");
  overlay.innerHTML = `
    <div class="traffic-map-panel">
      <header class="traffic-map-head">
        <div>
          <div class="traffic-map-title">
            <span class="traffic-map-mark" aria-hidden="true"><svg viewBox="0 0 64 64"><path fill="#22d3ee" d="${LOGO_HULL}"/><path fill="#22d3ee" d="${LOGO_SAIL}"/><path fill="none" stroke="#22d3ee" stroke-width="2.25" stroke-linecap="round" d="M16 50h32"/></svg></span>
            <h2 id="traffic-map-title">${escape(L.title)}</h2>
          </div>
          <p class="traffic-map-sum"><span class="traffic-map-dot idle" data-dot></span><span data-sum></span></p>
        </div>
        <div class="traffic-map-actions">
          <button type="button" class="btn" data-ping>${escape(L.ping)}</button>
          <button type="button" class="btn ghost" data-close aria-label="${escape(L.close)}">${escape(L.close)}</button>
        </div>
      </header>
      <p class="traffic-map-status" data-status role="status">${escape(L.waiting)}</p>
      <div class="traffic-map-canvas" data-canvas>
        <svg data-svg aria-hidden="true">
          <defs>
            <filter id="tm-glow" x="-120%" y="-120%" width="340%" height="340%"><feGaussianBlur stdDeviation="2.6" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge></filter>
            <filter id="tm-glow-s" x="-120%" y="-120%" width="340%" height="340%"><feGaussianBlur stdDeviation="1.4" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge></filter>
            <filter id="tm-blur" x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation="1.2"/></filter>
            <linearGradient id="tm-sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" class="tm-g-sky-top"/><stop offset="1" class="tm-g-sky-bot"/></linearGradient>
            <linearGradient id="tm-sea" x1="0" y1="0" x2="0" y2="1"><stop offset="0" class="tm-g-sea-top"/><stop offset="1" class="tm-g-sea-deep"/></linearGradient>
            <radialGradient id="tm-moonglow"><stop offset="0" class="tm-g-moon"/><stop offset="1" class="tm-g-moon-out"/></radialGradient>
            <linearGradient id="tm-beam" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#fbbf24" stop-opacity=".85"/><stop offset=".55" stop-color="#fbbf24" stop-opacity=".25"/><stop offset="1" stop-color="#fbbf24" stop-opacity="0"/></linearGradient>
          </defs>
          <g data-layer="sky"></g>
          <g data-layer="sea"></g>
          <g data-layer="lanes"></g>
          <g data-layer="back"></g>
          <g data-layer="sea-mid"></g>
          <g data-layer="front"></g>
          <g data-layer="sea-front"></g>
          <g data-layer="packets"></g>
        </svg>
        <div class="tm-tip" data-tip hidden role="tooltip"></div>
      </div>
      <footer class="traffic-map-legend">
        <div class="traffic-map-legend-items">
          <span><svg viewBox="0 0 24 24"><path fill="#b45309" d="M9 21l1.5-14h3L15 21z"/><rect x="8" y="20" width="8" height="2" fill="#334155"/><circle cx="12" cy="5.5" r="2.2" fill="#fbbf24"/></svg>${escape(L.legendClient)}</span>
          <span><svg viewBox="0 0 64 64"><path fill="#22d3ee" d="${LOGO_HULL}"/><path fill="#22d3ee" d="${LOGO_SAIL}"/></svg>${escape(L.legendPod)}</span>
          <span><svg viewBox="0 0 32 40"><circle cx="16" cy="26" r="10" fill="#34d399"/><rect x="6.5" y="24" width="19" height="4" fill="#fff" opacity=".85"/><line x1="16" y1="6" x2="16" y2="18" stroke="currentColor" stroke-width="1.5"/></svg>${escape(L.legendLeaf)}</span>
          <span><svg viewBox="0 0 32 40"><circle cx="16" cy="26" r="10" fill="#f87171"/><rect x="6.5" y="24" width="19" height="4" fill="#fff" opacity=".85"/><line x1="16" y1="6" x2="16" y2="18" stroke="currentColor" stroke-width="1.5"/></svg>${escape(L.legendError)}</span>
        </div>
        <div class="traffic-map-scale"><i class="ok"></i>&lt; ${FAST_MS} ms <i class="warn"></i>&lt; ${SLOW_MS} ms <i class="bad"></i>≥ ${SLOW_MS} ms</div>
      </footer>
    </div>`;
  document.body.appendChild(overlay);
  document.body.classList.add("traffic-map-open");

  const canvas = overlay.querySelector("[data-canvas]");
  const svg = overlay.querySelector("[data-svg]");
  const statusEl = overlay.querySelector("[data-status]");
  const sumEl = overlay.querySelector("[data-sum]");
  const dotEl = overlay.querySelector("[data-dot]");
  const pingBtn = overlay.querySelector("[data-ping]");
  const closeBtn = overlay.querySelector("[data-close]");
  const tipEl = overlay.querySelector("[data-tip]");
  const layer = (name) => svg.querySelector(`[data-layer="${name}"]`);

  let closed = false;
  let pollTimer = null;
  let animFrame = 0;
  let lastGraph = buildCallGraph(null, { hostname, status: 202 });
  let lastLayout = null;
  let inFlight = false;
  let tipPinned = null;
  const history = new Map();

  const api = {
    close: () => teardown(),
    ping: () => runEcho(true),
  };
  window.__podcraftTrafficMap = api;

  function teardown() {
    if (closed) return;
    closed = true;
    clearTimeout(pollTimer);
    cancelAnimationFrame(animFrame);
    document.removeEventListener("keydown", onKey);
    document.removeEventListener("visibilitychange", onVisibility);
    window.removeEventListener("resize", onResize);
    overlay.remove();
    document.body.classList.remove("traffic-map-open");
    if (window.__podcraftTrafficMap === api) delete window.__podcraftTrafficMap;
    onClose();
  }

  const onKey = (e) => {
    if (e.key !== "Escape") return;
    if (!tipEl.hidden) {
      hideTip(true);
      return;
    }
    teardown();
  };
  const onVisibility = () => {
    if (closed) return;
    if (document.hidden) clearTimeout(pollTimer);
    else schedulePoll();
  };
  const onResize = () => {
    if (closed) return;
    draw(lastGraph, { animate: false });
  };

  closeBtn.addEventListener("click", teardown);
  overlay.addEventListener("click", (e) => {
    if (e.target === overlay) teardown();
  });
  document.addEventListener("keydown", onKey);
  document.addEventListener("visibilitychange", onVisibility, { passive: true });
  window.addEventListener("resize", onResize, { passive: true });
  pingBtn.addEventListener("click", () => runEcho(true));
  canvas.addEventListener("click", (e) => {
    if (!e.target.closest(".tm-hop") && !e.target.closest(".tm-tip")) hideTip(true);
  });

  function schedulePoll() {
    clearTimeout(pollTimer);
    if (closed || document.hidden) return;
    pollTimer = setTimeout(() => runEcho(false), ECHO_POLL_MS);
  }

  /**
   * @param {boolean} manual
   */
  async function runEcho(manual) {
    if (closed || inFlight) return;
    inFlight = true;
    if (manual) pingBtn.disabled = true;
    statusEl.textContent = L.waiting;
    statusEl.classList.remove("err");
    const body = getBody();
    const t0 = performance.now();
    const ctrl = new AbortController();
    const to = setTimeout(() => ctrl.abort(), ECHO_TIMEOUT_MS);
    let serverTimingMs = null;
    try {
      const res = await fetch("/echo", {
        method: "POST",
        headers: { Accept: "application/json, text/plain", "Content-Type": "text/plain; charset=utf-8" },
        body,
        signal: ctrl.signal,
      });
      const rttMs = performance.now() - t0;
      serverTimingMs = parseServerTimingApp(res.headers.get("Server-Timing"));
      const text = await res.text();
      let graph = null;
      let error = null;
      if (res.status === 200) {
        try {
          graph = JSON.parse(text);
        } catch {
          error = "invalid JSON";
        }
      } else if (res.status === 202) {
        graph = { hostname: res.headers.get("X-Hostname") || hostname, body: text, backends: [] };
      } else {
        error = `HTTP ${res.status}`;
      }
      lastGraph = buildCallGraph(graph, {
        hostname: res.headers.get("X-Hostname") || hostname,
        status: res.status,
        error,
        rttMs,
        serverTimingMs,
      });
      recordHistory(lastGraph);
      draw(lastGraph, { animate: !reduceMotion });
      const pods = countPods(lastGraph);
      const parts = [L.summary.replace("{pods}", String(pods)).replace("{calls}", String(Math.max(0, pods)))];
      parts.push(`${L.rtt} ${formatMs(rttMs)}`);
      if (serverTimingMs != null) parts.push(`${L.server} ${formatMs(serverTimingMs)}`);
      sumEl.textContent = parts.join(" · ");
      dotEl.className = `traffic-map-dot ${error ? "bad" : latencyTone(lastGraph.children[0])}`;
      statusEl.textContent = error ? `${L.failed}: ${error}` : "";
      statusEl.classList.toggle("err", !!error);
    } catch (err) {
      statusEl.textContent = `${L.failed}: ${err.name === "AbortError" ? "timeout" : String(err.message || err)}`;
      statusEl.classList.add("err");
      dotEl.className = "traffic-map-dot bad";
      lastGraph = buildCallGraph(null, {
        hostname,
        error: String(err.message || err),
        rttMs: performance.now() - t0,
      });
      draw(lastGraph, { animate: false });
    } finally {
      clearTimeout(to);
      inFlight = false;
      pingBtn.disabled = false;
      schedulePoll();
    }
  }

  function recordHistory(root) {
    const walk = (h) => {
      if (h.kind !== "client" && h.durationMs != null && !h.error) {
        history.set(h.key, pushHistory(history.get(h.key), h.durationMs));
      }
      for (const c of h.children || []) walk(c);
    };
    walk(root);
  }

  /**
   * @param {object} root
   * @param {{ animate?: boolean }} opts
   */
  function draw(root, { animate = true } = {}) {
    const width = Math.max(HARBOR.minWidth, canvas.clientWidth || 640);
    const layout = layoutHarbor(root, width);
    lastLayout = layout;
    sizeSvg(svg, layout.width, layout.height);
    svg.style.width = layout.width > width ? `${layout.width}px` : "100%";
    for (const name of ["sky", "sea", "lanes", "back", "sea-mid", "front", "sea-front", "packets"]) {
      layer(name).replaceChildren();
    }
    drawSky(layer("sky"), layout);
    drawSea(layout);

    const positions = new Map();
    for (const hop of layout.hops) positions.set(hop.key, hop);

    // lanes
    const lanes = layer("lanes");
    for (const hop of layout.hops) {
      if (!hop.parentKey) continue;
      const parent = positions.get(hop.parentKey);
      if (!parent) continue;
      const tone = latencyTone(hop);
      const x1 = parent.x + parent.halfW;
      const y1 = parent.y - 4;
      const x2 = hop.x - hop.halfW;
      const y2 = hop.y - 4;
      const cx = (x1 + x2) / 2;
      const lift = Math.max(32, Math.min(64, 24 + Math.abs(x2 - x1) * 0.14));
      const cy = Math.min(y1, y2) - lift;
      const d = `M ${x1} ${y1} Q ${cx} ${cy} ${x2} ${y2}`;
      svgEl(lanes, "path", { class: "tm-lane", d });
      const slow = (hop.durationMs ?? 0) >= SLOW_MS || (hop.networkMs ?? 0) >= SLOW_MS;
      const flow = svgEl(lanes, "path", { class: `tm-flow ${tone}${slow ? " slow" : ""}`, d });
      hop._path = flow;
      const ax = (x1 + 2 * cx + x2) / 4;
      const ay = (y1 + 2 * cy + y2) / 4;
      if (hop.durationMs != null) {
        const t = svgEl(lanes, "text", { class: "tm-time", x: ax, y: ay - 10, "text-anchor": "middle" });
        t.textContent = formatMs(hop.durationMs);
      }
      if (hop.networkMs != null && hop.networkMs >= SLOW_MS) {
        const t = svgEl(lanes, "text", { class: "tm-net", x: ax, y: ay + 16, "text-anchor": "middle" });
        t.textContent = `net ${formatMs(hop.networkMs)}`;
      }
      if (hop.error) {
        const msg = shortError(hop.error);
        const half = msg.length * 3.2 + 8;
        const ex = Math.max(half, Math.min(layout.width - half, hop.x));
        const t = svgEl(lanes, "text", { class: "tm-err", x: ex, y: hop.y + 30, "text-anchor": "middle" });
        t.textContent = msg;
      }
    }

    // ships
    for (const hop of layout.hops) {
      const parent = hop.row === 0 ? layer("front") : layer("back");
      drawHop(parent, hop);
    }

    if (animate && !reduceMotion) playPackets(layout);
    if (tipPinned) {
      const hop = positions.get(tipPinned);
      if (hop && hop._group) showTip(hop, hop._group, true);
      else hideTip(true);
    }
  }

  function drawSky(g, layout) {
    svgEl(g, "rect", { class: "tm-skyfill", x: 0, y: 0, width: layout.width, height: HARBOR.sky });
    svgEl(g, "rect", { class: "tm-seafill", x: 0, y: HARBOR.sky, width: layout.width, height: layout.height - HARBOR.sky });
    const mx = layout.width * 0.82;
    svgEl(g, "circle", { class: "tm-moonglow", cx: mx, cy: 44, r: 120 });
    svgEl(g, "path", { class: "tm-moon", d: `M${mx - 10} 30 a16 16 0 1 0 14 23 a12.5 12.5 0 1 1 -14 -23 z` });
    const stars = [
      [0.55, 40, 1.3, ""],
      [0.62, 80, 1.1, " s2"],
      [0.9, 62, 1, " s3"],
      [0.47, 58, 1, " s2"],
      [0.96, 110, 1.2, ""],
      [0.3, 48, 1, " s3"],
    ];
    for (const [fx, y, r, c] of stars) svgEl(g, "circle", { class: `tm-star${c}`, cx: layout.width * fx, cy: y, r });
    svgEl(g, "path", { class: "tm-gull", d: `M${layout.width * 0.58} 70 q5 -5 10 0 q5 -5 10 0` });
    svgEl(g, "path", { class: "tm-gull g2", d: `M${layout.width * 0.63} 56 q4 -4 8 0 q4 -4 8 0` });
    svgEl(g, "line", { class: "tm-horizon", x1: 0, y1: HARBOR.sky + 2, x2: layout.width, y2: HARBOR.sky + 2 });
    svgEl(g, "line", { class: "tm-shimmer", x1: mx - 50, y1: HARBOR.sky + 26, x2: mx + 50, y2: HARBOR.sky + 26 });
    svgEl(g, "line", { class: "tm-shimmer", x1: mx - 30, y1: HARBOR.sky + 36, x2: mx + 30, y2: HARBOR.sky + 36 });
  }

  function drawSea(layout) {
    const w = layout.width;
    svgEl(layer("sea"), "path", { class: "tm-wave back", d: wavePath(layout.backY, 4, 16, w) });
    svgEl(layer("sea-mid"), "path", { class: "tm-wave back", d: wavePath(layout.backY + 4, 4, 16, w) });
    svgEl(layer("sea-mid"), "path", { class: "tm-wave mid", d: wavePath(layout.backY + 48, 6, 20, w) });
    svgEl(layer("sea-front"), "path", { class: "tm-wave front", d: wavePath(layout.frontY + 4, 9, 27, w) });
    svgEl(layer("sea-front"), "path", { class: "tm-wave fore", d: wavePath(layout.height - 4, 10, 30, w) });
  }

  /**
   * @param {SVGElement} parent
   * @param {object} hop
   */
  function drawHop(parent, hop) {
    const tone = latencyTone(hop);
    const g = svgEl(parent, "g", {
      class: `tm-hop tm-${hop.shape} ${tone}`,
      tabindex: "0",
      role: "img",
      "aria-label": hopAria(hop),
    });
    hop._group = g;
    const haloR = hop.shape === "client" ? 52 : hop.shape === "pod" ? 46 : hop.shape === "backend" ? 36 : 30;
    const haloDy = hop.shape === "client" ? 52 : hop.shape === "pod" ? 28 : hop.shape === "backend" ? 22 : 16;
    svgEl(g, "circle", { class: "tm-halo", cx: hop.x, cy: hop.y - haloDy * hop.scale, r: haloR * hop.scale });

    if (hop.shape === "client") drawLighthouse(g, hop);
    else if (hop.shape === "leaf") drawBuoy(g, hop, tone);
    else drawBoat(g, hop, tone, hop.shape === "pod" ? 1.25 : 1);

    const label = svgEl(g, "text", { class: "tm-label", x: hop.x, y: hop.y + 46, "text-anchor": "middle" });
    label.textContent = hop.label;
    const pillText = hop.kind === "client" ? "client" : hop.status != null ? `HTTP ${hop.status}` : hop.error ? "ERR" : "—";
    const pillW = Math.max(38, pillText.length * 6.6 + 14);
    const pill = svgEl(g, "g", { class: `tm-pill ${tone}` });
    svgEl(pill, "rect", { x: hop.x - pillW / 2, y: hop.y + 52, width: pillW, height: 14 });
    const pt = svgEl(pill, "text", { x: hop.x, y: hop.y + 62.5, "text-anchor": "middle" });
    pt.textContent = pillText;

    const hist = history.get(hop.key);
    if (hist && hist.length >= 2) drawSparkline(g, hop.x - 28, hop.y + 70, 56, 12, hist, tone);

    const show = () => showTip(hop, g, false);
    const hide = () => {
      if (tipPinned !== hop.key) hideTip(false);
    };
    g.addEventListener("pointerenter", show);
    g.addEventListener("pointerleave", hide);
    g.addEventListener("focus", show);
    g.addEventListener("blur", hide);
    g.addEventListener("click", (e) => {
      e.stopPropagation();
      if (tipPinned === hop.key) hideTip(true);
      else showTip(hop, g, true);
    });
  }

  function hopAria(hop) {
    const bits = [hop.label];
    if (hop.status != null) bits.push(`HTTP ${hop.status}`);
    if (hop.durationMs != null) bits.push(formatMs(hop.durationMs));
    if (hop.error) bits.push(String(hop.error));
    return bits.join(", ");
  }

  function drawBoat(g, hop, tone, size) {
    const s = hop.scale * size;
    const anchor = svgEl(g, "g", { transform: `translate(${hop.x} ${hop.y}) scale(${s})` });
    const refl = svgEl(anchor, "g", { class: "tm-reflect" });
    const rb = svgEl(refl, "g", { class: `tm-boat ${tone}`, transform: "scale(1 -1) translate(-32 -42)" });
    svgEl(rb, "path", { class: "hull", d: LOGO_HULL });
    svgEl(rb, "path", { class: "sail", d: LOGO_SAIL });
    const float = svgEl(anchor, "g", { class: `tm-float d${hop.order % 3}` });
    const b = svgEl(float, "g", { class: `tm-boat ${tone}`, transform: "translate(-32 -42)" });
    svgEl(b, "path", { class: "hullshade", d: LOGO_HULL, transform: "translate(0 1.5)" });
    svgEl(b, "path", { class: "hull", d: LOGO_HULL });
    svgEl(b, "line", { class: "mast", x1: 30, y1: 36, x2: 30, y2: 14 });
    svgEl(b, "path", { class: "sail", d: LOGO_SAIL });
    svgEl(b, "circle", { class: "lantern", cx: 30, cy: 13, r: 1.6 });
  }

  function drawBuoy(g, hop, tone) {
    const anchor = svgEl(g, "g", { transform: `translate(${hop.x} ${hop.y}) scale(${hop.scale})` });
    const refl = svgEl(anchor, "g", { class: "tm-reflect" });
    const rb = svgEl(refl, "g", { class: `tm-buoy ${tone}`, transform: "scale(1 -1) translate(-16 -30)" });
    svgEl(rb, "circle", { class: "body", cx: 16, cy: 26, r: 10 });
    svgEl(rb, "line", { class: "mast", x1: 16, y1: 4, x2: 16, y2: 18 });
    const float = svgEl(anchor, "g", { class: `tm-float slow d${hop.order % 3}` });
    const b = svgEl(float, "g", { class: `tm-buoy ${tone}`, transform: "translate(-16 -30)" });
    svgEl(b, "line", { class: "mast", x1: 16, y1: 4, x2: 16, y2: 18 });
    svgEl(b, "path", { class: "cage", d: "M12 18 h8 v-8 h-8 z" });
    svgEl(b, "circle", { class: "beacon", cx: 16, cy: 4, r: 2.6 });
    svgEl(b, "circle", { class: "body", cx: 16, cy: 26, r: 10 });
    svgEl(b, "rect", { class: "band", x: 6.5, y: 24, width: 19, height: 4 });
  }

  function drawLighthouse(g, hop) {
    const lh = svgEl(g, "g", { class: "tm-lh", transform: `translate(${hop.x} ${hop.y - 104})` });
    svgEl(lh, "path", { class: "beam", d: "M0 0 L190 -38 L190 38 Z" });
    svgEl(lh, "circle", { class: "ring", cx: 0, cy: 0, r: 6 });
    svgEl(lh, "circle", { class: "ring r2", cx: 0, cy: 0, r: 6 });
    const t = svgEl(lh, "g", { transform: "translate(0 -8)" });
    svgEl(t, "ellipse", { class: "rock r2", cx: -8, cy: 112, rx: 36, ry: 9 });
    svgEl(t, "ellipse", { class: "rock", cx: 10, cy: 108, rx: 28, ry: 8 });
    svgEl(t, "ellipse", { class: "foam", cx: 0, cy: 116, rx: 46, ry: 4 });
    svgEl(t, "rect", { class: "plinth", x: -17, y: 92, width: 34, height: 12, rx: 1.5 });
    svgEl(t, "path", { class: "brick", d: "M-13 92 L13 92 L9 20 L-9 20 Z" });
    for (const [x, y] of [[12.5, 36], [12, 50], [11.5, 64], [11, 78]]) {
      svgEl(t, "line", { class: "mortar", x1: -x, y1: y, x2: x, y2: y });
    }
    svgEl(t, "rect", { class: "win", x: -2.2, y: 40, width: 4.4, height: 6, rx: 2 });
    svgEl(t, "rect", { class: "win b", x: -2.2, y: 56, width: 4.4, height: 6, rx: 2 });
    svgEl(t, "rect", { class: "win c", x: -2.2, y: 72, width: 4.4, height: 6, rx: 2 });
    svgEl(t, "path", { class: "plinth", d: "M-4 92 v-8 a4 4 0 0 1 8 0 v8 z" });
    svgEl(t, "rect", { class: "gallery", x: -15, y: 16, width: 30, height: 4, rx: 1 });
    for (const x of [-13, -6.5, 0, 6.5, 13]) svgEl(t, "line", { class: "rail", x1: x, y1: 16, x2: x, y2: 10 });
    svgEl(t, "line", { class: "rail", x1: -14, y1: 10.5, x2: 14, y2: 10.5 });
    svgEl(t, "rect", { class: "glass", x: -8, y: 3, width: 16, height: 13, rx: 1 });
    svgEl(t, "line", { class: "rail", x1: -2.7, y1: 3, x2: -2.7, y2: 16 });
    svgEl(t, "line", { class: "rail", x1: 2.7, y1: 3, x2: 2.7, y2: 16 });
    svgEl(t, "path", { class: "dome", d: "M-10 3 A10 8 0 0 1 10 3 Z" });
    svgEl(t, "circle", { class: "finial", cx: 0, cy: -6, r: 1.6 });
    svgEl(t, "circle", { class: "lamp", cx: 0, cy: 8, r: 4.5 });
    const refl = svgEl(g, "g", { class: "tm-reflect tm-lh", transform: `translate(${hop.x} ${hop.y})` });
    svgEl(refl, "rect", { class: "plinth", x: -17, y: 0, width: 34, height: 12 });
    svgEl(refl, "path", { class: "brick", d: "M-13 12 L13 12 L9 48 L-9 48 Z" });
  }

  /**
   * @param {SVGElement} parent
   * @param {number} x
   * @param {number} y
   * @param {number} w
   * @param {number} h
   * @param {number[]} values
   * @param {string} tone
   */
  function drawSparkline(parent, x, y, w, h, values, tone) {
    const pts = sparkPoints(values, x, y, w, h);
    if (!pts.length) return;
    const line = pts.map((p) => `${p[0]},${p[1]}`).join(" ");
    svgEl(parent, "polygon", { class: `tm-spark-fill ${tone}`, points: `${line} ${x + w},${y + h} ${x},${y + h}` });
    svgEl(parent, "polyline", { class: `tm-spark ${tone}`, points: line });
  }

  function showTip(hop, g, pin) {
    if (pin) tipPinned = hop.key;
    const tone = latencyTone(hop);
    const hist = history.get(hop.key) || [];
    const rows = [];
    if (hop.durationMs != null) rows.push([L.tipDur, formatMs(hop.durationMs)]);
    if (hop.networkMs != null) rows.push([L.tipNet, formatMs(hop.networkMs)]);
    if (hop.error) rows.push([L.tipErr, String(hop.error)]);
    const pillText = hop.kind === "client" ? "client" : hop.status != null ? `HTTP ${hop.status}` : "—";
    let html = `<div class="tm-tip-head"><span>${escape(hop.label)}</span><span class="tm-tip-pill ${tone}">${escape(pillText)}</span></div>`;
    if (hop.url) html += `<div class="tm-tip-url">${escape(hop.url)}</div>`;
    for (const [k, v] of rows) html += `<div class="tm-tip-row"><span>${escape(k)}</span><span>${escape(v)}</span></div>`;
    if (hist.length >= 2) {
      const min = Math.min(...hist);
      const max = Math.max(...hist);
      const pts = sparkPoints(hist, 0, 2, 200, 30).map((p) => `${p[0]},${p[1]}`).join(" ");
      html += `<div class="tm-tip-spark"><small>${escape(
        L.tipHistory.replace("{n}", String(hist.length)).replace("{min}", formatMs(min)).replace("{max}", formatMs(max)),
      )}</small><svg viewBox="0 0 200 36" aria-hidden="true"><polygon class="tm-spark-fill ${tone}" points="${pts} 200,36 0,36"/><polyline class="tm-spark ${tone}" points="${pts}"/></svg></div>`;
    }
    tipEl.innerHTML = html;
    tipEl.hidden = false;
    tipEl.classList.toggle("pinned", !!tipPinned);
    positionTip(g);
  }

  function positionTip(g) {
    if (window.matchMedia("(max-width: 640px)").matches) {
      tipEl.style.left = "";
      tipEl.style.top = "";
      return;
    }
    const r = g.getBoundingClientRect();
    const c = canvas.getBoundingClientRect();
    const tipW = tipEl.offsetWidth || 220;
    const tipH = tipEl.offsetHeight || 120;
    let left = r.right - c.left + canvas.scrollLeft + 10;
    let flip = false;
    if (left + tipW > canvas.scrollLeft + canvas.clientWidth - 8) {
      left = r.left - c.left + canvas.scrollLeft - tipW - 10;
      flip = true;
    }
    let top = r.top - c.top + canvas.scrollTop - 6;
    top = Math.max(8, Math.min(top, canvas.scrollTop + canvas.clientHeight - tipH - 8));
    tipEl.style.left = `${Math.max(8, left)}px`;
    tipEl.style.top = `${top}px`;
    tipEl.classList.toggle("flip", flip);
  }

  function hideTip(force) {
    if (force) tipPinned = null;
    if (tipPinned) return;
    tipEl.hidden = true;
    tipEl.classList.remove("pinned");
  }

  /**
   * @param {{ hops: object[] }} layout
   */
  function playPackets(layout) {
    cancelAnimationFrame(animFrame);
    const packets = [];
    const pl = layer("packets");
    for (const hop of layout.hops) {
      if (!hop.parentKey || !hop._path) continue;
      const len = hop._path.getTotalLength();
      const slow = (hop.durationMs ?? 0) >= SLOW_MS || (hop.networkMs ?? 0) >= SLOW_MS;
      const dur = slow ? SLOW_CROSSING_MS : CROSSING_MS;
      const dot = svgEl(pl, "circle", {
        class: hop.error ? "tm-packet err" : "tm-packet",
        r: 4,
        cx: 0,
        cy: 0,
      });
      packets.push({ hop, path: hop._path, len, dur, dot, t0: performance.now(), phase: "out" });
    }
    if (!packets.length) return;

    const tick = (now) => {
      if (closed) return;
      let alive = false;
      for (const p of packets) {
        if (p.done) continue;
        alive = true;
        const elapsed = now - p.t0;
        if (p.phase === "out") {
          const k = Math.min(1, elapsed / p.dur);
          const pt = p.path.getPointAtLength(ease(k) * p.len);
          p.dot.setAttribute("cx", String(pt.x));
          p.dot.setAttribute("cy", String(pt.y));
          if (k >= 1) {
            p.phase = "back";
            p.t0 = now;
          }
        } else {
          const k = Math.min(1, elapsed / (p.dur * 0.85));
          const pt = p.path.getPointAtLength((1 - ease(k)) * p.len);
          p.dot.setAttribute("cx", String(pt.x));
          p.dot.setAttribute("cy", String(pt.y));
          if (k >= 1) {
            p.done = true;
            p.dot.remove();
          }
        }
      }
      if (alive) animFrame = requestAnimationFrame(tick);
    };
    animFrame = requestAnimationFrame(tick);
  }

  // Initial sketch + first echo
  draw(lastGraph, { animate: false });
  sumEl.textContent = L.empty;
  runEcho(true);

  return api;
}

export function closeTrafficMap() {
  if (window.__podcraftTrafficMap?.close) window.__podcraftTrafficMap.close();
  document.getElementById("traffic-map-overlay")?.remove();
  document.body.classList.remove("traffic-map-open");
}

/**
 * Map samples to polyline points inside a box (newest right).
 * @param {number[]} values
 */
export function sparkPoints(values, x, y, w, h) {
  if (!Array.isArray(values) || values.length < 2) return [];
  const min = Math.min(...values);
  const max = Math.max(...values);
  const span = max - min || 1;
  const n = values.length;
  return values.map((v, i) => {
    const px = x + (i / (n - 1)) * w;
    const py = y + h - ((v - min) / span) * h;
    return [Math.round(px * 10) / 10, Math.round(py * 10) / 10];
  });
}

function escape(s) {
  return String(s)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}

function ease(k) {
  return k < 0.5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2;
}

function shortError(err) {
  const s = String(err);
  if (s.length <= 42) return s;
  return `${s.slice(0, 39)}…`;
}

function countPods(root) {
  let n = 0;
  const walk = (h) => {
    if (h.kind !== "client") n += 1;
    for (const c of h.children || []) walk(c);
  };
  walk(root);
  return n;
}

function sizeSvg(svg, w, h) {
  svg.setAttribute("viewBox", `0 0 ${w} ${h}`);
  svg.setAttribute("width", String(w));
  svg.setAttribute("height", String(h));
}
