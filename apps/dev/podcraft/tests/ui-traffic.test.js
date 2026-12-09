import test from "node:test";
import assert from "node:assert/strict";
import {
  buildCallGraph,
  durationToMs,
  formatMs,
  graphDepth,
  parseServerTimingApp,
  serviceName,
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
