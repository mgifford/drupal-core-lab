# Decisions, alternatives and open questions

**Status: DRAFT — not reviewed by a person.** Each decision cites the evidence that supports it.
Evidence files are in `evidence/`; the matrix is [COMPATIBILITY.md](COMPATIBILITY.md).

## D1. Do not build one helper that resolves owner, target and error identity

**Decision:** keep the three responsibilities separate. A shared helper is justified only for
the *navigation target* question, and only if it has more than one consumer.

**Why:** the measured failures are at different layers. !17698 changes **ownership** (two
`errorElement()` returns) and fixes its two shapes without touching any resolver. !16520 changes
the **fragment rule** and fixes the attribute-ID shapes but not the widget shapes. !16017 changes
the **ancestor walk** and regresses the file widget. No single function can do all three without
also becoming the place where ownership is decided — which is Form API's job, not inline errors'.

**Alternative rejected:** one `FormElementHelper::getRenderedTarget()` used by all patches.
Rejected for now because (a) only the summary-link consumers need it, (b) putting it in
`FormElementHelper` (public API) for two temporary callers would create a public API with no
stable contract, and (c) the ownership fix does not need it at all.

## D2. A resolver, if built, must answer "focusable target", not "attribute id"

**Decision:** any shared resolver must return the rendered element a user should reach — the
control, or a group that is itself focusable — not merely `#attributes['id']`.

**Why:** !16520 implements `#attributes['id'] ?? #id` and the image widget still fails
(`#edit-field-lab-image-0` matches 0 elements; the control is `...-0-upload`). !16017 walks to
the parent wrapper and the image and file widgets still fail (`#edit-field-lab-image`,
`#edit-field-lab-file` match 0 elements) — and the file widget, which passed on pristine, now
fails. Reading one attribute cannot answer the question; the resolver needs the rendered tree.

**Browser confirmation (2026-12-01):** a headless Chromium run clicked the summary links and read
`document.activeElement`. A fragment that resolves to a plain `<div>` leaves focus on `<body>` —
for the managed_file element, and for the nested and parent containers after !16520. Only
fragments that resolve to the `<input>` itself move focus there. So a rule that produces a
resolving container still fails the navigation requirement; the target must be the control, or a
container made focusable with `tabindex="-1"`. See [COMPATIBILITY.md](COMPATIBILITY.md) §6.

**Alternative rejected:** appending `--upload` to arbitrary ids. Rejected: it is a suffix guess,
not a resolution, and would be wrong for multi-delta widgets and for every non-file widget.

## D3. Do not require `aria-errormessage`; support `aria-describedby`

**Decision:** treat `aria-describedby` as the association that must work; treat
`aria-errormessage` as optional and role-dependent. Do not emit both by default.

**Why:** `role=group` does not support `aria-errormessage`; a group-level association must use
`aria-describedby`. `aria-errormessage` also has narrower assistive-technology support and can
produce a second announcement. The existing #3083103 evidence shows both recorded proposals
dangling because they depend on a template variable, not because of the attribute chosen.

**Open:** whether a group should carry the association at all, or only its children. Not
resolved by this investigation.

## D4. Error identity must be carried by the error content, not a template variable

**Decision (carried over, re-confirmed):** the id must travel with the rendered error message so
that every theme emits it, rather than being a new Twig variable that a theme may omit.

**Why:** `default_admin` renders the error containers with no id (16/16 measured in the existing
evidence), so both recorded proposals dangle. The Lab proof of concept takes this approach and
passes 6 of 7 association assertions in the current run.

**New limitation found:** the PoC derives `#id--error-message`, so two instances of a form that
hard-codes `#id` produce a duplicated derived id (the two-instance test fails: 2 elements for one
reference). Unique-id generation is **not** solved by the PoC.

## D5. Do not reuse the summary-link fragment as the ARIA error id

**Decision:** keep them separate.

**Why:** they identify different things. The fragment identifies the **navigation target** (a
control or group); an ARIA association identifies the **error text**. Making them the same would
either send the screen reader to the control (no error text) or send the link to the message
(not actionable).

## D6. Fix !16520's identifier guard rather than inherit it

**Decision:** if !16520 proceeds, `$has_id = !empty($id) || $id !== 0;` must become a real
emptiness test.

**Why:** measured. On pristine the unit contract fails 4 assertions (attribute preference and
`'0'`); on !16520 it fails 4 *different* assertions — `NULL`, `''`, and "no identifier" now
produce a summary link with an empty fragment. `$id !== 0` is strict, so `NULL !== 0` is TRUE.

**Note:** the MR's review thread already contains this question (note 5929504, yorickohm,
2026-11-16, unresolved) and an earlier "Addressed!" (note 4683227) that addressed the `0` case
only.

## D7. Do not recommend reopening #3589057 as a "lookup" bug

**Decision:** present evidence that the name→element resolution worked, and that the defect is a
rendered-target problem. Let the maintainers decide the issue's fate.

**Why:** `setErrorByName()` stores a string; `FormElementHelper::getElementByName()` matched the
intended elements in every measured case. The links failed because the matched element's id is
not printed.

## D8. Treat #3635418 as the most landable contribution

**Decision:** recommend the small corrective interdiff rather than a rewrite.

**Why:** the production change is two lines with a defensible rationale; the outstanding review
concerns are all in the test, and they are mechanical (visibility, `@param`, module scope). The
Lab runs show it fixes its two shapes and breaks nothing else measured.

## Unresolved questions

1. Does a resolver belong in `inline_form_errors` (module-private) or in `FormElementHelper`
   (public API)? Needs a second real consumer before deciding.
2. Should an invalid group be `aria-invalid` itself, or only contain invalid children? (#3604037
   is the place to decide; this investigation did not test it.)
3. Does the PoC's `#id--error-message` collide with a real element in a multi-value or multi-form
   page in ways the two-instance test only hints at?
4. Does AJAX rebuilding preserve any of these identities? Not tested.
5. Is `aria-errormessage` supported well enough to justify a second attribute for simple
   controls? Not tested with a real screen reader here.
