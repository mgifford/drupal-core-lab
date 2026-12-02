# #3635418: Broken error-summary links for textarea and textfield widgets

**Simplicity profile (DRAFT, deterministic):** [SIMPLICITY.md](SIMPLICITY.md) — complexity and review gates for the proposal. The measured Before/After verdict stays in this summary.


**DRAFT — not reviewed by a person. Nothing posted, pushed or resolved.**
Issue: <https://www.drupal.org/project/drupal/issues/3635418> ·
Shared investigation: [../../investigations/form-error-association/](../../investigations/form-error-association/SUMMARY.md) ·
Reproduce: [../../investigations/form-error-association/REPRODUCE.md](../../investigations/form-error-association/REPRODUCE.md)

## Reproduced problem

With Inline Form Errors enabled, a validation error on a `text` or `text_long` field widget
produces a summary link whose fragment matches no element. Measured on core `0387fb948f7`:

| Shape | Fragment produced | Element that exists |
|---|---|---|
| `text_long`, cardinality 2 (ERR-002) | `#edit-field-lab-textarea-1` | `#edit-field-lab-textarea-1-value` |
| `text`, cardinality 2 (ERR-001) | `#edit-field-lab-textfield-1` | `#edit-field-lab-textfield-1-value` |

Both fragments match **0** elements. The issue's diagnosis is correct: the widget's
`errorElement()` returns the item container, so Inline Form Errors links to a container id the
`text` widget templates never print.

## Current upstream state (fetched 2026-12-01)

| | |
|---|---|
| Status | 13, Needs work |
| Priority | Normal |
| Component | `text.module`, branch `main` |
| Assignment | no assignee recorded in the fetched snapshot |
| MR | [!17698](https://git.drupalcode.org/project/drupal/-/merge_requests/17698), `3635418-inline-form-error` → `main` |
| Head | `6da2b96fee12ecf29860e6fce714cdfb5e85fc02` |
| Merge base | `ced1e2636622be0c1197a7cadeba13a7c9bbc8a8` |
| Pipeline | passed with warnings (pipeline 1031758, 2026-11-05) |
| Applies to `0387fb948f7` | yes, cleanly |
| Related | #3557245, #3589057 |

### Outstanding review threads (read from `discussions.json`; the API returns 401)

- **4683062** smustgrave, 2026-11-06, resolvable, **unresolved**: "Don't we use _ for our helper
  functions much anymore. And as a helper don't think it should be public. Also missing the
  @param docs,"
- **4683063** smustgrave, 2026-11-06: "left review comments" (a review summary, not resolvable)

## The implementation

The production change is two lines: `TextareaWidget::errorElement()` and
`TextfieldWidget::errorElement()` return `$element['value']` instead of `$element`. Everything
else in the MR is a functional test in `TextFieldTest`.

The "helper" the reviewer objects to is a **test** helper, not a production one:
`public function _textWidgetInlineFormErrorLink(string $field_type)`.

- It performs **no** element lookup, widget resolution or ID resolution. It creates a field,
  submits the node form and asserts the anchor target exists.
- It does not duplicate Core functionality; it duplicates scaffolding that belongs in its own
  test class.
- It does not need public visibility. It is called only from the two test methods in the same
  class.

## Before / After evidence

Run in `envs/form-error-base`: core `0387fb948f7`, Drupal 12.0-dev, PHP 8.5.7,
PHPUnit 12.5.44, theme `default_admin`. Functional tests (Mink/Goutte), not a browser.

| Scenario | Pristine | !17698 |
|---|---|---|
| ERR-001 required textfield widget | FAIL (`#edit-field-lab-textfield-1` matches 0) | **PASS** |
| ERR-002 required textarea widget | FAIL (`#edit-field-lab-textarea-1` matches 0) | **PASS** |
| ERR-005 image widget | FAIL | FAIL (not this issue) |
| ERR-006 file widget | PASS | PASS |
| ERR-010 vertical tabs + `#group` | PASS | PASS |

Full run: `../investigations/form-error-association/evidence/contract-pristine.txt` and
`.../contract-17698.txt`. Total: pristine 6 fail / 4 pass; !17698 4 fail / 6 pass.

## Answering smustgrave's comment #5 ("do any of these solve #3557245 / #3589057?")

**No, neither**, and the Lab results say so directly:

- #3557245's shapes still fail with !17698: the image widget (ERR-005) and an element whose only
  printed id is `#attributes['id']` (ERR-003).
- #3589057's container cases still fail: `setErrorByName()` on a nested or parent container
  (ERR-007, ERR-008).
- !17698 fixes exactly its own two widget shapes and breaks nothing measured.

## Recommended next action

Continue the MR with a **small test-only interdiff**: move the two tests to their own class,
rename the helper without the leading underscore, make it `protected`, and add `@param`.
The production change should stay as it is. Do not expand it to cover #3557245 or #3589057 —
the measurements show it cannot.

## Limitations

- The error is triggered with core's `UniqueField` test constraint (`text_test`), not a
  user-authored constraint.
- Single-delta-per-item text fields with cardinality 2; no AJAX, no multi-value widget beyond
  two deltas.
- The text widgets were not captured in a browser: Standard's text format loads CKEditor 5 (which hides the textarea), and the second delta is not user-visible in the default widget state. They are covered by Functional tests only. A headless Chromium run of the other shapes confirmed that a fragment resolving to an `<input>` does move focus to it.
- No real screen reader.
