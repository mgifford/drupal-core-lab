# #3083103: consolidated candidate and evidence (2026-12-01)

**DRAFT, AI-assisted. Nothing was posted, pushed or set to another status. No real NVDA/VoiceOver pass was run.**
This is the entry point for the 2026-12-01 consolidation. It builds on the existing Lab work; it does not replace the
historical documents listed in [SUMMARY.md](SUMMARY.md).

## 1. Upstream state

| | |
|---|---|
| Issue | [Programmatically associate error messages with inputs](https://www.drupal.org/project/drupal/issues/3083103) |
| Status | **Needs work**; Normal Feature request; forms system; `main`; 85 comments; last changed 2026-11-26 |
| Tags | Accessibility, Needs issue summary update, Needs tests, wcag331, Needs steps to reproduce, Needs rebase |
| MR !15692 | Open, `3083103-improve-error-accessibility`, head `ed60e948`, target `main`, updated 2026-11-26; no substantive review notes (only system notes) |
| MR !7080 | Open, `3083103-programmatically-associate-error-11`, head `32d4ece4`, target `main` |
| MR !1063 | Open, `3083103-programmatically-associate-error`, head `0fddb21c`, target `main`; GitLab reports a merge conflict |
| Review threads | Read for !15692 on 2026-12-01: only commit/system notes, no unresolved review comments |
| Related | #3557245 (!16520, rendered ID vs `#id`), #2848307 (table/tableselect errors), #3604037 (grouping elements), #2942404 (message landmark) |

Comment #85 (Martijn Snapper, 2026-11-26) reports that the August 6 patch (`#84`) hangs any form with `#group` when a
validation error occurs. The cause is `FormErrorHandler::setElementInlineErrors()` iterating **every array value** of
the form, including `#groups`; `RenderElementBase::processGroup()` makes `#groups` reference the grouped element, so the
references cycle. The suggested fix is to recurse only into `Element::children()`.

## 2. Recursion reproduction and fix

Environment: disposable copy of core `d29add7e` with `branches/3083103-aria-error-association-main.patch` applied. No
DDEV was needed for this unit-level experiment.

| Run | Command | Result |
|---|---|---|
| August 6 port, bounded | `timeout 10 php -d memory_limit=64M -d max_execution_time=5 repro.php` | `Allowed memory size of 67108864 bytes exhausted`; ~111,000 nested `setElementInlineErrors()` frames; exit 255 |
| Same method, `Element::children()` only | same command | returns; `edit-group-field--error-message` set on the child; no error on the grouping element |
| Unit tests, fixed | `vendor/bin/phpunit -c core .../FormErrorHandlerTest.php` | OK (7 tests, 40 assertions) |

The recursive cycle path was: `form['group']` → `#groups` → `groups['my_group']` → reference to `form['group']` →
`#groups` → … . The reference cycle is produced exactly as `processGroup()` does:

```php
$element['#groups'] = &$groups;
$groups[$group][] = &$element;
```

Fix:

```php
foreach (Element::children($elements, TRUE) as $key) {
  if (is_array($elements[$key])) {
    $this->setElementInlineErrors($elements[$key]);
  }
}
```

The Lab proof of concept does **not** add a traversal. It extends core's existing
`setElementErrorsFromFormState()`, which already uses `Element::children()`. The reported recursion is specific to the
August 6 patch; the PoC avoids it by construction. The PoC's `setTableElementInlineErrors()` analogue is absent; the
August 6 method is never called and would need the same guard.

Full detail: [RECURSION-EXPERIMENT.md](RECURSION-EXPERIMENT.md).

## 3. Candidate architecture

The candidate is a corrected version of the Lab proof of concept. Three production files:

| File | Change |
|---|---|
| `core/lib/Drupal/Core/Form/FormErrorHandler.php` | One `getErrorId()` resolver; error messages carry their ID; association is set only for an element's own error |
| `core/modules/inline_form_errors/src/FormErrorHandler.php` | Remaining messenger errors use the same ID-carrying message |
| `core/modules/inline_form_errors/src/Hook/InlineFormErrorsThemeHooks.php` | The inline error content carries the ID in its render array (no template variable, no template change) |

Decisions:

- **`aria-describedby` is the only association.** It is supported on every role, including the `fieldset`/`group` used
  for radios and checkboxes; existing tokens are preserved and the error token is prepended. No `aria-errormessage` is
  added: support is still uneven, group roles do not support it, and adding both risks a duplicate announcement.
- **ID source is `#id`, never `#attributes['id']`.** `FormBuilder` assigns `#id` uniquely before validation.
  `#attributes['id']` can be set later, can differ, and is the control anchor used by #3557245; that is a different
  target from the error container. `getErrorId()` accepts an author `#error_id`, and returns `NULL` for an empty or
  whitespace-containing ID. It does not call `Html::getUniqueId()` at error time, because the theme hook and the
  message must derive the same value.
- **Ownership comes from `#errors`, not `#children_errors`.** A `details`/`fieldset`/container that only has invalid
  descendants gets no reference. Error text equality is not used to decide ownership; identical text on two controls
  produces two targets.
- **Messenger uses `Markup`, not a render array.** `Messenger::addMessage()` accepts strings and `MarkupInterface`. The
  ID is escaped with `Html::escape()`, the error text keeps its existing escaping, and the message is a
  `Markup::create('<span id="…">…</span>')`. This is supported by the messenger, BigPipe and AJAX message paths.
- **Deduplication changes deliberately.** Identical error text on two controls now produces two messages, because each
  control needs its own resolvable target. This is documented here and in the method comment; it needs reviewer
  agreement.
- **Suppressed errors get no reference.** `#error_no_message` skips the association, but the existing
  `aria-invalid`/error-class contract is left untouched (core still marks the control invalid). No reference points at
  a message that will not render.
- **Managed files are handled at the file input.** The parent error ID is put on the generated `upload` input, which is
  the focusable control; the generated upload button is skipped. Without this the upload button received a dangling
  reference and the file input had no association.
- **Tables, tableselects and their generated children are skipped** (#2848307). `value`, `hidden` and `token` elements
  are skipped: they are not focusable controls.
- **No new traversal and no template change.** The core handler's existing `setElementErrorsFromFormState()` walk is
  reused; the IFE preprocess hook carries the ID with the error content, so `default_admin` (which overrides the
  templates) and Stark both emit it.

## 4. Test evidence

Environment: `issue-3083103-poc`, core `0387fb948f78` plus the fixture, the PoC and the candidate patches. PHP 8.5,
PHPUnit 12.5.44, DDEV Chrome.

| Configuration | Class | Before | After |
|---|---|---|---|
| IFE enabled, `default_admin` | `ErrorAssociationTest` | **4 failures / 10 tests, 54 assertions** | **OK (10 tests, 102 assertions)** |
| IFE disabled, `default_admin` | `ErrorAssociationNoIfeTest` | **4 failures / 10 tests, 54 assertions** | **OK (10 tests, 102 assertions)** |
| IFE enabled, Stark | `ErrorAssociationStarkTest` | not run | **OK (10 tests, 102 assertions)** |
| AJAX add-more and BigPipe, `default_admin` | `ErrorAssociationAjaxTest` | not run | **OK (1 test, 5 assertions)** |
| Unit: resolver, describedby, ownership, suppression, escaping, dedup, `#groups` cycle, inline ID | `FormErrorHandlerTest` | — | **OK (7 tests, 40 assertions)** |

The four Before failures are the issue itself: no error target on the invalid Name field, no target on the radio
group, no distinct targets for two controls with identical error text, and no target on the managed file input. The
other six tests are regression guards that pass on both sides. The AJAX test adds the extra tag field, submits, waits
for BigPipe placeholders to settle, and confirms the new field's target resolves with no dangling reference.

Every test resolves each `--error-message` token to exactly one element and checks that the element contains the
error. PHPCS is clean on all seven changed files. Both candidate patches apply cleanly to `0387fb948f78`.

## 5. Artifacts

| Artifact | sha256 |
|---|---|
| [branches/3083103-candidate-describedby.patch](branches/3083103-candidate-describedby.patch) — production, 3 files | `2e6520524a0e72555d9156f3609002ac4b653611d2fbaaa18168e02184da2eff` |
| [branches/3083103-candidate-tests.patch](branches/3083103-candidate-tests.patch) — unit + 4 functional/FJS classes | `79ff366238f023bb4b639c8d79ec6a303ce1024c3bc5d1860a3649114c8feaf2` |
| [branches/3083103-fixture-managed-file.patch](branches/3083103-fixture-managed-file.patch) — managed-file addition to the fixture | `87260ee5e857a9522c14339e953c7fc8991d65ab8cd74dfbfba2f08ac1efdb90` |
| [branches/3083103-poc-to-candidate.interdiff](branches/3083103-poc-to-candidate.interdiff) — corrections over the PoC | `2ea84e811a7f58137343497284ebcdbb061b43ef1fc87c3b4eea81659a1f0f64` |
| Base | core `0387fb948f78` (2026-11-25) |
| Fixture prerequisite | [branches/3083103-fixture.patch](branches/3083103-fixture.patch), then the managed-file fixture patch |

The production patch is a full patch against the base, not an interdiff of !15692. An interdiff against !15692 is not
meaningful: that MR uses template variables and `aria-errormessage`, while this candidate carries the ID with the
rendered error content and uses `aria-describedby`; the file sets and mechanism differ.

## 6. Not covered

- **Firefox and WebKit**, forced colours, dark scheme, mobile width, and 200% zoom.
- **A real NVDA or VoiceOver pass.** The Lab's earlier screen-reader work is on #2942404, not this issue. No claim is
  made that focusing a control now speaks the error in a particular screen reader.
- **#3557245 / !16520:** the summary link's `#attributes['id']` versus this error target; the two should be tested
  together once that MR lands.
- **#2848307:** tables/tableselects remain unassociated by design; this candidate does not import that solution.
- **#3604037:** grouping-element errors and the `details` open state were not re-tested beyond the fixture.
- **Multiple instances with an author `#id`:** core does not uniquify an explicit `#id`; the test skips that known
  author error.

## 6a. Static demonstration

Created on a separate demo branch under `reports/issues/3083103/demo/`, following the #2942404 convention: **Overview**, **No association**,
**aria-describedby**, **aria-errormessage** and **Group error** pages. The five pages share one stylesheet; the form is
identical, only the association attributes differ. Visuals include the help text and a visible "Error:" prefix, so the
type is not conveyed by colour alone. No JavaScript, no announcements, no speech simulation.

- Local preview: <http://localhost:8111/issues/3083103/> (served from the built `cloud/` output).
- PR: <https://github.com/mgifford/drupal-core-lab/pull/178> (merged 2026-12-01).
- Public URL: <https://mgifford.github.io/drupal-core-lab/issues/3083103/> (live, HTTP 200).
- W3C Nu: 0 messages on all five pages; Playwright checks: tokens resolve, error first, help preserved, group has no
  `aria-errormessage`, children have no error reference, and the message styling is identical across pages.
- Chromium: dark scheme, forced colours and a 320 px viewport checked (no horizontal overflow; forced-colour border
  remains).
- Firefox and WebKit were **not** verified: this machine's Playwright package expects browser revisions that are not
  installed, and the matching install did not complete. Reported as not run, not as passing.

## 6b. Coordination concerns

- **#3557245 / !16520 (control anchor).** The summary link and the error reference are different targets: the link points
  at the control, the association at the error message. The candidate takes the error ID from `#id` and does not depend
  on `#attributes['id']`. If !16520 lands, its `$has_id` expression must be fixed (it is currently always true) and the
  tests should assert both the link fragment and the error target. No shared ID string is needed, but the two changes
  should land together so the tests cover both.
- **#2848307 (tables).** Tables and tableselects render no inline error container, so the candidate skips them and their
  generated checkboxes. If #2848307 adds a table-level target, it should reuse `getErrorId()` rather than add a second
  ID scheme; do not import that solution here.
- **#3604037 (grouping elements with invalid descendants).** This is a real design difference: the candidate associates
  only an element's **own** error and deliberately does not give a grouping element a child's error. If #3604037 wants
  the group to indicate that it contains invalid children, the two changes need one agreed rule, or a group and its
  children will both claim the same error and repeat it.
- **#2942404 (message landmark).** The ID spans live inside the messenger message content, so a named messages region
  does not conflict. The landmark does not change the IDs.
- **Deduplication.** One message per control is a deliberate change from Messenger's value-based dedup. It needs reviewer
  agreement; if dedup must be kept, the alternative is one shared target for identical text, which weakens ownership.

### Lab viewer check (2026-12-01)

The first registered variant (`3083103-poc`) still carried the 2026-11-27 PoC description and its checks expected
`aria-errormessage`; the fixture route also returned 404 on both sites. The route is owned by the hidden `form_test`
module, and the recipe installed only `inline_form_errors`, so clearing caches could not make it appear. Fixed:

- `recipes/repro_3083103/recipe.yml` now installs `form_test` (the variant already sets `testExtensions: true`).
  `form_test` was enabled on both running sites and caches were rebuilt; `/form-test/error-association` returns 200 on
  both.
- The Before patch stack now includes the managed-file fixture; both sides have the same controls.
- The variant description, steps, expected/actual and checks were replaced with the candidate scenario. The checks are
  `aria-describedby`, not `aria-errormessage`; there are four fix checks, three regression guards and two
  preconditions.
- Verified through the viewer with Playwright: submit the empty form once in Before (the mirror submits After); 14
  `.form-item--error` elements on both; After Name has
  `aria-describedby="edit-name--error-message edit-name--description"`. The viewer result is 4 fix checks **fail
  Before / pass After**, 3 regression checks pass both, and both preconditions pass.

## 7. Recommendation

Do not open a competing MR now. The candidate changes the mechanism (content-carried ID, `aria-describedby`, no
template variable) and touches both core `FormErrorHandler` and Inline Form Errors. The issue already has three open
MRs and no maintainer agreement on scope: comment #85-era feedback and comment #83 (smustgrave) suggest the fix belongs
in `inline_form_errors`, while a Standard install does not enable that module. The next step is a maintainer decision
on scope and mechanism, then update !15692 (or a consolidated MR if that is agreed), not a third parallel proposal.

## 8. Unresolved design questions

1. **Scope:** core + IFE (this candidate) or `inline_form_errors` only? The latter is inert on Standard.
2. **Deduplication:** is one message per invalid control acceptable, or must identical text stay deduplicated (and one
   target serve several controls)?
3. **`aria-errormessage`:** is there evidence that it adds value over `aria-describedby` for any role here, without a
   duplicate announcement? The candidate says no.
4. **`#error_no_message`:** should the control keep `aria-invalid` (current core) or become valid? The candidate keeps
   the existing contract and only drops the reference.
5. **ID ownership:** does #3557245 settle the `#attributes['id']` versus `#id` source before this lands? The error
   container and the summary-link anchor are different targets, but the tests should be updated together.
6. **Managed file / composite controls:** which element receives the association, and does the theme render the error
   content in the same container?
7. **Tables/tableselects:** leave to #2848307, or add a narrow page-top target now?
8. **Theme overrides:** is carrying the ID in the render array sufficient for themes that print `errors` differently?
9. **AJAX/BigPipe:** does the ID survive a message command and a BigPipe placeholder without duplication?
10. **Groups:** `aria-invalid` on a `fieldset` group — supported/announced by the target screen readers? It is unchanged
    core behaviour, but the acceptance test asserts it.

## 9. Next steps

1. Review the two patches and the interdiff; decide scope with a maintainer.
2. Add a `managed_file` element to the fixture and test the focusable file input.
3. Add a FunctionalJavascript test for AJAX validation/add-more and the random ID suffix.
4. Run the evaluator in Chromium, Firefox and WebKit; capture the accessibility tree and name/description.
5. Ask a person to test NVDA (Firefox/Chrome) and VoiceOver (Safari): focus an invalid control, confirm the error is
   spoken and the help text is still available.
6. Build the static demonstration under `reports/issues/3083103/demo/` after the implementation is agreed.

## 10. Drafts

- [COMMENT-85-RESPONSE.md](COMMENT-85-RESPONSE.md) — reply to Martijn Snapper, not posted.
- [ISSUE-SUMMARY-DRAFT.md](ISSUE-SUMMARY-DRAFT.md) — proposed issue summary, not posted.
- [STATUS-2026-12-01.md](STATUS-2026-12-01.md) — status snapshot for this run.
