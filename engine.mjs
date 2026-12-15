export const example = {
  canvases: [
    {
      canvas: "C1",
      label: "Cover",
    },
    {
      canvas: "C2",
      label: "Left panel",
    },
    {
      canvas: "C3",
      label: "Right panel",
    },
    {
      canvas: "C4",
      label: "Back",
    },
  ],
  routes: [
    {
      route: "Guided",
      title: "Foldout tour",
      omit: "C4",
    },
    {
      route: "Detail",
      title: "Panel details",
      omit: "C1",
    },
  ],
  steps: [
    {
      route: "Guided",
      canvas: "C1",
      revisit: false,
    },
    {
      route: "Guided",
      canvas: "C2",
      revisit: false,
    },
    {
      route: "Guided",
      canvas: "C3",
      revisit: false,
    },
    {
      route: "Guided",
      canvas: "C2",
      revisit: true,
    },
    {
      route: "Detail",
      canvas: "C3",
      revisit: false,
    },
    {
      route: "Detail",
      canvas: "C3",
      revisit: false,
    },
    {
      route: "Detail",
      canvas: "C5",
      revisit: false,
    },
  ],
};

function check(ok, message) {
  if (!ok) throw new Error(message);
}

function ids(rows, key) {
  const map = new Map();
  for (const row of rows) {
    fields(row, key);
    check(!map.has(row[key]), "Duplicate " + key + " " + row[key]);
    map.set(row[key], row);
  }
  return map;
}

function lookup(map, key, label) {
  check(map.has(key), "Unknown " + label + " " + key);
  return map.get(key);
}

function list(text) {
  if (!text.trim()) return [];
  const parts = text.split("|").map((x) => x.trim());
  check(parts.every(Boolean), "Empty item in pipe-separated list");
  return parts;
}

function group(rows, key) {
  const out = new Map();
  for (const row of rows) {
    const k = key(row);
    if (!out.has(k)) out.set(k, []);
    out.get(k).push(row);
  }
  return out;
}

function fields(row, names) {
  for (const key of names.split(" ")) check(row[key].trim().length > 0, "Enter a nonblank " + key);
}

export function analyze(input) {
  const { canvases, routes, steps } = input,
    byId = ids(canvases, "canvas"),
    path = ids(routes, "route");
  check(routes.length * canvases.length <= 100000, "Limit the product of route and canvas counts to 100,000");
  const physical = new Map();
  for (const [i, c] of canvases.entries()) {
    fields(c, "label");
    check(c.canvas === c.canvas.trim(), "Canvas identifiers cannot contain leading or trailing spaces");
    check(!c.canvas.includes("|"), "Canvas identifiers cannot include pipes");
    physical.set(c.canvas, i + 1);
  }
  for (const s of steps) {
    lookup(path, s.route, "route");
    fields(s, "canvas");
  }
  const ranges = [],
    audit = [],
    byRoute = group(steps, (s) => s.route);
  for (const route of routes) {
    fields(route, "title");
    const omit = new Set(list(route.omit)),
      seen = new Set();
    for (const id of omit) lookup(byId, id, "omitted canvas");
    let prior = 0,
      step = 0;
    for (const { canvas, revisit } of byRoute.get(route.route) ?? []) {
      step++;
      const pos = physical.get(canvas),
        label = byId.get(canvas)?.label ?? "";
      const entry = {
        route: route.route,
        title: route.title,
        step,
        canvas,
        label,
        physical: pos ?? "",
        revisit,
      };
      const issues = [];
      if (!pos) issues.push("Unknown canvas");
      if (omit.has(canvas)) issues.push("Listed as omitted but present");
      if (seen.has(canvas)) issues.push(revisit ? "Declared revisit" : "Unexpected repeat");
      else if (revisit) issues.push("First visit marked as repeat");
      if (pos && pos < prior) issues.push("Backward move");
      ranges.push({ ...entry, status: issues.join(" | ") || "First visit" });
      for (const issue of issues) {
        const declared =
          issue === "Declared revisit" || (issue === "Backward move" && revisit && seen.has(canvas));
        audit.push({ route: route.route, step, canvas, label, issue, needsReview: !declared });
      }
      seen.add(canvas);
      if (pos) prior = pos;
    }
    for (const { canvas, label } of canvases)
      if (!seen.has(canvas)) {
        audit.push({
          route: route.route,
          step: "",
          canvas,
          label,
          issue: omit.has(canvas) ? "Intentional omission" : "Skipped leaf",
          needsReview: !omit.has(canvas),
        });
      }
  }
  const reviews = group(
    audit.filter((x) => x.needsReview),
    (x) => x.route,
  );
  function webId(id) {
    if (
      !(/^https?:\/\/[^\s/?#]+(?:[/?#][^\s]*)?$/i.test(id) && !/[<>"{}|\\^\x60]/.test(id)) ||
      /[\x00-\x1f\x7f]/.test(id)
    )
      return false;
    try {
      return !!new URL(id).hostname;
    } catch {
      return false;
    }
  }
  let emitted = 0;
  const rangeDrafts = routes.map(({ route, title }, index) => {
    const sequence = byRoute.get(route) ?? [],
      alerts = reviews.get(route) ?? [];
    const unknown = sequence.filter((t) => !byId.has(t.canvas));
    const localCanvases = new Set(sequence.filter((t) => !webId(t.canvas)).map((t) => t.canvas));
    const localRoute = !webId(route),
      idCollision = byId.has(route);
    const warnings = [];
    if (!sequence.length) warnings.push("Empty route");
    if (unknown.length) warnings.push("Unknown canvas");
    if (idCollision) warnings.push("Range ID also identifies a Canvas");
    if (localRoute || localCanvases.size) warnings.push("Map local IDs");
    if (alerts.length) warnings.push("Inspect route audit");
    let rangeJson = "",
      serializedChars = "",
      excessChars = "";
    if (sequence.length && !unknown.length && !idCollision) {
      const draft = {
        id: route,
        type: "Range",
        label: { none: [title] },
        behavior: ["sequence"],
        items: sequence.map((t) => ({ id: t.canvas, type: "Canvas" })),
      };
      // Count escaped item text before materializing a long route. The
      // empty array already includes both brackets, leaving just commas.
      serializedChars = JSON.stringify({ ...draft, items: [] }).length + draft.items.length - 1;
      for (const item of draft.items) serializedChars += JSON.stringify(item).length;
      excessChars = Math.max(0, serializedChars - 120000, emitted + serializedChars - 1000000);
      if (excessChars) warnings.push("Draft withheld at 120000 characters per route or 1000000 overall");
      else {
        rangeJson = JSON.stringify(draft);
        emitted += serializedChars;
      }
    }
    return {
      route,
      title,
      position: index + 1,
      firstSequence: index === 0,
      steps: sequence.length,
      localRoute,
      localCanvases: localCanvases.size,
      needsReview: alerts.length,
      unknownSteps: unknown.length,
      action: warnings.join(" | ") || "Review top-level sequence",
      placement: index === 0 ? "First in structures, proposed default" : "Alternative in structures",
      serializedChars,
      excessChars,
      remainingChars: 1000000 - emitted,
      rangeJson,
    };
  });
  return { ranges, audit, rangeDrafts };
}
