# #3642299: radio groups in dynamic forms

**DRAFT.** This is the entry point. It states what exists, what has been run, and what has not. Nothing here is published to drupal.org.

Issue: https://www.drupal.org/project/drupal/issues/3642299
Investigation this depends on: https://www.drupal.org/project/drupal/issues/2951317
Lab evidence for the parent: [`reports/issues/2951317/`](../2951317/SUMMARY.md)

## What this environment is

A reusable Before/After environment for radio buttons and radio groups, not a single patch test. Both sides install the same
test-only fixture module, so a difference between the frames comes from a change under test rather than from the fixture.

- **Fixture:** `lab_radios_3642299`, 13 routes under `/admin/config/development/lab-radios-3642299`, written as a patch so it
  applies identically to both sides: [`branches/3642299-shared-fixture.patch`](branches/3642299-shared-fixture.patch).
- **Scenario registry (authoritative):** [`scenarios.json`](scenarios.json) — 69 scenarios with stable IDs, each labelled
  `supported`, `diagnostic` or `uncertain` according to how well the Form API contract is established.
- **Evaluator:** [`tools/playwright/evaluate-3642299.mjs`](../../../tools/playwright/evaluate-3642299.mjs), built on
  `tools/playwright/lib/lab-run.mjs`, so every run records theme, modules, AJAX commands and announcements without the script
  asking.
- **Recipes:** `repro_3642299` (fixture only) and `repro_3642299_native` (fixture plus `enable_html5_validation`, for the
  native-validation comparison).

## Comparisons registered

| Slug | Before | After | Purpose |
|---|---|---|---|
| `3642299-pinned` | core `c706424d7efb` + fixture | same core + fixture, no candidate | The investigation baseline. Both sides are the same production code. |
| `3642299-latest` | current core `main` + fixture | same | Follows main; re-pin only after reviewing current-core evidence. |
| `3642299-native-validation` | pinned core + fixture, native validation on | same | Built. Answers whether the browser actually blocks the submission: it blocks a required text field and does not block a required radio group. |
| `3642299-parent-comparison` | pinned core + fixture | plus #2951317's MR !15536 at `c76e9244` | Routes a confirmed regression to the issue that caused it. Registered, not built. |

## Status in one line

Phase A is built and both baseline runs are recorded: 71 scenarios in the registry, **58 automated on both sides**, **0 side
differences**, and **14 existing defects** on standard settings (**15** with native HTML5 validation on). No candidate patch
exists, so this is an **investigation baseline**, not a fix, and no before/after improvement is claimed.

The decisive result is in the native run: the browser blocks a required text field (0 POSTs) and still submits a required
radio group (1 POST), because no radio input carries `required`.

Start with [EVIDENCE.md](EVIDENCE.md) for what the runs measured and [FINDINGS.md](FINDINGS.md) for the eight classified
findings. The exposure gaps are in [COVERAGE.md](COVERAGE.md).

## Viewer

Both frames on the isolation page, logged in, theme `default_admin`, patch stacks labelled:

![The Before and After frames on the isolation page](viewer-isolation-wide.png)

## Start it

```bash
node scripts/doctor.mjs 3642299-pinned
node tools/compare/setup.mjs 3642299-pinned
node scripts/lab-env.mjs start 3642299-pinned
node tools/playwright/evaluate-3642299.mjs 3642299-pinned --list
node tools/playwright/evaluate-3642299.mjs 3642299-pinned --scenarios=ISOLATION-001
node scripts/lab-env.mjs stop 3642299-pinned
```

## Not verified

- No real VoiceOver or NVDA pass, and no person-led keyboard pass. The lab does not run those unless asked.
- Native HTML5 submission blocking is verified only for the site-wide, deprecated `enable_html5_validation` setting, in
  Chromium, against a control: see the `3642299-native-validation` run in [EVIDENCE.md](EVIDENCE.md).
- Field widgets (`/widgets`) are not registered: they need recipe configuration and are a later phase. They are recorded as
  not tested, never as passed.
- Contributed modules (Webform, Conditional Fields, Better Exposed Filters) are out of scope for the primary environment.
- Themes other than the one each run records, and the child issues #3641190 (fieldgroup CSS) and #3083103 / #3243173 (error
  linking), are not touched by this environment.

## Drafts awaiting a person (nothing posted)

Ordered by how urgent they are, not by size. The parent-issue one goes first because a reviewer is waiting there.

- [COMMENT-DRAFT-2951317.md](COMMENT-DRAFT-2951317.md) — **highest priority.** The comment routing the required-attribute
  finding and the native control to #2951317, where an open merge request is waiting on evidence (118 words).
- [ISSUE-SUMMARY-DRAFT.md](ISSUE-SUMMARY-DRAFT.md) — proposed text for the issue-summary fields #3642299 leaves empty
  (Steps to reproduce, Proposed resolution, Remaining tasks), including a "what is not settled — please weigh in" section,
  and why closing it as Fixed would be wrong.
- [ISSUE-COMMENT-DRAFT.md](ISSUE-COMMENT-DRAFT.md) — the comment for #3642299 (174 words, passes `check-draft`).
- [ISSUE-COMMENT-NOTES.md](ISSUE-COMMENT-NOTES.md) — what each claim rests on and the judgement calls to make before posting.

No lab script posts to drupal.org. These are text for a person to paste after review.

## Where the rest is

[`REPRODUCE.md`](REPRODUCE.md) for the preconditions and the steps, [`EVIDENCE.md`](EVIDENCE.md) for what a run actually
recorded, [`FINDINGS.md`](FINDINGS.md) for the classified findings, [`BRANCHES.md`](BRANCHES.md) for patch provenance,
[`COVERAGE.md`](COVERAGE.md) for the gaps, [`STATUS.md`](STATUS.md) for the date-stamped state of the work.
