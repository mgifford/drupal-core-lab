# Required radio groups: #2951317

DRAFT. Updated 2026-11-29 with a re-test of the current MR tip; the October 2026 evaluation is preserved below. Start with the 2026-11-29 section for the current result.

[Drupal issue](https://www.drupal.org/project/drupal/issues/2951317) · [MR !15536](https://git.drupalcode.org/project/drupal/-/merge_requests/15536)

The corrected replay summary reports **eleven applicable checks passed** on the pinned Drupal 12 comparison. Native HTML5 submission blocking was not exercised because native validation is disabled in this configuration. The mixed verdict preserves that gap; it is not an assertion failure or a readiness-to-merge assessment.

- Core on both sides: `ad11ba71c0f09b856e45dfdb8db155b5a588712d`.
- MR tip: `ab7ab046f920f7a5a29704888976e56b6a36514a`.
- Before: shared fixture patch only. After: shared fixture, then the unchanged MR patch.
- Registered comparisons: `2951317-pinned` and `2951317-latest`; only pinned runtime evidence was reviewed here.

See [EVIDENCE.md](EVIDENCE.md), [received evidence](received/2026-10-17/README.md), [REPRODUCE.md](REPRODUCE.md), [patch provenance](BRANCHES.md), and [variant scenario](variants.json).

Remaining: preserve the corrected full results, test a separately declared HTML5-validation-enabled comparison, complete keyboard and synthetic Guidepup review, cover the remaining browser/preferences matrix, and read inaccessible MR review threads before a full MR review. No upstream changes or comments were posted.

## 2026-11-29: extended regression investigation (new)

DRAFT. The latest MR tip (`c76e9244`) was compared with the MR merge base (`29b0a0b22`) under an extended Form API
fixture, to test the broad `$(e.target).find('input[type="radio"]')` handling and the new legend-marker removal.

- **Supported usage works**: static required radios move `required` to the inputs, expose `role=radiogroup` and keep one
  legend marker; a radios element with its own dynamic required state, `_none` option and AJAX replacement behaves as
  intended. Zero JavaScript errors on either side.
- **The broad selector's harmful cases require a documented-unsupported configuration**: a `required` state on a
  fieldset/container/details/shared wrapper makes an optional child group required and strips the required attributes
  from a statically required child at initialization and on transitions. The states documentation says `required`
  cannot be used with field containers, and no production Core form does it at the merge base.
- **The new legend removal changes behaviour only in that same unsupported configuration**: at page load a false
  required state on a fieldset removes required markers from descendant legends. Supported sibling markers are not
  affected. The descendant textfield label removal is pre-existing on both sides.
- **One supported-element regression**: with a custom validity message set by an independent script, enabling required
  with `_none` selected replaces it with "Select an option.", and choosing a real option then clears it and the group
  becomes valid. Before preserves the foreign message. A two-line ownership-preserving guard was evaluated in a
  separate corrected comparison: G2 passes with it and every other After-side outcome is unchanged. A focused PHPUnit
  test fails on the MR-only side and passes with the guard (PHPCS/PHPStan clean). Neither is folded into the main
  After side. The broader robustness work (selector restriction, marker isolation, disabled options, Conditional
  Fields) belongs with the child issue #3642299 that names this issue as its parent.

The separately declared native-validation variant (same fixture, `enable_html5_validation` on for both sides) shows the
intended browser behaviour: the empty required group is blocked before any POST and focus moves to the first radio; a
valid choice is accepted by pointer and by keyboard. The main comparison keeps `novalidate`, so its POSTs are Drupal's
server-side validation, not native constraint validation.

Read [REGRESSION-INVESTIGATION.md](REGRESSION-INVESTIGATION.md) and
[regression-findings.json](regression-findings.json). The October evidence below and in [EVIDENCE.md](EVIDENCE.md) is
preserved; the new runs are in `playwright/2026-11-29T07-05-25-501Z-chromium-light-1280x900/` (final regression), the
native-validation run, and `playwright/2026-11-29T11-09-00-543Z-chromium-light-1280x900/` (guard comparison); the test
result is `tests-proposal/TRY-TESTS.md`.
