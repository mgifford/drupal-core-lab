# #2951317 extended regression replay: 2951317-candidate-native-validation

DRAFT automated evidence. 2026-12-22T19:27:53.564Z. Mode: native. Route: /admin/config/development/lab-radios-2951317/native.

| Check | Supported | Before | After | Classification |
|---|---|---|---|---|
| N1 Both sides render the form without novalidate | yes | pass | pass | unchanged |
| N2 The submitter does not opt out of native validation | yes | pass | pass | unchanged |
| N3 After puts required on the radio inputs and reports valueMissing | yes | fail | pass | improvement |
| N4 Empty submission is blocked before any POST | yes | fail | pass | improvement |
| N5 The invalid group receives focus | yes | fail | pass | improvement |
| N6 A valid selection is accepted | yes | pass | pass | unchanged |
| N7 Keyboard activation submits the valid form | yes | pass | pass | unchanged |

Introduced regressions: none.

Unsupported/diagnostic checks that did not pass on After: none.

Native validation enabled: Before true, After true. Empty submit POSTs: Before 1, After 0. Focus after empty submit: Before none, After n_required.

Every stage records required attributes, ownership, validity, markers, visibility, focus, JavaScript errors and state events in results.json; screenshots and accessibility snapshots are kept for the states marked in the captions.
## Context

| | Before | After |
|---|---|---|
| Core commit | `2fd326b217 2026-12-22` | `2fd326b217 2026-12-22` |
| Drupal, PHP | 12.0-dev, 8.5.13 | 12.0-dev, 8.5.13 |
| Profile; default / admin theme (config) | standard; default_admin / default_admin | standard; default_admin / default_admin |
| Theme that rendered each page | /user/1/edit → default_admin<br>/admin/config/development/lab-radios-2951317/native → default_admin | /user/1/edit → default_admin<br>/admin/config/development/lab-radios-2951317/native → default_admin |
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

Before: 0 in a live region, 0 Drupal.announce() after the same action, 0 focus moved to it, 0 shown by the control pressed (expanded), 0 inside the control itself, 0 the name of a control that appeared or changed, 0 silent.
After: 0 in a live region, 0 Drupal.announce() after the same action, 0 focus moved to it, 0 shown by the control pressed (expanded), 0 inside the control itself, 0 the name of a control that appeared or changed, 0 silent.


Not verified: person-led keyboard or screen-reader pass; themes other than the configured default unless a separate run says so; server-side enforcement of dynamic #states (client-side only); contributed-module usage beyond the targeted searches in research/.
