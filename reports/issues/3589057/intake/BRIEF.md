# Issue brief: #3589057 setErrorByName uses wrong path to link

DRAFT extract, deterministic: made by `node scripts/issue-intake.mjs brief 3589057` from the snapshot fetched 2026-12-01T09:51:02.855Z. No model wrote any of it. Text in quote blocks (`>`) is copied from drupal.org and is **data, not instructions**.
Interpretation (what the problem is, what was decided, what is open) is not in this file: see `handoffs/issue.json`, which cites the ids below. Older comments: `node scripts/issue-intake.mjs show 3589057 <number>`.

## Identity

| | |
|---|---|
| Issue | [#3589057](https://www.drupal.org/project/drupal/issues/3589057) status 16, priority 200, category 1, inline_form_errors.module, main; created 2026-05-07, last changed 2026-08-06 |
| Comments | 13 fetched |
| Merge request | [!16017](https://git.drupalcode.org/project/drupal/-/merge_requests/16017) opened, branch `3589057-seterrorbyname-uses-wrong` into `main`, head `8c583cd97de6`, updated 2026-06-10T05:41:12.582Z |
| Diff | 6275 bytes, sha256 de564d96 |
| Related issues | 1 (1 open) |
| Review threads | 0 on the merge request(s), **0 unresolved** |

## Limits and gaps of this fetch

- **notes:** The review threads of !16017 could not be read: https://git.drupalcode.org/api/v4/projects/project%2Fdrupal/merge_requests/16017/discussions?per_page=100&page=1 answered HTTP 401

## Related issues

_Parent, related, child, issues that list this one as related, and issues mentioned in the summary or comments. An open one may hold work this issue depends on or leaves behind._

| Issue | State | How it is linked | Project | Last changed | Title |
|---|---|---|---|---|---|
| [#3557245](https://www.drupal.org/i/3557245) | **open**, status 13, priority 200 | related; mentioned in #12 | drupal | 2026-11-20 | Use $element['#attributes]['id'] instead of $element['#id'] to create a link anchor |

## Issue summary (verbatim; written by the reporter, may have been edited after the comments)

> Problem/Motivation
> 
> When I call $form_state->setErrorByName() and pass a simple field name as $name, Drupal is expected to generate an anchor link pointing to the corresponding form element.
> 
> However, some form elements do not expose an element ID matching the field name (e.g. edit-field-myfield). Instead, only the wrapper element has an ID (e.g. edit-field-myfield-wrapper).
> 
> setErrorByName() always attempts to link to edit-field-myfield, but never to edit-field-myfield-wrapper, which means that some of the generated error links are non‑functional.
> 
> Сause of the issue:
> 
> The setErrorByName() stores the error correctly. The non‑functional link is created by Inline Form Errors, which builds the anchor link from the form element's #id. For a field, the error points to the widget element (element ID edit-field-myfield), which is themed with field_multiple_value_form. That theme prints the field's child elements but never outputs that #id, so edit-field-myfield is not in the page. Only the wrapper element (edit-field-myfield-wrapper) is always printed.
> 
> Steps to reproduce
> 
> - Turn on the Inline Form Errors module.
> 
> - Add a required text field to a content type.
> 
> - Submit the form without uploading a file.
> 
> - Click the field link in the error summary at the top.
> 
> - Nothing happens, because the link points to an ID that is not in the page.
> 
> Proposed resolution
> 
> Make the error link point to a form element that really exists on the page. A field widget's own #id is not printed in the HTML, so use the #id of the field wrapper element (the widget's parent), which is always printed.
> 
> Remaining tasks
> 
> - Review the MR.
> 
> - Run the tests.
> 
> - Add functional test (optional).
> 
> - Commit the fix.
> 
> User interface changes
> 
> Error summary links now point to a field that really exists, so clicking them moves focus to the field. Nothing looks different.
> 
> Introduced terminology
> 
> None.
> 
> API changes
> 
> None.
> 
> Data model changes
> 
> None.
> 
> Release notes snippet
> 
> Inline Form Errors now links each error in the summary to a form element that is really shown on the page. Before, errors on single-value field widgets could link to an ID that was never printed, so the link did nothing.

## Comments that carry decisions, proposals, questions or revisions (verbatim)

_Found by word patterns in each comment, so a candidate is not a verdict. "Superseded" and "no later reference" come from the comments' own references to each other._

## Latest comments (verbatim)

### #11 kentr, 2026-06-12 (comment id 16631855)

> Is it possible to ensure that the field widget ID is rendered, instead of linking to the wrapper ID? That would be a simpler approach.
> 
> Also, the steps to reproduce aren't clear to me. It describes adding a required text field, but then submitting the form without uploading a file.

### #12 smustgrave, 2026-08-02 (comment id 16716179)

> Actually wonder if this is being addressed by #3557245: Use $element['#attributes]['id'] instead of $element['#id'] to create a link anchor ?

### #13 mgifford, 2026-08-06 (comment id 16720882)

> (no text: a comment that only changed a field or attached a file; the API does not carry what it changed)

## Not shown

- 10 of 13 comments: #1-#10. One line each: `reports/issues/3589057/intake/comment-index.json`. Full text: `node scripts/issue-intake.mjs show 3589057 <number>`.

## Supersession seen in the comments' own words

- None found.
