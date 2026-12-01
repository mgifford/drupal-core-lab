# Relationships between the four issues

**Status: DRAFT — not reviewed by a person.** Evidence: `evidence/` in this directory and the
matrix in [COMPATIBILITY.md](COMPATIBILITY.md). Nothing here was posted upstream.

## 1. The one-sentence version

Three of the four issues produce the **same visible symptom** — a summary link whose fragment
matches no element — but they arrive there by three different routes, and the fourth issue is
not about links at all.

## 2. What each issue actually addresses

| Issue | What it is really about | Layer | Observable evidence (this Lab) |
|---|---|---|---|
| [#3635418](https://www.drupal.org/project/drupal/issues/3635418) | Which element **owns** a text-widget validation error | Validation / `errorElement()` | `#edit-field-lab-textarea-1` and `#edit-field-lab-textfield-1` match 0 elements; the textarea/input is `...-value` |
| [#3557245](https://www.drupal.org/project/drupal/issues/3557245) | Which **identifier** the summary link uses | Fragment choice | `#lab-fapi-id` when the DOM has `lab-rendered-id`; `#edit-field-lab-image-0` when the control is `...-0-upload` |
| [#3589057](https://www.drupal.org/project/drupal/issues/3589057) | Whether the owning element's id is **printed at all** | Navigation target | `#edit-field-lab-image`, `#edit-wrapper`, `#edit-wrapper-nested` each match 0 elements |
| [#3083103](https://www.drupal.org/project/drupal/issues/3083103) | Whether the **error text** has an identity a control can reference | ARIA association | Existing evidence: 16/16 error containers with `id: null` in `default_admin` |

## 3. Three identities, not one

The investigation confirms the distinction the brief asked for:

1. **Error owner** — the form element that `setErrorByName()` / `errorElement()` selects. Fixed
   by changing where the error is attached (#3635418).
2. **Navigation target** — the rendered element a summary link should reach. Fixed by choosing
   a fragment from the rendered DOM (#3557245, #3589057).
3. **Error-content identity** — an id on the rendered error text, for ARIA (#3083103).

(1) and (2) are *related but different*: #3635418 corrects (1), and that incidentally makes (2)
correct for text widgets because the value element's own id is printed. #3557245 and #3589057
try to correct (2) without touching (1) — and therefore cannot repair #3635418's shapes.

(3) is not (2): an ARIA error reference must point at the element containing the **message**,
not at the control. The two identities can share a resolver but must not share a value.

## 4. What is genuinely shared

**A shared *problem*, not a shared *patch*.** All four depend on the fact that Form API's
identity (`#id`, `#parents`) is not the rendered identity, and Core offers no supported way to
ask "which rendered element represents this error?". Core has:

- `FormElementHelper::getElementByName()` — resolves a **name** to an element, by `#parents`
  only. It answers (1), and it does so correctly in every case measured here.
- `Element::children()` — a child traversal that skips `#`-prefixed keys.
- nothing that answers (2) or (3).

**No single patch fixes more than one issue.** The measured matrix shows each proposal's
effect is confined to its own shapes; the one cross-cutting defect introduced (!16520's empty
fragments) is in the fragment rule itself.

## 5. Pairwise relationships

| Pair | Relationship | Can land independently? |
|---|---|---|
| #3635418 ↔ #3557245 | Different layers. !17698 changes the owner; !16520 changes the fragment rule. After !17698 the text widgets' owner is `$element['value']`, which has no `#attributes['id']`, so !16520 falls back to `#id` — still correct. They compose. | **Yes** |
| #3635418 ↔ #3589057 | Both were assumed to be "wrong link". !17698 fixes the text widgets only; !16017 does not fix them and regresses the file widget. | **Yes** (and !16017 should not be relied on) |
| #3557245 ↔ #3589057 | Same *goal*, different rule. !16520 fixes elements identified only by `#attributes['id']`; !16017 tries to fix field widgets by walking to a wrapper. Neither fixes the image widget. | **Yes**, but a shared resolver is the better home |
| #3083103 ↔ the three link issues | Orthogonal mechanism. !16520's ID decision would matter to an association only if the association reused the same id — it should not. | **Yes** |
| #3635418 ↔ #3083103 | None beyond both touching widget error elements. | **Yes** |

## 6. Where the issues' own descriptions mislead

- **#3589057** describes the cause as `setErrorByName()` using "the wrong path". Measured
  behaviour: the name resolved to the right *element*. The link was wrong because that element's
  id is not printed. `setErrorByName()` performs no lookup at all (it stores a string), so it
  cannot be "using a path". The issue's proposed resolution (link to the wrapper) is therefore a
  workaround for a rendering fact, not a correction of a lookup.
- **#3557245** assumes `#attributes['id']` is the rendered id. It is the rendered id *when it is
  set*; for the image widget the element's `#attributes['id']` is not the upload input's id, so
  the reported defect persists — confirmed by the Lab run and by dcam's comment #28.
- **#3635418** is accurately described: the widget's `errorElement()` returns too high an
  element, and the fix is to return `$element['value']`.

## 7. Consequences for grouping the work

- The four issues are **fundamentally related by symptom and by mechanism**, but not by a single
  root cause that one patch could remove.
- Two of them (#3557245, #3589057) would be better served by one shared *resolver* than by two
  competing fragment rules — but only after the resolver can answer "which rendered element
  should receive focus", which is more than reading `#attributes['id']`.
- #3635418 is genuinely independent and is the only one whose current MR is in good shape.
- #3083103 remains the foundational problem, and it is foundational for **association**, not for
  navigation.

See [ARCHITECTURE.md](ARCHITECTURE.md) for the mechanism and [CONTRIBUTION-PLAN.md](CONTRIBUTION-PLAN.md)
for the recommended sequence.
