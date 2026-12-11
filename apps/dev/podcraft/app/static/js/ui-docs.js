/**
 * Nautical chart ("Seekarte") for the Podcraft docs page.
 * Each topic is a station on the water: lighthouse (dashboard), boat (restore),
 * buoy (podinfo), pier with bottle (SMS). Clicking a station scrolls to its card;
 * an IntersectionObserver marks the card currently in view.
 */

const W = 960;
const H = 300;
const SKY = 140;
const LOGO_HULL = "M18 38h28l-3 8H21l-3-8z";
const LOGO_SAIL = "M22 36 30 18l4 10 6-8 3 16H22z";
const SCROLL_LOCK_MS = 900;

/** @type {{ id: string, icon: "lighthouse"|"boat"|"buoy"|"pier" }[]} */
export const DOCS_TOPICS = [
  { id: "dashboard", icon: "lighthouse" },
  { id: "restore", icon: "boat" },
  { id: "podinfo", icon: "buoy" },
  { id: "sms", icon: "pier" },
];

function esc(s) {
  return String(s ?? "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}

function wavePath(y, amp, len) {
  let d = `M -60 ${y} q${len / 2},-${amp} ${len},0`;
  for (let x = -60 + len; x < W + 60; x += len) d += ` t${len},0`;
  return d;
}

/**
 * Station positions along the chart, left to right, alternating near/far rows.
 * @param {number} width chart width in SVG units
 * @param {number} [count]
 * @returns {{ index: number, x: number, y: number, scale: number }[]}
 */
export function layoutIslands(width = W, count = DOCS_TOPICS.length) {
  const w = Math.max(320, Number(width) || W);
  const n = Math.max(1, count);
  const left = Math.round(w * 0.13);
  const right = Math.round(w * 0.13);
  const span = w - left - right;
  const step = n > 1 ? span / (n - 1) : 0;
  return Array.from({ length: n }, (_, i) => {
    const far = i % 2 === 1;
    return {
      index: i,
      x: Math.round(left + i * step),
      y: far ? SKY + 52 : SKY + 86,
      scale: far ? 0.86 : 1,
    };
  });
}

/**
 * Pick the topic to highlight from observer entries.
 * Highest visible ratio wins; ties go to the card closest to the top.
 * @param {{ id: string, ratio: number, top: number }[]} entries
 * @returns {string|null}
 */
export function pickActiveTopic(entries) {
  let best = null;
  for (const e of entries || []) {
    if (!e || !(e.ratio > 0)) continue;
    if (!best || e.ratio > best.ratio + 1e-6 || (Math.abs(e.ratio - best.ratio) <= 1e-6 && e.top < best.top)) best = e;
  }
  return best ? best.id : null;
}

function routePath(islands) {
  if (!islands.length) return "";
  const pts = islands.map((p) => ({ x: p.x, y: p.y + 10 }));
  let d = `M ${pts[0].x} ${pts[0].y}`;
  for (let i = 1; i < pts.length; i++) {
    const a = pts[i - 1];
    const b = pts[i];
    const cx = (a.x + b.x) / 2;
    d += ` C ${cx} ${a.y}, ${cx} ${b.y}, ${b.x} ${b.y}`;
  }
  return d;
}

function motifLighthouse() {
  return `<g class="tm-lh docs-motif" transform="translate(0 -4) scale(.78)">
    <ellipse class="rock r2" cx="-8" cy="8" rx="34" ry="8"/>
    <ellipse class="rock" cx="10" cy="4" rx="26" ry="7"/>
    <ellipse class="foam" cx="0" cy="12" rx="44" ry="4"/>
    <g transform="translate(0 -92)">
      <rect class="plinth" x="-17" y="92" width="34" height="10" rx="1.5"/>
      <path class="brick" d="M-13 92 L13 92 L9 20 L-9 20 Z"/>
      <line class="mortar" x1="-12.5" y1="36" x2="12.5" y2="36"/><line class="mortar" x1="-12" y1="50" x2="12" y2="50"/>
      <line class="mortar" x1="-11.5" y1="64" x2="11.5" y2="64"/><line class="mortar" x1="-11" y1="78" x2="11" y2="78"/>
      <rect class="win" x="-2.2" y="40" width="4.4" height="6" rx="2"/><rect class="win b" x="-2.2" y="56" width="4.4" height="6" rx="2"/><rect class="win c" x="-2.2" y="72" width="4.4" height="6" rx="2"/>
      <path class="plinth" d="M-4 92 v-8 a4 4 0 0 1 8 0 v8 z"/>
      <rect class="gallery" x="-15" y="16" width="30" height="4" rx="1"/>
      <line class="rail" x1="-14" y1="10.5" x2="14" y2="10.5"/><line class="rail" x1="-13" y1="16" x2="-13" y2="10"/><line class="rail" x1="0" y1="16" x2="0" y2="10"/><line class="rail" x1="13" y1="16" x2="13" y2="10"/>
      <rect class="glass" x="-8" y="3" width="16" height="13" rx="1"/>
      <path class="dome" d="M-10 3 A10 8 0 0 1 10 3 Z"/><circle class="finial" cx="0" cy="-6" r="1.6"/>
      <circle class="lamp" cx="0" cy="8" r="4.5"/>
    </g>
  </g>`;
}

function motifBoat() {
  return `<g class="tm-float d1 docs-motif"><g class="tm-boat ok" transform="scale(1.7) translate(-32 -42)">
    <path class="hullshade" d="${LOGO_HULL}" transform="translate(0 1.5)"/>
    <path class="hull" d="${LOGO_HULL}"/>
    <line class="mast" x1="30" y1="36" x2="30" y2="14"/>
    <path class="sail" d="${LOGO_SAIL}"/>
    <g class="docs-crate" transform="translate(37 29)"><rect x="0" y="0" width="9" height="8" rx="1"/><path d="M0 4h9M4.5 0v8"/></g>
    <circle class="lantern" cx="30" cy="13" r="1.6"/>
  </g></g>`;
}

function motifBuoy() {
  return `<g class="tm-float slow d2 docs-motif"><g class="tm-buoy ok" transform="scale(1.55) translate(-16 -30)">
    <line class="mast" x1="16" y1="4" x2="16" y2="18"/>
    <path class="cage" d="M12 18 h8 v-8 h-8 z"/>
    <circle class="beacon" cx="16" cy="4" r="2.6"/>
    <circle class="body" cx="16" cy="26" r="10"/>
    <rect class="band" x="6.5" y="24" width="19" height="4"/>
  </g></g>`;
}

function motifPier() {
  return `<g class="sms-pier docs-motif" transform="translate(-44 -46)">
    <rect class="piling" x="6" y="30" width="6" height="30" rx="1"/><rect class="piling" x="40" y="30" width="6" height="32" rx="1"/><rect class="piling" x="74" y="30" width="6" height="30" rx="1"/>
    <rect class="deck" x="0" y="40" width="88" height="8" rx="2"/>
    <rect class="post" x="78" y="10" width="3" height="30" rx="1"/>
    <rect class="lamp-house" x="72" y="-2" width="15" height="14" rx="2.5"/>
    <path class="lamp-roof" d="M70 -2 L79.5 -10 L89 -2 Z"/>
    <circle class="sms-beacon ok" cx="79.5" cy="5" r="3.6"/>
    <g class="sms-bottle idle" transform="translate(22 60)"><g class="tm-float d1"><g transform="rotate(-14) scale(.8)">
      <rect class="glass" x="-24" y="-7" width="36" height="14" rx="6"/><rect class="glass" x="10" y="-3.6" width="13" height="7.2" rx="2"/>
      <rect class="paper" x="-17" y="-4" width="20" height="8" rx="1.2"/><line class="ink" x1="-14" y1="-1.5" x2="0" y2="-1.5"/>
      <rect class="cork" x="21" y="-4.2" width="6" height="8.4" rx="1.5"/><path class="shine" d="M-19 -4 h14"/>
    </g></g></g>
  </g>`;
}

const MOTIFS = { lighthouse: motifLighthouse, boat: motifBoat, buoy: motifBuoy, pier: motifPier };

/**
 * Small stroke icon for card headers and the board.
 * @param {"lighthouse"|"boat"|"buoy"|"pier"|"tip"|"warn"|"flag"} icon
 */
export function docsIconHtml(icon) {
  const body = {
    lighthouse: '<path d="M9 21h6M10 21l1-10h2l1 10M9 9h6M10 6h4l1 3H9zM12 2v2M4 8l3 1M20 8l-3 1"/>',
    boat: '<path d="M4 17h16l-2 3H6zM6 17l2-3h8l2 3M12 5v9M12 5l5 7h-5"/>',
    buoy: '<circle cx="12" cy="16" r="4"/><path d="M12 4v8M9 16h6M10 7h4"/>',
    pier: '<path d="M3 14h18M6 14v5M12 14v5M18 14v5M17 5v9M15 5h4"/><circle cx="17" cy="3" r="1"/>',
    tip: '<path d="M9 18h6M10 21h4M12 3a6 6 0 0 0-3.5 10.9c.6.5.9 1.1 1 1.9h5c.1-.8.4-1.4 1-1.9A6 6 0 0 0 12 3z"/>',
    warn: '<path d="M12 3 2 20h20zM12 9v5M12 17.5v.5"/>',
    flag: '<path d="M5 21V4M5 4h12l-2 4 2 4H5"/>',
  }[icon] || "";
  return `<svg class="docs-ico" viewBox="0 0 24 24" aria-hidden="true" focusable="false">${body}</svg>`;
}

/**
 * Chart markup: hero SVG with stations plus the harbor board (version + news).
 * @param {{ labels?: Record<string,string>, topics?: Record<string,string>, version?: string, news?: string[] }} opts
 */
export function docsChartHtml(opts = {}) {
  const L = {
    chartAria: opts.labels?.chartAria || "Documentation chart",
    boardTitle: opts.labels?.boardTitle || "New in this version",
    boardVersion: opts.labels?.boardVersion || "Version",
  };
  const topics = opts.topics || {};
  const version = opts.version || "—";
  const news = Array.isArray(opts.news) ? opts.news.filter(Boolean) : [];
  const islands = layoutIslands(W);
  const stars = [
    [0.08, 40, 1.1, ""],
    [0.2, 66, 1, " s2"],
    [0.3, 30, 1.3, " s3"],
    [0.44, 76, 1, ""],
    [0.56, 44, 1.1, " s2"],
    [0.9, 58, 1, " s3"],
    [0.95, 24, 1.2, ""],
  ]
    .map(([fx, y, r, c]) => `<circle class="tm-star${c}" cx="${W * fx}" cy="${y}" r="${r}"/>`)
    .join("");
  const mx = W * 0.78;
  const stations = DOCS_TOPICS.map((tp, i) => {
    const p = islands[i];
    const label = topics[tp.id] || tp.id;
    const lw = Math.max(84, label.length * 7.4 + 44);
    return `
      <a class="docs-island" href="#docs-${tp.id}" data-docs-island="${tp.id}" aria-label="${esc(label)}">
        <g transform="translate(${p.x} ${p.y}) scale(${p.scale})">
          <circle class="docs-halo" cx="0" cy="-24" r="50"/>
          <circle class="docs-ring" cx="0" cy="-30" r="6"/><circle class="docs-ring r2" cx="0" cy="-30" r="6"/>
          <g class="tm-reflect docs-reflect" clip-path="url(#docs-refl-clip)"><g transform="scale(1 -1)">${MOTIFS[tp.icon]()}</g></g>
          ${MOTIFS[tp.icon]()}
          <g class="docs-plate" transform="translate(0 26)">
            <rect x="${-lw / 2}" y="0" width="${lw}" height="22" rx="11"/>
            <circle class="docs-num-bg" cx="${-lw / 2 + 11}" cy="11" r="8"/>
            <text class="docs-num" x="${-lw / 2 + 11}" y="14.5" text-anchor="middle">${i + 1}</text>
            <text class="docs-plate-text" x="9" y="15" text-anchor="middle">${esc(label)}</text>
          </g>
        </g>
      </a>`;
  }).join("");
  const newsHtml = news.map((n) => `<span class="docs-news-chip">${docsIconHtml("flag")}${esc(n)}</span>`).join("");
  return `
  <div class="docs-chart" data-docs-chart>
    <div class="docs-sea-wrap"><svg class="docs-sea" viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc(L.chartAria)}">
      <defs>
        <linearGradient id="tm-sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" class="tm-g-sky-top"/><stop offset="1" class="tm-g-sky-bot"/></linearGradient>
        <linearGradient id="tm-sea" x1="0" y1="0" x2="0" y2="1"><stop offset="0" class="tm-g-sea-top"/><stop offset="1" class="tm-g-sea-deep"/></linearGradient>
        <radialGradient id="tm-moonglow"><stop offset="0" class="tm-g-moon"/><stop offset="1" class="tm-g-moon-out"/></radialGradient>
        <filter id="tm-glow" x="-120%" y="-120%" width="340%" height="340%"><feGaussianBlur stdDeviation="2.6" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge></filter>
        <filter id="tm-glow-s" x="-120%" y="-120%" width="340%" height="340%"><feGaussianBlur stdDeviation="1.4" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge></filter>
        <filter id="sms-glow" x="-120%" y="-120%" width="340%" height="340%"><feGaussianBlur stdDeviation="2.4" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge></filter>
        <filter id="tm-blur" x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation="1.2"/></filter>
        <clipPath id="docs-refl-clip" clipPathUnits="userSpaceOnUse"><rect x="-90" y="0" width="180" height="40"/></clipPath>
      </defs>
      <rect class="tm-skyfill" x="0" y="0" width="${W}" height="${SKY}"/>
      <rect class="tm-seafill" x="0" y="${SKY}" width="${W}" height="${H - SKY}"/>
      <circle class="tm-moonglow" cx="${mx}" cy="36" r="110"/>
      <path class="tm-moon" d="M${mx - 10} 22 a16 16 0 1 0 14 23 a12.5 12.5 0 1 1 -14 -23 z"/>
      ${stars}
      <path class="tm-gull" d="M${W * 0.62} 70 q5 -5 10 0 q5 -5 10 0"/>
      <path class="tm-gull g2" d="M${W * 0.67} 54 q4 -4 8 0 q4 -4 8 0"/>
      <g class="docs-compass" transform="translate(${W - 46} ${H - 46})">
        <circle r="18"/><path class="n" d="M0 -14 L4 0 L0 -4 L-4 0 Z"/><path class="s" d="M0 14 L4 0 L0 4 L-4 0 Z"/>
        <text x="0" y="-21" text-anchor="middle">N</text>
      </g>
      <line class="tm-horizon" x1="0" y1="${SKY + 2}" x2="${W}" y2="${SKY + 2}"/>
      <line class="tm-shimmer" x1="${mx - 50}" y1="${SKY + 20}" x2="${mx + 50}" y2="${SKY + 20}"/>
      <path class="tm-wave back" d="${wavePath(160, 4, 16)}"/>
      <path class="docs-route" d="${routePath(islands)}"/>
      <path class="tm-flow slow docs-route-flow" d="${routePath(islands)}"/>
      <path class="tm-wave mid" d="${wavePath(206, 6, 20)}"/>
      ${stations}
      <path class="tm-wave front" d="${wavePath(262, 9, 27)}"/>
      <path class="tm-wave fore" d="${wavePath(H - 6, 10, 30)}"/>
    </svg></div>
    <div class="docs-board" data-docs-board>
      <div class="docs-board-head">
        <span class="docs-board-k">${esc(L.boardVersion)}</span>
        <span class="docs-board-v" data-docs-version>${esc(version)}</span>
      </div>
      ${news.length ? `<div class="docs-board-title">${esc(L.boardTitle)}</div><div class="docs-board-news">${newsHtml}</div>` : ""}
    </div>
  </div>`;
}

/**
 * Bind scroll-spy and station/TOC navigation.
 * @param {HTMLElement} root element containing `[data-docs-chart]`, `.docs-toc` and `.docs-card[id]`
 * @param {{ reduceMotion?: boolean, scrollToHash?: boolean }} opts
 * @returns {{ setActive(id: string|null): void, destroy(): void, active: string|null }|null}
 */
export function bindDocsChart(root, opts = {}) {
  const { reduceMotion = false, scrollToHash = true } = opts;
  const chart = root.querySelector("[data-docs-chart]");
  if (!chart) return null;
  const islands = Array.from(chart.querySelectorAll("[data-docs-island]"));
  const tocLinks = Array.from(root.querySelectorAll('.docs-toc a[href^="#docs-"]'));
  const cards = Array.from(root.querySelectorAll(".docs-card[id^='docs-']"));
  const byId = new Map(cards.map((c) => [c.id.replace(/^docs-/, ""), c]));
  const ratios = new Map();
  let active = null;
  let lockUntil = 0;
  let observer = null;

  const seaWrap = chart.querySelector(".docs-sea-wrap");

  function revealIsland(el) {
    if (!seaWrap || !el || seaWrap.scrollWidth <= seaWrap.clientWidth + 4) return;
    const r = el.getBoundingClientRect();
    const wr = seaWrap.getBoundingClientRect();
    const left = seaWrap.scrollLeft + (r.left + r.width / 2 - wr.left) - wr.width / 2;
    seaWrap.scrollTo({ left: Math.max(0, left), behavior: reduceMotion ? "auto" : "smooth" });
  }

  function setActive(id) {
    active = id;
    for (const el of islands) {
      const on = el.dataset.docsIsland === id;
      el.classList.toggle("active", on);
      if (on) revealIsland(el);
    }
    for (const a of tocLinks) {
      const on = a.getAttribute("href") === `#docs-${id}`;
      a.classList.toggle("active", on);
      if (on) a.setAttribute("aria-current", "true");
      else a.removeAttribute("aria-current");
    }
  }

  function go(id, { updateHash = true } = {}) {
    const card = byId.get(id);
    if (!card) return;
    lockUntil = performance.now() + SCROLL_LOCK_MS;
    setActive(id);
    card.scrollIntoView({ block: "start", behavior: reduceMotion ? "auto" : "smooth" });
    if (updateHash) {
      try {
        history.replaceState(history.state, "", `#docs-${id}`);
      } catch {
        /* ignore */
      }
    }
  }

  const onClick = (ev) => {
    const a = ev.target.closest("[data-docs-island], .docs-toc a[href^='#docs-']");
    if (!a || !root.contains(a)) return;
    const id = a.dataset.docsIsland || a.getAttribute("href").slice("#docs-".length);
    if (!byId.has(id)) return;
    ev.preventDefault();
    go(id);
  };
  root.addEventListener("click", onClick);

  if (typeof IntersectionObserver === "function" && cards.length) {
    observer = new IntersectionObserver(
      (entries) => {
        for (const e of entries) {
          ratios.set(e.target.id.replace(/^docs-/, ""), { ratio: e.isIntersecting ? e.intersectionRatio : 0, top: e.boundingClientRect.top });
        }
        if (performance.now() < lockUntil) return;
        const pick = pickActiveTopic(Array.from(ratios, ([id, v]) => ({ id, ratio: v.ratio, top: v.top })));
        if (pick && pick !== active) setActive(pick);
      },
      { rootMargin: "-20% 0px -45% 0px", threshold: [0, 0.1, 0.25, 0.5, 0.75, 1] },
    );
    for (const c of cards) observer.observe(c);
  }

  const hash = typeof location !== "undefined" ? location.hash : "";
  const hashId = hash.startsWith("#docs-") ? hash.slice("#docs-".length) : "";
  if (hashId && byId.has(hashId)) {
    if (scrollToHash) requestAnimationFrame(() => go(hashId, { updateHash: false }));
    else setActive(hashId);
  } else {
    setActive(DOCS_TOPICS[0].id);
  }

  function destroy() {
    root.removeEventListener("click", onClick);
    observer?.disconnect();
    observer = null;
  }

  return {
    setActive,
    destroy,
    get active() {
      return active;
    },
  };
}
