# Radio groups in dynamic forms: 3642299-pinned

DRAFT automated evidence, 2026-11-29T23:41:05.863Z. 4 of 4 selected scenarios were automated on this run; the rest are recorded as not tested, never as passed.

**Classification: investigation baseline.** Both sides run the same production code, so this run does not test a candidate implementation.

## Checks

| Scenario | Check | Before | After | Classification | Note |
|---|---|---|---|---|---|
| ERRORS-001 | both groups are identified | pass | pass | as expected |  |
| ERRORS-001 | each invalid group has an inline message | FAIL | FAIL | existing defect (both sides) |  |
| ERRORS-001 | the summary links reach the invalid groups | pass | pass | as expected |  |
| ERRORS-001 | recorded: focus after submit | recorded | recorded | recorded | focus={"tag":"BODY","id":"","name":null}, links=["#edit-required-one","#edit-required-two","#edit-details-required-inside","#edit-hidden-required"] |
| ERRORS-002 | the group inside details is identified | pass | pass | as expected |  |
| ERRORS-002 | recorded: details opened | recorded | recorded | recorded | open=true |
| ERRORS-003 | the server requires the group the state hides | pass | pass | as expected |  |
| ERRORS-003 | recorded: is the hidden error reachable | recorded | recorded | recorded | visible=false, focus={"tag":"BODY","id":"","name":null} |
| ERRORS-005 | the corrected group loses its error | pass | pass | as expected |  |
| ERRORS-005 | the untouched group keeps its error | pass | pass | as expected |  |

0 introduced regression(s), 1 existing defect(s) present on both sides, 3 recorded without an asserted contract. An existing defect is behaviour the intended contract does not meet in this core revision on **both** sides; it is not caused by the comparison.

## Side differences

None: the two sides matched on every recorded value.

## Scenarios

| ID | Title | Contract | Automated |
|---|---|---|---|
| ERRORS-001 | Two required groups submitted empty | supported | yes |
| ERRORS-002 | Error inside a collapsed details element | supported | yes |
| ERRORS-003 | Required group in a conditionally hidden region | uncertain | yes |
| ERRORS-005 | Recovery after correcting one error | supported | yes |

Per-stage group records, accessibility snapshots and the page axe scans are in results.json. Screenshots: `<side>-<SCENARIO>-<stage>.png`.
## Context

| | Before | After |
|---|---|---|
| Core commit | `c706424d7e 2026-11-27` | `c706424d7e 2026-11-27` |
| Drupal, PHP | 12.0-dev, 8.5.7 | 12.0-dev, 8.5.7 |
| Profile; default / admin theme (config) | standard; default_admin / default_admin | standard; default_admin / default_admin |
| Theme that rendered each page | /user/1/edit → default_admin<br>/admin/config/development/lab-radios-3642299/errors → default_admin | /user/1/edit → default_admin<br>/admin/config/development/lab-radios-3642299/errors → default_admin |
| Languages (default) | none (en) | none (en) |
| Modules only on this side | none | none |
| Enabled modules | 41 | 41 |

## AJAX responses

Every Drupal AJAX response, in order; raw commands in `ajax-before.json` and `ajax-after.json`.

**Before** (0 responses)


**After** (0 responses)


## What could be announced

`Drupal.announce()` calls, and text changes inside live regions (role alert/status/log or aria-live). A recorded change is not proof that a screen reader spoke it; see the screen-reader run for that.

| Side | Source | Politeness | Text |
|---|---|---|---|
| before | none | | |
| after | none | | |

## Changes after input, and how a screen reader learns of them

After each click, key press or typing, the text that appeared or changed on the page. **Silent**: not in a live region, no `Drupal.announce()` after the same action, focus did not move to it, and the control pressed did not disclose it. A silent change is a candidate for WCAG 2.2 SC 4.1.3 Status Messages, for a person to judge: not every change is a status message. See docs/SILENT-CHANGES.md.

No silent change on either side.

Before: 0 in a live region, 0 Drupal.announce() after the same action, 0 focus moved to it, 0 shown by the control pressed (expanded), 0 inside the control itself, 0 the name of a control that appeared or changed, 0 silent.
After: 0 in a live region, 0 Drupal.announce() after the same action, 0 focus moved to it, 0 shown by the control pressed (expanded), 0 inside the control itself, 0 the name of a control that appeared or changed, 0 silent.


Not verified by this run: real VoiceOver or NVDA speech, a person's keyboard pass, native HTML5 submission blocking (see the 3642299-native-validation variant), themes other than the one recorded above, contributed modules, and the /widgets field-widget scenarios, which are not registered yet.
