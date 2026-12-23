# Evidence for #2951317

DRAFT. Updated October 17, 2026 from evidence supplied by Mike. This supersedes the earlier preparation-only narrative; no new Drupal run was performed by the assistant.

| Identity | Value |
|---|---|
| Core, both sides | `ad11ba71c0f09b856e45dfdb8db155b5a588712d` |
| MR tip | `ab7ab046f920f7a5a29704888976e56b6a36514a` |
| Shared fixture SHA-256 | `0b6ee870ae17a6caa52004ca3d60e90b592d43039cb18557b508f8eb7b945b27` |
| MR patch SHA-256 | `27550bbdd14990cfe34b3180fe9ccd49472ccb9ab93d4d795b394f0f01d39f28` |
| Original run environment | Chromium 156.0.8078.4, darwin arm64, light, 1280×900; Drupal 12.0-dev, PHP 8.5.8 |
| Site configuration | Standard; default and admin theme configured as default_admin; 40 identical enabled modules |

## Reviewed runs

1. Original 17:15 UTC run: verified patch footprints and no undeclared core edits. Ten checks passed; the native-submission row failed. Input invalidity alone did not establish blocked submission, and staying on the same URL did not establish absence of a POST. Every captured stage reported zero axe violations and neither side recorded JavaScript errors.
2. Corrected summary at 17:21:34 UTC: eleven applicable checks passed, native-blocking row not applicable; native validation disabled on both sides, one After POST, acceptance message present. The mixed verdict is retained for the native-validation coverage gap. The corrected full JSON has not been supplied, so its complete state and error records have not been independently reviewed.

The MR moves required attributes to inputs, exposes radiogroups, preserves selections, hides/shows None, marks hidden selected None invalid while required, clears custom invalidity for a real choice, and preserves optional/default controls in the reviewed scenario. One legend marker and no option markers were recorded.

See [received/2026-10-17/README.md](received/2026-10-17/README.md) for original copies and their provenance. Do not overwrite the original failed run; annotate its incorrect test assumption when reconciling the laptop's reports.

## Limits

- Native HTML5 validation is disabled by default in pinned core: FormPreprocess::preprocessForm() sets novalidate unless enable_html5_validation is true. The test fixture has no server enforcement for dynamic #states. Invalid input state does not guarantee submission blocking.
- Rendered-theme capture returned null on this fixture route, despite default_admin site configuration and appearance. The configured theme is not proof of a page-level theme signal. Fix that instrumentation separately.
- No person-led keyboard log or synthetic Guidepup comparison was supplied. No screen-reader speech is established by an empty announcement log or an accessibility snapshot.
- No full browser/preferences matrix, JavaScript-disabled submission, contrib compatibility, or core PHPUnit/FunctionalJavascript suite was reviewed.
- MR discussions for !15536, !3092, !7341 returned HTTP 401 during intake. Zero fetched discussions does not establish zero unresolved threads.
- The older committed 15:27 UTC run lacks complete PHP/Drupal/site context and uses the old submission assertion. Treat it as incomplete evidence, not an additional independently verified environment.

## Tooling status

PR #22 (design collector) and PR #23 (compact headers) are merged into lab main as of fetched commit 5c1bf90. User reported five green CI checks for #22. The replay correction was run successfully on the user's laptop, but its Git commit/push status remains unconfirmed. This closeout updates the documentation and scenario; it does not change either core patch.

## Extended regression evaluation (2026-11-28/29)

This section is new and does not replace the October evidence above. It evaluates the latest MR tip against the MR merge base
with the extended fixture, to test the broad descendant selector and the new legend-marker removal.

### Identity

| Identity | Value |
|---|---|
| Issue | #2951317 |
| MR | !15536, branch `2951317-radios-element-missing-required-attr` |
| MR tip | `c76e92449272afc950f8973ed14ccf02ff4a10be` (verified with `git ls-remote`; equals `refs/review/2951317-latest`) |
| Comparison core (both sides) | `29b0a0b2256eb5ed27df6ec5e4e4e33142a717e8` (MR merge base) |
| Before | `baseline-2951317-regression`: core + `2951317-shared-fixture-v3.patch` |
| After | `issue-2951317-regression`: core + fixture v3 + `2951317-mr-c76e9244.patch` |
| Native comparison | `2951317-native-validation`, recipe `repro_2951317_native` (same fixture, `enable_html5_validation` on) |
| Fixture SHA-256 | `c1e47eec4c463fc557b7afa92a8d7668dc4b55483f6d8eb1df0cde7035d23472` |
| MR patch SHA-256 | `fa2a0c70a226d78bc372b611096e57cf5993ef738e2e1a0a81e71328f2b6ecf6` |
| Browser | Chromium 159.0.8154.6, darwin arm64, light, 1280×900 |
| Site | Drupal 12.0-dev, PHP 8.5.7, Standard, `default_admin` default and admin theme |

The MR patch is the diff from the merge base, so the branch's 2,106-file upstream merge is excluded. The local Core clone is
shallow; the merge base was established from the merge commit's second parent and the MR patch's pre-image for
`core/misc/states.js`, not from a local `git merge-base` against current `main`.

### Runs

| Run | Variant | Result | Path |
|---|---|---|---|
| Extended regression, final | `2951317-regression` | 56 checks: 1 introduced regression (G2), 16 diagnostic checks not passing on After, no JS errors | `playwright/2026-11-29T07-05-25-501Z-chromium-light-1280x900/` |
| Extended regression, superseded | `2951317-regression` (fixture v2) | 46 checks; used to find the fixture-design contamination in section E | `playwright/2026-11-29T02-43-33-425Z-chromium-light-1280x900/` |
| Native validation | `2951317-native-validation` | reproduced-and-fixed: empty Save POSTs 0 and focuses `n_required` on After; Before POSTs 1 and returns 3 server errors; valid choice and keyboard submit are accepted on both | `playwright/2026-11-29T09-26-03-108Z-chromium-light-1280x900/` |
| Corrective comparison | `2951317-corrected` | G2 fails on MR-only, passes with the guard; all other After-side outcomes unchanged; proposed test FAIL → pass; PHPCS/PHPStan clean | `playwright/2026-11-29T11-09-00-543Z-chromium-light-1280x900/`, `tests-proposal/TRY-TESTS.md` |

Both regression runs used real pointer and keyboard input. The final run was executed with the evaluator's new
`--direct` mode because the shared DDEV router's hostname path was unavailable in this session (DDEV could not write
`/etc/hosts` without a sudo terminal). Each project's own HTTPS port (`https://127.0.0.1:60677` / `:61003`) served the
same Drupal site; the default lab path remains `https://<hostname>`. One intermediate login request was recorded as
`400 The plain HTTP request was sent to HTTPS port` on `/user/1/edit`; the fixture route itself rendered as an
authenticated page with `default_admin` on both sides. This is a `--direct` artefact, not a form failure.

### Findings in brief
- **The guard fixes R05 without side effects.** The separate corrective comparison (Before: the MR-only
  `issue-2951317-regression`; After: the same plus `2951317-foreign-custom-validity-guard.patch`) flips G2 from fail to
  pass. Every other After-side check has the same outcome; the 16 diagnostic rows are unchanged. The proposed
  `JavascriptStatesForeignValidityTest` fails on the MR-only side and passes with the guard (PHPCS/PHPStan clean).
- **Native HTML5 validation works in the separately declared variant.** With `enable_html5_validation` on for both
  sides, Before has no required inputs and the empty Save performs one POST (Drupal returns 3 server errors); After has
  two required inputs, reports `valueMissing`, performs **no POST**, and focuses `input[name="n_required"][value="na"]`.
  Selecting a real option allows the POST and the accepted message, by pointer and by keyboard. Verdict:
  `reproduced-and-fixed`.

- **Supported surface works.** Static required radios move `required` to the inputs and expose `role=radiogroup` (A1/A2, R01).
  A radios element with its own dynamic required state handles only its own group, preserves selections, hides/shows its own
  `_none`, and is invalid while required with `_none` selected (B1-B7, E1-E4/E7, R02). AJAX replacement reattaches working
  behaviour after two rebuilds (I1-I6, R08).
- **The broad selector's failures are confined to unsupported container usage.** A `required` state on an enclosing fieldset,
  container, details or shared wrapper makes the optional second group required and strips the required attributes from the
  statically required first group, at initialization and on every transition (C, D, E5, R03). The documentation explicitly
  says `required` cannot be used with field containers, and no production Core form does so at the merge base.
- **The new legend-marker removal does change behaviour in that same unsupported usage.** At page load, a false required
  state on a fieldset removes the required markers from descendant legends (the nested checkboxes legend and the nested
  required fieldset legend), which the old `label.js-form-required` selector did not (F1/F2/F5, R04). Supported siblings
  are unaffected (F7-F10). The label-marker removal for descendant textfields is pre-existing (F3/F6).
- **One supported-element behaviour change: foreign custom validity is destroyed.** With an independent script's message on
  the first real option, enabling required with `_none` selected replaces it with "Select an option."; selecting a real
  option then clears it and the group becomes valid (G2, R05). Before preserves the foreign message throughout. The MR's own
  clear path avoids clearing messages it does not own, so the set path is inconsistent. This is the only introduced
  regression in the run.
- **Existing defects the MR does not close:** a disabled first real option defeats the hidden-`_none` custom-validity
  workaround (H2, R07); a generic `_none` option is still treated as an empty sentinel (E6, R06); descendant textfield
  labels were already stripped by the old selector (F3/F6).
- **No JavaScript errors** were recorded on either side in the final regression run.

### Related follow-up and intake provenance

The issue intake snapshot was refreshed on 2026-11-28 during this evaluation and is the source for comments #116, #120
and #130 (the latter is the task brief posted on the issue) and for child issue #3642299, "Improve the robustness and
accessibility of radio groups in dynamic forms". That child issue names the broad-selector/unrelated-group, `_none`,
custom-validity, combined-conditional-state and AJAX concerns as its scope, and says regressions introduced by #2951317
should be addressed in #2951317. The R05 foreign-validity regression is therefore proposed for the MR, while the
diagnostic container/marker/disabled-option evidence belongs with #3642299. The refreshed intake is not a modification
of the October run evidence.

### Limits carried forward

- Native HTML5 validation was tested only in the separately declared native variant; the main regression run has
  `form.noValidate = true` on both sides, so its invalid groups do not block the POST (both sides posted once and Drupal
  returned server-side validation errors).
- The native run's result is recorded in the run's own `SUMMARY.md` and in `REGRESSION-INVESTIGATION.md`; the main run's
  verdict is `mixed` because of the single regression and the diagnostic rows, not because of a harness failure.
- No person-led keyboard or screen-reader pass; no contributed module was installed; no Firefox/WebKit/dark/forced/narrow
  runs are included unless a separate run directory says so.

## Candidate follow-up on MR !15536 (2026-12-22)

DRAFT. Local candidate only; nothing is pushed or posted. It does not replace any earlier section.

| Identity | Value |
|---|---|
| Core, both sides | `2fd326b217889363b257323ad0d3f56445f78bab` (main, 2026-12-22) |
| Prior MR tip | `c76e92449272afc950f8973ed14ccf02ff4a10be` |
| Variant | `2951317-candidate-native-validation` (fixture v3, `enable_html5_validation` on both sides) |
| Candidate patch SHA-256 | `79c6b167cf83370648e9eb80c9f7327cf822e7a9889fb08d658cf7ad1c8f15f2` |
| Interdiff SHA-256 | `a954b8a64f43bfdd8939d6109d459556df2b22d040088f4f80d80028cbc3adff` |

The interdiff from the MR tip changes 3 files: `core/misc/states.js`, the `JavascriptStatesForm` fixture and `JavascriptStatesTest`. In `states.js` the radios handling now runs only when the event target has `role="radiogroup"`. A required state on a container no longer reaches radios inside it. The legend marker removal for other targets is back to `label.js-form-required`. A custom validity message set by another script is neither replaced nor cleared.

Checks: the full patch validates on `2fd326b2` (parse, pre-image blobs, apply, whitespace). The MR patch plus the interdiff gives the same tree as the full patch. The interdiff applies to `c76e9244`.

Tests, run through scripts/try-tests.mjs on the refreshed pair:

| Test | Before | After |
|---|---|---|
| JavascriptStatesTest | OK, 1 test, 272 assertions | OK, 3 tests, 321 assertions |
| ElementTest | OK, 1 test, 102 assertions | OK, 2 tests, 106 assertions |
| FormTest | OK, 16 tests, 644 assertions | OK, 16 tests, 644 assertions |

The new `testRequiredStateLeavesOtherRadiosAlone` fails with `states.js` from `c76e9244` and with the previous candidate (the radios inside the container have 0 required inputs, expected 2) and passes with this change. Run as a diagnostic in the After checkout, which was restored afterwards.

Native replay (Chromium, light, 1280x900, scripted): Before sent one POST on an empty submit; After sent none and focus moved to the required radio. A valid choice and keyboard submit were accepted. Introduced regressions: none.

Not verified: the Umami MultipleRequestsPerformanceTest, which skips on SQLite ("only run on MySQL"); pipeline 1053292 failed that test on the MR with ScriptBytes 3045573 against an upper bound of 3043415, so its range is expected to need updating, and the candidate adds more JavaScript; Firefox, WebKit, forced colors, a person-led keyboard pass and screen readers.

### MR movement and CI (2026-12-22)

Read with `git fetch` and the public GitLab API; no discussion threads were read (HTTP 401).

| Item | Value |
|---|---|
| MR tip now | `20d69434c4a059536b1f387f61eb9aa6caf0febf` (merge of `drupal:main`) |
| Earlier follow-up on the branch | `db06c93d88b9ca3136463479c045ee1134b9c385` |
| Latest MR pipeline | 1118576, 2026-12-22, failed; 1118575 was canceled |
| Blocking failure | `MultipleRequestsPerformanceTest::testUmamiPerformance`: ScriptBytes 3046473, allowed 3039415 to 3043415 |
| Pipeline 1053292 (2026-11-18) | same test: ScriptBytes 3045573 |
| Where the expected value is stored | `core/profiles/demo_umami/tests/src/FunctionalJavascript/MultipleRequestsPerformanceTestAssertions/umamiNodeAddEditor.yml`, `ScriptBytes: 3041415` |

The interdiff to the current tip (`branches/2951317-interdiff-mr-tip-20d69434-to-candidate.patch`, SHA-256 `209b8d2d7a57195b51537c82f3310c860b5e7b8bf14d581bb64d766782a84aba`) applies to that tip. The revised code adds JavaScript, so the ScriptBytes value must be taken from the next CI run on the pushed commit. The Umami test cannot run in the lab (SQLite).

