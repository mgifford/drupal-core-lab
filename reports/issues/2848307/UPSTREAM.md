# Upstream state and next actions: #2848307

Nothing here authorises a push, a comment or a status change. The owner does those.

## The contribution is already published

[MR !17981](https://git.drupalcode.org/project/drupal/-/merge_requests/17981) — branch
`2848307-table-inline-errors` in the `issue/drupal-2848307` fork, target `main`, head
`6b32368ac0db99f19cd6f1d591d1de2e2fdb8eae`, opened 2026-11-26 by `mgifford`.

**Do not open another merge request for this implementation.** The Lab's consolidated patch and
!17981's change commit are the same tree ([BRANCHES.md](BRANCHES.md#equivalence-proof)); a second MR
would duplicate a reviewed proposal. [MR !16355](https://git.drupalcode.org/project/drupal/-/merge_requests/16355)
is the superseded earlier attempt: conflicting, pipeline failed, branch made hidden on 2026-11-26.
Leave it closed as history; do not reopen or rebase it.

## Verify CI

    node scripts/gitlab-api.mjs get /projects/project%2Fdrupal/merge_requests/17981/pipelines

Pipeline `1070185` is **success** on the merge result `c92b1b7c87da` (not on the head itself: Drupal
CI tests the merge result). 33 jobs: 24 success, 7 manual, and two **allowed failures** on the
unreleased PHP 8.6 (`PHPUnit Unit (Core)` and `(Component)`), in test classes unrelated to this
change. A green pipeline therefore does not mean every job ran: the manual jobs (test-only changes,
performance, repeat-class, PHPStan rules) did not.

When reporting CI, say that, rather than only "the pipeline is green".

## Responding to review feedback

1. Re-read the issue and every MR thread, including resolved ones:
   `node scripts/issue-intake.mjs fetch 2848307` (it reports when a thread could not be read; an
   unreadable thread is not an empty one).
2. Reproduce the claimed problem on the `2848307-mr17981` After environment before answering, and say
   which revision you ran.
3. Keep #3083103's general per-control association out of this MR; it is a separate issue with its own
   design.
4. Post only after the owner approves the wording.

## If a correction is justified

Only with a reproduced defect. Then:

1. Pin the prior tip `6b32368ac0db` and the core base `7208feae113`.
2. Produce a **full patch** (prior tip → corrected tree, including any fixture) and a **minimal
   interdiff** (prior tip → correction only).
3. Verify the full patch applies to `7208feae` and reproduces the corrected tree, and that the
   interdiff applies to the `6b32368` tree.
4. Run the affected PHPUnit suites and the evaluator; record both revisions.
5. Update the **existing** !17981 branch and let CI re-run. Do not open a competing MR.

The owner pushes; the lab does not.

## Issue comment

[ISSUE-COMMENT-DRAFT.md](ISSUE-COMMENT-DRAFT.md) is superseded: it describes the proposal as
unpublished and reports 60 assertions where the recorded run has 62. Do not post it.

A new comment is warranted only if there is something substantive to say — a reproduced defect, a
fresh verification result, or an answer to a reviewer. The issue is already **Needs review** and the
owner linked this report in comment #32. Do not re-announce the implementation.

## What not to do

- No push to any remote, no new MR, no comment, no issue-status change without the owner's explicit
  approval.
- Do not claim a real VoiceOver/NVDA pass; only the Guidepup virtual screen reader has run.
- Do not fold #3083103 into this patch.
- Do not present the November results as a run against `7208feae`; they are against `0387fb94`, the
  same implementation on an earlier base.
