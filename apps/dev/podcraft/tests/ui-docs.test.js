import test from "node:test";
import assert from "node:assert/strict";
import { DOCS_TOPICS, docsChartHtml, docsIconHtml, layoutIslands, pickActiveTopic } from "../app/static/js/ui-docs.js";

test("layoutIslands places stations left to right within the chart", () => {
  const islands = layoutIslands(960);
  assert.equal(islands.length, DOCS_TOPICS.length);
  for (let i = 1; i < islands.length; i++) assert.ok(islands[i].x > islands[i - 1].x);
  assert.ok(islands[0].x >= 100);
  assert.ok(islands.at(-1).x <= 860);
  for (const p of islands) {
    assert.ok(p.y > 140 && p.y < 300, `y in water: ${p.y}`);
    assert.ok(p.scale > 0.5 && p.scale <= 1);
  }
  assert.notEqual(islands[0].y, islands[1].y, "rows alternate near/far");
});

test("layoutIslands clamps tiny widths and handles a single station", () => {
  const narrow = layoutIslands(10);
  assert.ok(narrow.at(-1).x > narrow[0].x);
  const one = layoutIslands(960, 1);
  assert.equal(one.length, 1);
  assert.equal(one[0].index, 0);
});

test("pickActiveTopic prefers the highest ratio and breaks ties by top", () => {
  assert.equal(pickActiveTopic([]), null);
  assert.equal(pickActiveTopic([{ id: "a", ratio: 0, top: 10 }]), null);
  assert.equal(
    pickActiveTopic([
      { id: "dashboard", ratio: 0.2, top: -300 },
      { id: "restore", ratio: 0.8, top: 120 },
      { id: "podinfo", ratio: 0.1, top: 900 },
    ]),
    "restore",
  );
  assert.equal(
    pickActiveTopic([
      { id: "restore", ratio: 0.5, top: 400 },
      { id: "dashboard", ratio: 0.5, top: 40 },
    ]),
    "dashboard",
  );
});

test("docsChartHtml renders one station per topic, the version and news chips", () => {
  const html = docsChartHtml({
    topics: { dashboard: "Dashboard", restore: "Restore", podinfo: "Podinfo", sms: "SMS" },
    version: "0.5.8",
    news: ["Hafen", "<b>Flaschenpost</b>"],
    labels: { chartAria: "Seekarte" },
  });
  for (const tp of DOCS_TOPICS) {
    assert.match(html, new RegExp(`href="#docs-${tp.id}"`));
    assert.match(html, new RegExp(`data-docs-island="${tp.id}"`));
  }
  assert.match(html, /data-docs-version>0\.5\.8</);
  assert.match(html, /aria-label="Seekarte"/);
  assert.ok(html.includes("&lt;b&gt;Flaschenpost&lt;/b&gt;"), "news is escaped");
  assert.equal((html.match(/docs-news-chip/g) || []).length, 2);
  assert.match(html, /<clipPath id="docs-refl-clip"/);
});

test("docsChartHtml omits the news block when nothing is new", () => {
  const html = docsChartHtml({ version: "1.0.0", news: [] });
  assert.doesNotMatch(html, /docs-board-news/);
  assert.match(html, /data-docs-version>1\.0\.0</);
});

test("docsIconHtml returns an inline SVG for known icons and an empty one otherwise", () => {
  for (const icon of ["lighthouse", "boat", "buoy", "pier", "tip", "warn", "flag"]) {
    const svg = docsIconHtml(icon);
    assert.match(svg, /^<svg class="docs-ico"/);
    assert.match(svg, /<(path|circle)/);
  }
  assert.doesNotMatch(docsIconHtml("nope"), /<(path|circle)/);
});
