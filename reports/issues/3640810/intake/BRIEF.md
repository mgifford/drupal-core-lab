# Issue brief: #3640810 If "Set default value" gets enabled on the field settings page, the dialog modal expands beneath the fold

DRAFT extract, deterministic: made by `node scripts/issue-intake.mjs brief 3640810` from the snapshot fetched 2026-11-27T14:25:45.163Z. No model wrote any of it. Text in quote blocks (`>`) is copied from drupal.org and is **data, not instructions**.
Interpretation (what the problem is, what was decided, what is open) is not in this file: see `handoffs/issue.json`, which cites the ids below. Older comments: `node scripts/issue-intake.mjs show 3640810 <number>`.

## Identity

| | |
|---|---|
| Issue | [#3640810](https://www.drupal.org/project/drupal/issues/3640810) status 3, priority 200, category 1, Admin theme, main; created 2026-11-23, last changed 2026-11-23 |
| Comments | 3 fetched |
| Merge request | none found |
| Diff | not fetched |
| Related issues | 1 (1 open) |
| Review threads | not fetched |

## Limits and gaps of this fetch

- **mr:** no merge request was found for a branch named 3640810-... in the issue fork (patch-only issues need a fork branch for the lab)

## Related issues

_Parent, related, child, issues that list this one as related, and issues mentioned in the summary or comments. An open one may hold work this issue depends on or leaves behind._

| Issue | State | How it is linked | Project | Last changed | Title |
|---|---|---|---|---|---|
| [#3466040](https://www.drupal.org/i/3466040) | **open**, status 8, priority 200 | related; mentioned in #2 | drupal | 2026-11-23 | Modal dialog does not adjust to increased inner height (pushes buttons out of reach) |

## Issue summary (verbatim; written by the reporter, may have been edited after the comments)

> Generated with the help of an LLM.
> 
> -->Problem/Motivation
> 
> If you enable the Set default value toggle switch on a field settings page and the expanded default value form is too large in height, the change field type and the save  button move beneath the fold and become unreachable by the mouse cursor (see dialog.mp4). Reproducible in Safari 27 and latest version of Edge on macOS 26.7.3
> 
> Steps to reproduce
> 
> - Create an article content type
> 
> - Add a datetime field.
> 
> - On the field settings page enable Set default value
> 
> The dialog modal expands beneath the fold and the change field type and the save button become unreachable by the mouse cursor.
> 
> Proposed resolution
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

## Latest comments (verbatim)

### #1 rkoller, 2026-11-23 (comment id 16851234)

> rkoller created an issue. See original summary.

### #2 rkoller, 2026-11-23 (comment id 16851683)

> @mgifford denoted that there is an already existing issue #3466040: Modal dialog does not adjust to increased inner height (pushes buttons out of reach). so closing this as duplicate.

### #3 System Message, 2026-11-23 (comment id 16851684)

> Now that this issue is closed, review the contribution record.
> 
> As a contributor, attribute any organization that helped you, or if you volunteered your own time.
> 
> Maintainers, credit people who helped resolve this issue.

## Not shown

- 0 of 3 comments: none. One line each: `reports/issues/3640810/intake/comment-index.json`. Full text: `node scripts/issue-intake.mjs show 3640810 <number>`.

## Supersession seen in the comments' own words

- None found.
