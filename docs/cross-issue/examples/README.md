# Example data

These files illustrate the proposed schema. They are **not** a report of verified results.

| File | What it is | Real or illustrative |
|---|---|---|
| `issue-relationship.schema.json` | JSON Schema 2020-12 for the graph envelope, nodes, assertions and evidence | Specification |
| `cluster-form-errors.json` | 25 nodes, 10 assertions, 10 evidence records for the four case issues | Nodes and code/tracker observations are from public data fetched 2026-11-26 to 2026-12-01; the assertions are labelled `supported`/`candidate`, not verified |
| `scenario-form-error-summary-link.json` | A reusable black-box scenario referencing all four issues | Draft; no results |
| `compatibility-matrix.json` | A 4-patch × 2-scenario plan with every cell `not_tested` | Plan; no results |
| `sample-frame.json` | The pilot frame: 26 snapshot issues, strata, 325 pairs, 7 provenance anchors, 3 duplicate-status issues and the 50-issue queue spec | Real inventory counts from 2026-12-01; labels do not exist yet |
| `review-decisions.json` | The decision record template for the review agenda | Template; all decisions `null` |
| `schema.sql` | SQLite build (nodes, assertions, evidence, review log, FTS5) | Specification |
| `queries.sql` | Bounded query cookbook (ego network, BM25, stale, conflicts, duplicate chain) | Specification |

## What is observed, and what is not

Observed from public data:

- issue titles, statuses, components and related links;
- comment references (for example #3635418 comment 5, #3083103 comment 80);
- changed files and hunk ranges in the four MR diffs;
- the inheritance relationship `InlineFormErrorHandler extends CoreFormErrorHandler`;
- the test files and methods added by each patch.

**Not observed / not claimed:**

- that any pair shares a root cause;
- that any patch resolves or regresses another issue;
- that any pair is a duplicate;
- any browser, screen-reader or cross-patch test result.

The `confidence` values are judgements about the strength of the recorded observation, not measured probabilities.
The `review` objects are `unreviewed`.

## Revision hashes

Issue snapshot hashes are sha256 of the local `.lab-cache/sources/<nid>/snapshot.json` used to build the example.
Patch hashes are sha256 of the diff text. They identify the inputs to this example, not a permanent state of the
issues; the issues will move.

The sample should be rebuilt when a patch head, a comment set or a core base changes.

## Validating

There is no runtime dependency for reading these files.

```bash
python3 -m json.tool docs/cross-issue/examples/cluster-form-errors.json > /dev/null
sqlite3 /tmp/relationships.db < docs/cross-issue/examples/schema.sql
```

A full JSON Schema validator is not installed in the repository by design. Phase 1 adds one only if the Lab's
existing validation layer cannot cover it.

## Adding a new example

1. Pin the issue snapshot, patch commit and core base.
2. Add evidence before assertions; an assertion with no evidence is invalid.
3. Use `candidate` for a discovery signal, `supported` for consistent evidence without review, `verified` only
   after human review.
4. Record limitations, including "not tested".
5. Do not edit an old evidence record; add a new one and link `supersedes`.
