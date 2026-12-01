# Opening the merge request for #3155130

**DRAFT, prepared 2026-12-01.** The merge request does **not** exist yet. Nothing here has been filed on drupal.org or
pushed to git.drupalcode.org. Every outward action below needs the owner's approval first (`AGENTS.md` rule 4).

- Upstream issue (core): https://www.drupal.org/project/drupal/issues/3155130
- Project that now owns the code: https://www.drupal.org/project/text_with_summary
- Lab report: https://github.com/mgifford/drupal-core-lab/tree/main/reports/issues/3155130

## State checked on 2026-12-01

| | |
|---|---|
| `text_with_summary` `2.0.x` head | `89c4282cf25259564ce7fa41b9dd70f7fe7f496d` (2026-10-13), unchanged since the evidence run |
| Patches against that head | both apply cleanly (`git apply --cached --check` against `envs/.contrib/text_with_summary.git`) |
| Implementation patch | [branches/3155130-persistent-disclosure.patch](branches/3155130-persistent-disclosure.patch), SHA-256 `c5fbd3e2…d09bf1c5` |
| Test patch | [branches/3155130-persistent-disclosure-tests.patch](branches/3155130-persistent-disclosure-tests.patch), SHA-256 `6e23a1f6…27a25cd4` |
| Merge requests in the project | only `!1` ("Get started", merged 2026-09-01); none open |
| Merge requests mentioning #3155130 in core | none |
| drupal.org issue #3155130 | Needs work, 17 comments; comment #17 (2026-12-01) links this lab report |
| Stored GitLab token access to the project | **none** (`project_access` and `group_access` are null), so the push has to go to an issue fork |
| Project maintainers | mfb, smustgrave |

The patches are therefore current; no rebase is needed. The work left is to file the issue, create the issue fork, push
the branch and open the MR with the text below.

## Comparison and interdiff

**Against the base.** `3155130-persistent-disclosure.patch` changes 2 files: `js/text.js` (+198/−48) and
`TextareaWithSummaryWidget.php` (+6/−1). The tests patch changes 2 test files: `TextSummaryTestHooks.php` (+45/−2) and
`TextareaWithSummaryTest.php` (+358/−51). Nothing else in the module is touched.

**No interdiff exists, and none is needed yet.** This is the first proposal in the project, so there is no prior merge
request tip to diff against. The 2020 core patch (comment #6) and this lab's port of it are a different design in a
different repository, not a revision of this one; a diff between them would not be an interdiff and would mislead a
reviewer.

**When the MR gets a revision** (a review change or a rebase), keep the prior tip's commit, produce the full patch and an
interdiff against that exact tip, and record both in [BRANCHES.md](BRANCHES.md). `AGENTS.md` rule 17.

## Step 1: file the issue in the project queue

https://www.drupal.org/project/text_with_summary/issues

Suggested fields: **Bug report**, **Normal**, **Active**, version `2.0.x-dev`, component `Code` (or the default), tags
`Accessibility`, `JavaScript`, `Usability`.

Title:

```
"Edit summary" toggle is not an accessible disclosure
```

Body: copy the block under "Copy-paste for the project issue" in [STEPS-TO-REPRODUCE.md](STEPS-TO-REPRODUCE.md). It has
the field setup (type, widget and summary settings), the nine observation steps, the expected behaviour, the proposed
fix and the evidence link. The shorter [ISSUE-COMMENT-DRAFT.md](ISSUE-COMMENT-DRAFT.md) is a comment for the core issue,
not the project issue summary.

## Step 2: create the issue fork and push the branch

On the issue page, below the summary, click **Create issue fork**. The fork is a new repository,
`https://git.drupalcode.org/issue/text_with_summary-<nid>`. You can tick the option to create a branch at the same time,
or create it locally as below.

In the issue fork area, click **Get push access** (it changes to "You have push access"), then **Show commands** for the
exact remote URL. The two patches are two commits, in this order: implementation, then tests.

```sh
git clone https://git.drupalcode.org/project/text_with_summary.git text_with_summary
cd text_with_summary
git checkout 2.0.x
git checkout -b 3155130-persistent-disclosure

git apply ~/drupal-core-lab/reports/issues/3155130/branches/3155130-persistent-disclosure.patch
git add js/text.js src/Plugin/Field/FieldWidget/TextareaWithSummaryWidget.php
git commit -m "Issue #<nid>: make the Edit summary toggle a persistent, accessible disclosure"

git apply ~/drupal-core-lab/reports/issues/3155130/branches/3155130-persistent-disclosure-tests.patch
git add tests/modules/text_summary_test tests/src/FunctionalJavascript/TextareaWithSummaryTest.php
git commit -m "Issue #<nid>: add FunctionalJavascript coverage for the summary disclosure"

git remote add issue-fork https://git.drupalcode.org/issue/text_with_summary-<nid>.git
git push issue-fork 3155130-persistent-disclosure
```

Authentication: the lab's stored GitLab token has no access to this project, and SSH to git.drupalcode.org timed out
from this machine on 2026-12-01; HTTPS read works. The push has to run where your drupal.org git credentials are
configured.

## Step 3: merge request title and description

Title:

```
Issue #<nid>: make the "Edit summary" toggle one persistent, accessible disclosure
```

Keep the `Issue #<nid>:` prefix: drupal.org's MR guidance asks for it, and it links the MR to the issue.

Description (paste as Markdown):

```markdown
## Problem/Motivation

On a Text (formatted, long, with summary) field the "Edit summary" control has these problems, all reproducible on
2.0.x:

1. The button is appended inside the Body `<label>`, then moved inside the Summary `<label>` on activation. A
   `<button>` inside a `<label>` is invalid, and the button's text becomes part of the textarea's accessible name.
2. The button is removed and replaced on activation, so focus falls to `<body>` and the control loses its identity.
3. The control sits after the summary it reveals.
4. It has no `aria-expanded` and no `aria-controls`.
5. Every summary textarea is named "Summary", including multi-value rows and an always-visible required summary.
6. The first auto-collapse calls `.html()` on the button, which wipes content added by a
   `Drupal.theme.textEditSummaryButton()` override.
7. An empty summary that has a validation error is hidden, so the error is not discoverable.

An earlier proposal wrapped the field in a `<details>` element. It fixed the semantics, but it renamed the submitted
summary to `field_body[0][container][summary]`, so the summary was lost on save.

## Proposed resolution

One persistent native `<button>` per optional summary. It is created once, placed immediately before the summary
wrapper and outside every label, and never moved or replaced. It keeps `aria-expanded` and a unique `aria-controls` id
in sync, and keeps focus on activation. Only the button's children are re-themed, so `Drupal.theme` overrides keep
working. Empty summaries with a validation error start expanded.

Accessible names come from the existing field item label, which already carries the field label and the item number.
The context is added as visually hidden text to the "Summary" label and to the button.

The widget attaches the library for every summary textarea, so required and always-visible summaries are
distinguishable too. Only fields that may be collapsed get the disclosure.

Submitted names, the Form API structure and the field order are unchanged. The summary is still before the Body
value.

## User interface changes

The control moves to one persistent position immediately before the summary content. Collapsed, it is a line above
the Body label. Expanded, it is above the Summary label. The link-style button, the parentheses, the theme function
and all CSS are unchanged. No CSS was added.

## API changes

None. `Drupal.theme.textEditSummaryButton()` keeps its signature and is still used.

## Data model changes

None.

## Testing

The second commit adds `tests/src/FunctionalJavascript/TextareaWithSummaryTest.php` (10 tests) and a test-only form
validator in `tests/modules/text_summary_test/` for an empty summary with a validation error.

On pristine 2.0.x with the test file applied as test support: 10 fail. With both commits: 10 pass, 156 assertions.

    ddev phpunit modules/contrib/text_with_summary/tests/src/FunctionalJavascript/TextareaWithSummaryTest.php

Coverage: label structure, one persistent button, focus after real Enter and Space, empty and populated summaries,
AJAX addition, reorder, required summary, validation error, theme override, and persistence after save.

Manual check: [STEPS-TO-REPRODUCE.md](STEPS-TO-REPRODUCE.md) lists the setup and the observation steps, and the
`repro_3155130_contrib` recipe creates the same three fields. Apply it, open /node/add/page, and compare the collapsed
and expanded states. There must be no button inside a label, one persistent button immediately before each optional
summary, accurate `aria-expanded`/`aria-controls`, and focus kept after Enter and Space. The three Notes rows must be
distinguishable, and an empty summary with a validation error must start expanded.

## Evidence

Lab report: https://github.com/mgifford/drupal-core-lab/tree/main/reports/issues/3155130

The independent Chromium 159 matrix covers Default Admin and Claro, light, dark, forced colours, 480 px, simulated
RTL, and 200% root font at 1600 px, with real keyboard input. axe reports 0 violations before and after in every run,
which says nothing about the barriers above because axe does not test focus loss, a button inside a label, or a name
that changes on activation.

Not verified: no real screen reader (VoiceOver, NVDA, JAWS, TalkBack), no person's keyboard pass, Chromium only,
simulated RTL and text zoom, no real Windows High Contrast, no touch.

## Remaining tasks

- Review.
- A person's keyboard pass and a real screen reader pass.

Generated with the help of an LLM (DeepSeek Harness).
```

## Step 4: open the merge request

1. On the issue page, open **Issue Tools** and then **Manage forks, branches, merge requests, and access**. That opens
   the fork management page on new.drupal.org.
2. Next to the branch you pushed, click **Create MR**. GitLab opens the compare page.
3. Check **From** `issue/text_with_summary-<nid>:3155130-persistent-disclosure` and **Into**
   `project/text_with_summary:2.0.x`.
4. Paste the title and description from Step 3. drupal.org's guidance suggests leaving **Squash commits** checked and
   **Delete source branch** unchecked; either is fine for a two-commit MR.
5. Click **Create merge request**, then refresh the issue page. The fork area shows the MR, for example
   `MR !2 mergeable`.
6. The project's GitLab CI runs `.gitlab-ci.yml` (the Drupal GitLab templates) on the MR. Record the pipeline result in
   [EVIDENCE.md](EVIDENCE.md) section 6, which currently says the pipeline has not run.

## What the MR must not claim

- No human review and no screen reader pass yet. The lab's own summary says so, and the MR description repeats it.
- No pass on the project's CI yet. The pipeline has never run these commits.
- No CSS change, no new dependency, no Form API or input-name change. Those are the reasons the 2020 `<details>`
  approach is not used.

## After the MR exists

1. Record the MR number and head commit in [BRANCHES.md](BRANCHES.md) and [STATUS.md](STATUS.md), and add the link to
   [SUMMARY.md](SUMMARY.md).
2. Re-run `node scripts/issue-status.mjs 3155130` to confirm drupal.org sees the MR.
3. When the project's pipeline finishes, record its result in [EVIDENCE.md](EVIDENCE.md) section 6; until then the CI
   line there stays "has not run them".
4. Do not edit the patch files to match CI noise; if a change under test is needed, capture it as a new patch and run
   `node scripts/patch-change.mjs record` (`AGENTS.md` rule 13).
