# Radio groups in dynamic forms: 3642299-native-validation

DRAFT automated evidence, 2026-11-30T01:32:14.257Z. 58 of 71 selected scenarios were automated on this run; the rest are recorded as not tested, never as passed.

**Classification: investigation baseline.** Both sides run the same production code, so this run does not test a candidate implementation.

## Checks

| Scenario | Check | Before | After | Classification | Note |
|---|---|---|---|---|---|
| STATIC-002 | required on every input | FAIL | FAIL | existing defect (both sides) |  |
| STATIC-002 | exactly one legend marker | pass | pass | as expected |  |
| STATIC-002 | no marker beside an option | pass | pass | as expected |  |
| STATIC-003 | blue selected | pass | pass | as expected |  |
| STATIC-003 | valid | pass | pass | as expected |  |
| STATIC-007 | one disabled option | pass | pass | as expected |  |
| STATIC-007 | the other option is operable | pass | pass | as expected |  |
| STATIC-008 | recorded: a disabled option is the default | recorded | recorded | recorded | checked=blue, valid=true |
| STATIC-010 | recorded: accessible name of a visually hidden title | recorded | recorded | recorded | legend="Visually hidden group title" |
| VALUES-002 | recorded: which string-zero keys stay distinct | recorded | recorded | recorded | values=["0","00","0.0"] |
| VALUES-008 | recorded: _none as a meaningful value | recorded | recorded | recorded | checked=null, noneVisible=true |
| VALUES-009 | recorded: required on a group whose empty option is not _none | recorded | recorded | recorded | requiredCount 0 -> 0, noneVisible=null |
| STATES-001 | nothing required initially | pass | pass | as expected |  |
| STATES-001 | required when ticked | FAIL | FAIL | existing defect (both sides) |  |
| STATES-001 | not required again when unticked | pass | pass | as expected |  |
| STATES-001 | selection untouched | pass | pass | as expected |  |
| STATES-002 | required at load | FAIL | FAIL | existing defect (both sides) |  |
| STATES-002 | recorded: required removed by a state | recorded | recorded | recorded | 0 -> 0 |
| STATES-003 | not required with one condition | pass | pass | as expected |  |
| STATES-003 | required with both | FAIL | FAIL | existing defect (both sides) |  |
| STATES-003 | not required again with one | pass | pass | as expected |  |
| STATES-004 | required with C | FAIL | FAIL | existing defect (both sides) |  |
| STATES-004 | required with D alone | FAIL | FAIL | existing defect (both sides) |  |
| STATES-005 | required with yes | FAIL | FAIL | existing defect (both sides) |  |
| STATES-005 | not required with maybe | pass | pass | as expected |  |
| STATES-006 | required for strict | FAIL | FAIL | existing defect (both sides) |  |
| STATES-007 | blue still selected | pass | pass | as expected |  |
| STATES-007 | still required | FAIL | FAIL | existing defect (both sides) |  |
| STATES-008 | never required | pass | pass | as expected |  |
| ISOLATION-001 | recorded: the optional group inside the container | recorded | recorded | recorded | requiredCount 0 -> 0; legendMarkers 0 -> 0 |
| ISOLATION-001 | recorded: nested groups inside the container | recorded | recorded | recorded | nested 0 -> 0; nested_first 0 -> 0 |
| ISOLATION-001 | recorded: the container legend | recorded | recorded | recorded | container legendMarkers 0 -> 0; required radio inputs inside 0/8; container required attr true |
| ISOLATION-001 | no required change outside the container: details_group[collapsed_radios] | pass | pass | as expected |  |
| ISOLATION-001 | no required change outside the container: mixed_container[mixed_radios] | pass | pass | as expected |  |
| ISOLATION-001 | no required change outside the container: separate_group | pass | pass | as expected |  |
| ISOLATION-001 | no selection change outside the container: details_group[collapsed_radios] | pass | pass | as expected |  |
| ISOLATION-001 | no selection change outside the container: mixed_container[mixed_radios] | pass | pass | as expected |  |
| ISOLATION-001 | no selection change outside the container: separate_group | pass | pass | as expected |  |
| ISOLATION-001 | state removed again when unticked | pass | pass | as expected |  |
| ISOLATION-002 | recorded: optional group becomes required under a container state | recorded | recorded | recorded | 0 -> 0 |
| ISOLATION-002 | returns when the state is removed | pass | pass | as expected |  |
| ISOLATION-003 | recorded: nested groups under a container state | recorded | recorded | recorded | nested 0 -> 0; nested_first 0 -> 0 |
| ISOLATION-004 | collapsed details group unchanged | pass | pass | as expected |  |
| ISOLATION-005 | mixed container group unchanged | pass | pass | as expected |  |
| ISOLATION-006 | own trigger requires only its own group | FAIL | FAIL | existing defect (both sides) |  |
| ISOLATION-006 | both triggers keep both states | FAIL | FAIL | existing defect (both sides) |  |
| VALIDATION-001 | the server rejects the empty required group | pass | pass | as expected |  |
| VALIDATION-001 | recorded: error text and focus | recorded | recorded | recorded | focus={"tag":"BODY","id":"","name":null} |
| VALIDATION-002 | accepted with a valid value | pass | pass | as expected |  |
| VALIDATION-003 | optional group does not block | pass | pass | as expected |  |
| VALIDATION-004 | fixture message appears for the group | pass | pass | as expected |  |
| CUSTOM-VALIDITY-001 | fixture message present at load | pass | pass | as expected |  |
| CUSTOM-VALIDITY-002 | recorded: custom error before | recorded | recorded | recorded | ["blue:Existing fixture error"] |
| CUSTOM-VALIDITY-002 | a message it does not own survives a required change | pass | pass | as expected |  |
| CUSTOM-VALIDITY-002 | and survives removing the state | pass | pass | as expected |  |
| CUSTOM-VALIDITY-003 | recorded: validity placement with a disabled first option | recorded | recorded | recorded | customError=[["_none",false,false],["red",false,true],["blue",false,false]] |
| CUSTOM-VALIDITY-004 | validity equal after five toggles | pass | pass | as expected |  |
| CUSTOM-VALIDITY-005 | valid after a real selection | pass | pass | as expected |  |
| CUSTOM-VALIDITY-005 | still valid after changing it | pass | pass | as expected |  |
| AJAX-001 | two options initially | pass | pass | as expected |  |
| AJAX-001 | three after one rebuild | pass | pass | as expected |  |
| AJAX-002 | required applies to the rebuilt group | FAIL | FAIL | existing defect (both sides) |  |
| AJAX-002 | the neighbour is never required | pass | pass | as expected |  |
| AJAX-002 | state removed again | pass | pass | as expected |  |
| AJAX-003 | selection survives the rebuild | pass | pass | as expected |  |
| AJAX-004 | rebuilt with an empty option | pass | pass | as expected |  |
| AJAX-005 | both groups present after the rebuild | pass | pass | as expected |  |
| AJAX-005 | selection preserved | pass | pass | as expected |  |
| SEMANTICS-001 | legend names the group | pass | pass | as expected |  |
| SEMANTICS-001 | required on the inputs | FAIL | FAIL | existing defect (both sides) |  |
| SEMANTICS-002 | visually hidden title still names the group | pass | pass | as expected |  |
| SEMANTICS-003 | recorded: per-option description association | recorded | recorded | recorded | see aria snapshot |
| SEMANTICS-004 | recorded: group with no title | recorded | recorded | recorded | legend=null |
| ERRORS-001 | both groups are identified | pass | pass | as expected |  |
| ERRORS-001 | every summary link targets an element on the page | pass | pass | as expected |  |
| ERRORS-001 | recorded: inline message elements next to the groups | recorded | recorded | recorded | inlineErrorCount=0 (the theme lists the errors in the summary; no .form-item--error-message element was found) |
| ERRORS-001 | the summary links reach the invalid groups | pass | pass | as expected |  |
| ERRORS-001 | recorded: focus after submit | recorded | recorded | recorded | focus={"tag":"BODY","id":"","name":null}, links=["#edit-required-one","#edit-required-two","#edit-details-required-inside","#edit-hidden-required"] |
| ERRORS-002 | the group inside details is identified | pass | pass | as expected |  |
| ERRORS-002 | recorded: details opened | recorded | recorded | recorded | open=true |
| ERRORS-003 | the server requires the group the state hides | pass | pass | as expected |  |
| ERRORS-003 | recorded: is the hidden error reachable | recorded | recorded | recorded | visible=false, focus={"tag":"BODY","id":"","name":null} |
| ERRORS-004 | recorded: the browser marks the client-only group invalid | recorded | recorded | recorded | invalidBeforeSubmit=0 |
| ERRORS-004 | the server accepts a client-only requirement | pass | pass | as expected |  |
| ERRORS-005 | the corrected group loses its error | pass | pass | as expected |  |
| ERRORS-005 | the untouched group keeps its error | pass | pass | as expected |  |
| KEYBOARD-001 | focus lands on a radio of the group | pass | pass | as expected |  |
| KEYBOARD-002 | ArrowDown moves to two | pass | pass | as expected |  |
| KEYBOARD-002 | ArrowRight moves to three | pass | pass | as expected |  |
| KEYBOARD-002 | ArrowUp moves back to two | pass | pass | as expected |  |
| KEYBOARD-003 | the disabled option is skipped | pass | pass | as expected |  |
| KEYBOARD-004 | recorded: where focus goes | recorded | recorded | recorded | focus={"tag":"INPUT","id":"edit-hide-group","name":"hide_group"} |
| KEYBOARD-005 | operable after the state change | pass | pass | as expected |  |
| PRESENTATION-003 | recorded: horizontal overflow at 320 px | recorded | recorded | recorded | see narrow screenshot |
| MULTIPLE-001 | the first form has the selection | pass | pass | as expected |  |
| MULTIPLE-001 | the second form does not | pass | pass | as expected |  |
| MULTIPLE-002 | the first form becomes required | FAIL | FAIL | existing defect (both sides) |  |
| MULTIPLE-002 | the second form stays optional | pass | pass | as expected |  |
| VALIDATION-005 | a required text field blocks the submit when native validation is on | pass | pass | as expected | nativeValidationEnabled=true, postCount=0, formNoValidate=false |
| VALIDATION-006 | a required radio group blocks the submit when native validation is on | FAIL | FAIL | existing defect (both sides) | nativeValidationEnabled=true, postCount=1, radioRequired=0 |

0 introduced regression(s), 15 existing defect(s) present on both sides, 23 recorded without an asserted contract. An existing defect is behaviour the intended contract does not meet in this core revision on **both** sides; it is not caused by the comparison.

## Side differences

None: the two sides matched on every recorded value.

## Scenarios

| ID | Title | Contract | Automated |
|---|---|---|---|
| STATIC-001 | Optional group with no default | supported | yes |
| STATIC-002 | Required group with no default | supported | yes |
| STATIC-003 | Required group with a default | supported | yes |
| STATIC-004 | Optional group with a default | supported | no |
| STATIC-005 | Single-option group | supported | no |
| STATIC-006 | Group with many options | supported | no |
| STATIC-007 | Group with one disabled option | supported | yes |
| STATIC-008 | Group whose default option is disabled | diagnostic | yes |
| STATIC-009 | Group whose options are all disabled | diagnostic | no |
| STATIC-010 | Visually hidden group title | supported | yes |
| VALUES-001 | Numeric zero as a value | supported | no |
| VALUES-002 | String zero and double zero | diagnostic | yes |
| VALUES-003 | Positive and negative numbers | supported | no |
| VALUES-004 | Spaces and punctuation in values | supported | no |
| VALUES-005 | Non-Latin values | supported | no |
| VALUES-006 | Long value | supported | no |
| VALUES-007 | _none as a genuine empty option | supported | yes |
| VALUES-008 | _none used as a meaningful application value | uncertain | yes |
| VALUES-009 | Empty option with another value | uncertain | yes |
| VALUES-010 | Group with no empty option | supported | yes |
| STATES-001 | Optional becomes required | supported | yes |
| STATES-002 | Initially required group relaxes | uncertain | yes |
| STATES-003 | AND condition on two triggers | supported | yes |
| STATES-004 | OR condition on two triggers | supported | yes |
| STATES-005 | Controlled by another radio group | supported | yes |
| STATES-006 | Controlled by a select | supported | yes |
| STATES-007 | Repeated transitions | supported | yes |
| STATES-008 | Unrelated static group on a states page | supported | yes |
| ISOLATION-001 | Container-level required state | uncertain | yes |
| ISOLATION-002 | Optional group inside a required container | uncertain | yes |
| ISOLATION-003 | Nested fieldset groups | uncertain | yes |
| ISOLATION-004 | Group inside a details element | supported | yes |
| ISOLATION-005 | Groups sharing a container with other controls | supported | yes |
| ISOLATION-006 | Two independent conditional groups | supported | yes |
| VALIDATION-001 | Required group submitted empty | supported | yes |
| VALIDATION-002 | Required group with a valid value | supported | yes |
| VALIDATION-003 | Optional group submitted empty | supported | yes |
| VALIDATION-004 | Fixture-rejected option | supported | yes |
| CUSTOM-VALIDITY-001 | Message set before any state change | diagnostic | yes |
| CUSTOM-VALIDITY-002 | Toggling required on another group | uncertain | yes |
| CUSTOM-VALIDITY-003 | First option disabled | uncertain | yes |
| CUSTOM-VALIDITY-004 | Repeated toggles do not accumulate | supported | yes |
| CUSTOM-VALIDITY-005 | Changing the selection | supported | yes |
| AJAX-001 | Add an option to a group | supported | yes |
| AJAX-002 | Required state inside a rebuilt container | uncertain | yes |
| AJAX-003 | Replace the group after a selection | supported | yes |
| AJAX-004 | Change the controlling field | supported | yes |
| AJAX-005 | Rebuild two independent groups | supported | yes |
| SEMANTICS-001 | Required group with a description | supported | yes |
| SEMANTICS-002 | Visually hidden title | supported | yes |
| SEMANTICS-003 | Per-option descriptions | supported | yes |
| SEMANTICS-004 | Long description and group with no title | diagnostic | yes |
| ERRORS-001 | Two required groups submitted empty | supported | yes |
| ERRORS-002 | Error inside a collapsed details element | supported | yes |
| ERRORS-003 | Required group in a conditionally hidden region | uncertain | yes |
| ERRORS-004 | Client-only required state accepted by the server | uncertain | yes |
| ERRORS-005 | Recovery after correcting one error | supported | yes |
| KEYBOARD-001 | Tab into and between groups | supported | yes |
| KEYBOARD-002 | Arrow keys change the selection | supported | yes |
| KEYBOARD-003 | Arrow keys skip a disabled option | supported | yes |
| KEYBOARD-004 | Focus when the focused group is hidden | uncertain | yes |
| KEYBOARD-005 | Keyboard after a required-state change | supported | yes |
| PRESENTATION-001 | Required marker in forced colours | supported | no |
| PRESENTATION-002 | Checked option that is also disabled | supported | no |
| PRESENTATION-003 | Eight options at 320 CSS px | supported | yes |
| PRESENTATION-004 | Required marker at 320 CSS px | supported | no |
| MULTIPLE-001 | Two forms, same input names | supported | yes |
| MULTIPLE-002 | Required state does not cross the form boundary | uncertain | yes |
| MULTIPLE-003 | Submitting one form | supported | no |
| VALIDATION-005 | Native validation blocks a required text field (control) | supported | yes |
| VALIDATION-006 | Native validation does not block a required radio group | uncertain | yes |

Per-stage group records, accessibility snapshots and the page axe scans are in results.json. Screenshots: `<side>-<SCENARIO>-<stage>.png`.
## Context

| | Before | After |
|---|---|---|
| Core commit | `c706424d7e 2026-11-27` | `c706424d7e 2026-11-27` |
| Drupal, PHP | 12.0-dev, 8.5.7 | 12.0-dev, 8.5.7 |
| Profile; default / admin theme (config) | standard; default_admin / default_admin | standard; default_admin / default_admin |
| Theme that rendered each page | /user/1/edit → default_admin<br>/admin/config/development/lab-radios-3642299/static → default_admin<br>/admin/config/development/lab-radios-3642299/values → default_admin<br>/admin/config/development/lab-radios-3642299/states → default_admin<br>/admin/config/development/lab-radios-3642299/isolation → default_admin<br>/admin/config/development/lab-radios-3642299/validation → default_admin<br>/admin/config/development/lab-radios-3642299/custom-validity → default_admin<br>/admin/config/development/lab-radios-3642299/ajax → default_admin<br>/admin/config/development/lab-radios-3642299/semantics → default_admin<br>/admin/config/development/lab-radios-3642299/errors → default_admin<br>/admin/config/development/lab-radios-3642299/keyboard → default_admin<br>/admin/config/development/lab-radios-3642299/presentation → default_admin<br>/admin/config/development/lab-radios-3642299/multiple-forms → default_admin<br>/admin/config/system/site-information → default_admin | /user/1/edit → default_admin<br>/admin/config/development/lab-radios-3642299/static → default_admin<br>/admin/config/development/lab-radios-3642299/values → default_admin<br>/admin/config/development/lab-radios-3642299/states → default_admin<br>/admin/config/development/lab-radios-3642299/isolation → default_admin<br>/admin/config/development/lab-radios-3642299/validation → default_admin<br>/admin/config/development/lab-radios-3642299/custom-validity → default_admin<br>/admin/config/development/lab-radios-3642299/ajax → default_admin<br>/admin/config/development/lab-radios-3642299/semantics → default_admin<br>/admin/config/development/lab-radios-3642299/errors → default_admin<br>/admin/config/development/lab-radios-3642299/keyboard → default_admin<br>/admin/config/development/lab-radios-3642299/presentation → default_admin<br>/admin/config/development/lab-radios-3642299/multiple-forms → default_admin<br>/admin/config/system/site-information → default_admin |
| Languages (default) | none (en) | none (en) |
| Modules only on this side | none | none |
| Enabled modules | 41 | 41 |

## AJAX responses

Every Drupal AJAX response, in order; raw commands in `ajax-before.json` and `ajax-after.json`.

**Before** (6 responses)

- `/admin/config/development/lab-radios-3642299/ajax?ajax_form&_wrapper_format` 200: update_build_id, insert
- `/admin/config/development/lab-radios-3642299/ajax?ajax_form&_wrapper_format` 200: update_build_id, insert
- `/admin/config/development/lab-radios-3642299/ajax?ajax_form&_wrapper_format` 200: update_build_id, insert
- `/admin/config/development/lab-radios-3642299/ajax?ajax_form&_wrapper_format` 200: update_build_id, insert
- `/admin/config/development/lab-radios-3642299/ajax?ajax_form&_wrapper_format` 200: update_build_id, insert
- `/admin/config/development/lab-radios-3642299/ajax?ajax_form&_wrapper_format` 200: update_build_id, insert

**After** (6 responses)

- `/admin/config/development/lab-radios-3642299/ajax?ajax_form&_wrapper_format` 200: update_build_id, insert
- `/admin/config/development/lab-radios-3642299/ajax?ajax_form&_wrapper_format` 200: update_build_id, insert
- `/admin/config/development/lab-radios-3642299/ajax?ajax_form&_wrapper_format` 200: update_build_id, insert
- `/admin/config/development/lab-radios-3642299/ajax?ajax_form&_wrapper_format` 200: update_build_id, insert
- `/admin/config/development/lab-radios-3642299/ajax?ajax_form&_wrapper_format` 200: update_build_id, insert
- `/admin/config/development/lab-radios-3642299/ajax?ajax_form&_wrapper_format` 200: update_build_id, insert

## What could be announced

`Drupal.announce()` calls, and text changes inside live regions (role alert/status/log or aria-live). A recorded change is not proof that a screen reader spoke it; see the screen-reader run for that.

| Side | Source | Politeness | Text |
|---|---|---|---|
| before | none | | |
| after | none | | |

## Changes after input, and how a screen reader learns of them

After each click, key press or typing, the text that appeared or changed on the page. **Silent**: not in a live region, no `Drupal.announce()` after the same action, focus did not move to it, and the control pressed did not disclose it. A silent change is a candidate for WCAG 2.2 SC 4.1.3 Status Messages, for a person to judge: not every change is a status message. See docs/SILENT-CHANGES.md.

| | Side | Page | After | Text (first; last) | Where | Times |
|---|---|---|---|---|---|---|
| on both sides | after | `/admin/config/development/lab-radios-3642299/erro…` | click input#edit-show-hidden "Show the conditionally hidden regio… | The server requires this group even while #states hides it, because #states is a client-side contract. | `div#edit-hidden-required--wrapper--description` | 1 |

Before: 0 in a live region, 0 Drupal.announce() after the same action, 0 focus moved to it, 3 shown by the control pressed (expanded), 0 inside the control itself, 3 the name of a control that appeared or changed, 1 silent.
After: 0 in a live region, 0 Drupal.announce() after the same action, 0 focus moved to it, 3 shown by the control pressed (expanded), 0 inside the control itself, 3 the name of a control that appeared or changed, 1 silent.


Not verified by this run: real VoiceOver or NVDA speech, a person's keyboard pass, native HTML5 submission blocking (see the 3642299-native-validation variant), themes other than the one recorded above, contributed modules, and the /widgets field-widget scenarios, which are not registered yet.
