import test from "node:test";
import assert from "node:assert/strict";
import { lbiIsUp, lbiNotch, lbiPaths } from "../app/static/js/ui-lbi.js";

test("lbiIsUp lifts on focus or non-empty value", () => {
  assert.equal(lbiIsUp(false, ""), false);
  assert.equal(lbiIsUp(true, ""), true);
  assert.equal(lbiIsUp(false, "x"), true);
});

test("lbiNotch and lbiPaths stay consistent", () => {
  const n = lbiNotch(64, 20, 280);
  assert.ok(n.x0 < n.x1);
  const paths = lbiPaths(280, 96, 20, n.x0, n.x1);
  assert.ok(paths.left.includes("A"));
  assert.ok(paths.right.includes("A"));
});
