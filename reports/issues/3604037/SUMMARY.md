# #3604037: Indicate that grouping elements have child element errors

Last updated: 2026-11-28.

**Corrective interdiff prepared and verified in a browser and with functional tests. Independent review, CI and manual accessibility verification remain outstanding.**

- Issue: [#3604037](https://www.drupal.org/project/drupal/issues/3604037)
- Current contribution: [MR !17947](https://git.drupalcode.org/project/drupal/-/merge_requests/17947)
- Original contribution: [MR !17078](https://git.drupalcode.org/project/drupal/-/merge_requests/17078)
- [Published contribution branch](https://git.drupalcode.org/issue/drupal-3604037/-/tree/3604037-grouping-errors-review-fixes)
- [November 27 review](https://www.drupal.org/files/issues/2026-11-27/2026-11-27-12-30-summary.md)
- [Response to the November 27 review](REVIEW-2026-11-27-RESPONSE.md)
- [Verification run, 2026-11-29](VERIFICATION-2026-11-29.md)

## Problem

When a form contains validation errors inside closed or inactive grouping elements, users cannot easily identify which groups contain the errors.

This affects standard details elements, accordion-style details and vertical tabs.

The proposed implementation provides visible and programmatically determinable error indicators, supporting WCAG 3.3.1 Error Identification and 1.3.1 Info and Relationships.

See [REPRODUCE.md](REPRODUCE.md) for reproduction instructions.

## Proposed resolution

The contribution builds on Kent Richards's original MR !17078 and retains its commit history.

The implementation provides:

- An error border positioned using logical CSS properties.
- An error icon and error-coloured label.
- A visually hidden "(contains error)" indicator.
- A `data-child-error-count` attribute on details elements.
- Forced-colours support using system colours.
- The approved input border colour for the active vertical tab.

## November 27 review corrections

The review of MR !17947 at `18339ce7de` found three blockers, four "should fix" items, five nits and three change-record
gaps. Every item is tracked, with its evidence, in
[REVIEW-2026-11-27-RESPONSE.md](REVIEW-2026-11-27-RESPONSE.md) and
[REVIEW-2026-11-27-FINDINGS.json](REVIEW-2026-11-27-FINDINGS.json).

| Correction | State |
|---|---|
| Restored the approved active vertical tab border colour from `76350c2fb34` | Corrected; needs a browser look |
| Removed the "Details" fallback title | Corrected; unit and kernel tests fail on the reviewed MR and pass here |
| Moved the separating space into the indicator span in every core details template | Corrected; markup verified on three themes |
| Rendered the indicator in the Umami and Starterkit templates | Starterkit verified; Umami needs a profile-level test |
| Removed the dead `::after` rule and regenerated the CSS | Corrected; core-wide CSS check passes |
| Calculated `child_error_count` once, from `#children_errors` | Corrected and verified |
| Documented the count as descendant elements flagged with an error | Documented; counting unchanged |
| Made `childErrorIndicator` optional in the `Drupal.theme.verticalTab` JSDoc | Corrected |
| Removed the duplicated `.details.error` border rule | Corrected by cascade proof |
| Set the Umami stylesheet baseline to the measured `931549` | Provisional; see the blocker below |

## Historical review feedback (Nov 4, comment #61) and how it stands

This table records what the Lab did in November. Two of those decisions were wrong and were reversed on
November 27; they are kept here as history.

| Concern | Implementation then | Status now |
|---|---|---|
| Missing or empty details titles | Provide a translatable fallback title | **Reversed.** The fallback added a visible title only after validation failed and replaced a title of "0". Removed in the November 27 correction. |
| JavaScript compatibility | Make `childErrorIndicator` optional | Kept; JSDoc made optional too |
| Incorrect test assertions | Replace defective assertions | Kept; `DetailsTest` rewritten for the November 27 cases |
| Error attributes on unrelated containers | Restrict attributes to details elements | Kept |
| Unused preprocessing variable | Consume `child_error_count` in Twig | Kept, then consolidated into `FormPreprocess` on November 27 |
| HTML embedded in translatable strings | Move markup into templates | Kept |
| Incorrect CSS selector and physical border | Correct selector and use logical properties | Kept |
| Border changes affecting unrelated tabs | Restore original border token | **Reversed.** The change was intentional and UX-approved. The input border colour was restored on November 27. |

The Lab's earlier note that reverting the border token was a fix was incorrect. Kent Richards's change was deliberate and
approved; it intentionally affects active tabs without errors.

## Published contribution

On November 25, 2026, the existing Lab interdiff was applied to the original MR revision and committed to a new branch.
Current Drupal Core main was then merged without conflicts.

| Property | Value |
|---|---|
| Original MR | !17078 |
| Original MR revision | `c3c52b00781f8f2f3e94ee1697d48fe39496d4f8` |
| Follow-up commit | `7d4d38092b` |
| Core base at publication | `8bb21381d6` |
| Published merge commit | `8b3e016996578d7b90fcc22d25677d43acdb118d` |
| Reviewed merge commit (MR !17947) | `18339ce7ded3f27c42f69a895090da06f82334ac` |
| Contribution branch | `3604037-grouping-errors-review-fixes` |
| Replacement MR | !17947 |
| Files changed relative to Core main | 20 |
| Insertions | 544 |
| Deletions | 7 |

The original MR branch remains unchanged. The issue fork's automatic synchronization was unsuccessful, but this did not
prevent publication of the updated contribution branch.

## November 27 correction branch

| Property | Value |
|---|---|
| Core merge base | `1196ce0d2ef2c48aa0a6b77d7433f74fa9a00833` (verified merge base, not assumed) |
| Reviewed MR tree | `2909b874376103458c0821041ed5499df37d9019` |
| Corrected tree | `abd8943c92f84bd1373cdd50048e281c24e2dde7` |
| Corrective interdiff | [3604037-nov27-review-vs-mr17947-18339ce7.interdiff.patch](branches/3604037-nov27-review-vs-mr17947-18339ce7.interdiff.patch) |
| Interdiff SHA-256 | `54279c8a603162a9f9ce472c77fa28c5f60155f7e307ebe947a5203f0eb6f67e` |
| Standalone patch from the merge base | [3604037-nov27-standalone-vs-1196ce0d.patch](branches/3604037-nov27-standalone-vs-1196ce0d.patch) |
| Standalone SHA-256 | `e39ad04046a82247bac13309f08f747bd0e432f9eb7e26440f464d819bd5f1a3` |
| Registered comparison | `3604037-review-fixes` |
| Files changed by the interdiff | 20 (408 insertions, 57 deletions) |

Patch stacks for the registered comparison, applied to core `1196ce0d2ef`:

- **Before:** `3604037-mr17947-18339ce7.patch` — reconstructs the reviewed MR tree exactly.
- **After:** the same patch, then the corrective interdiff.

Both tree identities were verified in isolated Git indexes, not by comparing patch files. The historical fixture patches are
not applied: both changes are already inside the MR, and applying them again conflicts.

## Automated testing evidence

### November 29 (this correction, in a browser and with functional tests)

Built the registered pair (`baseline-3604037-review-fixes`, `issue-3604037-review-fixes`) on core `1196ce0d2ef` and ran the
browser evaluator and the functional tests. Full results: [VERIFICATION-2026-11-29.md](VERIFICATION-2026-11-29.md).

| Check | After | Reviewed MR |
|---|---|---|
| Active tab border, light / dark | `#8e929c` / `#999` (input border) | `#d4d4d8` / `#43454a` (general border) |
| Tab name, Default Admin | `Second group element (contains error)` | `Second group element(contains error)` |
| `FormGroupingElementsTest::testVerticalTabValidationVisibility` | pass, 10 assertions | fail on the missing space |
| Default Admin `FormGroupingElementsTest` indicator test | pass, 11 assertions | fail |
| New independent-error-groups test | pass, 10 assertions | n/a (introduced by the correction) |
| `NodeEditFormTest` | pass, 4 tests, 112 assertions | not run |
| `ElementsVerticalTabsTest` | pass, 3 tests, 23 assertions | not run |
| Hover contrast `4.17:1` rows | present, identical to Before | present |
| Browser run errors | 0 | 0 |

### November 27/28 (this correction, no DDEV)

Run without DDEV, on the host, in `envs/3604037-review`:

| Test | Reviewed MR | Corrected |
|---|---|---|
| `core/tests/Drupal/Tests/Core/Render/Element/DetailsTest.php` | 8 tests, 24 assertions, **3 failures** | 8 tests, 24 assertions, pass |
| `core/tests/Drupal/KernelTests/Core/Render/Element/DetailsIndicatorTemplateTest.php` (new) | 7 tests, 33 assertions, **7 failures** | 7 tests, 41 assertions, pass |

Logs are in [phpunit/](phpunit/) (`2026-11-27-nov27-*`). Code checks: [lint/2026-11-27-3604037-review-fixes.md](lint/2026-11-27-3604037-review-fixes.md).

Not run in that step: the Functional and FunctionalJavascript tests, the Umami performance test and every browser check.
They were run on November 29, above.

### November 17 (historical, older implementation)

The November 17 evaluation used a Lab port of MR !17078 at `c3c52b00` onto Core `29b0a0b2256e`. Targeted After tests and
Core lint passed on that revision. It covered standard details, accordion-style details, vertical tabs with multiple
validation errors, light and dark appearance, forced-colours emulation, error indicators and accessible text.

See the [November 17 Playwright evaluation](playwright/2026-11-17T23-46-32-155Z-evaluate/SUMMARY.md) and
[EVIDENCE.md](EVIDENCE.md). Those runtime results do **not** verify MR !17947 or the November 27 correction.

## Outstanding contrast findings

The November 17 automated evaluation identified six light-mode hover text contrast measurements below 4.5:1.

Static reading on November 27 shows the hover text colour and hover background are pre-existing Default Admin declarations,
last changed in core main by commit `448cc516b3`. The MR adds only `:not(:hover)` guards. The ratio was not recomputed,
because the tokens use `color-mix(in lch, …)` and no browser was run.

Do not classify these as pre-existing without the sequential measurement described in
[REVIEW-2026-11-27-RESPONSE.md](REVIEW-2026-11-27-RESPONSE.md#r27-x-04).

## Related issues and agreed follow-ups

| Issue | Scope |
|---|---|
| [#2848507](https://www.drupal.org/project/drupal/issues/2848507) | Original grouping element error indicator work |
| [#3619387](https://www.drupal.org/project/drupal/issues/3619387) | Forms sidebar toggle error indicators |
| [#3625458](https://www.drupal.org/project/drupal/issues/3625458) | Dark-mode error text contrast |
| [#3631321](https://www.drupal.org/project/drupal/issues/3631321) | Distinguishing inactive vertical tabs in forced colours |
| [#3631337](https://www.drupal.org/project/drupal/issues/3631337) | Semantic system colours for errors and warnings |
| [#3631335](https://www.drupal.org/project/drupal/issues/3631335) | Red accent colour and error colour similarity |
| [#2915899](https://www.drupal.org/project/drupal/issues/2915899) | Enable Inline Form Errors in Standard |

Avoid expanding this MR to address unrelated design-system problems already identified for follow-up.

## Patch provenance and reproduction

| Resource | Location |
|---|---|
| Current upstream contribution | [MR !17947](https://git.drupalcode.org/project/drupal/-/merge_requests/17947) |
| November 27 corrective interdiff (primary) | [Interdiff](branches/3604037-nov27-review-vs-mr17947-18339ce7.interdiff.patch) |
| November 27 standalone patch (secondary) | [Standalone](branches/3604037-nov27-standalone-vs-1196ce0d.patch) |
| Reviewed MR reconstruction | [MR patch](branches/3604037-mr17947-18339ce7.patch) |
| Review response | [REVIEW-2026-11-27-RESPONSE.md](REVIEW-2026-11-27-RESPONSE.md) |
| Review findings, machine-readable | [REVIEW-2026-11-27-FINDINGS.json](REVIEW-2026-11-27-FINDINGS.json) |
| Change record draft | [CHANGE-RECORD-DRAFT.md](CHANGE-RECORD-DRAFT.md) |
| MR title and description draft | [MR-DESCRIPTION-DRAFT.md](MR-DESCRIPTION-DRAFT.md) |
| Patch provenance | [BRANCHES.md](BRANCHES.md) |
| Historical standalone proposal | [Standalone patch](branches/3604037-comment61-standalone.patch) |
| Interdiff used for the November publication | [Comment #61 interdiff](branches/3604037-comment61-vs-mr17078-c3c52b00.interdiff.patch) |
| Original MR snapshot | [Original MR patch](branches/3604037-grouping-elements-child-errors-default-admin.patch) |
| Historical Lab port | [Current-main port](branches/3604037-comment61-current-main.patch) |
| Reproduction instructions | [REPRODUCE.md](REPRODUCE.md) |
| Recipe | [repro_3604037](../../../recipes/repro_3604037/) |
| Evaluation evidence | [EVIDENCE.md](EVIDENCE.md) |
| Screenshots and scripted results | [playwright/](playwright/) |
| PHPUnit results | [phpunit/](phpunit/) |
| Code checks | [lint/](lint/) |
| Earlier measurements | [EVALUATION-2026-10-01.md](EVALUATION-2026-10-01.md) |
| Historical comment draft | [ISSUE-COMMENT-DRAFT.md](ISSUE-COMMENT-DRAFT.md) |
| Historical status snapshots | [November 17](STATUS-2026-11-17.md), [November 23](STATUS-2026-11-23.md), [October 2](STATUS-2026-10-02.md), [October 1](STATUS-2026-10-01.md) |

The historical standalone patch and interdiff are retained for reproducibility and provenance. Neither should be reapplied
to the published contribution branch or to the November 27 correction.

The historical Lab comparison uses test-support patches to provide multiple invalid fields and vertical tabs. These fixtures
must remain distinguishable from production implementation changes. For the November 27 comparison the MR itself supplies
those fixture changes, so no Lab fixture patch is applied.

## Remaining verification

- Measure the Umami `umamiNodeAddEditor` stylesheet bytes on the corrected tree.
- Re-run the complete `FormGroupingElementsTest` file in one pass; one earlier attempt hit a Selenium session error.
- Narrow (480 px and 320 px) and `/fa/` right-to-left browser runs; the tab-state run used 1000x900 only.
- Confirm the accessible name in a browser and with VoiceOver or NVDA.
- Real Windows High Contrast testing.
- Firefox and Safari verification.
- Narrow viewport, actual zoom and translated RTL verification.
- Sequential contrast attribution for the six hover findings.
- Core-wide CSS check on the published revision (the local check passes).
- Classification of the leftover dead `::after` rules in core main (follow-up).

## Next action

Build the `3604037-review-fixes` pair and run the evaluator, then run the targeted Functional tests. The corrective
interdiff is ready but must not be pushed without the owner's approval.

Generated with the help of an LLM.
