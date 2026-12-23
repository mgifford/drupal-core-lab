# #3637296: Warn when custom Admin colors have insufficient contrast

**DRAFT, AI-assisted; not RTBC.** A local patch proposal is available. It has static syntax checks only; the Drupal browser test and Lab comparison have not run.

Issue: https://classic.drupal.org/project/drupal/issues/3637296
Selected base: `1dcb7e44552c1ec7a357d9afdc393daec9a9e1e7` (issue fork branch `3637296-pp-1-add-a`, same tip shown as current upstream main when inspected). Prepared: 2026-12-23.
Patch: [branches/3637296-color-contrast.patch](branches/3637296-color-contrast.patch)
Interdiff: [branches/3637296-color-contrast-interdiff.patch](branches/3637296-color-contrast-interdiff.patch) (same bytes as the full patch because this is the first local proposal; no prior target-issue patch exists).

## Scope

The Drupal.org issue asks for a contrast warning for the custom accent color. This proposal also checks the selected focus color against the selected accent, as requested in the accompanying chat. Keep or split that added focus-color scope during review.

The settings behavior checks the resolved primary color against Default Admin's semantic surface colors in the currently selected appearance mode. It shows an inline text warning when any text pairing is below 4.5:1. It checks the resolved focus indicator against those surfaces and the selected accent at 3:1. Warnings are associated with their fields and exposed as status messages. They do not block saving.

The checker only evaluates the listed semantic tokens on the settings form. It does not establish that every rendered component or every contributed theme has sufficient contrast.

## Comparison and verification state

The registered variants are in [variants.json](variants.json). The intended precondition is a Standard install with Default Admin as the administration theme. See [REPRODUCE.md](REPRODUCE.md).

`node --check` passed for the changed JavaScript, `php -l` passed for the new FunctionalJavascript test, and `git diff --check` passed in the core source checkout. The FunctionalJavascript test, Drupal lint suite, DDEV comparison, axe scan, keyboard review, and screen reader review have not run. See [EVIDENCE.md](EVIDENCE.md).

## Issue state checked

On 2026-12-23, #3637296 was Active, unassigned, and had no merge request listed. Its linked issue #3637163 was Needs work and unassigned. Related MR !17965 is open; its issue discussion includes feedback that its validation changes may be over-engineered. This proposal adds contrast checks only and does not copy that MR's validation patch.

The Lab CLI issue intake fetch could not resolve `www.drupal.org`; the issue and related MR were inspected in the browser. No issue comment or remote push was made.
