# Issue brief: #3630425 Multi-value field widget table renders an empty <th> for the actions (Remove) column

DRAFT extract, deterministic: made by `node scripts/issue-intake.mjs brief 3630425` from the snapshot fetched 2026-11-28T07:01:12.460Z. No model wrote any of it. Text in quote blocks (`>`) is copied from drupal.org and is **data, not instructions**.
Interpretation (what the problem is, what was decided, what is open) is not in this file: see `handoffs/issue.json`, which cites the ids below. Older comments: `node scripts/issue-intake.mjs show 3630425 <number>`.

## Identity

| | |
|---|---|
| Issue | [#3630425](https://www.drupal.org/project/drupal/issues/3630425) status 14, priority 200, category 1, field system, main; created 2026-10-12, last changed 2026-11-27 |
| Comments | 14 fetched |
| Merge request | [!17421](https://git.drupalcode.org/project/drupal/-/merge_requests/17421) opened, branch `3630425-multi-value-field-widget` into `11.4.x`, head `f1f524f92276`, updated 2026-10-21T19:03:36.886Z |
| Diff | 829 bytes, sha256 ec102c43 |
| Related issues | 3 (1 open) |
| Review threads | 0 on the merge request(s), **0 unresolved** |
| Patch in the lab | `branches/17421-f1f524f92276.patch` sha256 ec102c43 |
| Patch in the lab | `branches/17622-090a74cd28aa.patch` sha256 b459af60 |
| Patch in the lab | `branches/3630425-main-interdiff.patch` sha256 7ca6481b |
| Patch in the lab | `branches/3630425-main-mr17421.patch` sha256 b6fc3248 |

## Limits and gaps of this fetch

- **notes:** The review threads of !17421 could not be read: https://git.drupalcode.org/api/v4/projects/project%2Fdrupal/merge_requests/17421/discussions?per_page=100&page=1 answered HTTP 401

## Related issues

_Parent, related, child, issues that list this one as related, and issues mentioned in the summary or comments. An open one may hold work this issue depends on or leaves behind._

| Issue | State | How it is linked | Project | Last changed | Title |
|---|---|---|---|---|---|
| [#1038316](https://www.drupal.org/i/1038316) | closed, status 7, priority 300 | mentioned in the summary | drupal | 2024-10-11 | Allow for deletion of a single value of a multiple value field |
| [#3587682](https://www.drupal.org/i/3587682) | **open**, status 18, priority 200 | mentioned in the summary | drupal | 2026-07-16 | Empty Table Header in Select some other countries |
| [#3418303](https://www.drupal.org/i/3418303) | closed, status 7, priority 200 | mentioned in the summary | paragraphs | 2026-01-04 | New structure for template_preprocess_field_multiple_value_form |

## Issue summary (verbatim; written by the reporter, may have been edited after the comments)

> Problem/Motivation
> 
> Since Drupal 10.2 (#1038316), the table rendered for multi-value field widgets has a column for the per-item "Remove" button. The header cell for that column is an empty array, so it renders as an empty &lt;th&gt;&lt;/th&gt;.
> 
> In 11.x this is in \Drupal\Core\Field\FieldPreprocess::preprocessFieldMultipleValueForm() (previously template_preprocess_field_multiple_value_form()):
> 
> $header = [
>   [
>     'data' => [ /* h4 field label */ ],
>     'colspan' => 2,
>     'class' => ['field-label'],
>   ],
>   [],
>   $this->t('Order', [], ['context' => 'Sort order']),
> ];
> 
> Accessibility checkers report an empty table header on every form with an unlimited/multi-value field: axe-core's empty-table-header rule and Editoria11y's "Empty table header" check. Screen reader users get no name for the column that holds the Remove buttons. This relates to WCAG 1.3.1 Info and Relationships.
> 
> #3587682 reported an empty table header from an automated scan, but it was closed as "cannot reproduce". That report pointed at a different page. This issue is the reproducible case in the field widget table.
> 
> Steps to reproduce
> 
> - Install Drupal with the Standard profile (Claro as the admin theme).
> 
> - Add a reference field (paragraph reference)  with unlimited cardinality to the Article content type.
> 
> - Go to /node/add/article.
> 
> - Inspect the field's table header: the third &lt;th&gt; is empty.
> 
> - Run axe DevTools or Editoria11y on the page: it reports an empty table header.
> 
> Proposed resolution
> 
> Give the actions column header a visually hidden label so it has an accessible name without changing the visual design:
> 
> [
>   'data' => [
>     '#type' => 'html_tag',
>     '#tag' => 'span',
>     '#value' => $this->t('Operations'),
>     '#attributes' => ['class' => ['visually-hidden']],
>   ],
> ],
> 
> "Operations" matches the label core already uses for action columns elsewhere, such as entity list builders. Claro's preprocess_field_multiple_value_form keeps working: for disabled widgets, its loop adds the is-disabled class to header cells that have a data key.
> 
> Alternative: only output the column (header and cells) when at least one item has _actions. That also fixes the empty body cells contrib widgets get (see Paragraphs #3418303). It is a larger change and could be a follow-up.
> 
> Remaining tasks
> 
> - Review the approach and the label wording.
> 
> - Add test coverage that the header cell is not empty, e.g. in an existing multi-value widget functional test.
> 
> - Convert to an MR.
> 
> User interface changes
> 
> No 
> [cut at 2500 of 2656 characters]

## Comments that carry decisions, proposals, questions or revisions (verbatim)

_Found by word patterns in each comment, so a candidate is not a verdict. "Superseded" and "no later reference" come from the comments' own references to each other._

## Latest comments (verbatim)

### #12 mgifford, 2026-11-26 (comment id 16854072)

> mgifford changed the visibility of the branch 3630425-multi-value-field-widget to hidden.

### #13 mgifford, 2026-11-26 (comment id 16854872)

> I reviewed the code and replicated it in Tugboat. The STATUS.md here backs it up too.

### #14 dries, 2026-11-27 (comment id 16855464)

> I reviewed it as well. +1 from me.

## Not shown

- 11 of 14 comments: #1-#11. One line each: `reports/issues/3630425/intake/comment-index.json`. Full text: `node scripts/issue-intake.mjs show 3630425 <number>`.

## Supersession seen in the comments' own words

- None found.
