# Findings: #3642299

**DRAFT.** Classified from [the baseline run](EVIDENCE.md). A finding is only here if a recorded value supports it. Nothing
was posted anywhere, and no finding is a WCAG conclusion until a person has read the evidence and, for F4, confirmed the
reading path with a screen reader.

## Classification used here

| Value | Meaning |
|---|---|
| Existing defect | The intended behaviour is not met in this core revision, on both sides. Not caused by any candidate. |
| Uncertain contract | Behaviour recorded, but whether it is a defect depends on a Form API contract this environment does not settle. |
| Recorded | Observed and kept; no invariant asserted yet. |
| Introduced regression | Was working, a candidate broke it. **None: there is no candidate yet.** |

---

## F1. A required radio group never marks its inputs

**Existing defect.** Belongs to **#2951317**, not to this issue. Recorded here as the baseline a candidate will be
judged against.

- `STATIC-002`: `#required => TRUE` group, 0 of 2 inputs carry `required`; the legend carries one marker.
- `STATES-001` to `STATES-007`: no condition, trigger or toggle produces a `required` attribute on any radio input.
- `AJAX-002`: not after an AJAX rebuild either.
- `SEMANTICS-001`, `MULTIPLE-002`: same.

Severity for the user: a browser cannot enforce a radio group that never carries `required`, and a screen reader user who
navigates by form control rather than by label gets no required state on the control. `#2951317` is the issue for it.

The **native-validation run** (`3642299-native-validation`, site-wide `enable_html5_validation`) turns this from an
inference into a measurement. On that site a control passes: emptying the required *text* fields on
`/admin/config/system/site-information` blocks the submit (`postCount=0`). The same site, same browser, posts a `#required`
radio group with nothing selected (`postCount=1`, `radioRequired=0`). So the browser is enforcing constraint validation and
still cannot enforce the radio group, because there is no `required` attribute on any input to enforce.

## F2. A container-level required state marks the container and reaches nothing inside

**Uncertain contract.** `ISOLATION-001` (the diagnostic case in the issue text).

Ticking a checkbox that `#states`-requires a fieldset sets `required` on the `<fieldset>` element itself: 1 attribute, 0
legend markers, 0 of the 8 radio inputs inside, on all three stages. Groups outside the container are untouched, which is
right; groups *inside* the container are also untouched, which may not be.

Why it matters for #3642299: the merge request on #2951317 handles `state:required` by finding every descendant
`input[type="radio"]` under the event target. If a container-level state is ever supported, that selector is how unrelated
groups inside the container would be reached. Today the container case does nothing at all, so the risk is latent rather than
observable — it becomes observable only once something implements container-level required states.

Open question to settle on the issue: is `#states: required` on a fieldset a supported contract, an accepted no-op, or
undefined? This environment records both answers; it does not choose one. Evidence:
`ISOLATION-001`, `ISOLATION-002`, `ISOLATION-003`, `ISOLATION-004`, `ISOLATION-005`.

## F3. A required group hidden by `#states` blocks submission and cannot be fixed

**Existing defect**, and a user-visible barrier. Confirmed in `ERRORS-003`.

With the region hidden, submitting produces *"Required group in a conditionally hidden region field is required."*; the
group stays invisible (`visible=false`), focus stays on `BODY`, and the summary link targets `#edit-hidden-required`, an
element the person cannot see or operate. The form cannot be submitted until the person discovers the checkbox that reveals
the region.

This is a Form API/#states limitation rather than radio-group code. It is related to #3083103 (error association) and
#3243173 rather than to #3642299, and it is recorded here because the fixture makes it reproducible. A person's screen-reader
reading of the summary link is needed before it is written up anywhere.

## F4. A client-only requirement is accepted by the server, and not enforced by the browser

**Recorded**, and the documented `#states` limit. `ERRORS-004`.

With every server-required group answered, the form is accepted while the only requirement left is a client-side `#states`
one: `accepted=true`. Before submitting, the browser did not mark it invalid either (`invalidBeforeSubmit=0`), because no
`required` attribute exists (see F1). The issue statement explicitly puts general server-side enforcement of `#states` out of
scope; this records the consequence so it is not mistaken for something a candidate fixes.

## F5. Error identification with Inline Form Errors: links work, focus is not managed

**Recorded**, partially positive. `ERRORS-001`, `ERRORS-002`, `ERRORS-005`.

- Four errors, four summary links, and every link points at an element that exists.
- An error inside a collapsed `<details>` opens the details when the form is submitted (`open=true`).
- Focus after submit is `BODY` in every error scenario: the person is not placed on the summary or the first invalid group.
- This theme puts the messages in the summary; no `.form-item--error-message` element exists next to the groups
  (`inlineErrorCount=0`), recorded rather than asserted.
- Correcting one group clears its error and keeps the other.

Whether focus should move is a design question for the IFE maintainers, not a radio-group defect. No issue is proposed from
this environment without a person's confirmation.

## F6. Hiding the focused group leaves focus on the control that did it

**Recorded.** `KEYBOARD-004`. After ticking *Hide the group that holds focus* with the keyboard, focus is on that checkbox
(`hide_group`), not on `BODY` and not on a group that remains. Reasonable, not obviously wrong; recorded so a person can judge.

## F7. Option values: `_none` is a convention, not a type

**Recorded.** `VALUES-002`, `VALUES-009`.

- `0`, `'0'`, `'00'` and `'0.0'` render as `0`, `00` and `0.0`: the numeric-string key `'0'` collapses into the integer key,
  so a fixture that wants three distinct zero-ish values cannot have both `0` and `'0'`.
- A group whose empty option is `''` rather than `_none` takes a different path through any code that recognises `_none`:
  conditional required state produced the same 0 required inputs, and there is no `_none` option to hide.

This is the concrete reason the `_none` string check in the #2951317 merge request deserves its own `@todo`: the fixture shows
two legitimate groups where the value is not `_none`.

## F8. Automated scanning found nothing, which is not a pass

**Recorded.** axe-core 4.14.0: 0 violations on all twelve scenario pages, light scheme, Chromium, Default Admin. Radio group
interaction, validation and screen-reader behaviour are outside what axe can decide, so this is context, not evidence of
accessibility.

---

## What belongs where

| Finding | Belongs to |
|---|---|
| F1 | #2951317 (existing issue; this environment is the evidence, including the native-validation control) |
| F2 | #3642299 (the contract question this issue exists to settle) |
| F3 | A follow-up about `#states` + hidden required groups, after a person confirms it; related to #3083103, #3243173 |
| F4 | #3642299 scope note (out of scope by the issue text; recorded as a limit) |
| F5 | The IFE maintainers, only after a person confirms the focus reading |
| F6, F7, F8 | #3642299 reference material |

No finding here has been posted. No MR was created. A possible security issue was not found, and nothing in this file should be
read as a security report.
