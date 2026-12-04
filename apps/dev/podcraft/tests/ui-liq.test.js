import test from "node:test";
import assert from "node:assert/strict";
import {
  LIQ_MID_X,
  LIQ_OPEN_X,
  LIQ_SHUT_X,
  liqLengthen,
  liqTravelX,
} from "../app/static/js/ui-liq.js";

test("liqTravelX returns shut/open resting positions", () => {
  assert.equal(liqTravelX(false), LIQ_SHUT_X);
  assert.equal(liqTravelX(true), LIQ_OPEN_X);
  assert.ok(LIQ_SHUT_X < LIQ_MID_X && LIQ_MID_X < LIQ_OPEN_X);
});

test("liqLengthen grows scaleX with velocity and preserves area", () => {
  const idle = liqLengthen(0, 36);
  assert.equal(idle.scaleX, 1);
  assert.equal(idle.scaleY, 1);

  const fast = liqLengthen(600, 100);
  assert.ok(fast.scaleX > 1);
  assert.ok(fast.scaleX <= 1.4);
  assert.ok(Math.abs(fast.scaleX * fast.scaleY - 1) < 1e-9);

  const capped = liqLengthen(10_000, 100);
  assert.equal(capped.scaleX, 1.4);
});

test("liqLengthen clamps stretch knob", () => {
  const none = liqLengthen(600, 0);
  assert.equal(none.scaleX, 1);
  const over = liqLengthen(600, 200);
  const full = liqLengthen(600, 100);
  assert.equal(over.scaleX, full.scaleX);
});
