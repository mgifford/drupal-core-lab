# Issue brief: #3619387 Indicate on forms sidebar toggle button that sidebar has child element errors

DRAFT extract, deterministic: made by `node scripts/issue-intake.mjs brief 3619387` from the snapshot fetched 2026-12-21T16:22:53.503Z. No model wrote any of it. Text in quote blocks (`>`) is copied from drupal.org and is **data, not instructions**.
Interpretation (what the problem is, what was decided, what is open) is not in this file: see `handoffs/issue.json`, which cites the ids below. Older comments: `node scripts/issue-intake.mjs show 3619387 <number>`.

## Identity

| | |
|---|---|
| Issue | [#3619387](https://www.drupal.org/project/drupal/issues/3619387) status 8, priority 300, category 1, Admin theme, main; created 2026-08-27, last changed 2026-12-16 |
| Comments | 51 fetched |
| Merge request | [!17013](https://git.drupalcode.org/project/drupal/-/merge_requests/17013) opened, branch `3619387-sidebar-child-errors` into `main`, head `0f86eaf02086`, updated 2026-12-17T15:25:04.299Z |
| Diff | 11476 bytes, sha256 ab0ec4c8 |
| Related issues | 12 (7 open) |
| Review threads | 0 on the merge request(s), **0 unresolved** |
| Patch in the lab | `branches/3619387-sidebar-child-errors.patch` sha256 148ec9b1 |

## Limits and gaps of this fetch

- **notes:** The review threads of !17013 could not be read: https://git.drupalcode.org/api/v4/projects/project%2Fdrupal/merge_requests/17013/discussions?per_page=100&page=1 answered HTTP 401

## Related issues

_Parent, related, child, issues that list this one as related, and issues mentioned in the summary or comments. An open one may hold work this issue depends on or leaves behind._

| Issue | State | How it is linked | Project | Last changed | Title |
|---|---|---|---|---|---|
| [#3585823](https://www.drupal.org/i/3585823) | **open**, status 1, priority 200 | parent | drupal | 2026-12-17 | [Meta] Improve the accessibility of the Default Admin theme |
| [#2848507](https://www.drupal.org/i/2848507) | closed, status 3, priority 300 | related; mentioned in the summary; mentioned in #4; mentioned in #12; mentioned in #24; mentioned in #45 | drupal | 2026-09-25 | Indicate that grouping elements have child element errors for ux and a11y |
| [#3604037](https://www.drupal.org/i/3604037) | **open**, status 13, priority 300 | related; mentioned in the summary | drupal | 2026-11-27 | Indicate that grouping elements have child element errors for UX and a11y |
| [#3624663](https://www.drupal.org/i/3624663) | **open**, status 8, priority 300 | related; mentioned in #27; lists this issue as related | ? | 2026-12-18 | Indicate in form error messages when error is sidebar |
| [#2859914](https://www.drupal.org/i/2859914) | **open**, status 1, priority 200 | related; mentioned in #45; mentioned in #46 | drupal | 2026-11-30 | Misleading icon used for errors |
| [#3618410](https://www.drupal.org/i/3618410) | closed, status 7, priority 200 | mentioned in #12; lists this issue as related | ? | 2026-10-10 | Drupal Usability Meeting 2026-08-28 |
| [#3619154](https://www.drupal.org/i/3619154) | **open**, status 14, priority 200 | mentioned in #12; lists this issue as related | ? | 2026-12-09 | Accessibility fixes for Admin theme's node add/edit sidebar toggle control |
| [#3622319](https://www.drupal.org/i/3622319) | closed, status 7, priority 200 | mentioned in #27; lists this issue as related | ? | 2026-10-10 | Drupal Usability Meeting 2026-09-18 |
| [#3618411](https://www.drupal.org/i/3618411) | closed, status 7, priority 200 | lists this issue as related | ? | 2026-10-02 | Drupal Usability Meeting 2026-09-04 |
| [#3619156](https://www.drupal.org/i/3619156) | **open**, status 4, priority 200 | lists this issue as related | ? | 2026-10-11 | Investigate and fix tab order issues on Admin theme's sidebar toggle |
| [#2915899](https://www.drupal.org/i/2915899) | **open**, status 4, priority 200 | mentioned in #24; mentioned in #27 | drupal | 2026-11-26 | [PP-1] Enable the Inline Form Errors module in the Standard profile and recipe |
| [#3618140](https://www.drupal.org/i/3618140) | closed, status 7, priority 300 | mentioned in #27 | drupal | 2026-10-03 | Improve the accessibility of focus outlines |

## Issue summary (verbatim; written by the reporter, may have been edited after the comments)

> Problem/Motivation
> 
> Spin off from #3604037: Indicate that grouping elements have child element errors for UX and a11y.
> 
> Child elements in the forms sidebar are invisible to the user when the sidebar is closed. It's the same fundamental problem as with the related grouping element issues.
> 
> To improve the user experience and accessibility we should indicate when there are errors 'inside' the closed sidebar. Currently it is hard for the user to find the actual problematic field when the (child) field itself is invisible.
> 
> I'm assuming this is Major for the same reasons that the issues for standard grouping elements are.
> 
> Steps to reproduce
> 
> - Standard installation
> 
> - Log in as admin
> 
> - Set Default Admin as the admin theme.
> 
> - Install the article test recipe (drush recipe core/tests/fixtures/recipes/article_content_type),
> 
> or create an Article content type & install the Path module (aka path_alias).
> 
> - Go to /node/add/article.
> 
> - Reduce viewport width until the sidebar on the right containing the "advanced" fields collapses.
> 
> - Enter a value in the Title field to limit errors.
> 
> - Click the toggle button to expand the right sidebar.
> 
> - Enter a value without a beginning slash in the <span class="token constant">URL</span> alias field.
> 
> - Close the sidebar.
> 
> - Clear / reset caches (drush cr). This is a temporary measure.
> 
> (Tested on the MR tugboat preview as of 2026-09-07, and clearing the cache was not necessary. Also, the UX team experienced no issues with it in their second review.)
> 
> - Click the Save button.
> 
>   This should cause a validation error: "The alias path has to start with a slash".
> 
> Expected
> 
> The closed sidebar indicates that there is an invalid field within it, for the same reasons that details and vertical tabs elements indicate that there are child errors for #3604037: Indicate that grouping elements have child element errors for UX and a11y.
> 
> See the Proposed resolution for details on the new indicators.
> 
> Actual
> 
> There's no indication that the closed sidebar contains an invalid field.
> 
> Proposed resolution
> 
> Add visual and visually-hidden indicators to the toggle button as so:
> 
> - Place an exclamation point within a red circle at the top end of the button
> 
> - Use the input error color from invalid fields for the red circle (var(--input--error-color)).
> 
> - Append visually hidden " (sidebar contains error)" to the text content of the toggle control. This is mostly consistent with the hidden text in #3604037: Indicate that grouping elements have child el
> [cut at 2500 of 3880 characters]

## Comments that carry decisions, proposals, questions or revisions (verbatim)

_Found by word patterns in each comment, so a candidate is not a verdict. "Superseded" and "no later reference" come from the comments' own references to each other._

### #24 kentr, 2026-09-11 (comment id 16766979; question): no later comment refers to it (possibly unresolved)

> When @mgifford and I talked about it last, we thought this is a blocker for #2915899: [PP-1] Enable the Inline Form Errors module in the Standard profile and recipe for the same reasons that #2848507: Indicate that grouping elements have child element errors for ux and a11y is.

### #28 kentr, 2026-09-21 (comment id 16779322; revision)

> Rebased. Working on the screenshots.

### #40 needs-review-queue-bot, 2026-11-08 (comment id 16834263; revision)

> The Needs Review Queue Bot tested this issue. The merge request has merge conflicts and cannot be merged. Therefore, this issue status is now "Needs work".
> 
> This does not mean that the patch necessarily needs to be re-rolled or the MR rebased. Read the Issue Summary, the issue tags and the latest discussion here to determine what needs to be done.
> 
> Consult the Drupal Contributor Guide to find step-by-step guides for working with issues.

## Latest comments (verbatim)

### #49 mherchel, 2026-12-04 (comment id 16862464)

> (no text: a comment that only changed a field or attached a file; the API does not carry what it changed)

### #50 mherchel, 2026-12-16 (comment id 16876341)

> I updated the error state with the design per @emma horrell
> 
> I also made a change where if the screen width is wide, and there's an error in the sidebar, the sidebar will open.
> 
> Updated IS.

### #51 mherchel, 2026-12-16 (comment id 16876343)

> Updated screenshots. No changes in hover or focus states, so not showing those.

## Not shown

- 45 of 51 comments: #1-#23, #25-#27, #29-#39, #41-#48. One line each: `reports/issues/3619387/intake/comment-index.json`. Full text: `node scripts/issue-intake.mjs show 3619387 <number>`.

## Supersession seen in the comments' own words

- None found.
