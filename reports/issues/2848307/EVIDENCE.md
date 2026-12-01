# Evidence: #2848307 table and tableselect inline errors

Status: **DRAFT.** Reconciled against the published MR on 2026-11-30. No person has reviewed the
patch or the accessibility result, nothing was posted or pushed by this lab. The PHPUnit suites were
re-run on the MR's merge base; the browser evaluator has not been re-run there.

## Identity (2026-11-30)

| | |
|---|---|
| Issue | https://www.drupal.org/project/drupal/issues/2848307 — **Needs review**, 32 comments, last changed 2026-11-26 |
| Current MR | [!17981](https://git.drupalcode.org/project/drupal/-/merge_requests/17981), opened 2026-11-26 by `mgifford`, not draft |
| MR head | `6b32368ac0db99f19cd6f1d591d1de2e2fdb8eae` (merge of `f0189f2` with `main` `7208feae`) |
| MR diff base | `7208feae113a1a3d06e6385772efadb8a90a4a39` |
| MR change commit | `f0189f2c5896e2dd3adc86a466f42b7663f82af6`, parent `0387fb948f786bc344a5cc54aa0d98b8f552e378` |
| Pipeline | `1070185`, **success** on the merge result `c92b1b7c87da` (33 jobs: 24 success, 7 manual, 2 allowed failures on PHP 8.6) |
| Canonical MR patch | [branches/2848307-mr17981.patch](branches/2848307-mr17981.patch), SHA-256 `a4c7c991d1bb1f269d3e53aca3b0c67f580c688ed72ac25150ad3aecb015ccc7` |
| Earlier MR | [!16355](https://git.drupalcode.org/project/drupal/-/merge_requests/16355), head `46e9b7e7`, conflicting, branch hidden 2026-11-26, pipeline failed |
| Core base used by the November tests | `0387fb948f786bc344a5cc54aa0d98b8f552e378` (Drupal 12.0-dev, 2026-11-25) |

See [BRANCHES.md](BRANCHES.md) for every artifact and how each was verified.

## Historical results: 2026-11-26

These were run on `0387fb948f7` with the **Lab consolidated patch**
([branches/2848307-table-inline-errors.patch](branches/2848307-table-inline-errors.patch),
SHA-256 `76eb82ba98a5a89ef76e10c32f868ef98dfa953853383e725b9f97e556dc0862`). That patch produces
tree `8c37c5865ffd147c31e5435ef8648d22a0d98609` — **the tree of the MR's change commit `f0189f2`**. The
implementation is the same; the base is not the MR's merge base.

| | |
|---|---|
| Lab variant (historical) | `2848307-latest` ([variants.json](variants.json)) |
| Before | `baseline-2848307`: core `0387fb94` + test-only patch |
| After | `issue-2848307`: core `0387fb94` + consolidated patch |
| Drupal / PHP | Drupal 12.0-dev / PHP 8.5.7 |
| Theme | `default_admin` (Standard install; `form_test` enabled for the fixture) |
| Browser | Chromium 157.0.8103.79, macOS arm64, 1280x900 |
| Runner | `ddev phpunit`; Playwright with the installed Chrome; Guidepup virtual screen reader over a jsdom snapshot |

Both sides carried the same test-only fixture
([branches/2848307-tests-only.patch](branches/2848307-tests-only.patch), SHA-256 `d7dc0f08…`), so the
only difference was the production patch.

| Run | Before (test-only) | After (consolidated) | Output |
|---|---|---|---|
| New functional, FunctionalJavascript and unit tests | **19 tests, 4 errors, 10 failures** | **19 tests, 62 assertions, OK** | [before](tests/before-pristine.txt), [after](tests/after-fix.txt) |
| `UninstallTest::testUninstallPage` | **1 test, 80 assertions, 1 failure** | **1 test, 80 assertions, OK** | [before](tests/before-uninstall.txt), [after](tests/after-uninstall.txt) |
| Full `inline_form_errors` suite | — | **28 tests, 147 assertions, OK** | [after](tests/after-ife-suite.txt) |
| `ElementsTableSelectTest` (functional) | — | 9 tests, 30 assertions, OK | run 2026-11-26 |
| `ElementsTableSelectTest` (FunctionalJavascript) | — | 2 tests, 19 assertions, OK | run 2026-11-26 |
| `ModuleUninstallFilterTest` | — | 1 test, 8 assertions, OK | run 2026-11-26 |
| `FormElementInlineErrorTest` (kernel) | — | 1 test, 1 assertion, OK | run 2026-11-26 |

The before failures are the expected regression: two inline messages instead of one, a table with no
`aria-describedby`, a summary link that leaves focus on `BODY`, and no error wrapper.

Browser evidence: [lab/2026-11-26T08-02-42-656Z](lab/2026-11-26T08-02-42-656Z/SUMMARY.md) — 24
screenshots (2 sides × 3 colour modes × 4 scenarios), DOM associations, keyboard focus, Guidepup.

- Before/after per scenario: summary-only error, no table ID/describedby (uninstall); one versus two
  inline messages and `aria-invalid` controls (tableselect); summary link named after a child row
  (`Update Alpha`) versus the group ("No rows selected.").
- Keyboard: Enter on the summary link moved focus to `TABLE` after, and stayed on `BODY` before;
  the next Tab reached the first checkbox; `tabindex="-1"` added no tab stop.
- Guidepup (synthetic, not VoiceOver/NVDA): after, the table's accessible description contains the
  error; before, every control repeats it.
- Lint: [PASS](lint/2026-11-26-2848307-latest-after.md) (CSpell, PHPStan, PHPCS, twig-cs-fixer,
  ESLint; 24 s). No CSS source changed.

## Implementation equivalence: proved 2026-11-30

Applied against the shared bare repository with a temporary index, so no working checkout changed:

| Check | Result |
|---|---|
| `0387fb94` + consolidated patch | tree `8c37c5865ffd` |
| `f0189f2^{tree}` (MR change commit) | tree `8c37c5865ffd` — **equal** |
| `7208feae` + `2848307-mr17981.patch` (published `.diff`) | tree `fa90d691ac566` |
| `6b32368^{tree}` (MR head) | tree `fa90d691ac566` — **equal** |
| `0387fb94` + experimental patch, then the historical interdiff | tree `8c37c5865ffd` — **equal** |

Core moved 58 files (+886/−365) between `0387fb94` and `7208feae`; none is in the MR's 14-file change.
The two patch texts differ only in abbreviated `index` lines and hunk-header context (different Git
versions), which is why their byte sizes differ (50343 vs 49447).

## Fresh verification of the published revision: 2026-11-30

- **Upstream CI**: pipeline `1070185` is **success** on the merge result `c92b1b7c87da`.
  - Passed: PHPUnit Build, Nightwatch, Kernel 1–3, Functional 1–8 (required jobs), and the required
    PHP 8.5 unit jobs.
  - Failed but **allowed to fail**: `PHPUnit Unit (Core) [8.6-ubuntu]` and `PHPUnit Unit (Component)
    [8.6-ubuntu]`. The failing test classes are unrelated to this change
    (`YamlDiscoveryTest`, `YamlDirectoryDiscoveryTest`, `HelpTopicTwigLoaderTest`,
    `ExtensionDiscoveryTest`, `package_manager\ExecutableFinderTest`), all on the unreleased PHP 8.6.
  - Not run: 7 manual jobs (test-only changes, performance, repeat-class, PHPStan rules).
- **Review threads**: none. The only MR note is Tugboat's preview notice; `blocking_discussions_resolved`
  is true. Read with the repository token (`read_api`), not inferred from an empty HTML page.
- **Local re-run on `7208feae`**: the pair `2848307-mr17981` was built on 2026-11-30 (Before: core plus
  the test fixture; After: the same core plus the exact published `.diff`, recorded by setup as
  `2848307-mr17981.patch a4c7c991`). The suites below ran on After with the Lab-only weakness module
  also enabled; that module adds routes and touches none of these tests.

  | Run | Result | Output |
  |---|---|---|
  | Full `inline_form_errors` suite | **OK, 28 tests, 147 assertions** | [fresh-ife-suite.txt](tests/fresh-ife-suite.txt) |
  | `UninstallTest` | **OK, 3 tests, 90 assertions** | [fresh-uninstall.txt](tests/fresh-uninstall.txt) |
  | `ElementsTableSelectTest` (functional) | **OK, 9 tests, 30 assertions** | [fresh-tableselect.txt](tests/fresh-tableselect.txt) |
  | `ElementsTableSelectTest` (FunctionalJavascript) | **OK, 2 tests, 19 assertions** | [fresh-tableselect-js.txt](tests/fresh-tableselect-js.txt) |
  | `ModuleUninstallFilterTest` | **OK, 1 test, 8 assertions** | [fresh-uninstall-filter.txt](tests/fresh-uninstall-filter.txt) |

  The fresh counts equal the November ones. That is expected for identical code, and now observed on
  the MR's own merge base rather than inferred from the tree proof.

## Weakness investigation: 2026-11-30

Two suspected defects were raised against the Lab patch. Both are present in !17981 (same tree), and
both were **reproduced on 2026-11-30** on the After site (core `7208feae` + the exact `.diff`) with a
Lab-only fixture module, `core/modules/system/tests/modules/lab_2848307_fixture/`, added by
[branches/2848307-lab-weakness-fixture.patch](branches/2848307-lab-weakness-fixture.patch). The probe
is `node tools/playwright/probe-2848307-weaknesses.mjs 2848307-mr17981 [--before]`; runs:
[after](lab/2026-11-30T08-27-48-569Z-weaknesses/SUMMARY.md) and
[before](lab/2026-11-30T08-27-57-161Z-weaknesses/SUMMARY.md). axe-core (WCAG 2.0–2.2 A/AA tags)
reported **no violations** on any of the four pages on either side: it has no rule for a message that
should exist but is absent, so it gives no signal for either defect.

### A. A descendant's own error is discarded when its table also has an error

`FormState::getError()` returns the **shortest matching parent prefix** (`FormState.php:1173-1184`).
For any descendant of a table that has its own error, `#errors` is therefore the **table's** message,
even when the descendant also has an independent error keyed to its own `#parents`.
`RenderElementHelper::clearInheritedError()` clears every descendant whose `#errors` equals the table
message and sets `#error_no_message = TRUE` on it (`RenderElementHelper.php`).

Consequences when a table has an error *and* a descendant has its own error:

- the equality test is always true for that descendant (it holds the inherited message), so the
  descendant's `#errors` is removed whether the two messages are identical or different;
- the descendant is no longer marked `aria-invalid`, because `RenderElementBase::setAttributes()`
  reads `#errors`;
- the descendant's own inline message is suppressed;
- its own error still reaches the **summary**, because `displayErrorMessages()` runs during
  `handleFormErrors()`, before the pre-render pass that sets `#error_no_message`.

So the "identical text" case is not the boundary: **any** independent descendant error is affected
while the table has one of its own. The same message-equality pattern appears in
`SystemAdminThemePreprocess::preprocessSystemModulesUninstall()`, where it is currently latent: the
uninstall form only ever sets the group error.

The fixture does not cover this: `child-error` (form_test) has a child error but **no** table error,
and `table`/`tableselect-*` have a table error but no child error.

### B. Error lookup uses the value path, not the render path

`FormErrorHandler::flagTableElementErrors()` does:

```php
$element = &NestedArray::getValue($form, explode('][', $name));
```

`$name` is an error key built from `#parents`, i.e. the **value** path. `NestedArray::getValue()`
walks the **render** array. `FormBuilder::doBuildForm()` sets a child's parents to
`array_merge($parent['#parents'], [$key])` only when **both** the child and the parent have
`#tree => TRUE`; otherwise the child's parents are `[$key]` alone (`FormBuilder.php:1035`).

Therefore a table inside a `#tree => FALSE` container (or any element with explicit `#parents`)
has value path `table` but render path `container][table`:

- `NestedArray::getValue($form, ['table'])` finds nothing, so `#inline_form_errors_own_error` is never
  set;
- `preRenderTableElement()` returns early: no inline message, no `aria-describedby`, no `tabindex`;
- the summary still links to the table's `#id` (found by `FormElementHelper`), so the link lands on a
  table that cannot take focus — the original bug, in that shape.

`displayErrorMessages()` already uses `FormElementHelper::getElementByName()`, which matches on
`implode('][', #parents)` during a recursive search and therefore survives the value/render split.
The flagging path does not.

The fixture has no container-wrapped or explicit-`#parents` table, and the Lab evaluator targets
"the first table with an ID", so neither gap is covered.

### Observed on 2026-11-30

**A — confirmed, and broader than the "identical text" hypothesis.** With a table error and an
independently set child error, the After site renders **one** inline error (the table's). The child
text field gets no inline message and no `aria-invalid`; the summary still links to it as
"Name in table" → `#edit-table-row1-name`, but the child's own message is never rendered. This happens
identically when the two messages are the same text and when they differ: in the differing case,
"This name is not allowed." appears nowhere on the page. Before the patch the same fixture shows two
inline messages inside the table and marks both text fields `aria-invalid` — noisy, but the child's
error at least exists on screen.

Cause: `getError()` returns the table's message (shortest prefix), so the child's `#errors` never
contains its own message, and the equality test cannot distinguish inherited from owned.

**B — confirmed.** With `#tree => FALSE` on the container, the After site's table is `#edit-table`
with no `tabindex`, no `aria-describedby` and no inline error, while the summary links to `#edit-table`
— a destination that cannot take focus. That is the original defect. The `#tree => TRUE` control on
the same form works: `#edit-wrapper-table`, `tabindex="-1"`, one `aria-describedby` target, one inline
error. Before the patch neither shape gets a summary link.

### Correction B — applied 2026-11-30

`flagTableElementErrors()` now finds the element with `FormElementHelper::getElementByName()` and
takes the reference through its `#array_parents`, so the value path and the render path no longer have
to agree. One production file and one test file; no other behaviour changes.

- `FormErrorHandlerTest`: **6 tests, 66 assertions, OK** — includes a new test for a table inside a
  `#tree => FALSE` container. [output](tests/fix-b-handler-unit.txt)
- Full `inline_form_errors` suite: **29 tests, 150 assertions, OK** (was 28/147 before the new test).
  [output](tests/fix-b-ife-suite.txt)
- Probe: the non-tree container table now has `tabindex="-1"`, one resolving `aria-describedby`
  target and one inline error; the `#tree => TRUE` control is unchanged.
  [run](lab/2026-11-30T09-05-00-244Z-weaknesses/SUMMARY.md)
- Artifacts: [interdiff](branches/2848307-b-lookup-interdiff.patch) (`9f598289…`, applies to
  `6b32368`), [full patch](branches/2848307-b-lookup-full.patch) (`333c5956…`, applies to
  `7208feae`). Both apply and produce tree `dc0bac2f0e21`.

### Correction A — applied 2026-11-30

Ownership is now recorded when the errors are handled: an element whose `#parents` match an error
key is marked `#inline_form_errors_owns_error` and its `#errors` is set to **its own** message.
`clearInheritedError()` no longer compares message text; it clears only elements that do not own an
error, keeps nested tables with their own error, and still descends into an owner to remove inherited
copies below it.

- `FormErrorHandlerTest`: **7 tests, 72 assertions, OK** (new ownership test).
  [output](tests/fix-a-handler-unit.txt)
- `RenderElementHelperTest`: **5 tests, 26 assertions, OK** (owner with the same text as the table
  is kept). [output](tests/fix-a-helper-unit.txt)
- Full `inline_form_errors` suite: **30 tests, 158 assertions, OK**. [output](tests/fix-a-ife-suite.txt)
- Probe: the differently worded child error now renders inline ("This name is not allowed.") and
  the field is `aria-invalid`; the same-text case keeps both messages because there are two real
  errors. The child's inline message still has no ID — that is the pre-existing `form-element`
  template gap owned by #3083103. [run](lab/2026-11-30T09-09-46-324Z-weaknesses/SUMMARY.md)
- Artifacts: [interdiff](branches/2848307-a-ownership-interdiff.patch) (`0f9ddaa0…`, applies to the
  B tree `dc0bac2f`), [full patch](branches/2848307-a-ownership-full.patch) (`b16f0eba…`, applies to
  `7208feae`). Both produce tree `763b9b781`.

### Design summary

1. **Lookup (B):** use `FormElementHelper::getElementByName($name, $form)` to find the element by
   `#parents` (the same way `displayErrorMessages()` already does), then take a reference through its
   `#array_parents` with `NestedArray::getValue()`. This keeps the targeted, non-recursive lookup and
   removes the value-path/render-path assumption.
2. **Ownership (A):** mark the elements named by the error keys, and for a descendant of a table that
   owns an error keep that descendant's own message instead of overwriting it with the inherited one;
   skip owned elements in `clearInheritedError()` and drop the message-text equality, which cannot
   distinguish the two cases. This is bounded to the elements named by errors plus the flagged table's
   subtree, not a whole-form renderer.

Both corrections are produced and verified above. They are separate commits, so each can be reviewed
and reverted alone; the fixture runs remain the regression evidence for both.

## Updated to current core main: 2026-12-01

Core main moved 492 files since `7208feae`; none is in this change's files, so the stack applied
without conflict to `d559a2ede5` (2026-11-30). The two fixture scenarios moved from the Lab-only
module into `form_test`, so the functional test now covers them upstream.

| Run | Result | Output |
|---|---|---|
| Full `inline_form_errors` suite | **32 tests, 163 assertions, OK** | [upd-ife-suite.txt](tests/upd-ife-suite.txt) |
| `TableElementInlineErrorsTest` (functional) | **15 tests, 37 assertions, OK** | [upd-functional.txt](tests/upd-functional.txt) |
| `UninstallTest` | **3 tests, 90 assertions, OK** | [upd-uninstall.txt](tests/upd-uninstall.txt) |
| `ElementsTableSelectTest` (functional) | **9 tests, 30 assertions, OK** | [upd-tableselect.txt](tests/upd-tableselect.txt) |
| `ElementsTableSelectTest` (FunctionalJavascript) | **2 tests, 19 assertions, OK** | [upd-tableselect-js.txt](tests/upd-tableselect-js.txt) |

Artifacts for this base:

- Full patch: [2848307-updated-full.patch](branches/2848307-updated-full.patch), SHA-256
  `f233115452d10c9ced2f1686d50614e05752863c78988fc36eed5d5ca20e8312`, applies to `d559a2ed`,
  produces tree `18d20a5baaa2`.
- Fixture interdiff on top of MR + B + A (tree `9b3c25671300`):
  [2848307-fixtures-interdiff.patch](branches/2848307-fixtures-interdiff.patch), SHA-256
  `b574e05c9546c055d8214f51b600d00970dd132ef7def22765e6109b4c31c870`, produces the same tree.
- Corrections B and A are unchanged: `9f598289…` and `0f9ddaa0…`.

The routes now live in `form_test`: `/form-test/table-error/child-own-error` and
`/form-test/table-error/nested-container`. The Lab-only module is no longer needed for them; it
remains only for the identical-text variant, which the unit test covers.

## Not verified

- No real VoiceOver or NVDA run; Guidepup is synthetic.
- axe-core ran on the four weakness-probe pages only (no violations on either side, and no signal for
  either defect). The main scenario pages still have no axe scan.
- No Firefox or WebKit run, no measured contrast values.
- No human keyboard or assistive-technology pass.
- AJAX rebuilds, multiple forms on one page beyond the `multiple` fixture, contrib element types
  that extend `table`, and theme overrides of `system-modules-uninstall.html.twig` are not exercised.
- The table `#description` target: `table.html.twig` does not render descriptions on this base, so
  the existing IDREF has no target. Pre-existing, not introduced here.
- #3083103's general association framework is not integrated and remains out of scope.

## Coverage tool

`node scripts/coverage.mjs 2848307` reports 0 of 7 automated environments: the evaluator writes its
own results under `lab/` and runs Chromium at 1280x900 rather than the 480 px matrix. That is a real
gap, not a pass.

## Lint and QA gate (2026-11-26, base `0387fb94`)

- `scripts/lint.mjs 2848307-latest` PASS — see [lint report](lint/2026-11-26-2848307-latest-after.md).
- `scripts/check-draft.mjs 2848307` passed at the time; the draft is now superseded (see
  [ISSUE-COMMENT-DRAFT.md](ISSUE-COMMENT-DRAFT.md)).
- `scripts/index-issues.mjs` failed on an unrelated issue's `status.json`, not this one.
- `scripts/selftest.mjs`: pre-existing failures outside this issue.
