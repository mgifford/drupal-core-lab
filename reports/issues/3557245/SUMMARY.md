# #3557245: Use the rendered element ID for error-summary links

**Simplicity profile (DRAFT, deterministic):** [SIMPLICITY.md](SIMPLICITY.md) — complexity and review gates for the proposal. The measured Before/After verdict stays in this summary.


**DRAFT — not reviewed by a person. Nothing posted, pushed or resolved. The assigned
contributor's branch was not touched.**
Issue: <https://www.drupal.org/project/drupal/issues/3557245> ·
Shared investigation: [../../investigations/form-error-association/](../../investigations/form-error-association/SUMMARY.md) ·
Reproduce: [../../investigations/form-error-association/REPRODUCE.md](../../investigations/form-error-association/REPRODUCE.md)

## Reproduced problem

Two distinct failures, both measured on core `0387fb948f7` with Inline Form Errors enabled:

1. **`#id` and `#attributes['id']` differ.** An element with `#id => 'lab-fapi-id'` and
   `#attributes['id'] => 'lab-rendered-id'` gets the summary fragment `#lab-fapi-id`, which
   matches **0** elements; the DOM contains `lab-rendered-id`. Root cause is confirmed:
   `FormPreprocess` seeds `attributes.id` from `#id`, then `ThemeManager::render()` merges
   `#attributes` over it, so `#attributes['id']` wins in the HTML.
2. **The reported image field is still broken.** A required image field submitted with no
   upload produces `#edit-field-lab-image-0`, which matches **0** elements; the control is
   `#edit-field-lab-image-0-upload`.

## Current upstream state (fetched 2026-12-01)

| | |
|---|---|
| Status | 13, Needs work |
| Priority | Normal |
| Component | `inline_form_errors.module`, branch `main` |
| MR | [!16520](https://git.drupalcode.org/project/drupal/-/merge_requests/16520), `3557245-inline-form-use-attribute-id` → `main` |
| Head | `4627ee349194` |
| Merge base | `3fb1c69d36927265f30e4dbc418828f5b884b73f` |
| Updated | 2026-11-16 |
| Applies to `0387fb948f7` | yes, cleanly |

### Outstanding review threads (read from `discussions.json`)

- **1742067** longwave, 2026-08-13, **unresolved**: "Minor nit, this will be FALSE for id `0`,
  although this was a pre-existing bug."
- **4683227** smustgrave, 2026-11-06, **unresolved**: "Addressed!"
- **5929504** yorickohm, 2026-11-16, **unresolved**: "Should this not be ` || $id === 0;`? As far
  as I can see this will resolve to false || false when $id is 0."

### The issue's own latest verdict

Comment **#28** (dcam, 2026-11-20): applying the MR "doesn't fix the problem. There's still a
mismatch between the error link fragment and the input's ID." **The Lab confirms this** — see
ERR-005 below.

## The implementation, and the `$has_id` question re-checked

Head `4627ee349194` still contains:

```php
$id = $form_element['#attributes']['id'] ?? $form_element['#id'] ?? NULL;
$has_id = !empty($id) || $id !== 0;
```

This is **always true**, because `!==` is strict and `NULL !== 0` is TRUE. The historical Lab
assessment is therefore still correct at the current head, and the current review thread
(5929504) is asking about a narrower case (`0`) than the real bug (`NULL`/`''`).

Measured truth table (`evidence/unit-pristine.txt`, `evidence/unit-16520.txt`):

| `#id` | Expected link | Pristine | !16520 |
|---|---|---|---|
| absent | no | no link ✓ | **link with empty fragment** ✗ |
| `''` | no | no link ✓ | **link with empty fragment** ✗ |
| `0` (int) | no | no link ✓ | no link ✓ |
| `'0'` (string) | yes | **no link** ✗ | link ✓ |
| `'edit-x'` | yes | link ✓ | link ✓ |
| `#attributes['id']` only | yes | **no link** ✗ | link ✓ |

So the MR fixes the attribute-ID cases and the string-`'0'` case, and introduces links with no
usable target for `NULL`/`''`.

## Before / After evidence

| Scenario | Pristine | !16520 | !17698 + !16520 |
|---|---|---|---|
| ERR-003 `#attributes['id']` differs | FAIL | **PASS** | PASS |
| ERR-005 image widget | FAIL | **FAIL** | **FAIL** |
| ERR-007 nested container | FAIL | **PASS** | PASS |
| ERR-008 parent container | FAIL | **PASS** | PASS |
| ERR-001 / ERR-002 text widgets | FAIL | FAIL | PASS |
| ERR-016 identifier guard (unit) | 4 fail | **4 different fail** | not run |
| ERR-006 file widget | PASS | PASS | PASS |

Functional totals: pristine 4 pass / 6 fail; !16520 7 pass / 3 fail; combined 9 pass / 1 fail.

### Browser check (headless Chromium, real click, `document.activeElement`)

| Shape | Pristine | !16520 |
|---|---|---|
| `#attributes['id']` differs | fragment 0 matches; focus stays on the link | **fragment resolves; focus moves to `input#lab-rendered-id`** |
| nested container | fragment 0 matches | fragment resolves to a `<div>`; **focus stays on `<body>`** |
| parent container | fragment 0 matches | fragment resolves to a `<div>`; **focus stays on `<body>`** |
| **required image field** | **`#edit-field-lab-image-0` matches 0 elements; focus stays on the link** | **identical — no change** |
| required file field | `#edit-field-lab-file-0` matches one `<div>`; **focus goes to `<body>`** | **identical — no change** |

The image field is the exact shape the issue reports, and the browser confirms it is still broken
with the MR applied — the same result dcam reports in comment #28. The file field passes the
Functional assertion only because the fragment resolves to a container that *contains* a control;
focus never reaches it.

A run with the default theme set to **stark** (system templates) produced identical fragments,
matches and focus. The defect is not theme-specific.

## Where the actual defect is

`#attributes['id'] ?? #id` reads **one attribute**, but the requirement is "which rendered
element should receive focus". For the image widget the owning element's `#attributes['id']` is
not the upload input's id, so the rule cannot reach `...-0-upload`. Neither can #3589057's
wrapper walk — see that issue.

**Do not** solve this by appending `--upload` to arbitrary ids. The rendered control has to be
discovered (a field widget's first rendered focusable descendant), not guessed from a suffix.

## Recommended next action

A corrective change by the contributor, not a takeover:

1. Replace the guard with a real emptiness test (`$id !== NULL && $id !== ''`), keeping string
   `'0'` usable.
2. Decide the fragment from the rendered target; a minimal rule is "if the element is a field
   widget (`#field_name`), descend to the first rendered focusable control; otherwise
   `#attributes['id'] ?? #id`".
3. Add a functional test for the required image field (ERR-005), which the current unit test
   cannot express.

Add the guard evidence to the existing thread 5929504 rather than opening a new one.

## Limitations

- Single-delta image and file widgets; no media reference widget, no multi-value image.
- Browser focus was measured in headless Chromium for the fixture shapes only; the image and file widgets were not reproduced in a browser, and no real screen reader was used.
- The unit test asserts the intermediate render array, not the DOM.
