# Recommended contribution sequence

**Status: DRAFT — for the owner to review. Nothing here was posted or pushed.**

## 1. Overall strategy: B, with two independent tracks

**Strategy B** — one small foundational change for navigation (#3557245 owns the fragment rule),
consumed by #3589057 — plus one genuinely independent fix (#3635418) and one separate
foundational effort for association (#3083103).

**Strategy C is not justified yet.** No fifth issue is needed: the shared responsibility
("which rendered element should an error link reach?") belongs inside #3557245's existing scope,
and #3589057 is the second consumer that would justify it. Creating a coordination issue now
would add a fifth open problem without reducing the four.

**Strategy A alone is not enough**, because #3557245 and #3589057 would otherwise ship two
competing fragment rules, and the Lab shows neither rule fixes the image widget.

## 2. Sequence

### Step 1 — #3635418: continue the MR with a small interdiff (independent, landable now)

Production code is correct and minimal: two `errorElement()` returns changed to `$element['value']`.
The outstanding review concerns are all in the test and are mechanical:

| Concern | Action |
|---|---|
| Helper naming | Drop the leading underscore; name it for what it does (`assertWidgetErrorLinkTarget()`) |
| Public visibility | Make it `protected` |
| Missing `@param` | Add `@param string $field_type` and `@return void` to the docblock |
| Inline Form Errors installed for unrelated tests | Move both tests into a new class (for example `core/modules/text/tests/src/Functional/TextFieldErrorLinkTest.php`) so `TextFieldTest`'s `$modules` is untouched |
| Overlap with #3557245 / #3589057 | Reply with the measured result (below) |

Measured answer to smustgrave's comment #5:

- Does !17698 solve #3557245? **No.** The image widget (ERR-005) and the
  `#attributes['id']` case (ERR-003) still fail.
- Does it solve #3589057? **No.** Nested and parent container errors (ERR-007, ERR-008) still
  fail; the setErrorByName leaf case works on pristine already.
- It fixes only its own two shapes, and it breaks nothing measured.

Land it independently. Add the shared contract assertions as a regression net (see step 5).

### Step 2 — #3557245: ask for a corrective change, do not take over

Two separate problems, both measured:

1. **The guard is wrong.** `$has_id = !empty($id) || $id !== 0;` is always true. Supply the
   unit evidence (`evidence/unit-16520.txt`) and the four failing cases. This is already an
   unresolved review thread (note 5929504) — do not post a duplicate question; add the evidence
   to the existing thread when the owner decides to comment.
2. **The rule does not fix the reported case.** `#attributes['id'] ?? #id` leaves the image
   widget broken (ERR-005), which is dcam's comment #28.

Recommend, in the issue: make the fragment come from the **rendered navigation target**, not
from one attribute. A minimal version: if the owning element is a field widget
(`#field_name`), descend to the first rendered focusable control; otherwise use
`#attributes['id'] ?? #id`. That is #3589057's second consumer.

Respect the existing assignment: this is a proposal in a comment, not a push.

### Step 3 — #3589057: supply the reproduction, do not reopen as a duplicate

The maintainer's open questions (kentr, comment #11) were: can the widget ID be rendered instead,
and the steps are unclear. The Lab answer:

- `setErrorByName()` does no lookup; the name resolved to the correct element in every case.
- The link fails because the owning element's id is not printed.
- The proposed wrapper target does not exist for the image and file widgets, and the current MR
  **regresses** the file widget (ERR-006).
- A minimal reproduction exists: `/form-test/error-link/paths/{nested,parent}` and the contracts
  in `tests/`.

Recommend: keep the issue postponed until #3557245's resolver decides the target; then #3589057
is a test + issue-summary update, not a second mechanism. Do **not** recommend closing it as a
duplicate of #3557245: the original reproduction is not resolved by that MR (ERR-005).

### Step 4 — #3083103: build on comment #85; re-evaluate !7080 after a reroll

The upstream state moved after the earlier Lab work:

- Comment **#85** (martijn snapper, 2026-11-26) already reports the recursion, names the
  `#groups` reference cycle, and supplies the `Element::children()` fix plus a unit test that
  hangs without it. **Do not re-report it and do not ship a second fix.**
- The newest MR is **!7080** (`32d4ece`, 2026-11-26), a core-level approach that renders each
  error as HTML with an id. Applied to current `main` with `inline_form_errors` enabled it is a
  **fatal error** (`$renderer` property type vs the subclass), so it cannot be judged until it is
  rerolled. Its architecture is closer to the direction recommended here than !15692 was.

Recommendations that survive:

1. Any traversal must use `Element::children()` (which skips `#`-prefixed keys), never
   `foreach ($elements as $element)`. This is #85's change; adopt it rather than reinvent it.
2. The id must travel with the error content, not a template variable the default theme omits.
3. Make `aria-describedby` the association that must work. Groups need `aria-describedby`, not
   `aria-errormessage`; do not emit both by default.
4. The PoC's duplicate derived id across two instances is a real limitation; fix it before
   proposing anything based on the PoC.
5. Re-run the 7-test association contract against !7080 once it loads.

### Step 5 — the shared regression contract (can land with any of the above)

`tests/` contains the contract used here. It is deliberately ID-string agnostic, so it survives
whichever fragment rule lands. Split it for upstream:

| Layer | Test | Why |
|---|---|---|
| Unit | `FormErrorHandlerIdSourceTest` (`ERR-016`) | edge cases of the guard, cheap |
| Functional | `FormErrorSummaryLinkTest` (`ERR-001…ERR-010`) | rendered fragments. **Necessary, not sufficient:** it accepts a container that contains a control |
| Functional | `ErrorAssociationTest` (existing) | association, `default_admin` |
| FunctionalJavascript | **required, not yet written** | focus after activation; the browser run shows a resolving `<div>` leaves focus on `<body>` |

A functional test alone cannot decide navigation. Any MR that changes the fragment rule should
carry a FunctionalJavascript assertion that activating the summary link moves focus to the
intended control (or to a `tabindex="-1"` group). Without it, !16520's container targets look
fixed and are not.

## 3. What must not happen

- Do not append `--upload` (or any suffix) to ids to "fix" the image widget.
- Do not merge !16017 as-is: it does not apply to `main`, and its port regresses the file widget.
- Do not merge the August 6 patch: it does not terminate on grouped forms.
- Do not make a helper public because several patches would use it; there is no second consumer
  outside `inline_form_errors` yet.
- Do not convert the summary-link fragment into the ARIA error id.
- Do not change native HTML5 validation policy as part of any of these.

## 4. If a coordination issue is later wanted

Only if the maintainers reject the resolver living in #3557245. Then propose **one** issue, not
a fifth implementation:

- **Title:** "Provide a single resolver for the rendered target of a form error"
- **Problem:** three modules/patches now compute a summary-link fragment with three different
  rules; none resolves the field-widget case.
- **Scope:** a resolver (module-private first) that returns the rendered element to navigate to,
  with tests for text, image, file, media and grouped elements.
- **Acceptance:** the shared contract in `tests/` passes for every shape; no new public API until
  a second consumer outside `inline_form_errors` exists.
- **Depends on:** #3557245 (fragment rule) and #3589057 (second consumer).
