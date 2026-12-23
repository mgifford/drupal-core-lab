# Reproduce #3637296: custom color contrast warnings

**DRAFT.** The comparison is registered but has not been built or run.

Issue: https://classic.drupal.org/project/drupal/issues/3637296
Selected comparison: `3637296-latest` (see [variants.json](variants.json)).
Core base: `1dcb7e44552c1ec7a357d9afdc393daec9a9e1e7` for this first proposal.
Precondition: plain Standard install, Default Admin as admin theme, account with `administer themes`, no extra recipe.

## Steps

1. Open `/admin/appearance/settings/default_admin`.
2. Select Custom for Accent color and enter `#ffffff`. Leave the field or use the color picker. The status below the field should report the failing surface pairings and ratios below 4.5:1.
3. Change the accent to a dark color such as `#000000`. The status should update for the current light or dark mode.
4. Select Custom for Focus color and enter `#ffffff`. Its status should report pairings below 3:1, including the selected accent where it fails.
5. Change the focus color and accent color to values that pass their listed pairings. The warning should clear.
6. Change Appearance between Light and Dark. The check should recalculate using the resolved colors for the selected mode.

## Expected outcome

Warnings identify the failing ratio and background in text. The focus warning also names the selected accent when that pairing fails. The warning is not conveyed by color alone and is associated with its setting. Saving remains available.

## Run the Lab comparison

From the Lab repository root, run:

```bash
node tools/compare/setup.mjs 3637296-latest --check-patches
node tools/compare/setup.mjs 3637296-latest
node scripts/lab-env.mjs start 3637296-latest
node tools/playwright/walkthrough.mjs 3637296-latest
```

The environment was not created in this session. Before starting it, follow the Lab preflight rules in `docs/AGENT-RULES.md`. Confirm the DDEV project identity before treating browser or test results as evidence.
