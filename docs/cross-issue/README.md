# Cross-issue discovery and analysis

**Status:** proposal for review, with a read-only prototype in this PR. Nothing here changes an issue, a patch or a
merge request.
**First implementation context:** [Drupal Core Lab](https://github.com/mgifford/drupal-core-lab/) and its
[published site](https://mgifford.github.io/drupal-core-lab/), with Drupal core as the first issue queue.
**Research question:** *How can open source communities move from managing isolated issues towards understanding and
resolving interconnected defects, without introducing excessive coordination overhead?*

## The short answer

Treat the **issue** as a report, not as the unit of work. Add three stable objects to the Lab's existing evidence:

1. the **patch revision** (what can resolve, conflict or regress),
2. the **scenario** (a reusable behavioural reproduction that can reference many issues),
3. the **evidence-bound assertion** (a typed relationship with provenance, confidence, verification status and a
   reviewer).

Then:

- **discover cheaply** with metadata, exact signatures, BM25 and code structure;
- **explain every candidate** with a reason and a list of what is missing;
- **verify with intervention** — apply patch A to issue B's scenario, with controls — not with a similarity score;
- **promote only evidence-backed relationships** to recommendations, and leave closure, duplication and merging to
  maintainers.

Coordination overhead falls because most pairs are rejected in milliseconds, and the few that survive arrive with a
test, a reason and a named decision owner. The method does not try to understand the whole queue; it tries to make
the next review decision cheaper and better evidenced.

## The ten deliverables

| # | Deliverable | Document |
|---|---|---|
| 1 | Research summary of existing approaches | [01-existing-approaches.md](01-existing-approaches.md) |
| 2 | Issue-relationship taxonomy | [02-relationship-taxonomy.md](02-relationship-taxonomy.md) |
| 3 | Evidence and verification model | [03-evidence-and-verification.md](03-evidence-and-verification.md) |
| 4 | Proposed data schema | [04-data-schema.md](04-data-schema.md) |
| 5 | Architecture compatible with Drupal Core Lab | [05-architecture-and-reuse.md](05-architecture-and-reuse.md) |
| 6 | Candidate discovery and verification workflow | [06-workflow.md](06-workflow.md) |
| 7 | Cross-issue regression testing and scenario catalogue | [07-cross-issue-testing.md](07-cross-issue-testing.md) |
| 8 | Accessible relationship explorer | [08-relationship-explorer.md](08-relationship-explorer.md) |
| 9 | Resource-efficiency strategy | [10-resource-efficiency.md](10-resource-efficiency.md) |
| 10 | Phased implementation plan | [11-implementation-plan.md](11-implementation-plan.md) |

Supporting documents:

- [09-prioritization.md](09-prioritization.md) — recommendation types, scoring and guardrails (section 9 of the brief).
- [12-case-study-and-poc.md](12-case-study-and-poc.md) — the four-issue case study and evaluation design (section 12).
- [13-evaluation-sample.md](13-evaluation-sample.md) — the actual sampling frame: 26 snapshots, 325 pairs, 7 weak
  anchors, plus a separate 50-issue queue frame.
- [REVIEW.md](REVIEW.md) — the 90-minute review agenda and the seven decisions that unblock phase 1.
- [examples/](examples/) — JSON Schema, sample graph, scenario, compatibility matrix, pilot sample frame, decision
  record and SQLite DDL/queries.

## What the research found

1. **No mature project automates duplicate decisions broadly.** Chromium's deployed agent duplicates only when it is
   "very confident (same symptom and same trigger)"; Kubernetes, Bugzilla projects and Drupal require a person with
   tracker permission. The transferable pattern is suggestion plus a high-confidence gate, not autonomy.
2. **Text retrieval is the baseline, and it is hard to beat.** On a six-project benchmark the best method finds the
   master in the top five only 40–60% of the time; REP reaches RR@10 = 0.721 on Eclipse but generalises poorly.
   Deep models do not dominate, and 19–23% of duplicates are textually dissimilar.
3. **The strongest signals are artifacts, not words.** Crash signatures, bisection ranges, reduced test cases and
   shared reproductions identify the same failure. That is why the proposal invests in scenarios and patch-level
   evidence rather than a better similarity score.
4. **Code overlap is a prior, not a gate.** File-level overlap misleads on large files, generated code and tangled
   commits. Symbol-level overlap is better; behaviour is what establishes a fix relationship.
5. **A graph database is not required at this scale.** SQLite with FTS5 and recursive CTEs covers 1–3-hop
   questions over 10^4–10^6 edges in one file. GraphQL is an optional query interface, not a storage model.
6. **Drupal is mid-migration.** Legacy `project_issue` links are untyped URLs; GitLab work items add typed links and
   scoped labels. The adapter must read both and follow `new_url` redirects.
7. **Human verification dominates cost.** Token spend is minor compared with reviewer minutes. Precision@5, not
   corpus-wide recall, is the metric that matters.

## What is genuinely new here

Not the idea of related issues, and not a similarity search. The contributions are:

- **A three-layer taxonomy** (phenomenon, mechanism, work) with an evidence floor for each relationship, so
  "similar" cannot become "duplicate".
- **Patch-level and scenario-level nodes**, so "does A fix B?" is answerable; an issue-to-issue edge cannot answer it.
- **An evidence ladder** (E0–E5) with negative controls, independence checks and revision-bound staleness.
- **A cost-aware workflow** that gates expensive analysis on cheap signals and treats "not tested" as a first-class
  value.
- **A Lab-compatible architecture** that reuses the existing intake, status, patch, test, browser and report
  machinery instead of building a parallel system.

## What can be done immediately

These use capabilities the Lab already has:

1. **Generate the provenance graph** from existing `intake/` snapshots and `status.json` (explicit links, parent/child,
   reverse links, comment mentions). The four case issues already have the data.
2. **Report patch overlap** from existing diffs at file/hunk level. Two of the four proposals touch the same method.
3. **Build an FTS5 index** over existing titles/summaries/tags and print BM25 candidates; no model, no network.
4. **Write the shared scenario** for the error-summary link and run it on existing form-error variants.
5. **Add relationship activities** to the resource ledger and record a baseline.

These are described in [11](11-implementation-plan.md) §11 and [05](05-architecture-and-reuse.md) §10.

A read-only prototype now implements provenance, patch overlap and a first PHP symbol/inheritance pass for the 26
cached snapshots: [`scripts/relationships.mjs`](../../scripts/relationships.mjs), with
[usage and limits](../../tools/relationships/README.md). It is unreviewed, writes only to `.lab-cache/`, and makes no
behavioural or root-cause claim.

## The four-issue case study

The case is deliberately ambiguous, which makes it useful:

| Pair | Observed | What it does **not** prove |
|---|---|---|
| #3557245 / #3589057 | Same method, overlapping lines, same unit-test file, different strategies | That both can land, or that one supersedes the other |
| #3083103 / #3557245, #3589057 | Inline handler extends the core class changed by #3083103 | That the parent change alters the child's behaviour |
| #3635418 / #3557245, #3589057 | Same user-visible failure (summary link does not reach the field), different code layer | A shared root cause |
| #3083103 / #3589057 | No explicit link in the fetched snapshots | That there is no relationship |

The methodology's job is to show these as hypotheses with reasons and unknowns, then run the checks that decide
them. It must not assume a single root cause. See [12](12-case-study-and-poc.md).

## Design decisions to review

| Decision | Proposal |
|---|---|
| Unit of work | Issue + patch revision + scenario + evidence-bound assertion |
| Duplicate policy | Recommend only; a maintainer confirms; never auto-close |
| Storage | JSONL canonical, SQLite disposable, no service |
| Discovery | Metadata → FTS5/BM25 → code → behaviour; embeddings/LLM optional and measured |
| Verification | E5 intervention with baseline/own-fix/control; human review |
| Interface | Static, build-time HTML; tables first; graph optional and never the only representation |
| First corpus | Issues already in the Lab, then a bounded queue sample |
| Model use | None in phase 1 |

The full decision list is in [11](11-implementation-plan.md) §1.

## How to read this in 15 minutes

1. This page.
2. [02](02-relationship-taxonomy.md) — the vocabulary and why "duplicate" is a conclusion.
3. [03](03-evidence-and-verification.md) — the evidence ladder and controls.
4. [06](06-workflow.md) — the eight stages and the worked example.
5. [07](07-cross-issue-testing.md) — the n×m matrix and the scenario catalogue.
6. [13](13-evaluation-sample.md) — what can actually be measured with the Lab's current inventory.
7. [REVIEW.md](REVIEW.md) — the decisions and the phase 1 go/no-go.
8. [11](11-implementation-plan.md) — what starts first and what waits.

## Sample data

- [`examples/cluster-form-errors.json`](examples/cluster-form-errors.json) — 25 nodes, 10 assertions and 10 evidence
  records built from the four public issues and their diffs. It demonstrates provenance, overlap, inheritance,
  shared tests and a symptom hypothesis, with mixed statuses. **It is structural, not reported evidence.**
- [`examples/issue-relationship.schema.json`](examples/issue-relationship.schema.json) — JSON Schema 2020-12.
- [`examples/scenario-form-error-summary-link.json`](examples/scenario-form-error-summary-link.json) — a reusable
  scenario referencing all four issues, with no results yet.
- [`examples/compatibility-matrix.json`](examples/compatibility-matrix.json) — a plan with every cell `not_tested`,
  which is the honest starting state.
- [`examples/schema.sql`](examples/schema.sql) and [`examples/queries.sql`](examples/queries.sql) — SQLite build and
  bounded queries.

## Not verified

- The prototype's output is unreviewed; it covers provenance, file/hunk overlap, PHP symbols and inheritance only.
- No cross-patch run has been executed; every matrix cell is unknown.
- No human evaluation or inter-rater agreement has been measured.
- No screen-reader pass has been done on the proposed interface (it is not built).
- Drupal's migration state is time-sensitive; field names and label schemes must be re-checked before implementation.
- The cost figures in [10](10-resource-efficiency.md) are planning assumptions, not measurements.

## What is being asked

1. Review the taxonomy and the evidence floor — especially the rule that `duplicate_of` needs a maintainer decision.
2. Confirm the duplicate policy (recommend, never close).
3. Choose the first scope: Lab-evaluated issues only, or a bounded queue sample.
4. Nominate a maintainer and an accessibility reviewer for the case study.
5. Approve or reject phase 1 (deterministic provenance + code overlap) before any larger build; the agenda and
   record are in [REVIEW.md](REVIEW.md) and [review-decisions.json](examples/review-decisions.json).
6. Confirm that phase 1 uses no model.

If the answer is "not yet", the cheap parts (provenance graph, patch overlap, FTS5) still produce a useful report
without committing to the architecture.
