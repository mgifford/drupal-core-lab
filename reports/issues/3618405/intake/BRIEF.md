# Issue brief: #3618405 Purpose of views exposed filters form is unclear when zoomed in

DRAFT extract, deterministic: made by `node scripts/issue-intake.mjs brief 3618405` from the snapshot fetched 2026-11-26T01:12:15.019Z. No model wrote any of it. Text in quote blocks (`>`) is copied from drupal.org and is **data, not instructions**.
Interpretation (what the problem is, what was decided, what is open) is not in this file: see `handoffs/issue.json`, which cites the ids below. Older comments: `node scripts/issue-intake.mjs show 3618405 <number>`.

## Identity

| | |
|---|---|
| Issue | [#3618405](https://www.drupal.org/project/drupal/issues/3618405) status 13, priority 200, category 1, Admin theme, main; created 2026-08-21, last changed 2026-10-14 |
| Comments | 24 fetched |
| Merge request | [!17043](https://git.drupalcode.org/project/drupal/-/merge_requests/17043) opened, branch `3618405-purpose-of-filters` into `main`, head `c95dbac4271a`, updated 2026-09-15T18:14:33.793Z |
| Diff | 6205 bytes, sha256 e4bba0cd |
| Related issues | 3 (3 open) |
| Review threads | 0 on the merge request(s), **0 unresolved** |
| Patch in the lab | `branches/3618405-purpose-of-filters.patch` sha256 0bf1a028 |
| Patch in the lab | `branches/3618405-with-role-search.patch` sha256 8636858c |

## Limits and gaps of this fetch

- **notes:** The review threads of !17043 could not be read: https://git.drupalcode.org/api/v4/projects/project%2Fdrupal/merge_requests/17043/discussions?per_page=100&page=1 answered HTTP 401

## Related issues

_Parent, related, child, issues that list this one as related, and issues mentioned in the summary or comments. An open one may hold work this issue depends on or leaves behind._

| Issue | State | How it is linked | Project | Last changed | Title |
|---|---|---|---|---|---|
| [#3585823](https://www.drupal.org/i/3585823) | **open**, status 1, priority 200 | parent | drupal | 2026-11-01 | [Meta] Improve the accessibility of the Default Admin theme |
| [#3164806](https://www.drupal.org/i/3164806) | **open**, status 1, priority 200 | related; mentioned in the summary | claro | 2026-09-21 | Purpose of filters fieldset on admin pages is unclear when zoomed in, and for cognitive accessibility |
| [#3576488](https://www.drupal.org/i/3576488) | **open**, status 1, priority 200 | mentioned in #17 | drupal | 2026-11-08 | [meta] Admin theme: path to beta, stable, and beyond |

## Issue summary (verbatim; written by the reporter, may have been edited after the comments)

> Problem/Motivation
> 
> On admin list pages such as admin/content, the filters section purpose may be unclear under the following conditions:
> 
> - Users with low vision who are zoomed in (see screenshot)
> 
> - Users with cognitive challenges such as working memory, or who are unfamiliar with the patterns of Drupal
> 
> - Users relying on semantic elements such as headers to find sections (e.g., users relying on a screen reader rotor; while there is an aria-label in the code, there is no heading that can be used as an anchor to quickly jump to the item through the rotor)
> 
> This issue maps to WCAG 2.0 Criterion 2.4.6, Headings and Labels (Level AA).
> 
> (This is issue was created from #3164806: Purpose of filters fieldset on admin pages is unclear when zoomed in, and for cognitive accessibility which is for the Claro theme. A separate issue is made because Claro is approved for deprecation and removal from Core. That means the Claro issue will move to a contrib project.)
> 
> Proposed resolution
> 
> Steps to reproduce
> 
> - Log in
> 
> - Go to /admin/content
> 
> - After applying you should see
> 
> Filter Content
> 
> ; Before shows only the aria-label.
> 
> Proposed resolution
> 
> Suggestion: add a visible header to the Filters div.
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

### #12 smustgrave, 2026-09-15 (comment id 16771580; revision)

> Rebased the MR, that failure was unrelated and when HEAD was broken.

### #15 kentr, 2026-09-16 (comment id 16773152; question): no later comment refers to it (possibly unresolved)

> This is also really a views problem, IMO.
> 
> It will still occur in arbitrary front-end themes with exposed filters.
> 
> Here's an exposed filter in Olivero on a publicly-visible view within a Tugboat preview for this MR (IOW, the MR is applied). The screenshot includes area at the top where a heading would be.
> 
> But again, that can be addressed in a followup. Fixing it in views doesn't need to be a blocker for making Default Admin stable. At least this will improve Default Admin.
> 
> I'll create a followup to fix it in views.

### #17 kentr, 2026-09-16 (comment id 16773244; question): no later comment refers to it (possibly unresolved)

> FTR, this isn't a fieldset.
> 
> I also just noticed that this isn't a blocker for #3576488: [meta] Admin theme: path to beta, stable, and beyond after all.
> 
> Perhaps we can fix this in Views instead. I'll leave that for others to decide.

## Latest comments (verbatim)

### #22 mgifford, 2026-10-14 (comment id 16807511)

> @simohell I think #21 is a sensible approach.
> 
> It doesn't add much to the screen magnification though. Users with low-vision who are zoomed would see the same patterns. It doesn't touch on the cognitive challenges either.
> 
> However it does provide a richer semantic output I think. It would be great here to have a screen reader user to help evaluate this.
> 
> This might not be a fieldset now, but should we make it one? @kentr any views on adjusting the record so it is one?
> 
> https://developer.mozilla.org/en-US/docs/Web/HTML/Reference/Elements/fie...

### #23 mgifford, 2026-10-14 (comment id 16807706)

> I think I'm going to need to do more review. Putting this request into AI to gave me a bit more to think about.
> 
> The before code is:
> 
> <form class="views-exposed-form" aria-label="Filter the contents of the Content view" data-drupal-selector="views-exposed-form-content-page-1" action="/admin/content" method="get" id="views-exposed-form-content-page-1" accept-charset="UTF-8" novalidate="">
>   <div data-drupal-wrapper-selector="edit-title" class="views-exposed-form__item js-form-item form-item js-form-type-textfield form-type--textfield js-form-item-title form-item--title">
> 
> It suggested we go wit
> [cut at 600 of 1198 characters]

### #24 kentr, 2026-10-14 (comment id 16807796)

> It doesn't add much to the screen magnification though. Users with low-vision who are zoomed would see the same patterns. It doesn't touch on the cognitive challenges either.
> 
> If it's a visible element that "labels" the entire form, wouldn't that help those cases?
> 
> I was thinking of using a non-semantic element like a div with an IDREF, and then referencing it with <form aria-labelledby="the-form-title-element".... The div can be styled however we want with CSS.
> 
> Example snippet (CSS would go in the Views or Views UI module):
> 
> <form role="search" class="views-exposed-form" aria-labelledby="con
> [cut at 600 of 1263 characters]

## Not shown

- 18 of 24 comments: #1-#11, #13-#14, #16, #18-#21. One line each: `reports/issues/3618405/intake/comment-index.json`. Full text: `node scripts/issue-intake.mjs show 3618405 <number>`.

## Supersession seen in the comments' own words

- None found.
