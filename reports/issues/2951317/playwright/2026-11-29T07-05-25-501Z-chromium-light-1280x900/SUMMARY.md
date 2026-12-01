# #2951317 extended regression replay: 2951317-regression

DRAFT automated evidence. 2026-11-29T07:05:40.765Z. Mode: regression. Route: /admin/config/development/lab-radios-2951317/regression.

| Check | Supported | Before | After | Classification |
|---|---|---|---|---|
| A1 Static required group inputs carry required after (intended fix) | yes | fail | pass | improvement |
| A2 Static required group fieldset no longer carries required after | yes | fail | pass | improvement |
| A3 Default selection is retained | yes | pass | pass | unchanged |
| A4 Optional group stays optional | yes | pass | pass | unchanged |
| A5 Required textfield keeps its marker and required attribute | yes | pass | pass | unchanged |
| A6 Optional textfield stays optional and unmarked | yes | pass | pass | unchanged |
| A7 No required marker is placed on individual radio option labels | yes | pass | pass | unchanged |
| B1 Own trigger required only its own group | yes | fail | pass | improvement |
| B2 One group required leaves the sibling optional | yes | pass | pass | unchanged |
| B3 Second trigger required its own group only | yes | fail | pass | improvement |
| B4 Removing one trigger left the sibling required | yes | pass | pass | unchanged |
| B5 Both triggers require both groups | yes | fail | pass | improvement |
| B6 Selection survives independent toggles | yes | pass | pass | unchanged |
| B7 Required marker appears only on the triggered group legend | yes | fail | pass | improvement |
| C1 Enclosing required fieldset leaves the explicitly required group required | no (diagnostic) | fail | pass | unsupported-or-uncertain |
| C2 Enclosing required fieldset leaves the optional group optional | no (diagnostic) | pass | fail | unsupported-or-uncertain |
| C3 Removing the enclosing state leaves the explicitly required group required | no (diagnostic) | fail | fail | unsupported-or-uncertain |
| C4 Enclosing fieldset state does not strip the child legend marker | no (diagnostic) | pass | pass | unsupported-or-uncertain |
| C0 Diagnostic: a statically required group keeps its required inputs at initialization despite the enclosing false state | no (diagnostic) | fail | fail | unsupported-or-uncertain |
| C5 Repeated transitions end in the starting state | no (diagnostic) | pass | pass | unsupported-or-uncertain |
| D-d-container-1 d-container: required state does not make the optional sibling required | no (diagnostic) | pass | fail | unsupported-or-uncertain |
| D-d-container-2 d-container: removing the state does not make the required sibling optional | no (diagnostic) | fail | fail | unsupported-or-uncertain |
| D-d-details-1 d-details: required state does not make the optional sibling required | no (diagnostic) | pass | fail | unsupported-or-uncertain |
| D-d-details-2 d-details: removing the state does not make the required sibling optional | no (diagnostic) | fail | fail | unsupported-or-uncertain |
| D-d-nested-1 d-nested: required state does not make the optional sibling required | no (diagnostic) | pass | fail | unsupported-or-uncertain |
| D-d-nested-2 d-nested: removing the state does not make the required sibling optional | no (diagnostic) | fail | fail | unsupported-or-uncertain |
| E1 None hides and the group becomes invalid only when its own trigger is on | yes | fail | pass | improvement |
| E2 The sibling group keeps its None option and validity | yes | pass | pass | unchanged |
| E3 Both groups with None selected are independently invalid when both are required | yes | fail | pass | improvement |
| E4 A valid selection in one group clears only that group | yes | fail | pass | improvement |
| E5 A shared-wrapper required state leaves each group with its own validity | no (diagnostic) | fail | fail | unsupported-or-uncertain |
| E6 A generic _none option keeps its ordinary behaviour | no (diagnostic) | pass | fail | unsupported-or-uncertain |
| E7 Selecting a real option after a generic _none clears invalidity | yes | pass | pass | unchanged |
| F1 Diagnostic: the false enclosing required state strips the nested checkboxes legend marker | no (diagnostic) | pass | fail | unsupported-or-uncertain |
| F2 Diagnostic: the false enclosing required state strips the nested fieldset legend marker | no (diagnostic) | pass | fail | unsupported-or-uncertain |
| F3 Diagnostic: the false enclosing state strips the required textfield label (pre-existing label removal) | no (diagnostic) | fail | fail | unsupported-or-uncertain |
| F4 Optional textfield has no required marker | yes | pass | pass | unchanged |
| F5 Diagnostic: deactivating the wrapper strips the unrelated nested legend marker | no (diagnostic) | pass | fail | unsupported-or-uncertain |
| F6 Diagnostic: the false state also strips the unrelated required textfield label (pre-existing) | no (diagnostic) | fail | fail | unsupported-or-uncertain |
| F7 Supported: a checkboxes required state leaves the sibling radios legend marker | yes | pass | pass | unchanged |
| F8 Supported: a checkboxes required state leaves the sibling required textfield marker | yes | pass | pass | unchanged |
| F9 Supported: the sibling optional textfield stays unmarked | yes | pass | pass | unchanged |
| F10 Supported: removing the checkboxes state leaves the sibling markers intact | yes | pass | pass | unchanged |
| G1 Independent custom validity is present initially | yes | pass | pass | unchanged |
| G2 Enabling required must not destroy another owner's custom message | yes | pass | fail | introduced-regression |
| H1 Disabled first option still blocks an empty required group | yes | fail | pass | improvement |
| H2 A disabled first option still blocks a checked-but-hidden None while required | yes | fail | fail | existing-defect |
| H3 A disabled checked option does not make the group invalid | yes | pass | pass | unchanged |
| H4 Mixed enabled/disabled group is still invalid when None is checked and required | yes | fail | pass | improvement |
| H5 Dynamically disabled group reports no validatable controls | yes | pass | pass | unchanged |
| I1 First replacement rebuilt the group | yes | pass | pass | unchanged |
| I2 Required state works on the replaced inputs | yes | fail | pass | improvement |
| I3 Selection after replacement is valid | yes | pass | pass | unchanged |
| I4 Second replacement rebuilt the group again | yes | pass | pass | unchanged |
| I5 Required state still works after the second replacement | yes | fail | pass | improvement |
| I6 Second selection is valid | yes | pass | pass | unchanged |

Introduced regressions: G2.

Unsupported/diagnostic checks that did not pass on After: C2, C3, C0, D-d-container-1, D-d-container-2, D-d-details-1, D-d-details-2, D-d-nested-1, D-d-nested-2, E5, E6, F1, F2, F3, F5, F6.

Every stage records required attributes, ownership, validity, markers, visibility, focus, JavaScript errors and state events in results.json; screenshots and accessibility snapshots are kept for the states marked in the captions.
## Context

| | Before | After |
|---|---|---|
| Core commit | `29b0a0b225 2026-11-17` | `29b0a0b225 2026-11-17` |
| Drupal, PHP | 12.0-dev, 8.5.7 | 12.0-dev, 8.5.7 |
| Profile; default / admin theme (config) | standard; default_admin / default_admin | standard; default_admin / default_admin |
| Theme that rendered each page | /user/1/edit → null<br>/admin/config/development/lab-radios-2951317/regression → default_admin | /user/1/edit → null<br>/admin/config/development/lab-radios-2951317/regression → default_admin |
| Languages (default) | none (en) | none (en) |
| Modules only on this side | none | none |
| Enabled modules | 40 | 40 |

## What could be announced

`Drupal.announce()` calls, and text changes inside live regions (role alert/status/log or aria-live). A recorded change is not proof that a screen reader spoke it; see the screen-reader run for that.

| Side | Source | Politeness | Text |
|---|---|---|---|
| before | none | | |
| after | none | | |

## Changes after input, and how a screen reader learns of them

After each click, key press or typing, the text that appeared or changed on the page. **Silent**: not in a live region, no `Drupal.announce()` after the same action, focus did not move to it, and the control pressed did not disclose it. A silent change is a candidate for WCAG 2.2 SC 4.1.3 Status Messages, for a person to judge: not every change is a status message. See docs/SILENT-CHANGES.md.

No silent change on either side.

Before: 0 in a live region, 0 Drupal.announce() after the same action, 0 focus moved to it, 0 shown by the control pressed (expanded), 0 inside the control itself, 2 the name of a control that appeared or changed, 0 silent.
After: 0 in a live region, 0 Drupal.announce() after the same action, 0 focus moved to it, 0 shown by the control pressed (expanded), 0 inside the control itself, 11 the name of a control that appeared or changed, 0 silent.


Not verified: person-led keyboard or screen-reader pass; themes other than the configured default unless a separate run says so; server-side enforcement of dynamic #states (client-side only); contributed-module usage beyond the targeted searches in research/.
