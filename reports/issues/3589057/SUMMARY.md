# #3589057: setErrorByName uses wrong path to link

**Simplicity profile (DRAFT, deterministic):** [SIMPLICITY.md](SIMPLICITY.md) — complexity and review gates for the proposal. The measured Before/After verdict stays in this summary.


**DRAFT — not reviewed by a person. Nothing posted, pushed or resolved. The issue was postponed
pending information; this report supplies evidence, it does not ask for it to be reopened.**
Issue: <https://www.drupal.org/project/drupal/issues/3589057> ·
Shared investigation: [../../investigations/form-error-association/](../../investigations/form-error-association/SUMMARY.md) ·
Reproduce: [../../investigations/form-error-association/REPRODUCE.md](../../investigations/form-error-association/REPRODUCE.md)

## What the issue claims, and what was measured

The issue attributes the broken link to `setErrorByName()` using "the wrong path". The Lab
measurements do **not** support that description of the cause:

- `FormState::setErrorByName()` performs **no lookup**. It stores `$errors[$name] = $message`
  and returns. It cannot "use a path".
- `FormElementHelper::getElementByName()` matches the name against
  `implode('][', $element['#parents'])` **exactly** — the logical value path, never
  `#array_parents`. In every scenario measured, it resolved to the element the caller meant.
- The link failed because the resolved element's **`#id` is not printed** by the theme, not
  because the wrong element was selected.

So the defect is at the **navigation target**, after resolution. That is the information the
maintainer asked for (kentr, comment #11: "Is it possible to ensure that the field widget ID is
rendered, instead of linking to the wrapper ID?").

## Reproduced problem

| Scenario | Fragment | Matches | Rendered instead |
|---|---|---|---|
| ERR-007 `setErrorByName('wrapper][nested')` | `#edit-wrapper-nested` | 0 elements | container prints `lab-nested` via `#attributes['id']` |
| ERR-008 `setErrorByName('wrapper')` | `#edit-wrapper` | 0 elements | container prints `lab-wrapper` |
| ERR-009 `setErrorByName('wrapper][nested][leaf')` | resolves | 1 | the leaf input — **passes on pristine** |

The leaf case passing on pristine is the important control: the name-to-element resolution and
the rendering are both fine when the owning element is a real input. The failure appears when the
owning element is a container or a field widget whose id is not printed.

### Browser check (headless Chromium, real click, `document.activeElement`)

With `!16520` applied the container fragments start resolving, but the target is a `<div>` and
**focus stays on `<body>`** — for both the nested container and the parent container. A fragment
that resolves is not the same as navigation that works. This is the strongest evidence that the
fix for this issue and for #3557245 cannot stop at "make the fragment resolve": the target has to
be focusable, or be the control.

## Current upstream state (fetched 2026-12-01)

| | |
|---|---|
| Status | 16, **Postponed** |
| Priority | Normal |
| Component | `inline_form_errors.module`, branch `main` |
| Created / last changed | 2026-05-07 / 2026-08-06 |
| MR | [!16017](https://git.drupalcode.org/project/drupal/-/merge_requests/16017), `3589057-seterrorbyname-uses-wrong` → `main` |
| Head | `8c583cd97de6` |
| Merge base | `d507d794fd07` |
| Updated | 2026-06-10 |
| Review threads | **none** (0 non-system notes) |
| Related | #3557245 |

## The proposal, and why it is not ready

`!16017` adds `getErrorElementId()`: for an element with `#field_name`, link to the **parent**
element's `#id`; otherwise use `#id`.

Measured with a lab port (`patches/3589057-mr16017-ported-0387fb948f7.patch`):

| Scenario | Pristine | !16017 (port) |
|---|---|---|
| ERR-005 image widget | FAIL `#edit-field-lab-image-0` | FAIL `#edit-field-lab-image` |
| ERR-006 file widget | **PASS** | **FAIL** `#edit-field-lab-file` |
| ERR-001 / ERR-002 text widgets | FAIL | FAIL |
| ERR-007 / ERR-008 containers | FAIL | FAIL |

Two concrete problems:

1. **It targets the wrong ancestor.** `array_slice($element['#array_parents'], 0, -1)` from a
   field widget lands on the widget container, whose `#id` (`edit-field-lab-image`) is also not
   printed. The printed ids are the field wrapper (`...-wrapper`) and the control (`...-upload`).
2. **It regresses the file widget**, which passes on pristine.

### Application is also a problem

The MR does **not** apply to `0387fb948f7` (conflict in `FormErrorHandler.php`). A 3-way merge
leaves a **semantic** conflict: current core wraps each summary item as
`['value' => Link::…->toRenderable()]`, and the MR predates that, so a naive application renders
every summary item as an empty `<li>`. The port restores the wrapper; it is a lab port, **not**
the published MR, and it must not be represented as the MR.

## Recommended next action

1. Supply this reproduction and the measured cause to the issue (for the owner to post).
2. Recommend that the target decision lives in **one** place with #3557245, rather than a second
   fragment rule. If #3557245 adopts "descend to the first rendered focusable control", this
   issue becomes a test plus an issue-summary correction.
3. **Do not** recommend closing it as a duplicate of #3557245: that MR does not fix the reported
   case (ERR-005), so the original reproduction is not resolved.
4. If the issue is reopened, update its summary: the cause is the rendered target, not the
   `setErrorByName()` path, and the "add a required text field" steps should say which widget
   and which theme.

## Limitations

- The container shapes use `#tree` so that `#parents` and `#array_parents` differ; a real Field
  API widget has an additional `widget` segment, which is covered only by ERR-005/ERR-006.
- Browser focus was measured in headless Chromium (no real screen reader). The Field API widget shapes were not reproduced in a browser: the live site has no content type.
- The postponement decision and any reopening are the maintainers' call.
