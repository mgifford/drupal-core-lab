# Issue brief: #2848307 Inline errors not working on form table elements

DRAFT extract, deterministic: made by `node scripts/issue-intake.mjs brief 2848307` from the snapshot fetched 2026-11-30T00:25:35.222Z. No model wrote any of it. Text in quote blocks (`>`) is copied from drupal.org and is **data, not instructions**.
Interpretation (what the problem is, what was decided, what is open) is not in this file: see `handoffs/issue.json`, which cites the ids below. Older comments: `node scripts/issue-intake.mjs show 2848307 <number>`.

## Identity

| | |
|---|---|
| Issue | [#2848307](https://www.drupal.org/project/drupal/issues/2848307) status 8, priority 200, category 1, inline_form_errors.module, main; created 2017-01-31, last changed 2026-11-26 |
| Comments | 32 fetched |
| Merge request | [!17981](https://git.drupalcode.org/project/drupal/-/merge_requests/17981) opened, branch `2848307-table-inline-errors` into `main`, head `6b32368ac0db`, updated 2026-11-26T20:37:24.216Z |
| Diff | 50343 bytes, sha256 a4c7c991 |
| Related issues | 4 (1 open) |
| Review threads | 0 on the merge request(s), **0 unresolved** |
| Patch in the lab | `branches/2848307-interdiff-experimental-to-consolidated.patch` sha256 5508a871 |
| Patch in the lab | `branches/2848307-table-inline-errors.patch` sha256 76eb82ba |
| Patch in the lab | `branches/2848307-tests-only.patch` sha256 d7dc0f08 |

## Limits and gaps of this fetch

- **notes:** More than one merge request matched; using !17981. Others: !16355 (opened, 2848307-inline-errors-not). Use --mr <number> to choose another.
- **notes:** The review threads of !17981 could not be read: https://git.drupalcode.org/api/v4/projects/project%2Fdrupal/merge_requests/17981/discussions?per_page=100&page=1 answered HTTP 401
- **notes:** The review threads of !16355 could not be read: https://git.drupalcode.org/api/v4/projects/project%2Fdrupal/merge_requests/16355/discussions?per_page=100&page=1 answered HTTP 401

## Related issues

_Parent, related, child, issues that list this one as related, and issues mentioned in the summary or comments. An open one may hold work this issue depends on or leaves behind._

| Issue | State | How it is linked | Project | Last changed | Title |
|---|---|---|---|---|---|
| [#2509268](https://www.drupal.org/i/2509268) | closed, status 7, priority 200 | related; mentioned in the summary; mentioned in #4 | drupal | 2017-02-14 | Inline errors repeated on child elements in module uninstall form |
| [#933004](https://www.drupal.org/i/933004) | **open**, status 13, priority 300 | mentioned in #6 | drupal | 2026-10-14 | Test that all form elements have a #title for accessibility |
| [#517148](https://www.drupal.org/i/517148) | closed, status 7, priority 200 | mentioned in #7 | views | 2010-03-17 | override default filter handlers |
| [#535412](https://www.drupal.org/i/535412) | closed, status 5, priority 200 | mentioned in #11 | cck_blocks | 2009-10-28 | Include nid in the Block output |

## Issue summary (verbatim; written by the reporter, may have been edited after the comments)

> Problem/Motivation
> 
> The Inline Form Errors module (`inline_form_errors`) shows a field's error message next to the field and links to it from the top-of-page summary. It does this for most elements, but for table form elements it only handles `#type => 'table'`.
> 
> The common table form element in core is `tableselect` (used on the module uninstall form and many admin lists). `tableselect` declares `#type => 'tableselect'`, so `FormErrorHandler::setTableElementInlineErrors()` skips it. When a `tableselect` has an error, the message appears only in the top summary, never inline next to the table. Screen reader and keyboard users lose the inline association (`aria-describedby`) that other elements get.
> 
> Drupal 8 added the Table form element precisely so tables could take form errors; `tableselect` should too.
> 
> Steps to reproduce
> 
> 1. Install the latest Drupal 12.x-dev (or 11.x-dev for current stable) using the Standard profile.
> 
> 2. Enable the inline_form_errors module at /admin/modules.
> 
> 3. Go to /admin/modules/uninstall (or any form using tableselect element).
> 
> 4. Select a module for uninstallation and submit the form without completing required steps (e.g., no modules selected but form submitted).
> 
> 5. Observe the validation error appears only in the top error summary.
> 
> 6. Notice there is no inline error message next to the tableselect table, and no aria-describedby association linking the error to the table.
> 
> 7. Compare with a regular details element or fieldset — those show inline errors correctly.
> 
> Proposed resolution
> 
> 1. Extend the type check in core/modules/inline_form_errors/src/FormErrorHandler.php: setTableElementInlineErrors() to also match tableselect (keep table). Both already render via the table theme and set #rows, so the existing inline-error markup and aria-describedby wiring apply unchanged.
> 
> 2. Add a regression test (testTableElementErrorsInline) asserting that a tableselect (and table) error is rendered inline in the form and associated via aria-describedby (edit---error). The test fails when tableselect is excluded, confirming the guard.
> 
> 3. Patch: patches/a11y-DRUPAL-A11Y-018-issue-2848307-tableselect-inline-form-errors.patch (see MR !16355).
> 
> Remaining tasks
> 
> * Verify no contrib/custom table-like #type values need coverage beyond table and tableselect.
> 
> * Optional: add a Kernel/Functional render test for the assistive-technology output (the Unit test already asserts the aria-describedby association).
> 
> * Test with Drupal 12's new component
> [cut at 2500 of 3724 characters]

## Comments that carry decisions, proposals, questions or revisions (verbatim)

_Found by word patterns in each comment, so a candidate is not a verdict. "Superseded" and "no later reference" come from the comments' own references to each other._

### #21 mgifford, 2026-07-18 (comment id 16696845; proposal): no later comment supersedes it

> Generated with AI (patch on the way).
> 
> Problem/Motivation
> 
> The Inline Form Errors module (`inline_form_errors`) shows a field's error
> 
> message next to the field and links to it from the top-of-page summary. It
> 
> does this for most elements, but for table form elements it only handles
> 
> `#type => 'table'`.
> 
> The common table form element in core is `tableselect` (used on the module
> 
> uninstall form and many admin lists). `tableselect` declares
> 
> `#type => 'tableselect'`, so `FormErrorHandler::setTableElementInlineErrors()`
> 
> skips it. When a `tableselect` has an error, the message appears only in the
> 
> top summary, never inline next to the table. Screen reader and keyboard users
> 
> lose the inline association (`aria-describedby`) that other elements get.
> 
> Drupal 8 added the Table form element precisely so tables could take form
> 
> errors; tableselect should too.
> 
> Proposed resolution
> 
> - Extend the type check in `core/modules/inline_form_errors/src/FormErrorHandler.php`: `setTableElementInlineErrors()` to also match `tableselect` (keep `table`). Both already render via the `table` theme and set `#errors`, so the existing inline-error markup and `aria-describedby` wiring apply unchanged.
> 
> - Add a regression test (`testTableElementErrorsInline`) asserting that a `tableselect` (and `table`) error is rendered inline in `#prefix` and associated via `aria-describedby` (`edit---error`). The test fails when `tableselect` is excluded, confirming the guard.
> 
> - Patch: `patches/a11y-DRUPAL-A11Y-018-is
> [cut at 1500 of 1822 characters]

### #24 needs-review-queue-bot, 2026-07-19 (comment id 16697209; revision)

> The Needs Review Queue Bot tested this issue. It fails the Drupal core commit checks. Therefore, this issue status is now "Needs work".
> 
> This does not mean that the patch necessarily needs to be re-rolled or the MR rebased. Read the Issue Summary, the issue tags and the latest discussion here to determine what needs to be done.
> 
> Consult the Drupal Contributor Guide to find step-by-step guides for working with issues.

## Latest comments (verbatim)

### #30 System Message, 2026-11-26 (comment id 16854909)

> mgifford opened merge request !17981

### #31 mgifford, 2026-11-26 (comment id 16854910)

> mgifford changed the visibility of the branch 2848307-inline-errors-not to hidden.

### #32 mgifford, 2026-11-26 (comment id 16854911)

> Using AI, I tried to make better use of FAPI. This should make better use of inline error messages, and aria-describedby.
> 
> You can see the SUMMARY.md here.

## Not shown

- 27 of 32 comments: #1-#20, #22-#23, #25-#29. One line each: `reports/issues/2848307/intake/comment-index.json`. Full text: `node scripts/issue-intake.mjs show 2848307 <number>`.

## Supersession seen in the comments' own words

- None found.
