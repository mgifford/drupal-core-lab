# Cross-issue regression testing and the scenario catalogue

**Status:** proposal for review.
**Purpose:** define how to test whether patch A fixes issue B, partially addresses C, regresses D, or works with
another patch — without running every combination — and how to keep the resulting tests as reusable knowledge.
**Companion documents:** [workflow](06-workflow.md), [evidence](03-evidence-and-verification.md),
[data schema](04-data-schema.md), [implementing it in the Lab](05-architecture-and-reuse.md).

## 1. The shift

Traditional issue testing asks one question:

> Does patch A make issue A's reproduction pass?

Cross-issue testing asks a matrix of questions:

| Question | Test |
|---|---|
| Does patch A fix issue B? | Run B's scenario on A |
| Does patch A partially address issue C? | Run C's scenarios on A; record which flip |
| Does patch A regress issue D? | Run D's scenario, which passes on baseline, on A |
| Do A and B work together? | Apply both; run both scenarios and a regression set |
| Does one patch make another unnecessary? | Compare scenario coverage and unique behaviour |
| Can several issues share a fixture? | Run the same scenario against each patch |
| Can an existing test be reused? | Prefer the scenario that already exists over a new one |

The unit changes from "the issue's test" to **the scenario**, which can reference many issues and many patches.

## 2. The matrix, not the power set

For `n` patches and `m` scenarios, the base matrix is `n × m` runs. It answers the reviewer's question directly and
grows linearly in each dimension.

The dangerous version is the power set: every subset of patches, `2^n` combinations. It is unnecessary because most
patches touch disjoint code and most pairs have no predicted interaction.

| Approach | Runs for 4 patches / 4 scenarios | When |
|---|---|---|
| Each patch, its own scenario | 4 | Always |
| Full cross matrix | 16 | Small cluster, shared code |
| Pairwise combinations | 6 pairs × 4 scenarios = 24 | Predicted interactions |
| All subsets | 15 × 4 = 60 | Never for a first pass |

The proposal uses:

1. **The diagonal:** each patch against its own scenario (the baseline fix test).
2. **The cross matrix:** each patch against every *canonical* scenario in the cluster (one per issue at first).
3. **Predicted pairs:** combinations only for pairs with a code, test, dependency or conflict signal.
4. **Depth cap:** at most two patches in a stack for phase 1; three only for a verified dependency chain.

## 3. Selecting meaningful combinations

### 3.1 Signals that justify a pair

| Signal | Why it predicts interaction |
|---|---|
| Same symbol or overlapping hunk | The patches may compete for the same code |
| Same new helper/function name | Competing implementations of one idea |
| One patch changes a parent class/interface used by the other | Behaviour may change transitively |
| Same scenario or fixture | The behaviours meet at the same user interaction |
| A test from one fails on the other | Direct evidence of incompatibility or incompleteness |
| A stated dependency ("after #X") | Ordering matters |
| One patch is a strict superset of the other's files | Redundancy or partial supersession |
| Same generated artifact (CSS, JS build) | Mechanical conflict or drift |

If none of these holds, do not combine. A shared component or a shared WCAG criterion is not enough.

### 3.2 Signals that justify skipping

- Disjoint changed symbols and no shared scenario.
- Docs-only, test-only or translation-only changes with no behavioural claim.
- One patch is already merged and the other is rebased on it (test the rebased state, not the old pair).
- The pair has been reviewed as `independent_of` with a reason.
- The scenario is not a reproducer on baseline (it cannot show a fix).

### 3.3 Selection pseudocode

```text
plan(cluster):
  baseline = pin(core_commit)
  scenarios = one canonical scenario per issue in cluster
  runs = []

  for issue in cluster:
    runs += run(issue.patch, issue.scenario)

  for pair (A, B) in predicted_pairs(cluster):       # signals above
    runs += apply_check(A.patch, B.patch)
    for s in [A.scenario, B.scenario]:
      runs += run(A.patch, s)
      runs += run(B.patch, s)
    if apply_check(A, B) is clean:
      runs += run(A.patch + B.patch, A.scenario)
      runs += run(A.patch + B.patch, B.scenario)

  runs = dedupe(runs, key = scenario_hash + patch_sha + base_sha)
  runs = cap(runs, per_issue = 12, per_pair = 6)
  return runs
```

The cap is a budget, not a law. When it bites, keep the runs that discriminate between hypotheses, not the ones that
repeat a known result.

## 4. Baselines and controls

A result is only interpretable against controls.

| Control | Purpose | If it fails |
|---|---|---|
| Baseline fails the scenario | The scenario reproduces the bug | The scenario is not a reproducer; report that, not "not fixed" |
| Own patch passes the scenario | The patch does what it claims | The patch or the scenario is wrong; investigate before cross-testing |
| Unrelated patch does not pass | The pass is specific, not environmental | The scenario is flaky or too weak; do not use it for a cross claim |
| Regression set passes with each patch alone | The patch is safe on known behaviour | Record the regression before combining |
| Regression set passes with both | The combination is safe on the tested set | Record a behavioural conflict or regression, with the failing test |

A clean `git apply` is **not** a behavioural control. It says the text merged, not that the behaviour is correct.
Record application status separately from behaviour.

**Cross-apply means patch A on B's baseline, not on B's own fix.** Applying A on top of B's patched tree answers the
combination question; it does not answer "does A fix B?". The two runs have different stacks and must be recorded
separately.

## 5. Interpreting a cell

For scenario `S` and patch `P`:

| Baseline `S` | With `P` | Interpretation | Status |
|---|---|---|---|
| fail | pass | `P` fixes `S` (subject to controls) | `resolves` candidate → verified after review |
| fail | fail | `P` does not fix `S`; the cause may be different or `P` incomplete | Keep the question open; do not say "unrelated" |
| pass | pass | `S` is not a reproducer for `P`; useful as a regression guard | `compatible` evidence if `P` was expected to affect it |
| pass | fail | `P` regresses `S` | `regresses`, high severity |
| error | any | Environment, fixture or patch application problem | Exclude from conclusions; record the error |
| not run | any | Unknown | Never display as pass or fail |

Two nuances:

- **A fix that does not fix B does not disprove a shared cause.** The patch may address one manifestation. The
  relationship type should be left `supported` or `under_verification`, not `contradicted`, unless a control was
  designed to test the cause.
- **A scenario can pass for the wrong reason.** Check that the assertion still evaluates the behaviour, not a
  selector that no longer exists. A scenario that passes on baseline after a refactor is stale.

## 6. Partial fixes and supersession

For a patch `A` and issue `B` with scenarios `B1..Bn`:

- `partially_resolves` when `A` flips a named subset and the rest remain failing.
- `resolves` when all of `B`'s verified scenarios pass with `A`.
- `partially_supersedes` when `A` covers some of `B`'s scenarios and `B`'s patch still has unique value.
- `supersedes` when `A` covers all verified scenarios and `B`'s patch adds no scenario that `A` does not pass.

The scope comparison is the evidence. It must list:

- scenarios that flip with `A` alone;
- scenarios that only pass with both;
- scenarios that fail with both;
- acceptance criteria in `B` that have no scenario yet.

"Supersedes" without that list is an opinion.

## 7. Recording a run

Every run records:

```json
{
  "run_id": "run:sha256:...",
  "scenario": "scenario:form-error-summary-link",
  "scenario_revision": "sha256:...",
  "issue": "issue:3589057",
  "patch": "patch:mr!16017@8c583cd9",
  "base": "drupal-core@11.x:9f2c1a7",
  "stack": ["patch:mr!16017@8c583cd9"],
  "apply": "clean",
  "baseline_result": "fail",
  "result": "pass",
  "regression_result": "pass",
  "environment": { "browser": "chromium 141", "php": "8.3.14", "recipe_sha256": "..." },
  "controls": ["baseline-fails", "own-patch-passes"],
  "limitations": ["Chromium only", "No screen reader"],
  "artifacts": ["trace.zip", "a11y-tree.json"]
}
```

The run is evidence (E3 or E5). It is content-addressed and immutable. Re-running creates a new record.

## 8. Isolation, cost and flakiness

- **Fresh tree per combination.** Reuse the Lab's worktree setup, but revert the foreign patch and verify no tracked
  changes before the next run.
- **Snapshot the database/fixture** before a destructive step; reset to the snapshot between combinations.
- **Cache by key.** `(scenario hash, patch sha, base sha, environment hash)`; a changed ingredient is a new run.
- **Repeat failures.** A single failure may be flaky. Repeat at least twice before calling a regression; record both.
- **Bound wall-clock time.** A combination that cannot run in the budget is `blocked`, not "failed".
- **Stop early.** If baseline does not fail, stop; if the own-patch control fails, stop; if the combined apply fails,
  record the textual conflict and skip the behavioural runs.

## 9. The scenario catalogue

A scenario is reusable knowledge about the software, not an artifact attached to a closed issue.

### 9.1 Required fields

| Field | Purpose |
|---|---|
| Stable id | `scenario:form-error-summary-link`; never derived from an issue number |
| Description | One sentence a reviewer can understand |
| Reproduction steps | Given/When/Then, specific enough to run |
| Required fixture | Content type, fields, modules, recipe, data |
| Relevant components | Tracker components and code paths |
| Assertions | Observable outcomes, not implementation names |
| Related issues | Many-to-many; the reason for each link |
| Applicable patches | Patch ids and revisions tested |
| Before/After results | Baseline and each patch/combination, with evidence |
| Evidence | Run ids, traces, screenshots, accessibility trees |
| Known limitations | Browsers, AT, fixtures, behaviours not covered |
| Standards | WCAG/ACT/ARIA/HTML mappings, with provenance |
| Status | `draft`, `active`, `regression-guard`, `obsolete` |
| Revision | Hash of the scenario content; changing it invalidates old results |

### 9.2 Lifecycle after the issue closes

- When the issue is fixed, keep the scenario and mark it `regression-guard`.
- Run it against core `main` on a schedule if it is cheap; a failure is a regression signal, not a reopened issue.
- If the feature is removed, mark it `obsolete` with the commit that removed it. Do not delete the history.
- If the scenario is superseded by a better one, link `superseded_by` and keep both.

This is the difference between a test attached to a closed issue (lost) and a test that documents a behaviour of the
software (reusable).

### 9.3 Generating Markdown and HTML

Store scenarios as JSON (or YAML that compiles to the same shape). Generate:

- `SCENARIO.md` for the repository and issue reports;
- `scenario.html` with a caption, scoped headers and a text summary for the static site;
- the compatibility matrix from run records, not from prose.

The existing `scripts/run-readmes.mjs` and the Lab's report generators are the model: canonical data first, generated
prose second, `--check` in CI to catch drift.

## 10. Worked matrix layout

For four patches and one scenario each, the matrix might look like this. Cells are filled from run records; `?` is
unknown and must not be rendered as a pass.

| Patch (row) \ Scenario (column) | #3635418 text widgets | #3557245 attributes id | #3589057 wrapper path | #3083103 ARIA association |
|---|---|---|---|---|
| MR !17698 (3635418) | own | ? | ? | ? |
| MR !16520 (3557245) | ? | own | ? | ? |
| MR !16017 (3589057) | ? | ? | own | ? |
| MR !15692 (3083103) | ? | ? | ? | own |

The code-overlap evidence predicts that the !16520/!16017 pair is the first to test. The other cells are lower value
until a shared scenario exists.

### 10.1 Compatibility cells

| Cell state | Meaning |
|---|---|
| `not_tested` | No run; show as unknown |
| `apply_conflict` | The patches do not apply together; behavioural compatibility unknown |
| `applied_not_tested` | They apply, but no behaviour was run; do **not** call compatible |
| `passes` | Both scenarios and the regression set pass together |
| `regression` | A scenario that passed alone fails in combination |
| `blocked` | Environment or fixture problem; no conclusion |

## 11. Example scenario

[`examples/scenario-form-error-summary-link.json`](examples/scenario-form-error-summary-link.json) defines a
black-box scenario that references all four issues without claiming they share a cause. It is `draft` and has no
results; that is honest. The structure is the deliverable, not a fabricated pass.

## 12. Measures

- **Reuse:** scenarios used by more than one issue or patch.
- **Yield:** cross runs that changed a conclusion (found a fix, regression or conflict) divided by runs executed.
- **Waste:** runs that repeated a cached result or tested a pair with no predicted interaction.
- **Flakiness:** disagreement between repeats.
- **Cost per conclusion:** runs and minutes per `resolves`/`regresses`/`conflicts_with` finding.

A matrix that is mostly `?` is not a failure; it is a map of what is not known. The failure is rendering `?` as a
pass.

## 13. Open questions

1. Should every issue get a canonical scenario, or only issues where a relationship is suspected? The latter is
   cheaper but makes cross-testing reactive.
2. How many browsers/AT combinations are enough for a cross-issue claim? One for a candidate, the issue's coverage
   matrix for a verified claim.
3. Can a failed cross-test be used to *reject* a relationship, or only to reject a specific fix? The evidence model
   says the latter unless the test was designed as a causal control.
4. Who owns a scenario after the issue closes? A component maintainer or the accessibility team, not the original
   reporter.
