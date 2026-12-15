import { test } from "node:test";
import assert from "node:assert/strict";
import { analyze, example } from "./engine.mjs";

test("A declared backward revisit stays in sequence", () => {
  const input = structuredClone(example);
  const r = analyze(input);
  assert.equal(r.ranges[3].canvas, "C2");
  assert.match(r.ranges[3].status, /Declared revisit/);
  assert.match(r.ranges[3].status, /Backward move/);
  assert.equal(r.audit.filter((a) => a.issue === "Unexpected repeat").length, 1);
});

test("Unknown identifiers do not close gaps", () => {
  const input = structuredClone(example);
  const r = analyze(input);
  assert.equal(r.audit.filter((a) => a.issue === "Skipped leaf").length, 2);
  input.routes[1].omit = "C1|C4";
  const changed = analyze(input);
  assert.equal(changed.audit.filter((a) => a.issue === "Skipped leaf").length, 1);
  assert.deepEqual(r.ranges.slice(0, 4), changed.ranges.slice(0, 4));
});

test("First visit flagged if marked as a return", () => {
  const input = structuredClone(example);
  input.steps[0].revisit = true;
  assert.match(analyze(input).ranges[0].status, /First visit marked/);
});

test("Route identifiers must resolve", () => {
  const input = structuredClone(example);
  input.steps[0].route = "Draft";
  assert.throws(() => analyze(input), /Unknown route/);
});

test("Intentional omissions and declared backward visits remain informational", () => {
  const x = structuredClone(example);
  const y = analyze(x).audit;
  assert.deepEqual(
    y.filter((a) => a.needsReview).map((a) => a.issue),
    ["Unexpected repeat", "Unknown canvas", "Skipped leaf", "Skipped leaf"],
  );
  assert.equal(y.filter((a) => !a.needsReview).length, 4);
});

test("A draft preserves intentional repetition and withholds an unknown reference", () => {
  const [g, d] = analyze(example).rangeDrafts;
  const obj = JSON.parse(g.rangeJson);
  assert.deepEqual(
    obj.items.map((x) => x.id),
    ["C1", "C2", "C3", "C2"],
  );
  assert.deepEqual(obj.behavior, ["sequence"]);
  assert.ok(g.firstSequence && g.localRoute);
  assert.equal(g.localCanvases, 3);
  assert.equal(g.needsReview, 0);
  assert.equal(d.rangeJson, "");
  assert.equal(d.unknownSteps, 1);
});
test("A blocked first route never silently promotes its successor", () => {
  const x = structuredClone(example);
  x.routes.reverse();
  const [first, second] = analyze(x).rangeDrafts;
  assert.equal(first.rangeJson, "");
  assert.equal(second.firstSequence, false);
  assert.equal(second.position, 2);
  x.steps.at(-1).canvas = "C4";
  x.routes[0].title = 'Left "quote"\nframe';
  const [t] = analyze(x).rangeDrafts;
  assert.equal(t.unknownSteps, 0);
  assert.equal(t.needsReview, 2);
  assert.deepEqual(JSON.parse(t.rangeJson).label.none, [x.routes[0].title]);
});
test("HTTP identifiers, empty routes and shared resource IDs have separate review outcomes", () => {
  const canvas = "https://example.org/c1",
    route = "https://example.org/r1";
  const x = {
    canvases: [{ canvas, label: "Leaf" }],
    routes: [{ route, title: "Part", omit: "" }],
    steps: [{ route, canvas, revisit: false }],
  };
  let [r] = analyze(x).rangeDrafts;
  assert.equal(r.localRoute, false);
  assert.equal(r.localCanvases, 0);
  assert.equal(JSON.parse(r.rangeJson).items[0].type, "Canvas");
  x.routes[0].route = canvas;
  x.steps[0].route = canvas;
  assert.equal(analyze(x).rangeDrafts[0].rangeJson, "");
  x.steps = [];
  assert.match(analyze(x).rangeDrafts[0].action, /Empty route/);
});
test("Overlong previews stay withheld instead of returning broken JSON", () => {
  const x = structuredClone(example);
  x.steps = Array.from({ length: 5000 }, () => ({ route: "Guided", canvas: "C1", revisit: true }));
  const [r] = analyze(x).rangeDrafts;
  assert.equal(r.rangeJson, "");
  assert.match(r.action, /withheld/);
});

test("Malformed web authorities and invalid ports request identifier mapping without fetching", () => {
  for (const [route, canvas, local] of [
    ["https://example.org:bad/run", "https://:bad", true],
    ["http://[xyz]/r", "http://example.org:70000/c", true],
    ["http://[::1]:8080/r", "https://παράδειγμα.gr/c", false],
  ]) {
    const [r] = analyze({
      canvases: [{ canvas, label: "Leaf" }],
      routes: [{ route, title: "Part", omit: "" }],
      steps: [{ route, canvas, revisit: false }],
    }).rangeDrafts;
    assert.deepEqual([r.localRoute, r.localCanvases], [local, Number(local)]);
    if (local) assert.match(r.action, /Map local IDs/);
  }
});
test("Draft sizes include escapes and leave the full allowance after withholding a route", () => {
  const x = structuredClone(example);
  x.routes[0].title = 'A "quoted" title\nΔ😀';
  let [first, blocked] = analyze(x).rangeDrafts;
  assert.equal(first.serializedChars, first.rangeJson.length);
  assert.equal(blocked.serializedChars, "");
  assert.equal(blocked.remainingChars, 1000000 - first.rangeJson.length);
  x.steps = Array.from({ length: 5000 }, () => ({ route: "Guided", canvas: "C1", revisit: true }));
  [first] = analyze(x).rangeDrafts;
  assert.ok(first.serializedChars > 120000);
  assert.equal(first.excessChars, first.serializedChars - 120000);
  assert.equal(first.remainingChars, 1000000);
});

test("a padded canvas identifier cannot silently select a different item in a list", () => {
  const x = structuredClone(example);
  x.canvases[1].canvas = x.canvases[0].canvas + " ";
  assert.throws(() => analyze(x), /spaces/);
});
