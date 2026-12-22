# Required radios, local candidate for [#2951317](https://classic.drupal.org/project/drupal/issues/2951317)

Mike Gifford, 2026-12-22. Local draft only. No upstream action.

Core branch `2951317-required-radios-preserve-validity` at `7b51cdbf34f8a0ab9b34986e55f4c21990e2aff4` merges [!15536](https://git.drupalcode.org/project/drupal/-/merge_requests/15536) at `c76e92449272afc950f8973ed14ccf02ff4a10be` into main `2fd326b217889363b257323ad0d3f56445f78bab`. Both sides use the same v3 fixture and recipe. Only After adds the full 10-file core diff. SHA-256 is `c6da6ac56a2b26b22f577e4de2fa5cd6b452a6b856845c0adc09db1f6410f490`.

The change puts required on the radio inputs and preserves the hidden None selection. The follow-up tracks errors set by states so it can leave existing errors alone, even when their wording matches. It adds JavascriptStatesTest::testRequiredRadiosCustomValidity. A later script replacing an active states error with identical text is indistinguishable. The unsupported wrapper cases from [the investigation](REGRESSION-INVESTIGATION.md) remain open under #3642299.

## Run one comparison at a time from this Lab checkout

Use the second slug for native submission and focus. Wait for host resource checks to clear and finish any other viewer session before starting.

```sh
slug=2951317-candidate-regression
# Alternatively use slug=2951317-candidate-native-validation
node scripts/doctor.mjs "$slug"
node tools/compare/setup.mjs "$slug"
node scripts/lab-env.mjs start "$slug" --browser
node tools/playwright/evaluate-2951317.mjs "$slug"
```

In section G verify the external error survives selecting None, enabling required, choosing a real option and disabling required. Check independent groups and AJAX replacement. On the native route submit without a choice, check focus and absence of a POST, then submit a valid choice. Check keyboard navigation, VoiceOver or NVDA announcements, forced colours and zoom manually. Finish with `node scripts/lab-env.mjs stop "$slug"`.

## Evidence and limits

Both Lab patch stacks applied on each variant. PHP syntax, JavaScript syntax and core diff whitespace passed. A separate Chrome fixture fired state:required on the merged MR code and the candidate. Both blocked empty submission, focused the visible choice and allowed valid submission. Only the candidate preserved both pre-existing messages. Axe found zero violations on that small fixture. This does not verify Drupal rendering or assistive technology. DDEV setup stopped at the host swap limit. Full Lab replay, PHPUnit and cross-browser checks remain outstanding. Earlier Lab results apply to their original revisions.

AI-assisted with OpenAI Codex. Existing Drupal MR history retained. No external code copied. Sources include the issue, MR and Lab investigation. No known copyright concern.
