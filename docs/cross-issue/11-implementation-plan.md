# Phased implementation plan

**Status:** proposal for review. **No large implementation begins until this package is reviewed.**
**Purpose:** sequence the work so the cheap, reusable parts land first, each phase has an exit criterion, and the
expensive or speculative parts wait for evidence.
**Companion documents:** [architecture](05-architecture-and-reuse.md), [workflow](06-workflow.md),
[resource efficiency](10-resource-efficiency.md), [case study](12-case-study-and-poc.md).

## 1. Review gate (phase 0)

Before code, the owner and a small group of contributors/maintainers should decide:

| Decision | Options | Recommendation |
|---|---|---|
| Scope of the first corpus | Lab-evaluated issues only, or a sample of the core queue | Lab-evaluated issues first; they already have snapshots, patches and evidence |
| Duplicate policy | Recommend only, or recommend and let a maintainer confirm | Recommend only; never close or mark |
| Storage location | Inside this repository, or a separate data repository | Inside first; extract later if other projects adopt it |
| Interface | New page, or a panel in the existing viewer | New page generated at build time; link from the viewer |
| Model use | None, deterministic only, or optional rerank | None in phase 1; measure the baseline first |
| Scenario ownership | Original reporter, component maintainer, accessibility team | Component maintainer or accessibility team after closure |

**Exit criterion:** the decisions are recorded, and at least one maintainer has said the recommendation format is
useful rather than presumptuous.

## 2. Phase 1 — deterministic foundation (1–2 weeks)

**Goal:** a relationship index built only from data the Lab already has.

**Prototype status (2026-12-01):** the read-only E0/E2 slice exists as
[`scripts/relationships.mjs`](../../scripts/relationships.mjs), with
[usage and limits](../../tools/relationships/README.md) and tests in `tests/lab/relationships.test.mjs`. It builds 26
issues and 20 patches into 367 nodes, 309 assertions and 85 evidence records, including a lightweight PHP
symbol/inheritance pass. It is unreviewed; it does not yet include call-path proof, a SQLite build or the cross-patch
runner.

Scope:

- Define the JSON Schema and SQLite DDL in `tools/relationships/`.
- Read existing `reports/issues/*/intake/*.json`, `status.json`, `branches/*.patch` and diffs.
- Emit nodes for issues, MRs, patches and changed files.
- Emit provenance edges: `explicitly_linked`, `references`, `parent_of`, `duplicate_status`.
- Emit one deterministic candidate per issue for code overlap at file/hunk level.
- Write `reports/relationships/<nid>.md` and a machine-readable `data/*.jsonl`.
- Add a `relationships show <nid>` CLI that prints the ego network.

Deliverables:

- `tools/relationships/store.mjs`, `extract/metadata.mjs`, `extract/code.mjs` (file/hunk only).
- `scripts/relationships.mjs build|show|export`.
- Sample output for the four case issues, checked against the hand-built example.
- A short `reports/relationships/README.md` explaining how to read it.

Exit criteria:

- Rebuilding from scratch is deterministic: same inputs → same output hashes.
- No network call is required.
- Every node and edge has a revision and a source.
- A reviewer can read the per-issue report and find the "why" for each candidate.
- The baseline (core checkout) is untouched; the CLI is read-only.

What not to do: no embeddings, no LLM, no graph database, no UI.

## 3. Phase 2 — candidate discovery (2 weeks)

**Goal:** find the pairs a metadata-only method misses, without spending much.

Scope:

- FTS5 index over title, summary, comments and tags with field weights.
- BM25 top-50 candidates per issue; union with provenance and code candidates.
- Symbol-level code facts via `code-map.mjs` or a bounded tree-sitter pass.
- Shared test/scenario detection from paths and method names.
- Deterministic reason codes and explanations.
- Candidate ranking, caps and the `truncated` flag.
- A `relationships candidates <nid>` command and an evaluation harness on a labelled sample.

Exit criteria:

- Precision@5 is measured against a human-labelled sample of at least 50 pairs, and beats the metadata-only
  baseline by a margin agreed at phase 0.
- The false-positive reasons are inspected; at least the top three are addressed.
- Candidate generation for one issue stays under the phase budget (seconds, no model).
- No candidate is promoted to `supported` from text alone.

What not to do: no embeddings yet unless the misses are demonstrably paraphrase-shaped; no cross-patch runs.

## 4. Phase 3 — verification and cross-patch testing (3–4 weeks)

**Goal:** answer "does patch A fix issue B" reproducibly.

Scope:

- Reuse `try-tests.mjs` and the variant/setup machinery to create a cross-patch variant.
- Implement the run planner from [07](07-cross-issue-testing.md): diagonal, predicted pairs, caps.
- Record baseline, apply status, behaviour, regression set and controls.
- Add the scenario catalogue format and import existing `BUG.feature` scenarios.
- Add exact-revision recording and cleanup checks.
- Produce the compatibility matrix JSON.

Deliverables:

- A `xissue-*` variant template and a runner command.
- Three worked scenarios, including `scenario:form-error-summary-link`.
- A matrix for the four form-error issues, with most cells honestly `not_tested`.
- A validation report for at least one pair: apply conflict vs behavioural conflict.

Exit criteria:

- A run is reproducible from its record on a second machine.
- The baseline is unchanged after every run.
- A non-applying patch and a failing test are distinguishable in the output.
- The own-fix and baseline controls are enforced, not optional.
- A reviewer can see which combinations were not run and why.

What not to do: no exhaustive combinations; no CI integration yet; no automatic issue updates.

## 5. Phase 4 — accessible explorer (2–3 weeks)

**Goal:** a page a contributor can use without reading JSON.

Scope:

- Build-time HTML per issue and a cluster index, from the canonical JSON.
- Tables for confirmed, supported and candidates; matrix; code/test lists; standards.
- Filters with URL state, result count in `role="status"`, keyboard support.
- "What this page does not know" and staleness warnings.
- Optional graph, collapsed, with a table equivalent (may be deferred).
- Static publication via `build-cloud.mjs`, with the existing public-data allowlist.

Exit criteria:

- The acceptance tests in [08](08-relationship-explorer.md) pass: axe (no Critical/Serious), keyboard, 400% zoom,
  forced colours, no-JavaScript default, one manual screen-reader pass.
- A reviewer can answer "what is confirmed, what is a candidate, and why" in under two minutes.
- No comment text, email, token or local path is published.
- The page is linked from the issue's `SUMMARY.md` and the Lab index.

What not to do: no client-side-only page; no interactive graph in phase 1; no accounts or saved server state.

## 6. Phase 5 — evaluation and calibration (3–4 weeks, overlapping)

**Goal:** know whether the method reduces effort, and where it fails.

Scope:

- Build the labelled sample and the three clusters in [12](12-case-study-and-poc.md).
- Two or three raters; measure agreement.
- Precision@5, recall on known duplicates, time per candidate, cost per accepted relationship.
- False promotions and reversals after a delay.
- Compare arms (metadata, +BM25, +code, optional +embeddings/+LLM).
- Publish a short evaluation report with limitations.

Exit criteria:

- The numbers are reproducible from committed data (or a documented, reproducible fetch).
- A decision is made for each optional layer: adopt, defer or drop.
- At least one maintainer has reviewed the recommendations for usefulness.
- The resource ledger has a baseline for the relationship activities.

## 7. Phase 6 — optional semantic and LLM layers (only if justified)

**Goal:** improve paraphrase recall or ambiguous-pair adjudication without harming trust.

Preconditions:

- Phase 2 shows a measured lexical miss that is paraphrase-shaped.
- The evaluation has a labelled sample large enough to detect a difference.
- The model's output can cite evidence spans; an `insufficient_evidence` answer is allowed.

Scope: embeddings for title+summary; LLM rerank of the top 5–10; claim extraction from comments with comment-id
citations; prompt/model versioning; cost caps.

Exit criteria: precision@5 improves at an acceptable cost per accepted relationship, with no increase in false
promotions; the deterministic fallback remains.

## 8. Phase 7 — transferability (after Drupal)

**Goal:** prove the methodology is not Drupal-specific.

Scope:

- A GitHub adapter: labels, linked issues, PRs, checks, CODEOWNERS, `Fixes #N`.
- A second project with a different issue model (for example a Kubernetes SIG or a smaller Python project).
- Run the same schema, candidate logic and report format; only the adapter changes.

Exit criterion: the second project produces a useful candidate list without a schema fork.

## 9. Work breakdown and PR boundaries

Keep changes small and separate, as the Lab's `AGENTS.md` requires:

| PR | Contents | Depends on |
|---|---|---|
| 1 | Schema, sample JSON, docs | Review |
| 2 | Store + metadata/provenance extraction + CLI subcommands `build` and `show` | PR 1 |
| 3 | FTS5 index + BM25 candidates + evaluation harness | PR 2 |
| 4 | Patch/symbol extraction + overlap report | PR 2 |
| 5 | Cross-patch variant + runner + scenario format | PR 4 |
| 6 | Explorer page + static export | PR 3, PR 5 |
| 7 | Evaluation report + calibration | PR 3, PR 5, PR 6 |
| 8 | Optional embeddings/LLM | PR 7 |
| 9 | GitHub adapter | PR 7 |

Each PR: tests, a README update, no secrets, no upstream writes. The owner reviews before any push.

## 10. Effort and risk

| Phase | Effort (one developer familiar with the Lab) | Main risk |
|---|---|---|
| 0 Review | 1–3 days | Scope creep; unclear duplicate policy |
| 1 Foundation | 1–2 weeks | Data shapes vary; migration to GitLab |
| 2 Discovery | 2 weeks | Precision too low; reviewers ignore it |
| 3 Cross-patch | 3–4 weeks | Environment cost; flaky runs; patch bases differ |
| 4 Explorer | 2–3 weeks | Accessibility debt; too much data |
| 5 Evaluation | 3–4 weeks | Small sample; rater disagreement |
| 6 Optional models | 1–2 weeks | Cost, drift, hallucinated causality |
| 7 Transfer | 2–3 weeks | Adapter leaks Drupal assumptions |

The estimates are planning ranges, not commitments. Phase 3 is the most likely to overrun because it depends on
disposable environments and patch bases.

## 11. What can start immediately

Without waiting for the full architecture:

1. Add the relationship report to the four case issues using existing intake data (no new code).
2. Measure what the existing `issue-intake` related-issues table already covers, and where it is silent.
3. Draft the scenario for `form-error-summary-link` and run it on the existing form-error variants.
4. Add relationship activities to the resource ledger's taxonomy (a small schema change).
5. Review the sample JSON with a maintainer and adjust the vocabulary before writing code.

These are cheap, reversible and produce evidence about whether the larger build is worth it.

## 12. Definition of done for the first release

- The deterministic index covers the Lab's evaluated issues and rebuilds from scratch.
- Each candidate has a reason and a missing-evidence list.
- Confirmed relationships are evidence-bound and reviewable.
- The cross-patch runner answers at least one real "does A fix B" question with controls.
- The explorer meets the accessibility acceptance tests.
- The evaluation reports precision, cost and failure modes.
- The documentation explains how to transfer the method to another project.
- Nothing upstream has been changed automatically.

## 13. Open questions for the review

1. Is the first release scoped to the Lab's issues, or should it ingest a sample of the core queue?
2. Who owns the scenario catalogue, and what is the review path for a new scenario?
3. Is cross-patch testing worth the environment cost, or should phase 3 start with unit-level code evidence only?
4. Which optional layer, if any, is worth a phase 6?
5. Should this live in the Lab repository or become a reusable package with the Lab as its first consumer?
