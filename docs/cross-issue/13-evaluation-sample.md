# Evaluation sampling frame and labelling protocol

**Status:** proposal for review.
**Purpose:** replace the earlier "50 issues / 200 pairs" assumption with a frame grounded in what the Lab actually
has, and define how pairs are selected, labelled and reported.
**Companion documents:** [case study](12-case-study-and-poc.md), [review agenda](REVIEW.md),
[resource efficiency](10-resource-efficiency.md), [pilot sample JSON](examples/sample-frame.json).

## 1. What changed from the earlier plan

The [case study](12-case-study-and-poc.md) proposed a 50-issue sample. The inventory on 2026-12-01 found:

| Inventory | Count | What it supports |
|---|---|---|
| Issue folders | 58 | Everything the Lab has touched |
| `status.json` records | 45 | Current status, component and tags |
| Full intake snapshots | 26 | Machine-readable issues, comments, related links and diffs |
| Issues with a patch in the Lab | 36 | Code and patch evidence |
| Explicit/comment provenance pairs among snapshots | 7 | Weak positive anchors |
| Issues with *Closed (duplicate)* status | 3 | Duplicate anchors, but the canonical targets are not recorded |
| Issues tagged `Accessibility` | 43 of 45 | A strong selection bias |

A 50-issue random sample does not exist in the Lab. The pilot is therefore a **census of the 26 snapshots**, not a
sample, and it cannot support queue-wide prevalence claims. A separate 50-issue queue sample is defined for
generalisation, but it is not the first step.

## 2. Frames

### 2.1 Frame P1: pilot snapshot census

- **Population:** all 26 issues with `.lab-cache/sources/<nid>/snapshot.json`.
- **Why:** they already contain the four case issues, their related links, comments and diffs. No network is needed.
- **Strata** (from component, title and tags):

| Stratum | Count | Examples |
|---|---|---|
| `form_errors` | 9 | #3083103, #3557245, #3589057, #3635418, #3619127, #2848307 |
| `forced_colors_contrast` | 4 | #3534229, #3636987, #3636990, #3637246 |
| `closed_or_duplicate` | 2 | #3458272 (fixed), #3640810 (duplicate) |
| `other` | 11 | #2942404, #2951317, #3466040, #3606655, #3630425 |

- **Pair pool:** 26 choose 2 = **325** unordered pairs.
- **Provenance anchors:** 7 pairs, listed in the [sample frame](examples/sample-frame.json). They are not a recall
  benchmark: a tracker link or a mention is not proof of a technical relationship.
- **Duplicate anchors:** #3640810 is in the snapshot census; #3087389 and #3273806 are status-only. All three have
  **no recorded canonical target**, so they cannot be used as positive pairs until the target is resolved.
- **Limit:** 43 of 45 status issues are tagged `Accessibility`, and 17 are Admin theme. P1 measures instrumentation
  quality on a biased cluster, not how the method performs across the core queue.

**How the frame was generated (2026-12-01, read-only):**

1. Read every `reports/issues/*/status.json` and every `.lab-cache/sources/*/snapshot.json`.
2. Normalize the status code to an integer (the snapshots mix `"3"` and `3`).
3. Classify each snapshot in this priority order: closed/duplicate, form-error, forced-colours/contrast, Admin theme,
   other.
4. Derive provenance pairs from each snapshot's `related[].how` and comment `#N` references.
5. Count `26 choose 2 = 325` possible pairs.
6. Write [`examples/sample-frame.json`](examples/sample-frame.json). No network, no model, no labels.

The 19 `status.json` issues without a snapshot can be fetched to extend P1 to 45. That is decision D1 in the
[review agenda](REVIEW.md), not an assumption.

### 2.2 Frame G1: queue sample

- **Population:** Drupal core `project_issue` nodes (`field_project=3060`) created or changed in the 18 months before
  the fetch date.
- **Exclusions:** security/private issues, support requests, documentation-only changes, empty issue bodies, and
  non-core projects. A private security issue must never enter the graph (`AGENTS.md` rule 16).
- **Strata:** form/inline/text components; Admin theme and theme system; all other components. Within each, keep a
  mix of open and closed.
- **Selection:** deterministic, not "first 50":

```text
eligible = [issue for issue in window if not excluded]
for each stratum:
    ranked = sorted(eligible_in_stratum, key = sha256(seed + ":" + nid))
    take round(50 * len(stratum) / len(eligible))
fill any shortfall from the next stratum by the same hash order
```

- **Fetch policy:** single-threaded, user agent, cached, follow `new_url` for migrated queues, record the exact
  fetch date and schema (legacy `project_issue` or GitLab work item).
- **Why 50:** it is large enough to include several components and duplicates, small enough to fetch and label
  without a queue-wide crawl. It is not a statistical power calculation.

### 2.3 Frame H: hard cases

A small, deliberately chosen set from the [case study](12-case-study-and-poc.md) §3.3:

- similar symptom, different code;
- shared code, different behaviour;
- shared behaviour, different code;
- overlapping patches with unknown compatibility;
- shared test file, different test methods;
- no explicit link, possible real relationship.

Hard cases are labelled separately and reported separately. They are not mixed into the precision estimate without
a note, because they are selected to be difficult.

## 3. Building the 200 labelled pairs

The 200 pairs are **not** 200 random pairs from 325. They are stratified to answer two different questions.

| Stratum | Pairs | Question |
|---|---|---|
| Top-ranked candidates (ranks 1–5 per issue) | 80 | Would a reviewer act on what the page shows first? |
| Mid-ranked candidates (ranks 6–20) | 40 | Does the ranking fall off sensibly? |
| Low-ranked or random non-candidates | 40 | Does the method miss things? How noisy is the long tail? |
| Hard cases | 40 | Does the method handle the cases that matter? |

Rules:

- De-duplicate; a hard case that is also a top candidate is counted once.
- Cap each issue at roughly 15 pairs to reduce clustering.
- Include at least 20 pairs from different components with no text/code overlap, as negative controls.
- Sample within each stratum by `sha256(seed + ":" + min(nidA,nidB) + ":" + max(nidA,nidB))`, not by convenience.
- Record the arm and rank that produced the pair; the rater does not see them.

If the pilot cannot supply 200 distinct pairs (325 total is close), the shortfall is filled from G1 after it is
fetched, and the report says which frame each pair came from.

## 4. Label schema

| Label | Name | Definition | Example |
|---|---|---|---|
| 0 | **Unrelated** | No shared required outcome, code path, test or fix effect beyond a generic component or criterion | Two Admin theme issues, one about focus colour and one about a missing label |
| 1 | **Weak / same area** | Shared component, wording or WCAG criterion, but no evidence of a shared cause or a work relationship | Both cite WCAG 4.1.2, different controls and fixes |
| 2 | **Supported relationship** | A specific relationship type with E2/E3 evidence: same symbol/hunk, shared scenario, shared test, inheritance coupling | Two patches replace the same method |
| 3 | **Verified relationship** | E4/E5 plus review, or a maintainer-confirmed duplicate with a scope comparison | Patch A makes issue B's scenario pass, with controls |

Rules:

- Label the **pair**, then the **type** and **direction** separately. "Similar symptom but not the same cause" is a
  valid 2 for `similar_symptom` and a 0 for `duplicate_of`.
- A rater must cite the evidence: comment id, file/symbol, test, scenario or run.
- "I recognise the issue" is not a label.
- If the rater cannot decide, label `?`; it is excluded from precision and counted as "unknown".
- Duplicate labels are not allowed at level 3 unless a maintainer decision is recorded; a technical equivalence is
  level 2.

### 4.1 Calibration and agreement

1. Two raters label 10 shared calibration pairs and discuss the definitions.
2. They label the remaining pairs independently; order is shuffled; arm/score hidden.
3. Report weighted Cohen's κ for the 0–3 scale. Below 0.6 means the definitions are too vague; revise and re-label
   a subset rather than proceed.
4. A third rater resolves disagreements on the 2/3 boundary. Record the disagreement, not just the final label.
5. Track time per pair; the human-minute cost is part of the evaluation.

## 5. Metrics and what the sample can support

| Metric | Definition | Reporting |
|---|---|---|
| **Precision@5** | Of the top five candidates per issue, fraction labelled 2 or 3 | Macro-average over issues, plus pooled count |
| **Precision@5 by stratum** | Same, per frame/stratum | Per cluster; do not hide a bad cluster in an average |
| **Recall@20** | Of the labelled positives, fraction in the top 20 | Only on the 7 weak anchors + any queue duplicates; label it "weak recall" |
| **False-positive rate** | Label 0 or 1 among shown candidates | Report with the threshold |
| **Reviewer time** | Minutes per five candidates | Median and range |
| **Calibration** | Predicted band vs label | Reliability table, not a single score |
| **Cost per accepted relationship** | CPU + tokens + human minutes | From the resource ledger |

**Power caveat.** 200 pairs is enough to spot a large difference between arms, not a small one. Pairs cluster by
issue, so the effective sample is smaller than 200. Report counts and Wilson intervals; do not claim statistical
significance for a few points of difference. The 7 provenance anchors are not a recall benchmark.

## 6. Prerequisites before labelling

1. **Normalize status codes.** Snapshots sometimes store `"3"` and sometimes `3`; comparisons must cast to int.
   The inventory found `"13"`, `"7"`, `"3"` in snapshots and integers in `status.json`.
2. **Freeze revisions.** Record the core commit, patch head and scenario hash for every pair; a moved head makes the
   label stale.
3. **Fetch the missing 19** if D1 chooses the 45-issue census. Do not mix fetched and unfetched issues without a
   frame label.
4. **Resolve duplicate targets** for #3640810, #3087389 and #3273806, or exclude them from positive anchors.
5. **Write one scenario** (`scenario:form-error-summary-link`) before any E5 label; without it, level 3 is
   unreachable for the form-error cluster.
6. **Record the snapshot MR, not the status MR.** During evaluation preparation on 2026-12-01, the #3083103 cache was
   refreshed with MR !7080 while `status.json` still said !15692. The prototype reports the mismatch and uses the
   snapshot. Labelling must do the same; a status record is not a revision.

## 7. Threats to validity

| Threat | Effect | Mitigation |
|---|---|---|
| Accessibility/Admin theme bias | P1 overstates performance on visual/a11y issues | Report per frame; G1 includes other components |
| Only 7 provenance anchors | Recall is barely measurable | Call it weak recall; use G1 duplicates later |
| Duplicate targets unknown | Positive anchors are missing or wrong | Resolve before labelling; mark uncertain |
| Label leakage | Raters see the signal that produced the pair | Hide arm/score; shuffle; independent labels |
| Clustered pairs | Confidence intervals too narrow | Cap pairs per issue; report design effect caveat |
| Temporal drift | Labels describe a moved revision | Freeze revisions; date every pair |
| Drupal migration | Metadata shape changes mid-study | Record the schema; re-check the adapter |
| Rater fatigue | Inconsistent labels | Short sessions; κ check; adjudication |

## 8. What the evaluation will not settle

- Whether the method generalises to non-accessibility queues (G1 helps, but 50 issues is small).
- Whether LLMs improve precision enough to justify their cost (no model in phase 1).
- Whether the interface reduces time in a real review, as opposed to a lab task.
- Whether maintainers would accept the recommendations upstream; that is a separate human review.

## 9. Decisions for the review

- **D1:** approve P1 (26 snapshots) first, then fetch to 45, or go straight to G1.
- **D3:** accept the label scale and the evidence floors.
- **D7:** approve the read-only prototype that produces the candidate pairs for labelling.

The full agenda is in [REVIEW.md](REVIEW.md); the machine-readable frame is
[`examples/sample-frame.json`](examples/sample-frame.json).
