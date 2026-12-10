import test from "node:test";
import assert from "node:assert/strict";
import {
  buildCallGraph,
  durationToMs,
  formatMs,
  graphDepth,
  latencyTone,
  layoutHarbor,
  parseServerTimingApp,
  pushHistory,
  serviceName,
  sparkPoints,
} from "../app/static/js/ui-traffic.js";

test("durationToMs parses podinfo duration strings", () => {
  assert.equal(durationToMs("0.002134s"), 2.134);
  assert.equal(durationToMs("1s"), 1000);
  assert.equal(durationToMs(null), null);
});

test("formatMs renders human units", () => {
  assert.equal(formatMs(2.1), "2.1 ms");
  assert.equal(formatMs(42), "42 ms");
  assert.equal(formatMs(1500), "1.50 s");
});

test("parseServerTimingApp reads app dur", () => {
  assert.equal(parseServerTimingApp("app;dur=12.5"), 12.5);
  assert.equal(parseServerTimingApp("other;dur=1"), null);
});

test("serviceName extracts short hostname", () => {
  assert.equal(serviceName("http://echo-mid.podcraft.svc:8080/echo"), "echo-mid");
});

test("buildCallGraph nests backends and computes network time", () => {
  const g = buildCallGraph(
    {
      hostname: "frontend-1",
      body: "hello",
      backends: [
        {
          url: "http://echo-mid:8080/echo",
          status: 200,
          duration: "0.010s",
          hostname: "mid-1",
          backends: [
            {
              url: "http://echo-leaf:8080/echo",
              status: 202,
              duration: "0.002s",
              hostname: "leaf-1",
            },
          ],
        },
      ],
    },
    { status: 200, rttMs: 40, serverTimingMs: 25 },
  );
  assert.equal(g.kind, "client");
  assert.equal(g.children[0].label, "frontend-1");
  assert.equal(g.children[0].networkMs, 15);
  assert.equal(g.children[0].children[0].label, "mid-1");
  assert.equal(g.children[0].children[0].children[0].label, "leaf-1");
  assert.equal(graphDepth(g), 3);
});

test("buildCallGraph leaf without backends", () => {
  const g = buildCallGraph(
    { hostname: "leaf", body: "x", backends: [] },
    { status: 202, rttMs: 5 },
  );
  assert.equal(g.children[0].children.length, 0);
  assert.equal(graphDepth(g), 1);
});

test("latencyTone maps duration, status and errors", () => {
  assert.equal(latencyTone({ kind: "client" }), "idle");
  assert.equal(latencyTone({ kind: "pod", durationMs: null }), "idle");
  assert.equal(latencyTone({ kind: "backend", durationMs: 12 }), "ok");
  assert.equal(latencyTone({ kind: "backend", durationMs: 50 }), "warn");
  assert.equal(latencyTone({ kind: "backend", durationMs: 100 }), "bad");
  assert.equal(latencyTone({ kind: "backend", durationMs: 3, status: 503 }), "bad");
  assert.equal(latencyTone({ kind: "backend", durationMs: 3, error: "dial tcp" }), "bad");
});

test("pushHistory appends finite samples and keeps a bounded window", () => {
  assert.deepEqual(pushHistory(undefined, 5), [5]);
  assert.deepEqual(pushHistory([1, 2], "x"), [1, 2]);
  assert.deepEqual(pushHistory([1, 2, 3], 4, 3), [2, 3, 4]);
  const base = [1];
  pushHistory(base, 2);
  assert.deepEqual(base, [1]);
});

test("sparkPoints maps samples into the box with newest on the right", () => {
  assert.deepEqual(sparkPoints([1], 0, 0, 10, 10), []);
  const pts = sparkPoints([0, 10, 5], 0, 0, 100, 20);
  assert.equal(pts.length, 3);
  assert.deepEqual(pts[0], [0, 20]);
  assert.deepEqual(pts[1], [50, 0]);
  assert.deepEqual(pts[2], [100, 10]);
});

test("layoutHarbor assigns unique x in preorder and alternates water rows for siblings", () => {
  const g = buildCallGraph(
    {
      hostname: "front",
      backends: [
        {
          url: "http://mid:8080/echo",
          status: 200,
          duration: "0.01s",
          backends: [{ url: "http://leaf:8080/echo", status: 202, duration: "0.001s" }],
        },
        { url: "http://cache:8080/echo", status: 202, duration: "0.002s" },
      ],
    },
    { status: 200, rttMs: 30 },
  );
  const layout = layoutHarbor(g, 1040);
  const keys = layout.hops.map((h) => h.key);
  assert.deepEqual(keys, ["client", "root", "b0", "b0.0", "b1"]);
  const xs = layout.hops.map((h) => h.x);
  assert.equal(new Set(xs).size, xs.length);
  for (let i = 1; i < xs.length; i++) assert.ok(xs[i] > xs[i - 1]);
  const row = Object.fromEntries(layout.hops.map((h) => [h.key, h.row]));
  assert.equal(row.client, 0);
  assert.equal(row.root, 0);
  assert.equal(row.b0, 1);
  assert.equal(row["b0.0"], 1);
  assert.equal(row.b1, 0);
  const shape = Object.fromEntries(layout.hops.map((h) => [h.key, h.shape]));
  assert.deepEqual(shape, { client: "client", root: "pod", b0: "backend", "b0.0": "leaf", b1: "leaf" });
  assert.ok(layout.width >= 1040);
  assert.ok(layout.height > layout.frontY);
});

test("layoutHarbor grows wider than the viewport instead of squeezing hops", () => {
  const backends = Array.from({ length: 8 }, (_, i) => ({
    url: `http://svc-${i}:8080/echo`,
    status: 202,
    duration: "0.001s",
  }));
  const g = buildCallGraph({ hostname: "front", backends }, { status: 200, rttMs: 10 });
  const layout = layoutHarbor(g, 375);
  assert.ok(layout.width > 375);
  const xs = layout.hops.map((h) => h.x);
  for (let i = 1; i < xs.length; i++) assert.ok(xs[i] - xs[i - 1] >= 96);
});
