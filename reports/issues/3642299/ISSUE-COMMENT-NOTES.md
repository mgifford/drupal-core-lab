# Reviewer notes for the #3642299 comment draft

Not for posting. The draft itself is [`ISSUE-COMMENT-DRAFT.md`](ISSUE-COMMENT-DRAFT.md), which is capped at 180 words by the
lab's prose check. This file holds the longer explanation a reviewer needs before approving it.

## What the comment claims, and where each claim comes from

| Claim in the comment | Source |
|---|---|
| Pinned core `c706424d7e`, Drupal 12.0-dev, PHP 8.5.7 | `results.json` → `sides.after.site`, `commits` |
| Chromium 159.0.8154.6, Default Admin, light, 1280×900, IFE on | `results.json` → `environment`, `pages[].theme`, `site.modules` |
| 69 scenarios, 56 automated | `scenarios.json`; `results.json` → `scenarioCounts` |
| 0 differences between the sides | `results.json` → `sideDifferences` (empty) |
| 14 existing defects (pinned) / 15 (native), 0 side differences | `results.json` → `existingDefects`, `sideDifferences` |
| Native validation blocks a required text field (0 POSTs) and not a required radio group (1 POST) | native run: `VALIDATION-005` pass, `VALIDATION-006` fail, both with `nativeValidationEnabled=true` |
| A required group never marks its radio inputs | `STATIC-002`, `STATES-001..007`, `AJAX-002`, `SEMANTICS-001`, `MULTIPLE-002` |
| Container state marks the fieldset only | `ISOLATION-001`: `requiredAttr true`, `requiredInputsInside 0/8`, `legendMarkers 0` |
| Hidden required group blocks and is unreachable | `ERRORS-003`: error recorded, `visible=false`, focus `BODY` |
| Verified: native HTML5 blocking, with a control | the native run; control empties the required text fields on the site information form |
| Not verified: screen reader, keyboard pass, other browsers/themes | `COVERAGE.md` gaps; `EVIDENCE.md` "Not verified" |

## Judgement calls a reviewer should check

1. **The word "defect".** The 14 are labelled "existing defects" because the intended contract (a required radio group marks
   its inputs) is not met on either side. If a reviewer disagrees that this is the intended contract, the word should change
   to "observed behaviour" before posting. It is the parent issue's premise, so it is likely safe, but it is an interpretation.
2. **The native result is the strongest claim, and it rests on the control.** If a reviewer doubts it, the control is the first thing to check: `VALIDATION-005` empties two required text fields and records 0 POSTs; `VALIDATION-006` submits an empty required radio group and records 1 POST. Both were measured on the same site, browser and run.
3. **Observation 2 is deliberately not called a defect.** Whether `#states: required` on a fieldset is supported is unsettled;
   the comment says so and asks the question instead of answering it.
4. **Observation 3 is routed away from this issue** to #3083103/#3243173 territory. If a maintainer thinks it belongs to the
   `#states` queue instead, that is a better home and the comment should name it.
5. **No request is made.** The comment builds an environment and reports a baseline. It does not ask for RTBC, and it does not
   review #2951317's merge request. That is deliberate: the merge request is at `c76e9244`, the lab's stored copy is older, and
   this work did not open the review threads.

## What must not be claimed

- That any behaviour is fixed or improved: there is no candidate patch, and both sides run the same code.
- That the work covers assistive technology: it does not; the guides are unwritten passes.
- That a clean axe scan means anything about radio groups: it does not, and the comment does not say so.
- That the environment is a support contract: the fixture records behaviour and asserts only where the Form API already
  documents it.

## Before posting

Read [`EVIDENCE.md`](EVIDENCE.md), which lists the five corrections made during the session (a fixture TypeError, flattened
element names, screenshots moving focus, two wrong scenario preconditions, and Inline Form Errors missing from the recipe).
None of them invalidates the run that the comment quotes, and each is stated there so a reader can check.
