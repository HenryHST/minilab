import test from "node:test";
import assert from "node:assert/strict";
import { beaconTone, quotaLevel, smsSceneHtml, splitUtf8Parts, utf8Bytes } from "../app/static/js/ui-sms.js";

test("splitUtf8Parts splits ASCII into 64-byte chunks", () => {
  assert.deepEqual(splitUtf8Parts(""), []);
  assert.deepEqual(splitUtf8Parts("hi"), ["hi"]);
  const parts = splitUtf8Parts("a".repeat(130));
  assert.equal(parts.length, 3);
  assert.deepEqual(parts.map((p) => p.length), [64, 64, 2]);
});

test("splitUtf8Parts never cuts multi-byte code points", () => {
  const text = "ä".repeat(40); // 80 bytes → 32 ä per part
  const parts = splitUtf8Parts(text);
  assert.deepEqual(parts.map((p) => utf8Bytes(p)), [64, 16]);
  assert.deepEqual(parts.map((p) => p.length), [32, 8]);

  const emoji = "x".repeat(62) + "🚢" + "y";
  const ep = splitUtf8Parts(emoji);
  assert.equal(ep[0], "x".repeat(62));
  assert.equal(ep[1], "🚢y");
  for (const p of ep) assert.ok(utf8Bytes(p) <= 64);
});

test("splitUtf8Parts handles the 480-char max as at most 8 parts", () => {
  assert.equal(splitUtf8Parts("z".repeat(480)).length, 8);
  assert.equal(splitUtf8Parts("ü".repeat(480)).length, 15);
});

test("quotaLevel maps ratio to tones and handles missing cap", () => {
  assert.deepEqual(quotaLevel(0, 0), { ratio: 0, tone: "idle" });
  assert.deepEqual(quotaLevel(5, null), { ratio: 0, tone: "idle" });
  assert.equal(quotaLevel(10, 50).tone, "ok");
  assert.equal(quotaLevel(35, 50).tone, "warn");
  assert.equal(quotaLevel(45, 50).tone, "bad");
  assert.equal(quotaLevel(99, 50).ratio, 1);
});

test("beaconTone follows modem status", () => {
  assert.equal(beaconTone(null), "idle");
  assert.equal(beaconTone({ bridge_configured: false }), "idle");
  assert.equal(beaconTone({ bridge_configured: true, last_error: "ssh" }), "bad");
  assert.equal(beaconTone({ bridge_configured: true, dry_run: true }), "warn");
  assert.equal(beaconTone({ bridge_configured: true }), "ok");
});

test("smsSceneHtml escapes labels and contains the controller hooks", () => {
  const html = smsSceneHtml({ recipient: "<b>", previewEmpty: "a & b" });
  assert.ok(html.includes("&lt;b&gt;"));
  assert.ok(html.includes("a &amp; b"));
  for (const hook of ["data-beacon", "data-gauge-fill", "data-phone-body", 'data-layer="bottles"', "data-drift"]) {
    assert.ok(html.includes(hook), hook);
  }
});
