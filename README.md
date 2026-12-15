# Canvas Reprise

Compare an archival object’s physical leaf order with proposed IIIF reading sequences and assemble reviewable ranges for each route.

As a digital collections editor, you are arranging a foldout book. Its physical order is cover, left, right, back. A guided route deliberately returns to the left panel after the right. Identify that revisit separately from a missing back cover or an accidental repeat.

## Review a sequence Range draft

Route drafts now preserve ordered Canvas references in JSON with default-order and identifier warnings. Guided retains C1, C2, C3 and C2 as four ordered references. Detail has no draft until its unknown C5 reference is resolved.

Each eligible Range shows its serialized size, the reduction needed to fit and the remaining preview allowance.

![Canvas Reprise offline decision workspace](preview.png)

## Try it locally

Download and extract the source. Open [index.html](index.html) directly in a modern desktop browser. The example runs immediately. It needs no account, server or package installation.

1. Choose **Set baseline** below the inputs. Change one value in the sample and press **Calculate**. Compare the rows in each result tab.
2. Use **Open JSON** for a whole case, or replace individual tables with **Import CSV**. Choose **Paste cells** for tab-separated rows copied from a spreadsheet. Use the displayed headers or uncheck the header box and keep the exact order. The arrow buttons move rows when sequence or tie-breaking matters. Export CSV headers from the selected input tab. Match the displayed column names and the example’s cell types. Boolean fields use true or false. An imported table replaces the whole active table.
3. If your headers differ, choose **Match columns**. Load a comma, tab or semicolon file. Assign each field once using the preview of the first row. Extra columns are ignored. Press **Replace table** to apply the mapping. Undo and Redo step through up to twelve edits.
4. Save a workspace before closing the page. A results download contains computed tables only. Use JSON for exact values, or filter a table and export matches as CSV. Formula-like text in CSV receives a protective apostrophe. Direct printing includes all result tables up to 10,000 rows, 60,000 cells and four million text characters. Use a file export for larger runs.

## Read the decision

Select `rangeDrafts` in Results. Inspect position and placement before using a draft in the manifest’s top-level structures. Map local labels to web identifiers first. Unknown canvases, empty sequences and identifier collisions withhold the draft.

Use serializedChars and excessChars in rangeDrafts to plan a split. remainingChars tracks the shared allowance after each retained route.

The draft is a fragment for review. The preview limits are 120,000 characters per route and one million overall, and identifier checks cannot establish whether a URL resolves. Counts use UTF-16 code units. A syntactically valid URL may still be unreachable or identify a different resource.

Click a result header once to sort, again to reverse, and a third time to restore the calculated order. With a baseline set, use the row menu to inspect additions, removals or the previous table. CSV exports follow the selected view and include matches across all pages. **Save HTML report** writes a script-free, printable copy of the complete current results, up to 50,000 rows and 24 million characters of table body markup. Results can contain private values. Check the report before sharing.

## Compare two cases

**The back cover is identified** — Correct Detail step 3 from C5 to C4. The unknown reference and missing back cover clear, while C2 remains skipped on that route.

Choose **Compare examples** to load the second case and inspect `audit`. The [scenario file](scenario.json) includes the changed input and expected rows. **Undo** brings your previous input back. **Start blank** clears all tables and removes the baseline. For a printable handoff choose **Save text report**. The report includes all results and limits. It can contain private information.

Filter the audit to rows that need review. A declared return can move backward through the book without indicating a missing page.

## Input reference

- **`canvases`** · List the physical order using unique canvas identifiers from the source manifest and a human-readable label. The canvas field cannot contain a pipe or leading or trailing whitespace.
  
  Headers — `canvas`, `label`
- **`routes`** · Each unique route has a title and an optional pipe-separated omit list of canvas identifiers intentionally left out.
  
  Headers — `route`, `title`, `omit`
- **`steps`** · In reading order enter route, canvas and a boolean revisit for each intentional return. Unknown canvas references remain visible for diagnosis.
  
  Headers — `route`, `canvas`, `revisit`

The shared reader accepts up to 20,000 rows per table and 20,000 characters per text field. Imports and saved workspaces are limited to 8,000,000 bytes in UTF-8. Use a smaller case if a save fails. Results have a separate conservative limit of 64 million UTF-16 code units of indented JSON, with up to eight million per value. Product limits may be tighter. Start from [example.json](example.json). Keep personal data outside this repository.

## Example result

- `ranges` · 7 sample rows
- `audit` · 8 sample rows
- `rangeDrafts` · 2 sample rows

First row of `rangeDrafts` from the included example

```json
{
  "route": "Guided",
  "title": "Foldout tour",
  "position": 1,
  "firstSequence": true,
  "steps": 4,
  "localRoute": true,
  "localCanvases": 3,
  "needsReview": 0,
  "unknownSteps": 0,
  "action": "Map local IDs",
  "placement": "First in structures, proposed default",
  "serializedChars": 210,
  "excessChars": 0,
  "remainingChars": 999790,
  "rangeJson": "{\"id\":\"Guided\",\"type\":\"Range\",\"label\":{\"none\":[\"Foldout tour\"]},\"behavior\":[\"sequence\"],\"items\":[{\"id\":\"C1\",\"type\":\"Canvas\"},{\"id\":\"C2\",\"type\":\"Canvas\"},{\"id\":\"C3\",\"type\":\"Canvas\"},{\"id\":\"C2\",\"type\":\"Canvas\"}]}"
}
```

Review ranges as ordered rows for a proposed reading sequence. The audit table tells a cataloger which route and step to compare against the object. Add an intentional omission and verify that other routes remain unchanged.

## Command line

Node.js 22 or newer is sufficient. There are no package dependencies.

```sh
node cli.mjs example.json
node cli.mjs --scenario --text
node cli.mjs --demo --csv rangeDrafts
node cli.mjs --scenario --compare --demo
node cli.mjs --demo --html > results.html
node cli.mjs --example > my-case.json
node cli.mjs my-case.json --replace canvases=records.csv
npm test
```

Use `node cli.mjs revised.json --compare original.json` for row differences between saved cases. The last data command expects your own matching CSV file. Substitute `-` for the workspace path to read JSON from standard input. Use `--scenario --input` for the alternate workspace. Add `--input` to save a type-checked combined input instead of the results. For an optional local command, run `npm install --global .` in a trusted, extracted copy and use `canvas-reprise --demo`. Remove it with `npm uninstall --global canvas-reprise`.

## Method and limits

For each route, number the steps and compare their references with the physical inventory. Distinguish declared revisits from unexpected repeats, first visits incorrectly marked as repeats, backward moves, unknown identifiers and skipped leaves. Check intentional omissions against actual use. Limit route and canvas combinations to 100,000.

The rows support manifest editing. They do not establish that a viewer will display a route correctly or that a canvas image depicts the right leaf.

Read the [product report](REPORT.md) for examples, adjacent projects and acceptance cases. This is an early local release. Validate recommendations independently.

## Development

Edit the decision logic in engine.mjs. The workspace module handles types, CSV and result validation. The CLI and standalone page share that calculation. Regenerate index.html and example.json with `npm run build`. The tests check generated artifacts and calculation behavior.

[Contributing](CONTRIBUTING.md) · [Conduct](CODE_OF_CONDUCT.md) · [Security](SECURITY.md) · [Support](SUPPORT.md) · [MIT license](LICENSE)
