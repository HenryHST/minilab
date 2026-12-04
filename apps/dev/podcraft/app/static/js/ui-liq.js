/**
 * Liquid toggle — adapted from Bencho liq-toggle (MIT)
 * https://github.com/cabralorenzo/bencho/tree/main/blocks/liq-toggle
 * Vanilla port (no React / framer-motion).
 */

export const LIQ_TRACK = 52;
export const LIQ_TRACK_H = 28;
export const LIQ_THUMB = 22;
export const LIQ_PAD = (LIQ_TRACK_H - LIQ_THUMB) / 2;
export const LIQ_SHUT_X = LIQ_PAD;
export const LIQ_OPEN_X = LIQ_TRACK - LIQ_THUMB - LIQ_PAD;
export const LIQ_MID_X = (LIQ_SHUT_X + LIQ_OPEN_X) / 2;

const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));

/** Resting thumb x for on/off. */
export function liqTravelX(on) {
  return on ? LIQ_OPEN_X : LIQ_SHUT_X;
}

/**
 * Area-preserving lengthen factor from velocity (px/s) and stretch knob 0–100.
 * @returns {{ scaleX: number, scaleY: number }}
 */
export function liqLengthen(vel, stretch = 36) {
  const s = clamp(Number(stretch) || 0, 0, 100) / 100;
  const factor = 1 + Math.min(0.4, Math.abs(Number(vel) || 0) / 600) * s;
  return { scaleX: factor, scaleY: 1 / factor };
}

function springStep(current, target, vel, dt, stiffness, damping) {
  const force = (target - current) * stiffness;
  const damp = vel * damping;
  const a = force - damp;
  const nextVel = vel + a * dt;
  const next = current + nextVel * dt;
  return { x: next, v: nextVel };
}

/**
 * @param {{ id: string, checked: boolean, title: string, hint?: string, escapeHtml: (s: string) => string }} opts
 */
export function liqRowHtml({ id, checked, title, hint = "", escapeHtml }) {
  const on = !!checked;
  const x = liqTravelX(on);
  const hintHtml = hint
    ? `<span class="liq-hint">${escapeHtml(hint)}</span>`
    : "";
  return `<div class="liq-row">
  <div class="liq-copy">
    <strong class="liq-title">${escapeHtml(title)}</strong>
    ${hintHtml}
  </div>
  <button type="button" class="liq-sw" id="${escapeHtml(id)}" role="switch"
    aria-checked="${on ? "true" : "false"}" data-on="${on ? "true" : "false"}"
    style="--liq-thumb:${LIQ_THUMB}px">
    <span class="liq-thumb" style="transform:translateX(${x}px)" aria-hidden="true"></span>
  </button>
</div>`;
}

/**
 * Bind pointer/keyboard liquid interaction on a .liq-sw button.
 * @param {HTMLButtonElement} btn
 * @param {{ onChange?: (next: boolean) => void | Promise<void>, reduceMotion?: boolean }} [opts]
 */
export function bindLiqSwitch(btn, opts = {}) {
  if (!btn || btn.dataset.liqBound === "1") return;
  btn.dataset.liqBound = "1";
  const thumb = btn.querySelector(".liq-thumb");
  if (!thumb) return;
  const reduce = !!opts.reduceMotion;
  let on = btn.getAttribute("aria-checked") === "true";
  let x = liqTravelX(on);
  let vel = 0;
  let held = false;
  let anim = 0;
  let lastT = 0;
  let lastX = x;
  let grip = null;
  let startOn = on;

  const paint = () => {
    const { scaleX, scaleY } = liqLengthen(vel, 36);
    const swell = btn.matches(":hover") && !reduce ? 1.035 : 1;
    thumb.style.transform = `translateX(${x}px) scaleX(${scaleX * swell}) scaleY(${scaleY * swell})`;
  };

  const setOn = (next, { settle = true } = {}) => {
    if (next === on && settle) return;
    on = next;
    btn.setAttribute("aria-checked", on ? "true" : "false");
    btn.dataset.on = on ? "true" : "false";
    if (settle && !held) startSettle();
    opts.onChange?.(on);
  };

  const stopAnim = () => {
    if (anim) cancelAnimationFrame(anim);
    anim = 0;
  };

  const startSettle = () => {
    stopAnim();
    if (reduce) {
      x = liqTravelX(on);
      vel = 0;
      paint();
      return;
    }
    lastT = performance.now();
    const tick = (t) => {
      const dt = Math.min(0.032, (t - lastT) / 1000);
      lastT = t;
      const target = liqTravelX(on);
      const step = springStep(x, target, vel, dt, 170, 21.5);
      x = step.x;
      vel = step.v;
      if (Math.abs(target - x) < 0.15 && Math.abs(vel) < 2) {
        x = target;
        vel = 0;
        paint();
        anim = 0;
        return;
      }
      paint();
      anim = requestAnimationFrame(tick);
    };
    anim = requestAnimationFrame(tick);
  };

  const localX = (clientX) => {
    const b = btn.getBoundingClientRect();
    const k = b.width / (btn.offsetWidth || b.width) || 1;
    return (clientX - b.left) / k;
  };

  btn.addEventListener("pointerdown", (e) => {
    if (e.button != null && e.button !== 0) return;
    grip = { id: e.pointerId, grab: null, moved: false };
    startOn = on;
    held = true;
    stopAnim();
    try {
      btn.setPointerCapture(e.pointerId);
    } catch {
      /* ignore */
    }
  });

  btn.addEventListener("pointermove", (e) => {
    if (!grip || grip.id !== e.pointerId) return;
    const at = localX(e.clientX);
    if (grip.grab === null) grip.grab = at - x;
    const next = clamp(at - grip.grab, LIQ_SHUT_X, LIQ_OPEN_X);
    const now = performance.now();
    const dt = Math.max(0.008, (now - lastT) / 1000);
    vel = (next - lastX) / dt;
    lastX = next;
    lastT = now;
    if (Math.abs(next - x) > 0.4) grip.moved = true;
    x = next;
    /* Preview ON state while dragging; commit on pointer-up only. */
    const past = next > LIQ_MID_X;
    if (past !== on) {
      on = past;
      btn.setAttribute("aria-checked", on ? "true" : "false");
      btn.dataset.on = on ? "true" : "false";
    }
    paint();
  });

  const endPointer = (e) => {
    if (!grip || (e.pointerId != null && grip.id !== e.pointerId)) return;
    const moved = grip.moved;
    grip = null;
    held = false;
    try {
      btn.releasePointerCapture?.(e.pointerId);
    } catch {
      /* ignore */
    }
    if (!moved) setOn(!startOn);
    else {
      const next = x > LIQ_MID_X;
      on = next;
      btn.setAttribute("aria-checked", on ? "true" : "false");
      btn.dataset.on = on ? "true" : "false";
      startSettle();
      if (on !== startOn) opts.onChange?.(on);
    }
  };

  btn.addEventListener("pointerup", endPointer);
  btn.addEventListener("pointercancel", endPointer);

  btn.addEventListener("keydown", (e) => {
    if (e.key !== " " && e.key !== "Enter") return;
    e.preventDefault();
    setOn(!on);
  });

  paint();
}

/**
 * @param {ParentNode} root
 * @param {Record<string, (next: boolean) => void | Promise<void>>} handlers id → onChange
 * @param {{ reduceMotion?: boolean }} [opts]
 */
export function bindLiqToggles(root, handlers, opts = {}) {
  for (const [id, onChange] of Object.entries(handlers || {})) {
    const btn = root.querySelector(`#${CSS.escape(id)}`);
    if (btn) bindLiqSwitch(btn, { onChange, reduceMotion: opts.reduceMotion });
  }
}
