# Proposed data schema

**Status:** proposal for review. `schema_version` 0.1.0.
**Purpose:** define a portable, revision-bound representation of issues, patches, tests, evidence and relationship
assertions, with a queryable local build.
**Companion files:** [`examples/issue-relationship.schema.json`](examples/issue-relationship.schema.json) (JSON
Schema 2020-12), [`examples/cluster-form-errors.json`](examples/cluster-form-errors.json) (worked sample),
[`examples/schema.sql`](examples/schema.sql) (SQLite DDL), [`examples/queries.sql`](examples/queries.sql).

## 1. Design rules

1. **Portable first.** The interchange format is JSON, validated by a JSON Schema. No database, service or account is
   required to read it.
2. **Content-addressed.** Evidence ids are derived from canonical content. The same artifact used by five assertions
   is stored once.
3. **Revision-bound.** Every claim points to an issue snapshot, patch commit, comment id, test hash or commit. A URL
   alone is not a revision.
4. **Assertions, not edges.** A relationship is a reified record with its own evidence, status, confidence and
   review. The graph edge is a projection of the record, not the record itself.
5. **Additive.** New fields and relationship types are added without breaking old readers. Unknown types are
   preserved, not dropped.
6. **No personal data.** Reviewer identities are public project identities; no email addresses, tokens or private
   notes. The Lab's resource-privacy rules apply.
7. **Small files.** Per-issue exports stay small enough for a static page; the full graph is a build artifact.

## 2. Envelope

A graph export is one object. The same shapes are used inside the JSONL ledger and the per-issue bundle.

```json
{
  "schema_version": "0.1.0",
  "project": "drupal-core",
  "generated_at": "2026-12-01T12:00:00Z",
  "generated_by": "scripts/relationships.mjs build",
  "source_window": { "from": "2026-11-01", "to": "2026-12-01" },
  "nodes": [],
  "assertions": [],
  "evidence": []
}
```

For incremental storage, the canonical files are JSON Lines, one object per line, keyed by `id`:

```text
graph/nodes.jsonl
graph/assertions.jsonl
graph/evidence.jsonl
```

A reader loads the latest record per id; re-asserting a relationship updates it in place rather than appending a
second edge. Human review is embedded in the assertion's `review` object; the SQLite build also keeps an append-only
`review_log` for history. The build writes `graph.sqlite` and per-issue exports from these files.

The "lightweight graph" is therefore the JSONL adjacency itself, plus the bounded per-issue export. There is no
separate graph engine to keep in sync.

## 3. Node

```json
{
  "id": "issue:3557245",
  "type": "issue",
  "project": "drupal-core",
  "label": "#3557245 Use #attributes id instead of #id for the link anchor",
  "url": "https://www.drupal.org/project/drupal/issues/3557245",
  "revision": {
    "kind": "issue-snapshot",
    "id": "2026-11-20T00:00:00Z",
    "sha256": "6c1d9e...",
    "base": null
  },
  "attrs": {
    "status": "Needs work",
    "status_code": 13,
    "component": "inline_form_errors.module",
    "priority": "Normal",
    "tags": ["Accessibility"],
    "created": "2025-11-11",
    "changed": "2026-11-20"
  }
}
```

### 3.1 Node types and required attributes

| `type` | Required `attrs` | Revision kind |
|---|---|---|
| `issue` | `status`, `component` | `issue-snapshot` (fetched_at + content hash) |
| `mr` | `iid`, `state`, `branch` | `git` (head commit) |
| `patch` | `files_changed`, `insertions`, `deletions` | `git` (commit + diff sha256) |
| `commit` | `sha`, `committed_at` | `git` |
| `repo` | `default_branch` | `git` |
| `file` | `path` | `git` (blob sha) |
| `symbol` | `kind` (class/interface/trait/method/function/hook), `fqn`, `file` | `git` (blob sha + line range) |
| `component` | `machine_name` | `tracker` |
| `test` | `file`, `method` (`null` for a file-level node) | `git` (blob sha) |
| `scenario` | `gherkin`, `assertions`, `fixture` | `content` (sha256) |
| `barrier` | `task`, `input_method` | `content` |
| `requirement` | `standard` (WCAG/ACT/ARIA/HTML), `clause` | `standard-version` |
| `decision` | `by`, `at`, `scope` | `content` |
| `defect` (optional) | `mechanism`, `symptom` | `content` |

Node ids are stable and human-readable. They do not include a revision; the revision is a field. This lets a
relationship survive a new patch head as `stale` rather than becoming a new edge.

### 3.2 Identifier rules

```text
issue:3557245
mr:drupal!16520
patch:mr!16520@4627ee34
commit:9f2c1a7
repo:drupal-core
file:core/modules/inline_form_errors/src/FormErrorHandler.php
symbol:Drupal\inline_form_errors\FormErrorHandler::displayErrorMessages
component:inline_form_errors.module
test:core/modules/inline_form_errors/tests/src/Unit/FormErrorHandlerTest.php::testSummaryLinkFragmentUsesAttributesId
scenario:form-error-summary-link
barrier:focus-not-moved-to-invalid-field
requirement:wcag-2.2:3.3.1
evidence:sha256:9f1c0d2e...
```

- The patch id includes the short commit, so two heads of the same MR are two patch nodes.
- File and symbol ids use repository-relative paths and fully qualified names, not line numbers (lines move).
- A scenario id is a slug chosen by a person, not derived from an issue number.

## 4. Assertion

```json
{
  "id": "rel:6b2f4a9c1d8e3f70",
  "type": "overlaps_patch",
  "subject": "patch:mr!16520@4627ee34",
  "object": "patch:mr!16017@8c583cd9",
  "direction": "symmetric",
  "scope": "patch",
  "status": "supported",
  "confidence": 0.55,
  "confidence_band": "medium",
  "confidence_basis": "Same method and overlapping line range on both revisions; no combined run yet.",
  "reason_codes": ["same_file", "same_hunk_range", "same_symbol"],
  "explanation": "Both patches replace lines 82-98 of FormErrorHandler::displayErrorMessages() with different id-resolution strategies.",
  "evidence": ["evidence:sha256:..."],
  "counter_evidence": [],
  "missing_evidence": ["combined apply", "combined behavioural run"],
  "assumptions": ["Both diffs are complete and based on the same core revision."],
  "independent_evidence_count": 1,
  "discovery": {
    "method": "code-overlap/v1",
    "at": "2026-12-01T10:00:00Z",
    "source": "reports/issues/*/intake + branches"
  },
  "validity": {
    "valid_from": "2026-12-01T10:00:00Z",
    "last_verified_at": null,
    "revalidate_on": ["patch head changes", "core base changes"],
    "superseded_by": null
  },
  "review": {
    "status": "unreviewed",
    "reviewers": [],
    "reviewed_at": null,
    "decision": null,
    "note": null,
    "conflicts": []
  },
  "derivation": null
}
```

### 4.1 Fields that carry the research requirements

| Requirement | Field |
|---|---|
| Source provenance | `discovery.source`, plus each evidence record's `source` |
| Exact revision identity | `subject`/`object` node `revision`, evidence `source.revision` |
| Date established | `validity.valid_from` |
| Confidence | `confidence`, `confidence_band`, `confidence_basis` |
| Verification status | `status` + `review.status` |
| Supporting evidence | `evidence[]` |
| Human review status | `review` |
| Contradiction | `counter_evidence[]`, `status: contradicted` |
| Direction | `direction` and the asserted subject/object order |
| Derivation | `derivation` (rule + inputs) |

### 4.2 Status and type enumerations

`status`: `candidate`, `triaged`, `under_verification`, `supported`, `verified`, `contradicted`, `stale`, `retired`.

`direction`: `subject_to_object`, `symmetric`.

`type`: the taxonomy list in [02](02-relationship-taxonomy.md), plus `independent_of`, `resolves`,
`partially_resolves`, `regresses`, `duplicate_of`, the provenance types (`explicitly_linked`,
`references`, `parent_of`, `duplicate_status`) and the structural types (`modifies`, `tests`, `reproduces`).
`contradicted_by` is not a stored assertion type: it is the interface projection of the assertion's
`counter_evidence` array, because evidence is not a graph node.

`scope`: `issue`, `patch`, `code`, `test`, `standard`, `history`.

For symmetric types, store one row with `subject` and `object` in lexical order; do not store the reverse as a second
edge. The interface may display either direction, but the store has one assertion.

### 4.3 Derivation

A derived assertion is never entered as if it were independently observed:

```json
{
  "derivation": {
    "rule": "patch-resolves-issue/v1",
    "from": ["rel:aaa", "rel:bbb"],
    "note": "Issue-level resolution projected from patch-level scenario results."
  }
}
```

If the derivation inputs change, the derived assertion becomes `stale` automatically.

## 5. Evidence record

```json
{
  "id": "evidence:sha256:9f1c0d2e7a4b6c8d",
  "grade": "E5",
  "type": "intervention",
  "method": "cross-patch-scenario/v1",
  "produced_at": "2026-12-01T10:00:00Z",
  "producer": { "tool": "scripts/try-tests.mjs", "version": "0.9.0", "operator": "person:mgifford" },
  "source": {
    "url": "https://git.drupalcode.org/project/drupal/-/merge_requests/16017",
    "revision": "8c583cd97de635c396ffdc16c8eace0505a5b12a",
    "base": "drupal-core@11.x:9f2c1a7",
    "sha256": "de564d96..."
  },
  "environment": {
    "browser": "chromium 141.0.7390.54",
    "os": "macOS 15.7",
    "php": "8.3.14",
    "recipe": "repro_form_error_links@sha256:..."
  },
  "summary": "Scenario form-error-summary-link fails on baseline and passes with !16017 alone; combined with !16520 the patches do not apply.",
  "payload": {
    "scenario": "scenario:form-error-summary-link",
    "outcomes": [
      { "tree": "baseline", "result": "fail" },
      { "tree": "patch-16017", "result": "pass" },
      { "tree": "patch-16017+16520", "result": "apply_conflict" }
    ],
    "controls": ["baseline-fails", "own-patch-passes"]
  },
  "limitations": ["Chromium only", "Single fixture", "No screen-reader pass"],
  "supersedes": null
}
```

The payload is method-specific. The envelope fields are fixed; this is what makes evidence comparable without
pretending every method produces the same data.

## 6. SQLite build

SQLite is the recommended local index: one file, no service, FTS5 for text, JSON1 for payloads, recursive CTEs for
bounded traversal, and the project already ships small JSON artifacts. A graph database is not required for the
expected size (thousands of issues, tens of thousands of assertions, one- to three-hop queries).

The full DDL is in [`examples/schema.sql`](examples/schema.sql). The core tables:

```sql
CREATE TABLE node (
  id TEXT PRIMARY KEY,
  type TEXT NOT NULL,
  project TEXT NOT NULL,
  label TEXT NOT NULL,
  url TEXT,
  revision_json TEXT,
  attrs_json TEXT
);

CREATE TABLE assertion (
  id TEXT PRIMARY KEY,
  type TEXT NOT NULL,
  subject TEXT NOT NULL REFERENCES node(id),
  object TEXT NOT NULL REFERENCES node(id),
  direction TEXT NOT NULL,
  scope TEXT NOT NULL,
  status TEXT NOT NULL,
  confidence REAL CHECK (confidence >= 0 AND confidence <= 1),
  confidence_band TEXT,
  confidence_basis TEXT,
  explanation TEXT,
  discovery_json TEXT,
  validity_json TEXT,
  review_json TEXT,
  UNIQUE (type, subject, object, scope)
);

CREATE TABLE evidence (
  id TEXT PRIMARY KEY,
  grade TEXT NOT NULL,
  type TEXT NOT NULL,
  method TEXT NOT NULL,
  produced_at TEXT NOT NULL,
  source_json TEXT,
  environment_json TEXT,
  summary TEXT,
  payload_json TEXT,
  limitations_json TEXT
);

CREATE TABLE assertion_evidence (
  assertion_id TEXT REFERENCES assertion(id),
  evidence_id TEXT REFERENCES evidence(id),
  role TEXT NOT NULL DEFAULT 'supports',
  PRIMARY KEY (assertion_id, evidence_id, role)
);

CREATE VIRTUAL TABLE issue_fts USING fts5(
  node_id UNINDEXED,
  title,
  summary,
  comments,
  tags,
  tokenize = 'porter unicode61'
);
```

Why not a graph database:

- The queries are bounded ego-networks, not variable-length path search over millions of edges.
- The team's deployment surface is a static site plus a local Node/PHP environment; adding a database service is
  operational cost with no user-visible benefit.
- SQLite is a file that can be attached to a report, copied, diffed and opened by anyone.
- A graph can be exported to RDF/GraphML later if a real need appears. The schema, not the engine, is the asset.

When to revisit: more than ~10^6 assertions, frequent multi-hop pattern queries, or multiple concurrent writers.
Even then, the JSON interchange stays the source of truth.

## 7. Query shapes

### 7.1 Ego network, bounded

```sql
WITH RECURSIVE reach(id, depth, via, path) AS (
  SELECT object, 1, id, subject || '>' || object
  FROM assertion
  WHERE subject = :id AND status IN ('supported', 'verified')
  UNION ALL
  SELECT a.object, r.depth + 1, a.id, r.path || '>' || a.object
  FROM assertion a
  JOIN reach r ON a.subject = r.id
  WHERE r.depth < :max_depth
    AND a.status IN ('supported', 'verified')
    AND instr(r.path, a.object) = 0
)
SELECT * FROM reach ORDER BY depth, id;
```

### 7.2 Candidates by text, cheap first

```sql
SELECT node_id, bm25(issue_fts) AS score, snippet(issue_fts, 2, '[', ']', '…', 20) AS context
FROM issue_fts
WHERE issue_fts MATCH :query
ORDER BY score
LIMIT :k;
```

### 7.3 Stale assertions after a revision change

```sql
SELECT a.id, a.type, a.subject, a.object
FROM assertion a
JOIN node n ON n.id = a.subject OR n.id = a.object
WHERE json_extract(n.revision_json, '$.sha256') <> :seen_sha256
  AND a.status IN ('supported', 'verified');
```

## 8. Per-issue export

A static page should not load the whole graph. The build writes:

```text
relationships/index.json          # issues, counts, last built
relationships/issue-3557245.json  # ego network, confirmed + candidates
relationships/scenario-form-error-summary-link.json
relationships/matrix.json         # compatibility matrix (bounded)
```

An issue bundle contains only the nodes, assertions and evidence reachable within two hops, capped (for example 50
assertions), with a `truncated` flag and a link to the full graph export.

## 9. Compatibility and versioning

- `schema_version` follows semantic versioning: additive fields are minor; removals or meaning changes are major.
- Readers must ignore unknown fields and unknown enum values, and say how many they ignored.
- The JSON Schema is the contract; the SQLite schema is a build detail.
- A migration is a script that reads the old JSONL and writes the new one; it never edits evidence payloads.

## 10. Open questions

1. Should assertions be append-only with a current-state view, or updated in place? Append-only gives history but
   complicates dedupe; this proposal uses "latest record per id" with a separate review log.
2. Is `evidence.id = sha256(payload)` stable enough when the payload includes timestamps? Canonicalisation must
   exclude volatile fields; the build must document exactly what is hashed.
3. Should issue snapshots be stored in the graph, or referenced by hash to the existing `.lab-cache` snapshot? The
   latter keeps the graph small but makes it dependent on the Lab's cache.
4. How should deleted or private issues be represented? Proposed: a tombstone node with no text and a reason.

## 11. Sample records

- [`examples/cluster-form-errors.json`](examples/cluster-form-errors.json): four issues, four patches, shared code,
  tests and ten assertions with mixed statuses.
- [`examples/scenario-form-error-summary-link.json`](examples/scenario-form-error-summary-link.json): a reusable
  scenario with a multi-issue link and before/after results.
- [`examples/issue-relationship.schema.json`](examples/issue-relationship.schema.json): the validator.
