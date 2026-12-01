# Comment draft for #2951317 (from the #3642299 environment)

**Priority: highest of the two drafts. A reviewer is waiting on this issue, and the merge request is open at `c76e9244`.**

**DRAFT for a person to post on https://www.drupal.org/project/drupal/issues/2951317. Nothing was posted.**

Why this issue: the required-attribute finding is #2951317's defect, and the #3642299 environment now measures it with a
control, which is the part that was missing. Keep it short; the evidence link carries the detail.

Word count is under the lab's 180-word limit and ends with the required disclosure line.

---

Built a test-only fixture for radio groups in dynamic forms, installed identically on both sides of a Before/After comparison. It runs on unmodified core (c706424d7e, Drupal 12.0-dev, PHP 8.5.7, Chromium 159, Default Admin).

With native HTML5 validation enabled, a control blocks: emptying the required text fields on the site information form gives
0 POSTs. A radio group with #required and nothing selected on the same site still submits (1 POST), because no radio input
carries the required attribute. The legend keeps its marker.

Also measured: a required #states on a fieldset marks the fieldset itself and reaches none of the eight radio inputs inside it.

Scenarios, evidence and reproduction commands: https://github.com/mgifford/drupal-core-lab/tree/main/reports/issues/3642299

Generated with the help of an LLM.

---

## Notes for the reviewer (do not post)

- The claim "no radio input carries the required attribute" is `radioRequired=0` in the native run for `VALIDATION-006`;
  the control is `VALIDATION-005` (`postCount=0`) on `/admin/config/system/site-information` with its required text fields
  emptied. Both are in `reports/issues/3642299/playwright/2026-11-30T01-32-08-824Z-chromium-light-1280x900/results.json`.
- This says nothing about merge request !15536's code quality. The lab's stored copy of that MR is `ab7ab046` while the head
  is `c76e9244`, so no claim about the MR is made here; if you want that attribution, the `3642299-parent-comparison` variant
  is the way to get it.
- The container-level observation is offered as a measurement, not as a defect claim.
- Nothing here mentions the MR's `_none` handling or its descendant selector: those are the open review points and the lab has
  not tested them against the current head.
