import test from "node:test";
import assert from "node:assert/strict";
import { splitSmsParts } from "../app/static/js/sms-split.js";

test("splitSmsParts keeps a short message intact", () => {
  assert.deepEqual(splitSmsParts("hello"), ["hello"]);
  assert.deepEqual(splitSmsParts(""), [""]);
});

test("splitSmsParts breaks on word boundaries", () => {
  assert.deepEqual(splitSmsParts("hello world", 8), ["hello", "world"]);
});

test("splitSmsParts cuts a long word at 64 UTF-8 bytes", () => {
  const parts = splitSmsParts("a".repeat(100));
  assert.deepEqual(parts.map((p) => new TextEncoder().encode(p).length), [64, 36]);
  const umlauts = splitSmsParts("ü".repeat(40));
  for (const part of umlauts) {
    assert.ok(new TextEncoder().encode(part).length <= 64);
  }
  assert.equal(umlauts.join(""), "ü".repeat(40));
});
