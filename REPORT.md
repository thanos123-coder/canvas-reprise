# Canvas Reprise

Creative production · Product report · Version 0.2.0 · 15 December 2026

**Compare an archival object’s physical leaf order with proposed IIIF reading sequences and assemble reviewable ranges for each route.**

## Who would open it

As a digital collections editor, you are arranging a foldout book. Its physical order is cover, left, right, back. A guided route deliberately returns to the left panel after the right. Identify that revisit separately from a missing back cover or an accidental repeat.

## Review a sequence Range draft

A collections editor needs a reviewable handoff for a manifest author and a warning about which reading route could become the default. Canvas Reprise flags missing leaves and repeats, but a table of individual steps still requires manual reconstruction of the nested JSON. A misplaced route could change the opening experience.

Route drafts now preserve ordered Canvas references in JSON with default-order and identifier warnings.

Select `rangeDrafts` in **Results**. Inspect position and placement before using a draft in the manifest’s top-level structures. Map local labels to web identifiers first. Unknown canvases, empty sequences and identifier collisions withhold the draft.

**Worked example** — Guided retains C1, C2, C3 and C2 as four ordered references. Detail has no draft until its unknown C5 reference is resolved.

## Research and comparison

* [IIIF Cookbook on alternative page sequences](https://iiif.io/api/cookbook/recipe/0027-alternative-page-order/) — The recipe uses sequence behavior on top-level Ranges to offer another viewing order while preserving the original Manifest items. Order among those Ranges matters for the default.

* [IIIF Presentation API 3.0](https://iiif.io/api/presentation/3.0/#range) — A Range has a URI and ordered item objects with identifiers and types. The first of multiple sequence Ranges is the preferred default. Drafts should distinguish local inventory labels from web identifiers.

The Cookbook shows a complete manifest pattern. The inventory contains enough data for a review fragment, but local IDs and unresolved references can make the result unsuitable for insertion.

## Design and verification for version 0.2

Produce one JSON Range draft per route with ordered Canvas references, a title language map, sequence behavior and its intended position among top-level structures. Show first-route implications and separate local-ID, empty-route and content-review warnings.

Group the existing step audit by route, retaining input route order. Serialize identifiers through JSON encoding and preserve repeated Canvas references exactly. Preserve local identifiers and flag any that need mapping to web addresses. Withhold an actionable fragment for unknown canvases and never silently promote a later route to default. Bound displayed payload sizes.

**Check this case** — Guided preserves C1, C2, C3, C2 and warns that these are local identifiers. Detail’s C5 blocks handoff. Replacing it with C4 clears that reference but leaves the unintended C3 repeat and skipped C2. Quotes in titles must survive a JSON round trip.

The fragment is a review aid. Viewer support, existing manifest structure, URI resolution and the physical accuracy of images remain outside the check.

**Implementation limits** — The draft is a fragment for review. The preview limits are 120,000 characters per route and one million overall, and identifier checks cannot establish whether a URL resolves.

## Follow-up review

Each eligible Range shows its serialized size, the reduction needed to fit and the remaining preview allowance.

Use serializedChars and excessChars in rangeDrafts to plan a split. remainingChars tracks the shared allowance after each retained route.

**Regression case** — Titles with quotes, line breaks and emoji match the actual JSON string length. A 5,000-step withheld route consumes no preview allowance.

Counts use UTF-16 code units. A syntactically valid URL may still be unreachable or identify a different resource.

## Alternate example · The back cover is identified

Correct Detail step 3 from C5 to C4. The unknown reference and missing back cover clear, while C2 remains skipped on that route.

Choose **Compare examples** in the app. It sets the built-in example as a baseline, loads the alternate inputs and selects the `audit` result. Review the changed rows. Use Undo to return to the previous input or Restore example to start over.

**Review tip** — Filter the audit to rows that need review. A declared return can move backward through the book without indicating a missing page.

## Why build a separate tool

Identify skipped, repeated and deliberately revisited canvases per route, preserving stable source identifiers in the proposed order.

Try that task with [ProjectMirador/mirador](https://github.com/ProjectMirador/mirador) or your existing workflow as a benchmark. Include preparation time in the comparison. The specific question is whether the resulting decision is useful enough to repeat.

The GitHub screen used two queries. [`IIIF ranges stars:>=1000`](https://github.com/search?type=repositories&q=IIIF+ranges+stars%3A%3E%3D1000) returned 0 of up to 12 leads. [`IIIF ranges in:name,description,topics stars:1..999`](https://github.com/search?type=repositories&q=IIIF+ranges+in%3Aname%2Cdescription%2Ctopics+stars%3A1..999) returned 4 of up to 5 leads. The counts include unrelated results and may change. The comparison project was selected separately. Similar work may exist elsewhere.

## What to bring

* **`canvases`** — List the physical order using unique canvas identifiers from the source manifest and a human-readable label. The canvas field cannot contain a pipe or leading or trailing whitespace.

* **`routes`** — Each unique route has a title and an optional pipe-separated omit list of canvas identifiers intentionally left out.

* **`steps`** — In reading order enter route, canvas and a boolean revisit for each intentional return. Unknown canvas references remain visible for diagnosis.

Start with one small case that you can check by hand. Keep identifiers as text where the example uses text, including leading zeroes. Use consistent units throughout a case. Replace sample tables together so that references stay meaningful. Use aliases for personal records. When possible, work on copies with sensitive columns removed.

## How the decision works

For each route, number the steps and compare their references with the physical inventory. Distinguish declared revisits from unexpected repeats, first visits incorrectly marked as repeats, backward moves, unknown identifiers and skipped leaves. Check intentional omissions against actual use. Limit route and canvas combinations to 100,000.

## What to do with the result

Review ranges as ordered rows for a proposed reading sequence. The audit table tells a cataloger which route and step to compare against the object. Add an intentional omission and verify that other routes remain unchanged.

Keep a baseline before changing assumptions. Compare the rows affected by a single change and retain the original input with the decision. A reviewer should be able to reproduce the conclusion and point to the records behind it.

## Data reference

Input headers and cell types follow the bundled example.

* **`canvases`** — `canvas` (string), `label` (string)

* **`routes`** — `route` (string), `title` (string), `omit` (string)

* **`steps`** — `route` (string), `canvas` (string), `revisit` (boolean)

The counts below compare the original example with the alternate case, in that order. Columns are those observed in the two runs. Other inputs can reveal additional diagnostics.

* **`ranges`** · 7 → 7 rows. `route`, `title`, `step`, `canvas`, `label`, `physical`, `revisit`, `status`.

* **`audit`** · 8 → 6 rows. `route`, `step`, `canvas`, `label`, `issue`, `needsReview`.

* **`rangeDrafts`** · 2 → 2 rows. `route`, `title`, `position`, `firstSequence`, `steps`, `localRoute`, `localCanvases`, `needsReview`, `unknownSteps`, `action`, `placement`, `serializedChars`, `excessChars`, `remainingChars`, `rangeJson`.

## Components and data flow

1. **Workspace.** An offline page opens with editable sample data. The table editor handles adding, duplicating and removing records. Whole-workspace JSON preserves data types and supports a repeatable handoff. Load a table from a matching CSV or paste cells copied from a spreadsheet. Use Match columns to map renamed headers, semicolon exports or tab-delimited data and skip unused columns. When pasting without a header, follow the displayed column order.
2. **Input checks.** The example defines table names, required columns and cell types. A shared validator rejects malformed records before the product rules run. The decision engine applies the domain rules above. Errors must leave the input available for correction.
3. **Calculation.** A standalone JavaScript module consumes the supplied records. It makes no calls to remote services. The same calculation powers the command line and the browser edition so the example can become an automated regression check.
4. **Review.** Output tables retain detail for inspection. Filter the rows to investigate a particular case. Select a result header to sort, reverse or reset its order. Set a baseline and review the added and removed rows before acting. An empty table may mean no matching evidence, so interpret it alongside the other results and the stated limitations.
5. **Handoff.** Save the source workspace separately from the result. JSON preserves the calculated values. A CSV supplies a single result table for a spreadsheet. Direct printing includes all result tables together, up to 10,000 rows, 60,000 cells and four million text characters. Larger cases need a file export. The plain-text and static HTML reports include every current output table with the limitations. HTML export supports up to 50,000 rows and 24 million characters of table body markup. Anyone receiving those files can read their contents.
6. **Recovery.** The browser works in memory. An explicit workspace download provides a checkpoint that survives closing the page. A file must fit within 8 MB in UTF-8. Oversized saves are blocked. Results have a separate conservative budget of 64 million UTF-16 code units for indented JSON, with a limit of eight million per value. Split calculations that exceed it. Store it privately. Edits to the working copy do not change the external source files.

## Boundaries and failure modes

The rows support manifest editing. They do not establish that a viewer will display a route correctly or that a canvas image depicts the right leaf.

## Acceptance cases

A deliberately marked second visit is preserved. An unmarked repeat is flagged. An unknown canvas never satisfies a missing leaf.

Also check a malformed import, compare a repeated run with identical data and verify the saved result independently of screen formatting. Treat the cases above as a test specification. The automated test files define the checks actually run.

Product checks in `engine.test.mjs` include the following cases.

* A declared backward revisit stays in sequence
* Unknown identifiers do not close gaps
* First visit flagged if marked as a return
* Route identifiers must resolve
* Intentional omissions and declared backward visits remain informational
* A draft preserves intentional repetition and withholds an unknown reference
* A blocked first route never silently promotes its successor
* HTTP identifiers, empty routes and shared resource IDs have separate review outcomes
* Overlong previews stay withheld instead of returning broken JSON
* Malformed web authorities and invalid ports request identifier mapping without fetching
* Draft sizes include escapes and leave the full allowance after withholding a route
* A padded canvas identifier cannot silently select a different item in a list

## Pilot before broader release

Walk one route with a curator using the physical book. Measure missing leaves and unintended navigation steps.

Record setup time as well as time spent interpreting results. Ask a second person to work from the export without coaching. If the incumbent catches the same issues faster or the preparation cost exceeds the benefit, revisit the workflow before promotion. No pilot, adoption figure or future star count is implied.
