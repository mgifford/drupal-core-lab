# What remains to finish #3545814

**DRAFT.** Written 2026-11-27 after the host ran out of capacity for another DDEV start. Nothing here is a substitute for the recorded evidence; it is the short list of what the evidence still lacks.

## One outstanding check: run proposal C

Proposal C is prepared, checked to apply at the MR tip and on `main`, and registered as the variant `3545814-proposal-c`. Its first draft used `NULL` for the non-exposed case and was corrected to `'before'` (the Form API default) so the filter configuration form's visible `Value` label stays unchanged; use the corrected patch. Its environment (`envs/issue-3545814-c`) was created but not installed because DDEV was held by concurrent sessions and the host began killing DDEV processes (SIGKILL during Mutagen sync).

When the host is free:

```bash
node scripts/lab-env.mjs stop 3083103-poc
node tools/compare/setup.mjs 3545814-proposal-c
node tools/playwright/evaluate-3545814.mjs 3545814-proposal-c
```

What to look for in the run: the numeric value field's label has class `visually-hidden` (so the accessible name `Value` is still present), the fieldset is 238 px high again, and axe reports no `label` or `select-name` violation. Everything else should match the MR run.

After the run, regenerate coverage and update the reports:

```bash
node scripts/coverage.mjs 3545814
node scripts/check-draft.mjs 3545814
```

## Downloads that make the matrix reproducible

The lab's resolved Playwright revision needs its own browsers (the cache had a different revision):

```bash
cd tools/playwright
node node_modules/playwright/cli.js install chromium webkit firefox
```

Chromium 1252, WebKit 2386 and Firefox 1569 were installed this session. Firefox still crashes on every new page on this macOS 27 host ("Target crashed"); record it as blocked, not as a pass.

## Checks not run here

- The wider related test classes on both sides: `core/modules/views/tests/src/Functional/Plugin/ExposedFormTest.php`, `.../ExposedFormCheckboxesTest.php` and `core/modules/views_ui/tests/src/Functional/ExposedFormUITest.php`. Run them with `node scripts/try-tests.mjs 3545814-pinned reports/issues/3545814/tests-proposal --existing core/modules/views/tests/src/Functional/Plugin/ExposedFormTest.php core/modules/views/tests/src/Functional/Plugin/ExposedFormCheckboxesTest.php core/modules/views_ui/tests/src/Functional/ExposedFormUITest.php` once both sites are healthy.

- `node scripts/lint.mjs 3545814-pinned` — the same PHPCS and PHPStan were run directly and pass; the script also runs JS/CSS checks, which this change does not touch.
- `node tools/playwright/tree-diff.mjs 3545814-pinned` and `screenreader.mjs` — need both sites. The evaluator already records the accessibility snapshot of each control; the tree diff would add whole-page ARIA and synthetic speech.
- A real screen reader and a person's keyboard pass (`TESTING-CHECKLIST.md`).

## Second pass (2026-11-27)

A second agent re-checked the MR snapshot, the test interdiff and the patch stacks, and captured the rendered DOM, computed names, axe, keyboard and submissions independently; see the Independent verification section of [EVIDENCE.md](EVIDENCE.md) and `verification/`. It also corrected the proposal C draft from `NULL` to `'before'`.

## Then, and only then

The issue can be proposed as **Needs review** (MR + C + tests). RTBC still requires a clean CI run on the published revision and independent human review. Nothing is posted to drupal.org by the Lab.
