# Proposed issue summary update (draft, not posted)

**DRAFT, AI-assisted.** This is a proposal for the issue summary, not a posted change. It reflects the 2026-12-01 Lab
candidate; the implementation is not upstream.

## Problem/Motivation

When validation fails, Drupal renders the error text but does not programmatically associate it with the control that
failed. A screen reader user who moves back to the field is not told what is wrong, and help text is the only
description. The problem is present with and without Inline Form Errors: the default `default_admin` theme prints the
error text without an ID, and a messenger message is not a target the control references.

Several proposals have tried to solve this (!1063, !7080, !15692) and the August 6 patch (#84). The August 6 patch
causes unbounded recursion on any form using `#group`: `setElementInlineErrors()` walks every array value and follows
the `#groups` reference cycle. MR !15692 does not contain that method. This Lab comparison tested the proposals against
each other and against a Standard install, where `default_admin` is both the default and the admin theme.

## Proposed resolution

One named error target per invalid control, carried with the rendered error content, and referenced from the control
with `aria-describedby`.

- Use `#id` (unique, assigned before validation) to derive `<id>--error-message`; keep an author-supplied `#error_id`
  when present. Do not use `#attributes['id']`, which can be set later and is the control anchor for #3557245.
- Set `aria-describedby` on the element that has its **own** `#errors`, preserving existing tokens and prepending the
  error token. Do not associate a grouping element that only has `#children_errors`.
- Do not add `aria-errormessage`: support is uneven, group roles do not support it, and using both risks duplicate
  announcements.
- Carry the ID with the error content: the Inline Form Errors preprocess hook renders the error inside an identified
  span, so themes that print `errors` print the target. With Inline Form Errors disabled, the messenger message is a
  `Markup` span with the same ID, using the supported Messenger API.
- Skip `#error_no_message`, tables/tableselects (#2848307), and non-focusable value/hidden/token elements. Keep the
  existing `aria-invalid` and error-class contract.
- Add no new traversal: use core's existing `setElementErrorsFromFormState()` walk.

## Remaining tasks

- Decide the scope: core plus Inline Form Errors, or the module only (which is inert on Standard).
- Review the ID-carrying message change and the deliberate deduplication change (identical text on two controls now
  produces two messages, one per target).
- Test managed file, AJAX/FunctionalJavascript, BigPipe and multiple instances.
- Run Firefox and WebKit, forced colours, dark scheme and a person's NVDA/VoiceOver pass.
- Coordinate with #3557245 (!16520), #2848307, #3604037 and #2942404.

## User interface changes

None. The error text, its position and the messages are unchanged.

## API changes

`FormErrorHandler::getErrorId(array $element): ?string` is added as a public static resolver. No existing signature
changes. The Inline Form Errors theme hook no longer needs a separate template variable; the error render array carries
the ID.

## Data model changes

None.
