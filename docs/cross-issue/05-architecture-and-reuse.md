# Architecture compatible with Drupal Core Lab

**Status:** proposal for review. No implementation is started by this document.
**Purpose:** show how cross-issue discovery and verification fit into the Lab's existing machinery, which parts can be
reused as-is, and which parts are genuinely new.
**Companion documents:** [workflow](06-workflow.md), [schema](04-data-schema.md), [explorer](08-relationship-explorer.md),
[implementation plan](11-implementation-plan.md).

## 1. Constraints

The design inherits the Lab's constraints, and they are not negotiable for a first version:

- **Local first.** No hosted service, account or database server. Core checkouts are disposable; evidence is kept.
- **Read-only upstream.** Nothing posts to drupal.org or GitLab. Drafts remain drafts until a person acts.
- **Minimal dependencies.** Prefer Node's standard library, SQLite and the tools already installed. No graph database,
  vector database or orchestration framework in phase 1.
- **Portable data.** JSON is the interchange format. A reviewer can read the graph without running the Lab.
- **Revision-bound.** Every claim points to a fetched snapshot, patch commit, test hash or core commit.
- **Accessible output.** Markdown and HTML reports meet WCAG 2.2 AA; a graph is never the only representation.
- **Resource-aware.** Cheap deterministic passes first; optional model calls are bounded, cached and measured.

## 2. What already exists

The Lab is further along than a typical starting point. The table maps each capability to what the relationship work
can reuse and what is missing.

| Capability | Existing implementation | Reuse | Gap |
|---|---|---|---|
| Issue intake | `scripts/issue-intake.mjs fetch` — issue, comments, attachments, related/parent/child/reverse/mentioned issues, MRs, review threads; snapshot in `.lab-cache`, manifest in `reports/issues/<nid>/intake/` | The E0 extraction layer is already written and stores provenance hashes | No assertion store; the "how linked" table is prose |
| Issue status sync | `scripts/issue-status.mjs`, weekly workflow, `status.json` (title, status, tags, component, MR head, latest comments) | Freshness and staleness triggers | No per-relationship invalidation |
| Patch and MR extraction | `tools/compare/pack-prepare.mjs`, `gitlab-api.mjs`, `branches/*.patch`, `BRANCHES.md` | Patch nodes with commit, diff hash, changed files | No symbol-level extraction; no hunk index |
| Issue indexing | `scripts/index-issues.mjs`, `reports/issues/README.md`, `FOCUS.md` | A model for a generated, grouped index | No relationship index |
| Shared core worktrees | `envs/`, `tools/compare/setup.mjs`, `variants.json` | The substrate for cross-patch experiments | No variant that applies patch A to issue B's fixture |
| Before/After variants | `variants.json`, `comparisonGroup`, `before`/`after` patches | The comparison model | A pairwise compatibility matrix would multiply environments |
| Test execution | `scripts/try-tests.mjs` (both sides, core tests, PHPCS/PHPStan, patch output, revision recording) | The cross-patch runner's core | It assumes one issue's Before/After, not foreign scenarios |
| Browser evaluation | `tools/playwright/scenario-run.mjs`, `lab-run.mjs`, `tree-diff.mjs`, `walkthrough.mjs` | Behavioural evidence, accessibility tree, real-input replay | No scenario-to-issue many-to-many mapping |
| Static demonstrations | `tools/compare/index.html`, `build-cloud.mjs`, `cloud/` | The publication path for a relationships page | No relationships JSON or page |
| Resource accounting | `tools/resource/` event schema, ledger, budgets, `measure-resources.mjs` | Cost and quality measurement for discovery methods | No `relationship-discovery` activity or budget baseline |
| Findings and drafts | `findings.mjs`, `check-draft.mjs`, `bug-feature.mjs` | Human review and draft workflow; Gherkin scenarios | No relationship review record |

Two existing features are especially valuable:

1. **Intake already resolves reverse links.** `pack-prepare.mjs` asks the API which issues name this one as parent or
   related, not just what this issue lists. That catches links a one-directional reader would miss.
2. **The snapshot is content-hashed.** `sources.json` records a revision and sha256 per source. The relationship
   layer can reuse those hashes instead of inventing a second provenance scheme.

## 3. What is missing

Only four components are new:

1. **A relationship store.** JSONL canonical files plus a disposable SQLite build. No service.
2. **Extractors and candidate generators.** Deterministic passes over the existing snapshots, patches and code.
3. **A cross-patch experimental runner.** Wraps the existing variant/setup/test machinery to apply patch A to issue
   B's scenario, with exact revisions and cleanup.
4. **A read-only explorer.** Per-issue JSON generated at build time and one accessible page; no new backend.

Everything else is an extension of an existing script.

## 4. Proposed layout

```text
tools/relationships/
  schema.sql                 # copied/validated against docs/cross-issue/examples/schema.sql
  store.mjs                  # JSONL load, dedupe, SQLite build, per-issue export
  extract/
    metadata.mjs             # E0 from intake snapshots and status.json
    text.mjs                 # E1: FTS5/BM25, optional embeddings
    code.mjs                 # E2: files, hunks, symbols, tests, inheritance
    standards.mjs            # E0/E1: WCAG/ACT/ARIA tags and citations
  candidates.mjs             # blocking, union, rank, explanations
  evidence.mjs               # evidence artifact construction and hashing
  report.mjs                 # Markdown/HTML/JSON renderers
  adapters/
    drupal.mjs               # legacy project_issue + GitLab work items
    github.mjs               # later, proves transferability
scripts/relationships.mjs    # CLI: build, candidates, show, verify, export, stale
reports/relationships/       # generated: INDEX.md, <nid>.md, matrix.md, data/*.jsonl
cloud/relationships/         # generated static JSON + page assets (never edited by hand)
```

The issue report folder stays the entry point. `reports/issues/<nid>/SUMMARY.md` gains a link to
`reports/relationships/<nid>.md`; the relationship report does not duplicate the issue's evidence.

## 5. Data flow

```mermaid
flowchart TD
    accTitle: Cross-issue relationship data flow in Drupal Core Lab
    accDescr: Existing Lab snapshots, status records, patches and source checkouts are normalized into nodes. Cheap candidate generators propose pairs. Evidence work, including cross-patch scenarios, turns some candidates into assertions. Reports and a static explorer read the same store.
    A["issue-intake snapshot<br/>issues, comments, related links"] --> N["normalize<br/>nodes + provenance"]
    B["status.json<br/>status, tags, MR head"] --> N
    C["branches/*.patch<br/>MR diffs"] --> N
    D["core checkout<br/>files, symbols, tests"] --> N
    N --> S["relationship store<br/>JSONL + SQLite"]
    S --> G1["metadata candidates"]
    S --> G2["FTS5 / BM25 candidates"]
    S --> G3["code and test candidates"]
    G1 --> R["rank + explain<br/>bounded candidate list"]
    G2 --> R
    G3 --> R
    R --> V["verification<br/>scenario, cross-patch run, review"]
    V --> S
    S --> O["Markdown reports<br/>per issue, matrix"]
    S --> J["static JSON<br/>per issue"]
    J --> E["accessible explorer<br/>tables first, graph optional"]
```

**Structured alternative to the diagram.** The pipeline is:

1. Existing sources (intake snapshot, status, patches, checkout) are normalized into nodes with revisions.
2. Nodes are written to the store; provenance edges (`references`, `explicitly_linked`, `parent_of`) are recorded.
3. Three cheap generators propose pairs: metadata, text, code/tests.
4. Candidates are ranked, capped and explained; no model is required.
5. Verification produces evidence and updates assertions.
6. Reports and a static explorer read the same store.

## 6. Integration, point by point

### 6.1 Issue intake → nodes and provenance

Call `gather()` from `tools/compare/pack-prepare.mjs` or read the existing snapshot. Map:

| Source | Node/edge |
|---|---|
| `node` | `issue` with status, component, tags, summary hash |
| `related[]` with `why` | `explicitly_linked` / `parent_of` provenance edges, direction from `why` |
| comment index `refs`, `supersedes` | `references` edges with comment id; supersession mentions become candidate evidence |
| `mr`, `otherMrs` | `mr` nodes |
| `diff` | `patch` node with diff sha256, files changed |
| `threads` | review evidence (unresolved threads on the MR) |

No new network calls are needed for phase 1. The existing intake cache is sufficient.

**Drupal migration caveat.** A fetched issue may now return a `new_url` stub for a migrated queue. The adapter must
follow the redirect to a GitLab work item and read labels and typed issue links. The legacy path remains for core
until its queue moves. Record which schema produced each node.

### 6.2 Status → freshness

`status.json` already changes only when drupal.org or GitLab changes. Use it as a cheap invalidation signal:

- MR head changed → patch-level assertions (`overlaps_patch`, `resolves`, `compatible_with`, `conflicts_with`) become
  `stale`.
- Issue status changed to fixed/closed → recommendations become historical; revalidate before display.
- Component or tags changed → candidate scope changes; confidence may drop.

`issue-tracking.mjs` already has `retestReason()`; the relationship layer uses the same comparison rather than a
second definition of "the MR moved".

### 6.3 Patches → code relationships

Use the diff already stored for the issue, plus `branches/*.patch`. For each patch record:

- changed files and line ranges;
- changed symbols via `scripts/code-map.mjs` or a tree-sitter parse;
- added/removed test methods;
- new or modified function names (for "competing helper" detection);
- the patch's base and head commits.

`code-map.mjs` already answers "definition, body, callers, tests" for PHP, JS, YAML and Twig. It is the right first
tool for symbol-level evidence; it is bounded and read-only. A tree-sitter pass is a later optimisation for languages
where the regex-based mapper is too coarse.

### 6.4 Tests → cross-patch runs

`try-tests.mjs` already:

- copies proposed tests into both checkouts,
- runs core tests on both sides,
- lints and runs PHPStan,
- writes a patch and checks it against an MR ref,
- records the commits and refuses to edit the baseline.

The cross-issue runner needs one more mode: **given scenario S and patch P, build a tree with P applied to the
scenario's baseline and run S**, then compare with the baseline and with P's own patch. This is a new variant shape
rather than a new test engine:

```json
{
  "slug": "xissue-3589057-with-16520",
  "issue": "3589057",
  "label": "#3589057 scenario with MR !16520 applied to its baseline",
  "before": { "env": "baseline-3589057" },
  "after": {
    "env": "xissue-3589057-with-16520",
    "base": "baseline-3589057",
    "patches": ["reports/issues/3557245/branches/3557245-...patch"]
  },
  "scenario": "scenario:form-error-summary-link",
  "control": "baseline-fails-own-patch-passes"
}
```

The After tree is built from the **baseline**, not from issue #3589057's own After. That is what makes the run answer
"does !16520 fix #3589057's scenario?" rather than "do the two patches behave together?". A separate variant stacks
both patches for the combination question.

The runner must clean up: revert the foreign patch, confirm the baseline has no tracked changes, and record the
result even when the patch does not apply. A non-applying patch is a result, not an error to hide.

### 6.5 Browser evaluation → behavioural evidence

`scenario-run.mjs` and `lab-run.mjs` record the theme, modules, AJAX commands and announcements on every run.
`tree-diff.mjs` captures the accessibility tree, ARIA and speech differences. Reuse them unchanged; the new work is
mapping a scenario id to one or more issues and storing the result as E3/E5 evidence.

### 6.6 Reports and static site → explorer

`build-cloud.mjs` already copies `tools/compare/index.html` and a sanitised `variants.json` into `cloud/`. Add:

- `cloud/relationships/index.json` (issue list and counts);
- `cloud/relationships/issue-<nid>.json` (bounded ego network);
- a page or a section in the existing viewer that loads them.

Publication rules are the same as `variants.json`: no comment text, no local paths, no reviewer emails, no tokens.
The static build must pass `assertPublic()` or an equivalent allowlist check before writing.

### 6.7 Resource accounting → cost and quality

Reuse the event schema in `tools/resource/events.schema.json`. Add activities (a minor schema version):

- `relationship-discover` (candidate generation),
- `relationship-verify` (scenario/cross-patch work),
- `relationship-review` (human time, if recorded).

The existing `task` and `issue` fields already scope an event. The budget file can add per-task limits for discovery
without changing the enforcement model. Do not create a second ledger.

## 7. Architecture decisions

### ADR-1: SQLite plus JSONL, not a graph database

**Decision:** JSONL is canonical; SQLite is a disposable build.

**Why:** the queries are 1–3-hop ego networks, the corpus is 10^4–10^5 edges, the deployment surface is a laptop and a
static site, and SQLite gives FTS5 and recursive CTEs in one file. A graph database adds a service, a backup story
and a query language for no measured benefit at this scale.

**Revisit when:** multi-hop pattern queries over 10^6+ edges become the core workload, or several writers need
concurrent access.

### ADR-2: no new service; precomputed per-issue JSON

**Decision:** the explorer reads static JSON generated at build time.

**Why:** it matches the Lab's publishing model, keeps hosting free and private, avoids a server-side attack surface,
and keeps per-issue payloads small. Filtering happens in the browser over the already-loaded ego network.

**Revisit when:** cross-issue global queries (for example "all conflicts across the queue") need server-side paging.

### ADR-3: deterministic first, model optional

**Decision:** metadata, FTS5 and code structure run without a model. Embeddings and LLM reranking are opt-in layers
behind the same candidate interface and are measured against the deterministic baseline.

**Why:** the literature shows lexical retrieval is hard to beat, models add cost and non-determinism, and the Lab's
existing work is deterministic and auditable.

### ADR-4: assertions are revision-bound, evidence is content-addressed

**Decision:** an assertion names its subject/object revisions and its evidence ids; evidence is immutable.

**Why:** without this, a page cannot say whether a suggestion is still true after an MR push. The cost is
revalidation; the alternative is silent staleness.

### ADR-5: adapters, not forks

**Decision:** project-specific extraction lives behind an adapter; the schema and evidence model are shared.

**Why:** the methodology must transfer beyond Drupal. A GitHub adapter (labels, linked issues, PRs) is the proof; if
the core needs Drupal-specific fields to function, the abstraction is wrong.

## 8. Adapter interface (pseudocode)

```js
// tools/relationships/adapters/<project>.mjs
export const adapter = {
  id: 'drupal-core',
  schema: 'drupal-project-issue|drupal-gitlab-work-item',

  async fetchIssue(id) {
    // returns { issue, comments, provenance, mrs, gaps }
    // provenance: [{ type: 'explicitly_linked'|'references'|'parent_of', target, source, revision }]
  },

  async fetchPatch(mr) {
    // returns { commit, base, diff, files, sha256 }
  },

  normalizeIssue(raw) {
    // returns a node: { id, type: 'issue', label, url, revision, attrs }
  },

  normalizeProvenance(raw) {
    // returns provenance edges, never analytical assertions
  },

  async codeFacts(patch) {
    // returns { files, symbols, tests, inheritedTypes }
  },

  async runScenario(scenario, tree) {
    // delegates to the project's test/browser runner
  },

  standards: {
    // maps project tags/text to requirement ids, with provenance
  }
};
```

The CLI depends on the interface, not on Drupal. A GitHub adapter can be written without changing the store,
candidate logic, report format or explorer.

## 9. Security, privacy and accessibility

- **Read-only.** The relationship CLI never posts, labels, closes or merges.
- **No secrets.** No tokens in the repository, chat or commands. Public read APIs only.
- **Privacy.** The public export excludes comment text, reviewer emails, local paths and anything in a `private`
  object. Reuse `tools/resource/public.mjs`'s allowlist approach.
- **Viewer security.** Any new endpoint follows the Host/Origin guard and `toFrame` rules in `docs/VIEWER-DEV.md`;
  the page must not weaken `frame-ancestors`.
- **Accessibility.** Tables have captions and scoped headers; status is text, not colour; the graph has a textual
  alternative; filters are keyboard-operable with a status announcement. See [08](08-relationship-explorer.md).

## 10. What can be built immediately

| Deliverable | Effort | Depends on |
|---|---|---|
| Build nodes and provenance edges from existing `intake/` snapshots and `status.json` | 1–2 days | Nothing new |
| FTS5 index over existing titles/summaries/tags; BM25 candidate list per issue | 2–3 days | SQLite (already available) |
| Patch file/hunk overlap report from existing diffs | 2–4 days | Existing patches |
| Per-issue `RELATIONSHIPS.md` with reasons and missing evidence | 2–3 days | The above |
| A read-only CLI (`relationships show <nid>`) | 1–2 days | Store |
| Static JSON export and a basic accessible table page | 3–5 days | Explorer design |

The first two rows, plus a lightweight PHP symbol/inheritance pass, are implemented as a read-only prototype
(2026-12-01) in [`scripts/relationships.mjs`](../../scripts/relationships.mjs); see its
[usage and limits](../../tools/relationships/README.md). It writes to `.lab-cache/relationships/`, is unreviewed, and
has no call-path or behavioural analysis.

## 11. What needs research or a prototype first

- Symbol-level extraction across PHP/JS/Twig at corpus scale (accuracy and cost).
- A cross-patch variant that is safe, reproducible and fast enough to run dozens of combinations.
- Calibration of confidence bands against human labels.
- The GitLab work-item adapter during Drupal's migration.
- Whether a graph query interface (GraphQL or SQL/PGQ) earns its complexity after the table UI exists.
- LLM extraction/reranking quality and cost against the deterministic baseline.

## 12. Open questions

1. Should the relationship store live in the Lab repository or in a separate, publishable data repository? Keeping it
   here reuses the tooling; separating it makes the data easier for other projects to consume.
2. Should the explorer be a new page or a panel in the existing comparison viewer? A new page is simpler; a panel
   keeps one entry point.
3. How should the store handle issues that are not in the Lab (most of the queue)? Phase 1 can stay within evaluated
   issues; phase 2 needs a bounded fetch policy.
4. Which parts of the intake snapshot may be published? The current rule is no comment text; relationship reasons
   will need a similar allowlist.
