/**
 * Podinfo-style echo traffic map for Podcraft.
 * Overlay lives on document.body so SPA re-renders do not tear it down.
 */

const SVG_NS = "http://www.w3.org/2000/svg";
const ECHO_POLL_MS = 10000;
const ECHO_TIMEOUT_MS = 10000;
const SLOW_MS = 100;
const CROSSING_MS = 400;
const SLOW_CROSSING_MS = 900;

const WIDE = 640;
const COL = { min: 140, max: 260, left: 72, right: 140 };
const ROW = { min: 100, max: 150, margin: 28 };
const LIST = { left: 36, top: 48, row: 92, indent: 36, width: 480 };
const R = { client: 20, pod: 24, backend: 16 };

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
 * @param {object} root
 * @returns {number}
 */
function leafCount(root) {
  if (!root.children?.length) return 1;
  return root.children.reduce((s, c) => s + leafCount(c), 0);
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
          <h2 id="traffic-map-title">${escape(L.title)}</h2>
          <p class="traffic-map-sum" data-sum></p>
        </div>
        <div class="traffic-map-actions">
          <button type="button" class="btn" data-ping>${escape(L.ping)}</button>
          <button type="button" class="btn ghost" data-close aria-label="${escape(L.close)}">${escape(L.close)}</button>
        </div>
      </header>
      <p class="traffic-map-status" data-status role="status">${escape(L.waiting)}</p>
      <div class="traffic-map-canvas" data-canvas>
        <svg data-svg aria-hidden="true"></svg>
      </div>
    </div>`;
  document.body.appendChild(overlay);
  document.body.classList.add("traffic-map-open");

  const canvas = overlay.querySelector("[data-canvas]");
  const svg = overlay.querySelector("[data-svg]");
  const statusEl = overlay.querySelector("[data-status]");
  const sumEl = overlay.querySelector("[data-sum]");
  const pingBtn = overlay.querySelector("[data-ping]");
  const closeBtn = overlay.querySelector("[data-close]");

  let closed = false;
  let pollTimer = null;
  let animFrame = 0;
  let lastGraph = buildCallGraph(null, { hostname, status: 202 });
  let inFlight = false;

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
    overlay.remove();
    document.body.classList.remove("traffic-map-open");
    if (window.__podcraftTrafficMap === api) delete window.__podcraftTrafficMap;
    onClose();
  }

  closeBtn.addEventListener("click", teardown);
  overlay.addEventListener("click", (e) => {
    if (e.target === overlay) teardown();
  });
  const onKey = (e) => {
    if (e.key === "Escape") teardown();
  };
  document.addEventListener("keydown", onKey);
  api.close = teardown;

  pingBtn.addEventListener("click", () => runEcho(true));

  function schedulePoll() {
    clearTimeout(pollTimer);
    if (closed || document.hidden) return;
    pollTimer = setTimeout(() => runEcho(false), ECHO_POLL_MS);
  }

  const onVisibility = () => {
    if (closed) return;
    if (document.hidden) clearTimeout(pollTimer);
    else schedulePoll();
  };
  document.addEventListener("visibilitychange", onVisibility, { passive: true });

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
    try {
      const res = await fetch("/echo", {
        method: "POST",
        headers: { Accept: "application/json, text/plain", "Content-Type": "text/plain; charset=utf-8" },
        body,
        signal: ctrl.signal,
      });
      const rttMs = performance.now() - t0;
      const serverTimingMs = parseServerTimingApp(res.headers.get("Server-Timing"));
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
      draw(lastGraph, { animate: !reduceMotion });
      const pods = countPods(lastGraph);
      const calls = Math.max(0, pods);
      sumEl.textContent = L.summary.replace("{pods}", String(pods)).replace("{calls}", String(calls));
      statusEl.textContent = error ? `${L.failed}: ${error}` : "";
      statusEl.classList.toggle("err", !!error);
    } catch (err) {
      statusEl.textContent = `${L.failed}: ${err.name === "AbortError" ? "timeout" : String(err.message || err)}`;
      statusEl.classList.add("err");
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

  /**
   * @param {object} root
   * @param {{ animate?: boolean }} opts
   */
  function draw(root, { animate = true } = {}) {
    const width = Math.max(320, canvas.clientWidth || 640);
    const depth = graphDepth(root);
    const wide = width >= WIDE && depth < 5;
    const layout = wide ? layoutWide(root, width) : layoutList(root, width);
    sizeSvg(svg, layout.width, layout.height);
    svg.replaceChildren();

    const positions = new Map();
    for (const hop of layout.hops) positions.set(hop.key, hop);

    // edges
    for (const hop of layout.hops) {
      if (!hop.parentKey) continue;
      const parent = positions.get(hop.parentKey);
      if (!parent) continue;
      const path = svgEl(svg, "path", {
        class: hop.error ? "tm-edge err" : "tm-edge",
        d: edgePath(parent.x, parent.y, hop.x, hop.y, wide),
        fill: "none",
      });
      hop._path = path;
      const mid = midpoint(parent.x, parent.y, hop.x, hop.y);
      if (hop.durationMs != null) {
        const t = svgEl(svg, "text", {
          class: "tm-time",
          x: mid.x,
          y: mid.y - 8,
          "text-anchor": "middle",
        });
        t.textContent = formatMs(hop.durationMs);
      }
      if (hop.networkMs != null && hop.networkMs >= SLOW_MS) {
        const t = svgEl(svg, "text", {
          class: "tm-net",
          x: mid.x,
          y: mid.y + 14,
          "text-anchor": "middle",
        });
        t.textContent = `net ${formatMs(hop.networkMs)}`;
      }
      if (hop.error) {
        const t = svgEl(svg, "text", {
          class: "tm-err",
          x: mid.x,
          y: mid.y + (hop.durationMs != null ? 14 : -8),
          "text-anchor": "middle",
        });
        t.textContent = shortError(hop.error);
      }
    }

    // nodes
    for (const hop of layout.hops) {
      const g = svgEl(svg, "g", { class: `tm-hop tm-${hop.kind}${hop.error ? " err" : ""}` });
      const r = R[hop.kind] || R.backend;
      svgEl(g, "circle", { class: "tm-halo", cx: hop.x, cy: hop.y, r: r + 8 });
      svgEl(g, "circle", { class: "tm-disk", cx: hop.x, cy: hop.y, r });
      svgEl(g, "circle", { class: "tm-core", cx: hop.x, cy: hop.y, r: hop.kind === "pod" ? 7 : 5 });
      const label = svgEl(svg, "text", {
        class: "tm-label",
        x: hop.x,
        y: hop.y + r + 18,
        "text-anchor": "middle",
      });
      label.textContent = hop.label;
      if (hop.status != null && hop.kind !== "client") {
        const st = svgEl(svg, "text", {
          class: "tm-sub",
          x: hop.x,
          y: hop.y + r + 34,
          "text-anchor": "middle",
        });
        st.textContent = `HTTP ${hop.status}`;
      }
    }

    if (animate && !reduceMotion) {
      playPackets(layout);
    }
  }

  /**
   * @param {{ hops: object[] }} layout
   */
  function playPackets(layout) {
    cancelAnimationFrame(animFrame);
    const packets = [];
    for (const hop of layout.hops) {
      if (!hop.parentKey || !hop._path) continue;
      const len = hop._path.getTotalLength();
      const slow = (hop.durationMs ?? 0) >= SLOW_MS || (hop.networkMs ?? 0) >= SLOW_MS;
      const dur = slow ? SLOW_CROSSING_MS : CROSSING_MS;
      const dot = svgEl(svg, "circle", {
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
          const e = ease(k);
          const pt = p.path.getPointAtLength(e * p.len);
          p.dot.setAttribute("cx", String(pt.x));
          p.dot.setAttribute("cy", String(pt.y));
          if (k >= 1) {
            if (p.hop.error) {
              p.phase = "back";
              p.t0 = now;
            } else if (!p.hop.children?.length) {
              p.phase = "back";
              p.t0 = now;
            } else {
              // wait for children conceptually — short pause then return
              p.phase = "back";
              p.t0 = now;
            }
          }
        } else if (p.phase === "back") {
          const k = Math.min(1, elapsed / (p.dur * 0.85));
          const e = ease(k);
          const pt = p.path.getPointAtLength((1 - e) * p.len);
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
  svg.style.height = `${h}px`;
}

function edgePath(x1, y1, x2, y2, wide) {
  if (wide) {
    const mx = (x1 + x2) / 2;
    return `M ${x1} ${y1} C ${mx} ${y1}, ${mx} ${y2}, ${x2} ${y2}`;
  }
  const my = (y1 + y2) / 2;
  return `M ${x1} ${y1} C ${x1} ${my}, ${x2} ${my}, ${x2} ${y2}`;
}

function midpoint(x1, y1, x2, y2) {
  return { x: (x1 + x2) / 2, y: (y1 + y2) / 2 };
}

/**
 * @param {object} root
 * @param {number} width
 */
function layoutWide(root, width) {
  const depth = graphDepth(root);
  const leaves = leafCount(root);
  const colW = Math.min(COL.max, Math.max(COL.min, (width - COL.left - COL.right) / Math.max(1, depth)));
  const rowH = Math.min(ROW.max, Math.max(ROW.min, 420 / Math.max(1, leaves)));
  const height = Math.max(280, leaves * rowH + ROW.margin * 2);
  const hops = [];

  let leaf = 0;
  const place = (node, depthIdx, parentKey) => {
    const kids = node.children || [];
    let y;
    if (!kids.length) {
      y = ROW.margin + (leaf + 0.5) * rowH;
      leaf += 1;
    } else {
      const childYs = kids.map((c) => place(c, depthIdx + 1, node.key));
      y = (childYs[0] + childYs[childYs.length - 1]) / 2;
    }
    const x = COL.left + depthIdx * colW;
    hops.push({ ...node, x, y, parentKey, children: kids });
    return y;
  };
  place(root, 0, null);
  return { width, height, hops, wide: true };
}

/**
 * @param {object} root
 * @param {number} width
 */
function layoutList(root, width) {
  const hops = [];
  let row = 0;
  const place = (node, depthIdx, parentKey) => {
    const x = LIST.left + depthIdx * LIST.indent;
    const y = LIST.top + row * LIST.row;
    row += 1;
    const kids = node.children || [];
    hops.push({ ...node, x, y, parentKey, children: kids });
    for (const c of kids) place(c, depthIdx + 1, node.key);
  };
  place(root, 0, null);
  return {
    width: Math.min(width, LIST.width + 80),
    height: Math.max(240, LIST.top + row * LIST.row),
    hops,
    wide: false,
  };
}
