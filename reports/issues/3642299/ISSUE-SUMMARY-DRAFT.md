# Proposed issue summary for #3642299

**DRAFT for a person to paste into the drupal.org issue form. Nothing was posted.** The fields below are the ones the issue
currently leaves empty; the existing summary text above them is unchanged.

---

## Issue summary → Problem/Motivation (append, do not replace)

The investigation now has a reproducible environment. A test-only fixture module, installed identically on both sides of a
Before/After comparison, provides thirteen scenario pages for radio groups in dynamic forms: static groups, option values,
conditional required states, independent and nested groups, server-side validation, custom validity, AJAX rebuilding, names
and descriptions, errors and recovery, keyboard and focus, presentation, and two forms on one page. A registry of 71 scenarios
records, per scenario, whether it asserts a documented contract or only records behaviour, so a recorded behaviour is never
counted as a pass.

Environment and evidence: https://github.com/mgifford/drupal-core-lab/tree/main/reports/issues/3642299

Two baseline runs on unmodified core (`c706424d7e`, Drupal 12.0-dev, PHP 8.5.7, Chromium 159, Default Admin, light, 1280×900)
record 58 automated scenarios each, no difference between the sides, and 14 behaviours that do not meet the intended contract
on either side (15 with native HTML5 validation enabled).

## What is not settled — please weigh in

This is the part where the environment deliberately does not have an answer, and a maintainer's judgement is worth more than
another run:

1. **Is `#states: required` on a fieldset supported at all?** Measured behaviour: the fieldset itself gains the `required`
   attribute, no legend marker appears, and none of the eight radio inputs inside changes. That could be a no-op, an
   unsupported usage, or a gap. We do not know, and the evidence cannot tell us.
2. **Where does the required-attribute gap belong?** The radio inputs never carry `required`, even with native HTML5 validation
   on and a matching control blocking. That looks like #2951317's territory, but the split between that issue's fix and a
   follow-up is a maintainer call.
3. **Should a group hidden by `#states` block submission?** It does today, and the person cannot see the field. Whether that is
   intended, a `#states` limitation to document, or a defect belongs to a narrower follow-up, not to this issue.

If you know the intended contract for any of these, please say so on the issue. The environment will record the answer either
way, and a person's decision beats another automated pass.

## Steps to reproduce

1. Build the comparison: `node tools/compare/setup.mjs 3642299-pinned`, then `node scripts/lab-env.mjs start 3642299-pinned`
   and open the viewer.
2. Open `/admin/config/development/lab-radios-3642299/isolation` in both frames and tick **Require container**. Record the
   required attributes, the legend markers and the selections of all eight radio groups before and after.
3. Open `/states` and toggle each trigger in turn; record whether any group other than the triggered one changes.
4. Open `/validation` and submit the required radio group with nothing selected.
5. For the native-validation question, use the `3642299-native-validation` variant, whose recipe enables
   `enable_html5_validation`, and compare the radio group against the control on
   `/admin/config/system/site-information` with its required text fields emptied.
6. Scripted replay: `node tools/playwright/evaluate-3642299.mjs 3642299-pinned` (and `… 3642299-native-validation`).

## Proposed resolution

Record what core does, keep the distinction between existing defects, unsupported usage and unsettled contract, and route
each finding to the issue that owns it:

- A required radio group never marks its inputs, including with native HTML5 validation on. This is #2951317's defect and the
  strongest evidence for that issue: the browser blocks a required text field and submits a required radio group because no
  input carries `required`.
- A required state on a container marks the `<fieldset>` and reaches none of the radio groups inside it. **This is recorded, not
  judged:** whether container-level `#states: required` is supported is the open question this issue should settle with a
  maintainer's input, not something the lab can decide.
- A required group hidden by `#states` still blocks submission and cannot be seen or reached. That likely belongs near
  #3083103 / #3243173.

Uncertainty is the point of the summary, not a gap in the work: the environment reports what happens and flags what it cannot
settle. If any of the three questions above already has an answer, that answer should be recorded here and the corresponding
evidence marked as resolved by decision.

This issue does not introduce a code change. If maintainers want a change for the container-level case, the environment is
ready to compare a candidate against pristine core without rebuilding the scenarios.

## Remaining tasks

- [ ] Decide whether container-level `#states: required` is supported (F2 in `FINDINGS.md`).
- [ ] A person's keyboard pass on `/isolation`, `/states` and `/errors` (`MANUAL-KEYBOARD.md`).
- [ ] A real screen reader pass on `/semantics`, `/errors` and `/keyboard` (`MANUAL-AT.md`).
- [ ] Route the required-attribute finding to #2951317, and the hidden-required-group finding to a follow-up near #3083103.
- [ ] Optional: build `3642299-parent-comparison` to attribute any behaviour to #2951317's merge request.
- [ ] Optional: build `3642299-latest` to confirm on current core `main`.
- [ ] Optional: register the field-widget scenarios (`/widgets`) and automate the 13 remaining scenarios.

## Unchanged sections

- **User interface changes:** None.
- **API changes:** None.
- **Data model changes:** None.
- **Introduced terminology:** None.
- **Release notes snippet:** N/A (investigation, no code change).

---

## Why this is not "Fixed"

Nothing in core changes. The issue's value is the environment, the recorded baseline and the routing of findings; closing it
as Fixed would claim a code change that does not exist. If maintainers decide the container-level question is out of scope
for core, "Closed (works as designed)" with this evidence linked would be honest; that decision is theirs, not the lab's.

## Before pasting

- The two comments are separate: this summary edit, and the comment in
  [`ISSUE-COMMENT-DRAFT.md`](ISSUE-COMMENT-DRAFT.md). Post them in the order you want them read.
- The reader-facing claim that needs the most care is F2: the evidence shows what happens, not what should happen.
