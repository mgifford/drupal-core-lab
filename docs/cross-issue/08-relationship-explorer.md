# Relationship explorer: interface design

**Status:** proposal for review. No page is built by this document.
**Purpose:** design an accessible issue-relationships view for Drupal Core Lab that helps a contributor understand a
cluster, not drown in it.
**Companion documents:** [architecture](05-architecture-and-reuse.md), [prioritization](09-prioritization.md),
[accessibility requirements](../../ACCESSIBILITY.md), [viewer development](../VIEWER-DEV.md).

## 1. Goals and non-goals

**Goals**

- Answer, for one issue: what is explicitly linked, what was discovered, why, what is confirmed, what is still
  unknown, and what would be the next useful check.
- Show code, tests and standards in the same view as the issues, because that is where the evidence is.
- Make the page usable keyboard-only, at 400% zoom, in forced-colours mode, and with a screen reader.
- Work as a static page on GitHub Pages and in the local Lab viewer, without a new service.
- Keep the default view short.

**Non-goals**

- A global graph of every issue in the queue.
- A replacement for the drupal.org issue page or GitLab MR.
- An interactive graph-navigation widget (phase 1).
- Any action that changes an issue, patch or merge request.

## 2. Information architecture

Two levels:

1. **Issue view** — `relationships/<nid>.html` (or a panel in the viewer). The main page.
2. **Cluster/index view** — `relationships/index.html`. A short list of issues with counts and the top recommendation.

The issue view is the primary deliverable. The index is a directory, not a dashboard.

### 2.1 Issue view layout

| Region | Contents |
|---|---|
| Header | Issue number, title, status, component, last fetched, patch/MR head, a one-line freshness warning |
| Summary | Plain-language counts: "2 confirmed, 3 supported, 4 candidates awaiting verification, 1 needs revalidation" and the top recommendation |
| Confirmed relationships | Table: other issue, type, direction, why, evidence grade, last verified |
| Supported, not verified | Same table, visually and textually distinct |
| Candidates | Collapsed by default; up to 5 shown; "why this was suggested" and "what is missing" |
| Shared code and tests | Files, symbols, test methods, scenarios, with links to the patch and the test |
| Compatibility matrix | Patches × scenarios, with cell state and evidence |
| Standards | WCAG/ACT/ARIA mappings, with provenance and a warning that a shared criterion is not a cause |
| History | Status changes, supersession, duplicate chain, revalidations |
| What this page does not know | Explicit gaps: no combined run, no screen-reader pass, stale patch, missing scenario |
| Optional graph | Collapsed ego-network with a table alternative |

Order matters: a reviewer should be able to stop after the summary and the confirmed table and still make a decision.

## 3. Showing "why" without showing a score

Every row answers four questions in text:

1. **What is claimed?** The relationship type, in plain language ("overlapping patches", "same method changed",
   "tracker link only").
2. **Why was it suggested?** A deterministic sentence with a reason code ("Both MRs replace lines 82–98 of
   `FormErrorHandler::displayErrorMessages()`").
3. **How strong is it?** An evidence grade and a band ("E2, medium confidence"), with a link to the evidence.
4. **What is missing?** The specific check that would confirm or refute it ("combined apply not run").

A numeric similarity score is not shown as confidence. If it is shown at all, it is labelled "search rank" and kept
behind a disclosure.

### 3.1 Example row text

```text
#3589057  Overlapping patch  ↔  #3557245
Why: Both MRs replace the same lines of FormErrorHandler::displayErrorMessages().
Evidence: E2 code overlap (same hunk and symbol). Medium confidence.
Missing: combined apply, combined behavioural run, maintainer preference.
Status: Supported, not verified. Last checked 2026-12-01.
```

This is readable as a paragraph if the table is linearised.

## 4. Tables first

The confirmed, supported and candidate lists are data tables. The matrix is a data table. The code/test lists are
tables or definition lists. A graph is optional and always has a table equivalent.

### 4.1 Relationship table markup

```html
<table>
  <caption>Relationships for issue #3557245, confirmed and supported</caption>
  <thead>
    <tr>
      <th scope="col">Other issue</th>
      <th scope="col">Relationship</th>
      <th scope="col">Why</th>
      <th scope="col">Evidence</th>
      <th scope="col">Status</th>
      <th scope="col">Last checked</th>
    </tr>
  </thead>
  <tbody>
    <tr>
      <th scope="row"><a href="3589057.html">#3589057</a></th>
      <td>Overlapping patch (symmetric)</td>
      <td>Both replace lines 82–98 of <code>displayErrorMessages()</code>.</td>
      <td>E2, medium confidence</td>
      <td>Supported, not verified</td>
      <td><time datetime="2026-12-01">1 December 2026</time></td>
    </tr>
  </tbody>
</table>
```

Requirements:

- `<caption>` names the table and its scope.
- Every header is `<th>` with `scope`.
- The row header is the other issue, not a generic "Issue" cell.
- Long tables are wrapped in a labelled, keyboard-scrollable region only when they overflow.
- Empty cells say "Not tested", "Not applicable" or "Unknown"; never a bare dash.

### 4.2 Compatibility matrix

Rows are patches, columns are scenarios (or the reverse on narrow screens — but do not change table semantics with
CSS `display: block`). Each cell contains:

- a state word: `Not tested`, `Apply conflict`, `Passes`, `Fails`, `Regression`, `Blocked`;
- a link to the run/evidence;
- the tested revisions in the caption or a details row, not in every cell.

```html
<table>
  <caption>
    Patch and scenario compatibility. Cells show a state word and a link to the run.
    Rows are patches; columns are scenarios.
  </caption>
  <thead>
    <tr>
      <td></td>
      <th scope="col">Error-summary link</th>
      <th scope="col">ARIA association</th>
    </tr>
  </thead>
  <tbody>
    <tr>
      <th scope="row">MR !16520 (3557245)</th>
      <td><a href="#run-1">Not tested</a></td>
      <td><a href="#run-2">Not tested</a></td>
    </tr>
    <tr>
      <th scope="row">MR !16017 (3589057)</th>
      <td><a href="#run-3">Not tested</a></td>
      <td><a href="#run-4">Not tested</a></td>
    </tr>
  </tbody>
</table>
```

Do not use colour alone for `Passes`/`Fails`. Do not put `role="grid"` on it; native table navigation is enough.

### 4.3 Text alternative for the matrix

Below the table, a short list:

- "No combination has been run."
- "The highest-value run is !16520 + !16017 against the error-summary scenario, because both replace the same
  method."
- "A clean apply would not establish compatibility."

This is generated from the same JSON as the table, so the two cannot drift.

## 5. Filters, sorting and URL state

### 5.1 Controls

| Control | Options | Default |
|---|---|---|
| Relationship type | Confirmed/supported/candidate; type multi-select | Confirmed + supported |
| Evidence grade | E0–E5 multi-select | E1–E5 (E0 provenance shown separately) |
| Verification status | verified, supported, candidate, needs revalidation, contradicted | verified + supported |
| Component | project components | all |
| Issue status | open, closed, any | open |
| Text | title/issue number | empty |
| Sort | evidence, recency, relationship type | evidence |
| Show candidates | checkbox | off |
| Show reviewed "not related" | checkbox | off |

Filters are a real `<form>` with labels and a submit button, enhanced by JavaScript to update without a reload. The
result count is a `role="status"` region, updated once per change, not per row.

### 5.2 URL state

Filters are reflected in the query string so a reviewer can share a view:

```text
relationships/3557245.html?status=verified,supported&type=overlaps_patch,shares_api&evidence=E2,E5
```

Back/forward work. The default URL has no parameters. "Reset filters" is a link to the clean URL. Local storage may
remember a preference, but the URL wins, and no filter state is sent anywhere.

### 5.3 What not to do

- Do not auto-submit on every keystroke without a debounce and a status announcement.
- Do not move focus when results update.
- Do not hide the result count from assistive technology.
- Do not paginate a 20-row table; show it. Paginate only the cluster index if it grows.
- Do not virtualise the table.

## 6. The optional graph

The graph is an **ego network** for one issue, at most two hops, capped at ~30 nodes. It is collapsed by default.

If it is shown:

- It is an SVG with a visible title and description, `role="img"`, and `<title>`/`<desc>`; static, not focusable.
- It uses labels on nodes and a legend for edge types; colour is not the only encoding.
- It has a visible table equivalent immediately after it, generated from the same data.
- It respects `prefers-reduced-motion`; no animated layout.
- It is not the only way to reach any link or action; the table has the same links.
- It is not a custom keyboard-navigation widget in phase 1. If interactive exploration is added later, it needs its
  own tested interaction model and a non-graph equivalent.

A node-link diagram is good for seeing a cluster shape. It is bad for reading 20 relationships in order. The table is
the primary representation; the graph is a supplement.

## 7. Accessibility requirements

Target WCAG 2.2 AA, consistent with the repository's [ACCESSIBILITY.md](../../ACCESSIBILITY.md).

| Requirement | Implementation | Verification |
|---|---|---|
| 1.3.1 Info and relationships | Real headings, lists, tables with captions/scopes; no layout tables | Manual DOM review, screen reader |
| 1.4.1 Use of colour | State words and icons with text; never colour alone | Forced-colours and monochrome check |
| 1.4.3 / 1.4.11 Contrast | Tokens from the Lab's theme; test both schemes | axe + manual contrast |
| 1.4.10 Reflow | Single column at 320 px; table scroll contained | 400% zoom |
| 1.4.12 Text spacing | No fixed-height text containers | Text-spacing bookmarklet/manual |
| 2.1.1 Keyboard | Filters, links, details, table scroll | Keyboard-only pass |
| 2.4.3 Focus order | DOM order matches visual order | Keyboard pass |
| 2.4.7 Focus visible | Visible indicator in both schemes/forced colours | Manual |
| 2.4.11 Focus not obscured | Sticky headers do not cover focus | Zoom + keyboard |
| 2.5.8 Target size | 44×44 CSS px for controls where practical | Manual |
| 3.2.3 Consistent navigation | Same header/filter order on every issue page | Review |
| 3.3.2 Labels or instructions | Every filter labelled; the matrix explained | Review |
| 4.1.2 Name, role, value | Native controls; no ARIA widgets without a model | axe + screen reader |
| 4.1.3 Status messages | Result count in `role="status"` | Screen reader |

Also:

- A skip link to the relationships table.
- A visible page title that names the issue.
- `lang="en"` and meaningful `<title>`.
- No auto-refresh. "Last checked" is text, not a spinner.
- Dates use `<time datetime>` and a readable format.
- Abbreviations (`MR`, `WCAG`, `ACT`) are expanded on first use or in a glossary.

## 8. Avoiding overwhelm

- **Summary first.** Counts and one recommendation, then tables.
- **Confirmed before candidates.** Candidates are collapsed.
- **Cap the default.** Five candidates; "Show all (14)" is a button.
- **Group by the question**, not by the data model: "Same failure?", "Same cause?", "Same work?", "History".
- **One row per pair.** If a pair has three assertions, show the strongest and expand for the rest.
- **Explain the absence.** "No confirmed relationship" is a result; say what was checked.
- **Suppress reviewed negatives.** A pair marked `independent_of` is hidden unless "Show reviewed as not related" is
  on.
- **Do not show a score.** Show the reason and the missing evidence.
- **Warn about staleness at the top**, not in a footnote.

## 9. Static build versus query interface

The storage, export and query layers are separate:

| Layer | Choice | Why |
|---|---|---|
| Canonical storage | JSONL + JSON Schema | Portable, diffable, no service |
| Local query | SQLite (FTS5, recursive CTE) | Fast, one file, no daemon |
| Static export | Per-issue JSON + generated HTML | Works on GitHub Pages, no backend |
| Optional query API | Read-only GraphQL or JSON over the local build | Only if cross-issue filtering needs it |

GraphQL is a **query interface**, not a storage model. It would not replace SQLite or the JSON files. A schema could
look like this, but it is not phase 1:

```graphql
type Issue {
  id: ID!
  title: String!
  status: String
  component: String
  relationships(
    types: [RelationType!]
    status: [RelationStatus!]
    minEvidence: EvidenceGrade
    first: Int = 25
    after: String
  ): RelationshipConnection!
}

type Relationship {
  id: ID!
  type: RelationType!
  other: Node!
  direction: Direction!
  status: RelationStatus!
  confidenceBand: ConfidenceBand!
  explanation: String!
  evidence: [Evidence!]!
  review: Review
}
```

Why not build it now:

- The issue view needs one bounded ego network; static JSON is enough.
- A GraphQL server adds a runtime, a schema, authorization and caching concerns for a read-only page.
- The table UI is the hard part; the query language is not.
- If global queries become necessary, SQL views and a JSON endpoint are simpler first steps.

## 10. Build-time HTML, progressive enhancement

Generate the default issue page at build time from the canonical JSON:

- The confirmed/supported tables, summary and "what this page does not know" are real HTML.
- JavaScript adds filtering, sorting and the optional graph.
- With JavaScript unavailable, the page still shows the confirmed relationships, the matrix and the evidence links.
- The cluster index is generated HTML too; the JSON is an enhancement, not the only source.

This is better for accessibility, performance and archival than a client-side-only page. It also makes the page
readable in a text browser and by a search engine.

## 11. Acceptance tests

Before the page is called done:

- `axe-core`: no Critical or Serious violations on the issue page, the matrix and the filters.
- Keyboard-only: reach every filter, table, disclosure and evidence link; visible focus; no trap; table scroll
  operable.
- Screen reader: one manual pass with VoiceOver or NVDA (not only a synthetic run); table headers announced; result
  count announced; graph description read.
- 400% zoom and 320 px width: no horizontal page scroll; table scroll is contained and labelled.
- Forced-colours mode: state words, focus and table borders remain distinguishable.
- Reduced motion: no animation or transition that cannot be disabled.
- No-JavaScript: confirmed relationships and matrix still readable.
- Data honesty: no `?` cell rendered as a pass; stale assertions labelled; evidence links resolve.

## 12. Open questions

1. Is a separate page better than a panel in the existing viewer? A panel keeps one entry point but complicates the
   viewer; a page is simpler and linkable.
2. Should the cluster index be grouped by component, by recommendation type, or by "needs attention"? The Lab's
   existing index groups by next action; that is a good precedent.
3. How much of the matrix belongs on the issue page versus a separate cluster page? The issue page can show the rows
   for that issue; the full matrix belongs to the cluster.
4. Should the graph exist at all in phase 1? It is the most expensive accessible feature and the least necessary;
   deferring it is reasonable.
