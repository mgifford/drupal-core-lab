# Required radios, local candidate for [#2951317](https://classic.drupal.org/project/drupal/issues/2951317)

Mike Gifford, 2026-12-22. Local draft only. No upstream action.

Revised 2026-12-22. Update 2026-12-22: the MR branch has moved (tip `20d69434c4`, which already contains the first follow-up as `db06c93d88`). Apply `branches/2951317-interdiff-mr-tip-20d69434-to-candidate.patch` (3 files, +87/-2) on top of the current tip; see BRANCHES.md and the section "MR movement and CI" in EVIDENCE.md. The cumulative interdiff from `c76e9244` below is for reading.

The follow-up on [!15536](https://git.drupalcode.org/project/drupal/-/merge_requests/15536) (tip `c76e92449272afc950f8973ed14ccf02ff4a10be`) is `branches/2951317-interdiff-mr-c76e9244-to-candidate.patch`: 3 files, applies to the MR tip. The full candidate against main `2fd326b217889363b257323ad0d3f56445f78bab` is `branches/2951317-required-radios.patch` (SHA-256 `79c6b167cf83370648e9eb80c9f7327cf822e7a9889fb08d658cf7ad1c8f15f2`). Both sides use the same v3 fixture and recipe; only After adds the candidate.

The change: the required handler acts only on an element with `role="radiogroup"`, so a required state on a container no longer changes radios inside it. The legend marker removal for other targets is back to `label.js-form-required`. A custom validity message set by another script is neither replaced nor cleared. Tests added: `testRequiredRadiosCustomValidity` and `testRequiredStateLeavesOtherRadiosAlone`. Results, hashes and limits are in [EVIDENCE.md](EVIDENCE.md), section "Candidate follow-up on MR !15536 (2026-12-22)". The unsupported wrapper cases from [the investigation](REGRESSION-INVESTIGATION.md) stay under #3642299. The draft comment is [ISSUE-COMMENT-DRAFT.md](ISSUE-COMMENT-DRAFT.md); nothing is posted or pushed to drupal.org.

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

Full patch and interdiff validated; the MR patch plus the interdiff equals the full patch. JavascriptStatesTest (3 tests), ElementTest and FormTest pass on After; the new container test fails on the MR tip. The native replay passes in Chromium. Not verified: the Umami performance test (skips on SQLite; its ScriptBytes range needs a CI number), Firefox, WebKit, forced colours, a person-led keyboard pass and screen readers.

AI-assisted with OpenAI Codex. Existing Drupal MR history retained. No external code copied. Sources include the issue, MR and Lab investigation. No known copyright concern.
