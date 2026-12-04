/**
 * Label input — adapted from Bencho label-input (MIT)
 * https://github.com/cabralorenzo/bencho/tree/main/blocks/label-input
 * Vanilla port (no React).
 */

const clamp = (v, a, b) => Math.min(b, Math.max(a, v));

export function lbiIsUp(focus, value) {
  return !!(focus || (value != null && String(value).length > 0));
}

/**
 * Notch geometry for the top gap (label lift).
 * @returns {{ lx: number, x0: number, x1: number, mid: number, nm: number }}
 */
export function lbiNotch(lw, r, W, S = 0.78) {
  const lx = Math.max(14, r + 4);
  const x0 = Math.max(r * 0.6, lx - 5);
  const x1 = lx + lw * S + 5;
  const mid = W / 2;
  const nm = (x0 + x1) / 2;
  return { lx, x0, x1, mid, nm };
}

/** Build SVG path strings for ring (left + right) and gap halves. */
export function lbiPaths(W, H, r, x0, x1) {
  const IN = 0.75;
  const a = Math.max(0, r - IN);
  const R = W - IN;
  const B = H - IN;
  const mid = W / 2;
  const nm = (x0 + x1) / 2;
  const gapL = `M${nm},${IN} L${x0},${IN}`;
  const gapR = `M${nm},${IN} L${x1},${IN}`;
  const right =
    r > 0
      ? `M${x1},${IN} L${W - r},${IN} A${a},${a} 0 0 1 ${R},${r} L${R},${H - r} A${a},${a} 0 0 1 ${W - r},${B} L${mid},${B}`
      : `M${x1},${IN} L${R},${IN} L${R},${B} L${mid},${B}`;
  const left =
    r > 0
      ? `M${x0},${IN} L${r},${IN} A${a},${a} 0 0 0 ${IN},${r} L${IN},${H - r} A${a},${a} 0 0 0 ${r},${B} L${mid},${B}`
      : `M${x0},${IN} L${IN},${IN} L${IN},${B} L${mid},${B}`;
  return { left, right, gapL, gapR };
}

function letterSpans(label, escapeHtml) {
  return [...label].map((ch, i) => {
    const safe = escapeHtml(ch === " " ? "\u00a0" : ch);
    return `<span style="--i:${i}">${safe}</span>`;
  }).join("");
}

/**
 * @param {object} opts
 * @param {string} opts.id
 * @param {string} opts.name
 * @param {string} opts.label
 * @param {(s: string) => string} opts.escapeHtml
 * @param {string} [opts.type]
 * @param {boolean} [opts.multiline]
 * @param {string} [opts.value]
 * @param {boolean} [opts.required]
 * @param {string} [opts.extraAttrs] raw attribute string
 * @param {number} [opts.height]
 * @param {number} [opts.corner]
 */
export function lbiFieldHtml(opts) {
  const {
    id,
    name,
    label,
    escapeHtml,
    type = "text",
    multiline = false,
    value = "",
    required = false,
    extraAttrs = "",
    height = multiline ? 96 : 52,
    corner = 20,
  } = opts;
  const up = lbiIsUp(false, value);
  const r = clamp(corner, 0, height / 2);
  const W = 280;
  const H = height;
  const lw = Math.max(40, label.length * 9);
  const { lx, x0, x1 } = lbiNotch(lw, r, W);
  const { left, right, gapL, gapR } = lbiPaths(W, H, r, x0, x1);
  const req = required ? "required" : "";
  const field = multiline
    ? `<textarea class="lbi-field" id="${escapeHtml(id)}" name="${escapeHtml(name)}" ${req} ${extraAttrs}>${escapeHtml(value)}</textarea>`
    : `<input class="lbi-field" id="${escapeHtml(id)}" name="${escapeHtml(name)}" type="${escapeHtml(type)}" value="${escapeHtml(value)}" ${req} ${extraAttrs} />`;

  return `<div class="lbi" data-up="${up ? "true" : "false"}" data-focus="false" data-filled="${up ? "true" : "false"}" style="--lbi-x:${lx}px">
  <div class="lbi-box" style="height:${H}px;border-radius:${r}px">
    <svg class="lbi-ring" viewBox="0 0 ${W} ${H}" preserveAspectRatio="none" aria-hidden="true">
      <path class="lbi-side" d="${left}" pathLength="1" />
      <path class="lbi-side" d="${right}" pathLength="1" />
      <path class="lbi-gap" d="${gapL}" pathLength="1" />
      <path class="lbi-gap" d="${gapR}" pathLength="1" />
    </svg>
    <label class="lbi-label" for="${escapeHtml(id)}">${letterSpans(label, escapeHtml)}</label>
    ${field}
  </div>
</div>`;
}

function refreshLbiGeometry(root) {
  const box = root.querySelector(".lbi-box");
  const lab = root.querySelector(".lbi-label");
  const svg = root.querySelector(".lbi-ring");
  if (!box || !lab || !svg) return;
  const W = Math.max(120, box.clientWidth || 280);
  const H = Math.max(40, box.clientHeight || 52);
  const style = getComputedStyle(box);
  const r = parseFloat(style.borderRadius) || 20;
  const lw = lab.offsetWidth || 40;
  const { lx, x0, x1 } = lbiNotch(lw, r, W);
  root.style.setProperty("--lbi-x", `${lx}px`);
  const { left, right, gapL, gapR } = lbiPaths(W, H, r, x0, x1);
  svg.setAttribute("viewBox", `0 0 ${W} ${H}`);
  const paths = svg.querySelectorAll("path");
  if (paths[0]) paths[0].setAttribute("d", left);
  if (paths[1]) paths[1].setAttribute("d", right);
  if (paths[2]) paths[2].setAttribute("d", gapL);
  if (paths[3]) paths[3].setAttribute("d", gapR);
}

function syncLbiState(root) {
  const field = root.querySelector(".lbi-field");
  if (!field) return;
  const focus = document.activeElement === field;
  const filled = !!(field.value && String(field.value).length);
  const up = lbiIsUp(focus, field.value);
  root.dataset.focus = focus ? "true" : "false";
  root.dataset.filled = filled ? "true" : "false";
  root.dataset.up = up ? "true" : "false";
}

/**
 * @param {ParentNode} root
 */
export function bindLbiFields(root) {
  root.querySelectorAll(".lbi").forEach((el) => {
    if (el.dataset.lbiBound === "1") return;
    el.dataset.lbiBound = "1";
    const field = el.querySelector(".lbi-field");
    if (!field) return;
    const update = () => {
      syncLbiState(el);
      refreshLbiGeometry(el);
    };
    field.addEventListener("focus", update);
    field.addEventListener("blur", update);
    field.addEventListener("input", update);
    el.querySelector(".lbi-label")?.addEventListener("click", () => field.focus());
    el.querySelector(".lbi-box")?.addEventListener("click", (e) => {
      if (e.target === field) return;
      field.focus();
    });
    requestAnimationFrame(update);
    if (typeof ResizeObserver !== "undefined") {
      const ro = new ResizeObserver(() => refreshLbiGeometry(el));
      const box = el.querySelector(".lbi-box");
      if (box) ro.observe(box);
    }
  });
}
