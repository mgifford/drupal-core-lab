# Radio groups in dynamic forms: 3642299-pinned

DRAFT automated evidence, 2026-11-29T11:52:03.629Z. 1 of 1 selected scenarios were automated on this run; the rest are recorded as not tested, never as passed.

**Classification: investigation baseline.** Both sides run the same production code, so this run does not test a candidate implementation.

## Checks

| Scenario | Check | Result | Note |
|---|---|---|---|
| ISOLATION-001 | recorded: the optional group inside the container | recorded, not asserted | requiredCount undefined -> undefined; legendMarkers undefined -> undefined |
| ISOLATION-001 | recorded: nested groups inside the container | recorded, not asserted | nested undefined -> undefined; nested_first undefined -> undefined |
| ISOLATION-001 | recorded: the container legend | recorded, not asserted | container legendMarkers 0 -> 0; required radio inputs inside 0/8; container required attr true |
| ISOLATION-001 | no required change outside the container: details_group[collapsed_radios] | as expected |  |
| ISOLATION-001 | no required change outside the container: mixed_container[mixed_radios] | as expected |  |
| ISOLATION-001 | no required change outside the container: separate_group | as expected |  |
| ISOLATION-001 | no selection change outside the container: details_group[collapsed_radios] | as expected |  |
| ISOLATION-001 | no selection change outside the container: mixed_container[mixed_radios] | as expected |  |
| ISOLATION-001 | no selection change outside the container: separate_group | as expected |  |
| ISOLATION-001 | state removed again when unticked | as expected |  |

0 check(s) not as expected, 3 recorded without an asserted contract.

## Side differences

None: the two sides matched on every recorded value.

## Scenarios

| ID | Title | Contract | Automated |
|---|---|---|---|
| ISOLATION-001 | Container-level required state | uncertain | yes |

Per-stage group records, accessibility snapshots and the page axe scans are in results.json. Screenshots: `<side>-<SCENARIO>-<stage>.png`.
## Context

| | Before | After |
|---|---|---|
| Core commit | `c706424d7e 2026-11-27` | `c706424d7e 2026-11-27` |
| Drupal, PHP | 12.0-dev, 8.5.7 | 12.0-dev, 8.5.7 |
| Profile; default / admin theme (config) | standard; default_admin / default_admin | standard; default_admin / default_admin |
| Theme that rendered each page | /user/1/edit → default_admin<br>/admin/config/development/lab-radios-3642299/isolation → default_admin | /user/1/edit → default_admin<br>/admin/config/development/lab-radios-3642299/isolation → default_admin |
| Languages (default) | none (en) | none (en) |
| Modules only on this side | none | none |
| Enabled modules | 40 | 40 |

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
