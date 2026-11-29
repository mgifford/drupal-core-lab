# Issue brief: #3534229 CKEditor config buttons not working in forced-colors mode

DRAFT extract, deterministic: made by `node scripts/issue-intake.mjs brief 3534229` from the snapshot fetched 2026-11-29T07:14:12.698Z. No model wrote any of it. Text in quote blocks (`>`) is copied from drupal.org and is **data, not instructions**.
Interpretation (what the problem is, what was decided, what is open) is not in this file: see `handoffs/issue.json`, which cites the ids below. Older comments: `node scripts/issue-intake.mjs show 3534229 <number>`.

## Identity

| | |
|---|---|
| Issue | [#3534229](https://www.drupal.org/project/drupal/issues/3534229) status 8, priority 200, category 1, ckeditor5.module, main; created 2025-07-04, last changed 2026-11-28 |
| Comments | 14 fetched |
| Merge request | [!18007](https://git.drupalcode.org/project/drupal/-/merge_requests/18007) opened, branch `3534229-ckeditor-config-buttons` into `main`, head `033484e28b3f`, updated 2026-11-28T05:51:09.297Z |
| Diff | 16538 bytes, sha256 9d87ca03 |
| Related issues | 3 (2 open) |
| Review threads | 0 on the merge request(s), **0 unresolved** |
| Patch in the lab | `branches/3534229-consolidated-mask.patch` sha256 fcd40f45 |
| Patch in the lab | `branches/3534229-forced-colors-mask.patch` sha256 c1c969bd |
| Patch in the lab | `branches/3534229-mr-18007.patch` sha256 e718e76d |
| Patch in the lab | `branches/3534229-stylelint-fix.patch` sha256 e42c2bb3 |
| Patch in the lab | `branches/3637246-mr-17909.patch` sha256 b9946a8c |

## Limits and gaps of this fetch

- **notes:** The review threads of !18007 could not be read: https://git.drupalcode.org/api/v4/projects/project%2Fdrupal/merge_requests/18007/discussions?per_page=100&page=1 answered HTTP 401

## Related issues

_Parent, related, child, issues that list this one as related, and issues mentioned in the summary or comments. An open one may hold work this issue depends on or leaves behind._

| Issue | State | How it is linked | Project | Last changed | Title |
|---|---|---|---|---|---|
| [#3506329](https://www.drupal.org/i/3506329) | **open**, status 4, priority 200 | lists this issue as related | ? | 2026-04-02 | [PP-1] Styling and contrast issues in the toolbar configuration fieldset for a text format |
| [#3636992](https://www.drupal.org/i/3636992) | closed, status 3, priority 200 | lists this issue as related | ? | 2026-11-27 | The CKEditor buttons on a text format settings page are not showing their iconography in forced color mode |
| [#3637246](https://www.drupal.org/i/3637246) | **open**, status 13, priority 200 | mentioned in #11 | drupal | 2026-11-24 | The styling of ckeditor buttons in the toolbar configuration field set has a too low color contrast and/or breaking style |

## Issue summary (verbatim; written by the reporter, may have been edited after the comments)

> Problem/Motivation
> 
> CKEditor's "available buttons" are managed through admin/config/content/formats/manage/content_format the icons in the "available buttons" and "active toolbar" component are completely invisible.
> 
> Steps to reproduce
> 
> - Go here in your D11 or Drupal CMS site: /admin/config/content/formats/manage/content_format, or here in the main branch (D12.x): /admin/config/content/formats/manage/full_html
> 
> - Enable forced colors in Edge or Chrome https://developer.chrome.com/docs/devtools/rendering/emulate-css/
> 
> Proposed resolution
> 
> Probably all of these buttons should be done with SVG files rather than background images.
> 
> Something like:
> 
> https://www.drupal.org/files/issues/2025-07-04/strikethrough-svgrepo-com...
> 
> Or just use UTF characters like:
> 
> <span class="ckeditor5-toolbar-button ckeditor5-toolbar-button-bold">
>   <span class="visually-hidden">Bold</span>
>   <span class="forced-colors-label">B</span>
> </span>
> 
> I've uploaded a bunch of possible UTF8 codes other ones we could use here.
> 
> AI proposed:
> 
> Use CSS masks and appropriate system colours to render CKEditor toolbar configuration icons in forced-colors mode.
> 
> Preserve existing icon rendering outside forced-colors mode, as well as focus indicators, dropdown indicators, keyboard interaction and drag-and-drop functionality.
> 
> Preserve compatibility with contributed CKEditor plugins that provide their own background images.
> 
> Remaining tasks
> 
> User interface changes
> 
> Introduced terminology
> 
> API changes
> 
> Data model changes
> 
> Release notes snippet

## Comments that carry decisions, proposals, questions or revisions (verbatim)

_Found by word patterns in each comment, so a candidate is not a verdict. "Superseded" and "no later reference" come from the comments' own references to each other._

### #12 needs-review-queue-bot, 2026-11-28 (comment id 16855897; revision)

> The Needs Review Queue Bot tested this issue. It fails the Drupal core commit checks. Therefore, this issue status is now "Needs work".
> 
> This does not mean that the patch necessarily needs to be re-rolled or the MR rebased. Read the Issue Summary, the issue tags and the latest discussion here to determine what needs to be done.
> 
> Consult the Drupal Contributor Guide to find step-by-step guides for working with issues.

## Latest comments (verbatim)

### #12 needs-review-queue-bot, 2026-11-28: shown above

### #13 mgifford, 2026-11-28 (comment id 16855995)

> (no text: a comment that only changed a field or attached a file; the API does not carry what it changed)

### #14 mgifford, 2026-11-28 (comment id 16855997)

> Fixing Stylelint problems.

## Not shown

- 11 of 14 comments: #1-#11. One line each: `reports/issues/3534229/intake/comment-index.json`. Full text: `node scripts/issue-intake.mjs show 3534229 <number>`.

## Supersession seen in the comments' own words

- None found.
