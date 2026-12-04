import test from "node:test";
import assert from "node:assert/strict";
import { lbiIsUp, lbiNotch, lbiPaths } from "../app/static/js/ui-lbi.js";

test("lbiIsUp lifts on focus or non-empty value", () => {
  assert.equal(lbiIsUp(false, ""), false);
  assert.equal(lbiIsUp(false, null), false);
  assert.equal(lbiIsUp(true, ""), true);
  assert.equal(lbiIsUp(false, "hi"), true);
  assert.equal(lbiIsUp(true, "hi"), true);
});

test("lbiNotch keeps gap within track and left of mid for short labels", () => {
  const W = 280;
  const r = 20;
  const n = lbiNotch(80, r, W);
  assert.ok(n.lx >= 14);
  assert.ok(n.x0 < n.x1);
  assert.ok(n.x0 >= 0);
  assert.ok(n.x1 < W);
  assert.equal(n.nm, (n.x0 + n.x1) / 2);
  assert.equal(n.mid, W / 2);
});

test("lbiPaths returns four path segments", () => {
  const { left, right, gapL, gapR } = lbiPaths(280, 52, 20, 30, 90);
  for (const p of [left, right, gapL, gapR]) {
    assert.equal(typeof p, "string");
    assert.ok(p.startsWith("M"));
  }
  assert.match(gapL, /^M/);
  assert.match(gapR, /^M/);
});
