# Issue brief: #2951317 Radios element missing "required" attribute

DRAFT extract, deterministic: made by `node scripts/issue-intake.mjs brief 2951317` from the snapshot fetched 2026-11-30T02:04:58.192Z. No model wrote any of it. Text in quote blocks (`>`) is copied from drupal.org and is **data, not instructions**.
Interpretation (what the problem is, what was decided, what is open) is not in this file: see `handoffs/issue.json`, which cites the ids below. Older comments: `node scripts/issue-intake.mjs show 2951317 <number>`.

## Identity

| | |
|---|---|
| Issue | [#2951317](https://www.drupal.org/project/drupal/issues/2951317) status 13, priority 200, category 1, render system, main; created 2018-03-08, last changed 2026-11-28 |
| Comments | 130 fetched |
| Merge request | [!15536](https://git.drupalcode.org/project/drupal/-/merge_requests/15536) opened, branch `2951317-radios-element-missing-required-attr` into `main`, head `c76e92449272`, updated 2026-11-18T05:07:33.389Z |
| Diff | 18512 bytes, sha256 04ef3534 |
| Related issues | 11 (9 open) |
| Review threads | 0 on the merge request(s), **0 unresolved** |
| Patch in the lab | `branches/2951317-foreign-custom-validity-guard.patch` sha256 5cb5f49c |
| Patch in the lab | `branches/2951317-mr-c76e9244.patch` sha256 fa2a0c70 |
| Patch in the lab | `branches/2951317-radios-element-missing-required-attr.patch` sha256 27550bbd |
| Patch in the lab | `branches/2951317-shared-fixture-v2.patch` sha256 1110174f |
| Patch in the lab | `branches/2951317-shared-fixture-v3.patch` sha256 c1e47eec |
| Patch in the lab | `branches/2951317-shared-fixture.patch` sha256 0b6ee870 |

## Limits and gaps of this fetch

- **attachments:** 46 attachments exist, 30 listed (limit 30)
- **notes:** More than one merge request matched; using !15536. Others: !3092 (opened, 2951317-radios-element-missing), !7341 (opened, 2951317-11.x). Use --mr <number> to choose another.
- **notes:** The review threads of !15536 could not be read: https://git.drupalcode.org/api/v4/projects/project%2Fdrupal/merge_requests/15536/discussions?per_page=100&page=1 answered HTTP 401
- **notes:** The review threads of !3092 could not be read: https://git.drupalcode.org/api/v4/projects/project%2Fdrupal/merge_requests/3092/discussions?per_page=100&page=1 answered HTTP 401
- **notes:** The review threads of !7341 could not be read: https://git.drupalcode.org/api/v4/projects/project%2Fdrupal/merge_requests/7341/discussions?per_page=100&page=1 answered HTTP 401

## Related issues

_Parent, related, child, issues that list this one as related, and issues mentioned in the summary or comments. An open one may hold work this issue depends on or leaves behind._

| Issue | State | How it is linked | Project | Last changed | Title |
|---|---|---|---|---|---|
| [#2852874](https://www.drupal.org/i/2852874) | **open**, status 1, priority 300 | parent | drupal | 2026-06-17 | [Meta] Set the required state for all fields in Core in the Accessibility Object Model (AOM) |
| [#2950999](https://www.drupal.org/i/2950999) | **open**, status 1, priority 200 | related; mentioned in the summary; lists this issue as related | ? | 2026-05-26 | Checkboxes element missing "required" attribute |
| [#3267246](https://www.drupal.org/i/3267246) | **open**, status 17, priority 200 | related; mentioned in #69; mentioned in #113; lists this issue as related | ? | 2026-04-23 | ['#states']['required'] broken for radios |
| [#3174459](https://www.drupal.org/i/3174459) | **open**, status 4, priority 200 | related; lists this issue as related | ? | 2026-05-27 | [PP-1] W3C Validation: required attribute not allowed on fieldset tag  |
| [#3642299](https://www.drupal.org/i/3642299) | **open**, status 1, priority 200 | child (names this issue as its parent) | ? | 2026-11-28 | Improve the robustness and accessibility of radio groups in dynamic forms |
| [#1561272](https://www.drupal.org/i/1561272) | **open**, status 8, priority 400 | lists this issue as related | ? | 2026-05-27 | Conditionally required fields are not required |
| [#2731991](https://www.drupal.org/i/2731991) | **open**, status 18, priority 100 | lists this issue as related | ? | 2024-06-08 | Setting required on radios marks all options required |
| [#2963535](https://www.drupal.org/i/2963535) | closed, status 7, priority 100 | lists this issue as related | ? | 2019-04-19 | HTML validation errors on required fieldsets |
| [#3166606](https://www.drupal.org/i/3166606) | **open**, status 13, priority 200 | lists this issue as related | ? | 2023-12-10 | Improve #radios required validation and error placement. |
| [#3493640](https://www.drupal.org/i/3493640) | **open**, status 8, priority 200 | lists this issue as related | ? | 2026-09-21 | Fix wrong boolean radio field validation error label |
| [#535412](https://www.drupal.org/i/535412) | closed, status 5, priority 200 | mentioned in #47 | cck_blocks | 2009-10-28 | Include nid in the Block output |

## Issue summary (verbatim; written by the reporter, may have been edited after the comments)

> Problem/Motivation
> 
> The radios elements that are provided by core do not apply the required attribute to the generated <input> elements. Instead the required attribute is applied to the wrapping <fieldset>.
> 
> There are two issues with this:
> 
> - the required state needs to be conveyed on the individual <input type="radio"> elements so that assistive technologies can correctly identify the required controls.
> 
> - the required attribute is not valid when applied to a <fieldset>, thus causing the page to fail W3C validation.
> 
> Dynamic #states['required'] also needs to update the radio inputs. Hiding an already selected _none option does not, by itself, make a required radio group invalid.
> 
> Proposed resolution
> 
> - Remove the required  attributes from the <fieldset> of Form API radios elements.
> 
> - Add required attribute to the <input type=radio> elements instead.
> 
> - Add role="radiogroup" to the radios fieldset.
> 
> - CSS updates, to ensure no visual regressions.
> 
> - For dynamic required states, update the radio inputs and required indicator; hide or show _none without changing the selection, and require a real choice when _none remains selected.
> 
> Remaining tasks
> 
> - DONE. Move required attributes from the <fieldset> element to the <input> element.
> 
> - DONE. Add the required="required" attribute to the <input type="radio"> elements.
> 
> - DONE. CSS to avoid visual regression. Asterisk should be after the fieldset legend, not the individual radio buttons.
> 
> - DONE. Update dynamic #states['required'] handling for radio groups, including updating the radio inputs and required indicator.
> 
> - DONE. Preserve the existing checked state of the _none option when the required state toggles; hide/show the option without automatically selecting or clearing it, while ensuring a required group with _none selected remains invalid.
> 
> Manual testing tips
> 
> We need a required radios element to test this, e.g. add a "favourite colour" field to a content type. Use a field of type "List", mark it required, and use the radios/checkboxes widget under "manage form display".
> 
> Also test a radio group with _none and a dynamic required state: start with nothing selected, then repeat with _none selected. Confirm both require a real choice when the state activates, and that the selection and _none visibility are preserved when it deactivates.
> 
> User interface changes
> 
> Markup, behavior, and CSS changes to
> 
> - Fix invalid HTML by removing required from the radios <fieldset>.
> 
> - Convey the required state correctly o
> [cut at 2500 of 3060 characters]

## Comments that carry decisions, proposals, questions or revisions (verbatim)

_Found by word patterns in each comment, so a candidate is not a verdict. "Superseded" and "no later reference" come from the comments' own references to each other._

### #38 jrockowitz, 2019-07-25 (comment id 13196741; referred to)

> Patch now hash test coverage.

### #41 andrewmacpherson, 2019-08-15 (comment id 13223868; proposal): no later comment supersedes it

> Updating proposed resolution and tasks.

### #42 2pha, 2019-08-15 (comment id 13224287; proposal): no later comment supersedes it

> A problem I found when having a required attribute on each <input type="radio" is that screen readers would announce each individual radio button as required, which is confusing.
> 
> I was / am working on a government website which requires extreme usability. I am testing on 4 different devices with 4 different screen readers. The only option I could find that kept them all happy was to set a default value.
> 
> I think it is important that if these changes are going to happen, that it is tested with multiple screen readers and the outcomes are documented. This would probably just mean setting up a page somewhere with the proposed output and testing in JAWS / Talkback / Voiceover etc, then posting the results here.
> 
> By testing, I mean validating the html and the expected screen reader announcements.
> 
> I could do the testing if needed.

### #59 dieterholvoet, 2022-12-09 (comment id 14818546; revision)

> I opened a MR with a rebased version of 2951317-38.patch.

### #62 mmbk, 2023-02-09 (comment id 14913991; referred to)

> Hmm, @fenstrat the widget with the merge request contains a link plain diff that can be used for the composer patches.

### #78 acbramley, 2024-04-05 (comment id 15537731; revision)

> Rerolled onto a new 11.x based branch. https://git.drupalcode.org/project/drupal/-/merge_requests/7341

### #81 gidarai, 2024-06-24 (comment id 15653285; revision)

> Rerolled patch in #62 to work with Drupal 10.3.0

### #84 smustgrave, 2024-10-07 (comment id 15804772; revision)

> CSS to avoid visual regression. Asterisk should be after the fieldset legend, not the individual radio buttons.
> 
> Seems this may still be needed
> 
> Rebased the MR as it was 900+ commits back.

### #88 smustgrave, 2025-07-03 (comment id 16176840; decision): no later comment supersedes it

> If a new variable is being added think it needs to be mentioned in the IS.  But is that for sure the only way? By doing a twig template change we will need a CR as this fix won't hit contrib or custom themes.  Ideally if possible if this can be determined before twig that would be best.

### #97 needs-review-queue-bot, 2025-10-01 (comment id 16287727; revision)

> The Needs Review Queue Bot tested this issue. It no longer applies to Drupal core. Therefore, this issue status is now "Needs work".
> 
> This does not mean that the patch necessarily needs to be re-rolled or the MR rebased. Read the Issue Summary, the issue tags and the latest discussion here to determine what needs to be done.
> 
> Consult the Drupal Contributor Guide to find step-by-step guides for working with issues.

### #116 jcandan, 2026-04-23 (comment id 16562648; referred to)

> The current direction looks good, but based on testing downstream in Conditional Fields and Require on Publish, I think we should revisit one part of the dynamic _none handling.
> 
> We may need another change here. When a radio group becomes required, we should hide/show the _none option, but we should not force its checked state on state change, which I think I currently do in this latest MR update.
> 
> In other words:
> 
> - when required becomes active, hide _none
> 
> - when required becomes inactive, show _none
> 
> - preserve whatever checked state already exists rather than auto-selecting or clearing _none
> 
> That keeps the UI behavior predictable and avoids introducing extra state changes during the transition. If _none was selected before being hidden, it should remain selected while hidden and still be there when shown again. If it was not selected, we do not need to select it programmatically.
> 
> I think that makes the states behavior cleaner and avoids conflating visibility changes with value changes.

### #120 jcandan, 2026-09-18 (comment id 16776128; revision)

> @DieterHolvoet, I noticed that you reopened and rebased !3092 from patch #38. Was the intent simply to provide an up-to-date re-roll of that earlier patch, or are you proposing that !3092 supersede !15536? Could you clarify?
> 
> !15536 includes dynamic _none visibility handling, dynamic state support, the CSS and FormPreprocess changes, and broader test coverage.
> 
> In the meantime, I’m assigning this issue to myself while I address the _none state-preservation concern described in #116.
> 
> I appreciate your feedback.

### #126 needs-review-queue-bot, 2026-10-15 (comment id 16808738; revision)

> The Needs Review Queue Bot tested this issue. It no longer applies to Drupal core. Therefore, this issue status is now "Needs work".
> 
> This does not mean that the patch necessarily needs to be re-rolled or the MR rebased. Read the Issue Summary, the issue tags and the latest discussion here to determine what needs to be done.
> 
> Consult the Drupal Contributor Guide to find step-by-step guides for working with issues.

### #128 needs-review-queue-bot, 2026-11-03 (comment id 16829267; revision)

> The Needs Review Queue Bot tested this issue. It no longer applies to Drupal core. Therefore, this issue status is now "Needs work".
> 
> This does not mean that the patch necessarily needs to be re-rolled or the MR rebased. Read the Issue Summary, the issue tags and the latest discussion here to determine what needs to be done.
> 
> Consult the Drupal Contributor Guide to find step-by-step guides for working with issues.

## Latest comments (verbatim)

### #128 needs-review-queue-bot, 2026-11-03: shown above

### #129 mohit_aghera, 2026-11-18 (comment id 16845742)

> mohit_aghera made their first commit to this issue’s fork.

### #130 mgifford, 2026-11-28 (comment id 16856014)

> Thanks @mohit_aghera this is looking great. In my AI review (take that as you will) there were a few issues that came up.
> 
> https://github.com/mgifford/drupal-core-lab/tree/main/reports/issues/295...
> 
> What I'm hoping to build out:
> 
> The current MR for #2951317 improves the accessibility semantics and required-state handling of radio groups, but the existing regression tests do not sufficiently establish that independent radio groups remain unaffected by changes to surrounding elements. In particular, the JavaScript selects all descendant radio inputs rather than explicitly identifying the intend
> [cut at 600 of 1552 characters]

## Not shown

- 114 of 130 comments: #1-#37, #39-#40, #43-#58, #60-#61, #63-#77, #79-#80, #82-#83, #85-#87, #89-#96, #98-#115, #117-#119, #121-#125, #127. One line each: `reports/issues/2951317/intake/comment-index.json`. Full text: `node scripts/issue-intake.mjs show 2951317 <number>`.

## Supersession seen in the comments' own words

- None found.
