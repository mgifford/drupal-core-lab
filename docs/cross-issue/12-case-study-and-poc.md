# Case study and proof-of-concept design

**Status:** proposal for review. The four issues are a case study, not a verdict.
**Purpose:** define the initial cluster, the known-truth sample, the evaluation arms and the criteria for deciding
whether the methodology generalises.
**Companion documents:** [workflow](06-workflow.md), [cross-issue testing](07-cross-issue-testing.md),
[resource efficiency](10-resource-efficiency.md).

## 1. What the case study is for

The reviewer's question was concrete:

> Does the proposed fix for one of these issues also resolve the others?

The case study tests whether the method can answer that question **with evidence**, and whether it can say "not
known" without pretending otherwise. It is not an investigation of the four issues; that work is happening
separately. It uses only the public metadata, diffs and test locations already fetched into the Lab.

The four issues must **not** be assumed to share a root cause. The interesting outcome is the pattern of partial
overlap: same method, different method, same test file, different layer, no explicit link.

## 2. The initial cluster at a glance

| | [#3635418](https://www.drupal.org/project/drupal/issues/3635418) | [#3557245](https://www.drupal.org/project/drupal/issues/3557245) | [#3589057](https://www.drupal.org/project/drupal/issues/3589057) | [#3083103](https://www.drupal.org/project/drupal/issues/3083103) |
|---|---|---|---|---|
| Title | Inline form error summary link is broken on textarea/textfield widgets | Use `#attributes['id']` instead of `#id` to create a link anchor | `setErrorByName` uses wrong path to link | Programmatically associate error messages with inputs |
| Status | Needs work | Needs work | Postponed (needs info) | Needs work |
| Component | `text.module` | `inline_form_errors.module` | `inline_form_errors.module` | `forms system` |
| Proposal | MR [!17698](https://git.drupalcode.org/project/drupal/-/merge_requests/17698) at `6da2b96f` | MR [!16520](https://git.drupalcode.org/project/drupal/-/merge_requests/16520) at `4627ee34` | MR [!16017](https://git.drupalcode.org/project/drupal/-/merge_requests/16017) at `8c583cd9` | MR [!15692](https://git.drupalcode.org/project/drupal/-/merge_requests/15692) at `ed60e948` |
| Files | `TextareaWidget`, `TextfieldWidget`, `TextFieldTest` | `inline_form_errors/FormErrorHandler`, unit test | Same file + `getErrorElementId()`, unit test | Core `FormErrorHandler`, render elements, templates, tests |
| Approach | Return the field value element from `errorElement()` | Prefer the rendered `#attributes['id']` | Resolve the field wrapper for widgets | Add programmatic error association (ARIA/templates) |

Facts from the fetched revisions (not conclusions):

- !16520 and !16017 replace the **same lines** of `FormErrorHandler::displayErrorMessages()` with different
  strategies. That is an `overlaps_patch` candidate at E2.
- !15692 changes the **parent class** that the inline handler extends. That is `architecturally_coupled` at E2.
- !17698 changes the text widgets' `errorElement()`, not `FormErrorHandler`. It is a different code layer.
- #3635418 mentions #3557245 and #3589057 in comment 5; #3557245 mentions #3589057 in comment 13; #3083103 mentions
  #3557245 in comment 80.
- **No explicit link connects #3083103 and #3589057** in the fetched snapshots. A method that only reads tracker links
  would miss the pair; a method that only reads file overlap would miss #3635418.

```mermaid
flowchart LR
    accTitle: Candidate relationships among the four form-error issues
    accDescr: Two proposals replace the same method and are candidates for overlap. A third changes the parent class they inherit from. A fourth changes text widgets and shares the symptom but not the code. Solid lines are provenance, dashed lines are hypotheses with the evidence grade shown.
    I1["#3635418<br/>text widgets"] -.->|"similar symptom? E1"| I2["#3557245<br/>#attributes id"]
    I1 -.->|"mentions E0"| I3["#3589057<br/>wrapper path"]
    I2 ---|explicit related E0| I3
    I2 -.->|"same method / hunk E2"| I3
    I4["#3083103<br/>core association"] -.->|"inheritance E2"| I2
    I4 -.->|"inheritance E2"| I3
```

**Structured alternative to the diagram.** The candidate links are:

| From | To | Candidate type | Evidence |
|---|---|---|---|
| #3557245 | #3589057 | `overlaps_patch`, `shares_api` | E2: same method and hunk; same `#id`/`#attributes` properties |
| #3635418 | #3557245 | `similar_symptom` | E1: same user-visible failure, different code layer |
| #3635418 | #3589057 | `similar_symptom` (weaker) | E1 plus a comment mention |
| #3083103 | #3557245, #3589057 | `architecturally_coupled` | E2: child class extends the changed parent |
| #3635418 | #3557245, #3589057 | `references` | E0: comment 5 |
| #3083103 | #3557245 | `references` | E0: comment 80 |
| #3083103 | #3589057 | none found | No explicit link; a possible missed relationship |

## 3. Known-truth sample

Evaluation needs labels that are not derived from the same signal being evaluated. The sampling frame, actual inventory counts and labelling protocol are in [13-evaluation-sample.md](13-evaluation-sample.md). In the pilot, that means the 26 issues with full snapshots, 325 possible pairs and only 7 provenance anchors — not a 50-issue random sample. The known-truth sample has four parts:

### 3.1 Positive pairs

| Source | Strength | Caveat |
|---|---|---|
| Historical duplicates (`Closed (duplicate)`) | Strong, if the canonical target is recorded | The status can be wrong; some duplicates are stale |
| Explicit related links | Weak positive | A link means someone thought they were related, not that they are |
| Verified cross-patch results (A fixes B's scenario) | Strongest | Expensive; only a few in the first round |
| Maintainer-confirmed relationships | Strong | Requires human time; use for calibration, not bulk labels |

The fetched #3083103 record lists #3002249 and #3590902 as closed duplicates, but the snapshot does not record the
canonical target. Resolve the target from the issue or the duplicate comment before using either as a positive.

### 3.2 Negative pairs

- Random pairs from the same component, with no text, code, test or scenario overlap.
- Pairs with disjoint changed symbols and different scenarios.
- Pairs reviewed as `independent_of` with a reason.

Negatives are harder than positives: two issues can be "not duplicates" and still share a component. The label
should record **which relationship is absent**, not a generic "unrelated".

### 3.3 Hard cases

| Case | Example | Why it matters |
|---|---|---|
| Similar symptom, different code | #3635418 vs #3557245 | Tests whether the method avoids a text-only false positive |
| Shared code, different behaviour | Two patches touching the same method but fixing different paths | Tests whether code overlap is over-trusted |
| Shared behaviour, different code | #3083103 vs the inline link fixes | Tests whether the method finds mechanism-level coupling |
| Overlapping patches, unknown compatibility | !16520 vs !16017 | Tests the difference between textual and behavioural conflict |
| Shared test file, different test methods | !16520 vs !15692 | Tests whether test-file overlap is treated as weak |
| No explicit link, real relationship | #3083103 vs #3589057 | Tests missed-relationship recall |

### 3.4 Labelling protocol

- Two raters label each pair independently: `0` unrelated, `1` weak/same area, `2` supported relationship, `3`
  verified relationship, plus the relationship type and a one-line reason.
- A third rater resolves disagreements on the `2`/`3` boundary.
- Report Cohen's κ; below ~0.6 means the label schema is too vague.
- Raters must not see the method's score. They may see the issue text and diffs.
- A pair labelled from a discovery signal is not a valid label for that signal's evaluation (no leakage).

## 4. Clusters for generalisation

The form-error cluster is the initial case. Three more clusters test different relationship shapes, using issues the
Lab already tracks. They are chosen for variety, not to prove a point.

| Cluster | Issues (examples from the Lab) | Relationship shape being tested |
|---|---|---|
| **Form errors** | #3635418, #3557245, #3589057, #3083103, #3619127, #3619387, #3604037 | Overlapping patches, shared tests, symptom vs mechanism, meta/parent links |
| **Forced colours** | #3534229, #3631321, #3636987 | Shared barrier (forced-colours mode) across different components and code paths |
| **Dark mode / admin theme** | #3606655, #3627936, #3617875, #3619933 | Shared theme mechanism, visual regressions, conflicting colour fixes |
| **Forms sidebar / IFE** | #3619127, #3619387, #3604037, #3618906 | Explicit parent/meta links, shared interaction, complementary fixes |

Each cluster needs:

- a small set of labelled pairs (8–15);
- at least one pair where code overlaps but behaviour does not, if one exists;
- at least one pair where behaviour overlaps but code does not;
- at least one known duplicate or supersession, if available;
- a list of pairs a human expected the method to find but it missed.

The clusters are not assumed to be internally related. If a cluster turns out to be mostly independent issues, that
is a useful result: the method should not invent a family.

## 5. Evaluation arms

Run the same sample through five arms, adding one layer at a time:

| Arm | Inputs | What it tests |
|---|---|---|
| A | Metadata/provenance only | The baseline a contributor already has |
| B | A + FTS5/BM25 | Whether text adds useful candidates |
| C | B + code facts (file/hunk/symbol/test) | Whether code adds precision or just noise |
| D | C + embeddings (optional) | Whether paraphrase recall improves |
| E | D + LLM rerank/extract (optional) | Whether the model earns its cost |

Each arm produces a ranked list of at most 20 candidates per issue, with reasons. The evaluation uses the same issue
set, the same labels and the same cut-offs.

## 6. Metrics

| Metric | Definition | Target (first release) |
|---|---|---|
| **Precision@5** | Of the top five candidates, the fraction labelled `2` or `3` | Beat the metadata baseline by an agreed margin; ≥ 0.6 is a reasonable aim, not a promise |
| **Recall@20** | Of the labelled positives, the fraction that appear in the top 20 | Report; do not optimise at the cost of precision |
| **Missed hard cases** | Hard cases not found at any rank | Inspect each miss; a pattern is more useful than a number |
| **False-promotion rate** | Verified relationships later reversed | < 1 in 5 |
| **Reviewer time** | Minutes to assess five candidates | Under 5 minutes |
| **Time to first useful** | Time from opening an issue to finding an actionable pair | Under 2 minutes |
| **Cost per accepted relationship** | CPU + tokens + human minutes | Lower than the manual baseline |
| **Calibration** | Predicted band vs observed correctness | Within one band; no "high" that is usually wrong |
| **Coverage** | Known positives with at least one candidate | Report by cluster |

Do not aggregate across clusters without showing the per-cluster result; a good form-error result can hide a bad
forced-colours result.

## 7. Human evaluation

Recruit 3–5 contributors, including at least one maintainer and, if possible, a screen-reader user.

Protocol:

1. Give each participant two issue pages: one with the relationship view and one without.
2. Ask them to decide what to review next and why.
3. Record time, confidence and the evidence they actually used.
4. Ask: was the "why" understandable? Was anything misleading? What was missing? Would you open this page again?
5. Do not prompt them toward the "right" answer.

A short questionnaire (5-point Likert plus free text) is enough. The accessibility pass is separate: keyboard,
screen reader, 400% zoom, forced colours, no JavaScript.

## 8. Proof-of-concept sequence

1. Freeze the snapshots and record the exact revisions.
2. Build the deterministic graph for the four issues and the three comparison clusters.
3. Label 200 pairs across the P1 census and, once fetched, G1 (two raters; see [13](13-evaluation-sample.md)).
4. Run arms A–C; record precision@5, recall@20 and reviewer time.
5. Run one cross-patch experiment for !16520 vs !16017, and one for !15692 vs !16520, with controls.
6. Build the explorer page for the four issues.
7. Human evaluation and accessibility pass.
8. Decide on arm D/E, on the scope of phase 2, and on whether the method reduces effort.
9. Publish a short report with the raw counts, the limitations and the misses.

## 9. What would count as success

- At least one real "A fixes B" or "A conflicts with B" result that a maintainer finds useful and that was not
  obvious from the tracker.
- Reviewers can explain why a candidate was shown without opening the JSON.
- The method does not recommend closing or duplicating anything on similarity alone.
- The top five are better than the metadata baseline, and the misses are understood.
- The cross-patch result is reproducible from its recorded revisions.
- The page passes the accessibility acceptance tests.
- The cost per accepted relationship is lower than the current manual process, or the qualitative value is clearly
  worth the cost.

## 10. What would count as failure

- Reviewers ignore the page because the candidates are obvious or wrong.
- The method finds only pairs that were already explicitly linked.
- Code overlap produces large numbers of false positives on shared files.
- A "verified" relationship is reversed within a month.
- The cross-patch runner cannot reproduce its own results.
- The page is inaccessible or unusable at zoom.
- The work adds coordination overhead without reducing it.

A failure is informative if it identifies which layer caused it. The evaluation should report the failure mode, not
just the score.

## 11. Threats to validity

| Threat | Effect | Mitigation |
|---|---|---|
| Small sample | Wide uncertainty | Report counts, not just percentages; avoid strong claims |
| Selection bias | The Lab's issues are accessibility-heavy | Include a non-accessibility cluster if possible |
| Label leakage | The method looks better than it is | Raters do not see scores; labels from issue text/diffs |
| Duplicate status errors | False positives in the ground truth | Resolve canonical targets; mark uncertain labels |
| Temporal drift | Patches and core move during the study | Freeze revisions; report the date |
| Rater fatigue | Inconsistent labels | Short sessions; κ check; adjudication |
| Drupal migration | Metadata shape changes mid-study | Record the schema used; re-check the adapter |
| Single evaluator | Overfitting to one person's judgement | Multiple raters; publish disagreements |

## 12. Open questions

1. How many labelled pairs are enough to choose between arms? 200 is a start; a difference of a few points will not
   be detectable.
2. Should the comparison clusters be chosen before seeing the results? Yes, to avoid cherry-picking.
3. Who are the human evaluators, and how is their time compensated?
4. Is a screen-reader user available for the accessibility pass, or is the claim limited to a manual keyboard/zoom
   review plus a synthetic tree check?
