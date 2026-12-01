# #2848307: inline errors on table and tableselect form elements

**DRAFT.** The implementation is published as **MR !17981** and its CI is green; the Lab's November
evidence describes the same tree. A person has not reviewed the patch or the accessibility result.
Nothing was posted or pushed by this lab.

**This is the entry point.** Implementation detail is in [IMPLEMENTATION.md](IMPLEMENTATION.md),
provenance in [BRANCHES.md](BRANCHES.md), results in [EVIDENCE.md](EVIDENCE.md), commands in
[REPRODUCE.md](REPRODUCE.md).

## Current state

| | |
|---|---|
| Issue | https://www.drupal.org/project/drupal/issues/2848307 — **Needs review**, 32 comments |
| Current MR | [!17981](https://git.drupalcode.org/project/drupal/-/merge_requests/17981), opened 2026-11-26 by `mgifford`, not draft, mergeable |
| Head / base | `6b32368ac0db` / `d559a2ede5` (core main, 2026-11-30) |
| CI | pipeline `1070185` **success** on the merge result; two allowed PHP 8.6 unit failures in unrelated classes |
| Review threads | none (only the Tugboat preview note) |
| Earlier MR | !16355 — conflicting, pipeline failed, branch hidden; superseded by !17981 |
| Canonical patch | [branches/2848307-mr17981.patch](branches/2848307-mr17981.patch) (`a4c7c991…`, applies to `7208feae`) |

**No new MR or corrective patch is needed.** The Lab's consolidated patch and !17981's change commit
are the same tree (`8c37c5865ffd`); see [BRANCHES.md](BRANCHES.md#equivalence-proof). The old advice to
publish the consolidated patch, and the instruction to open a new MR, are obsolete.

## What the change does

A table or tableselect with its **own** error gets one inline message from a new theme wrapper, an
`aria-describedby` that keeps existing ID references, and `tabindex="-1"` so the summary link can move
focus to it. The inherited copy of the group error is removed from child controls, so the message is
not repeated and rows are not marked `aria-invalid`. The modules uninstall form keeps its error on the
`uninstall` selection group, prints it once beside the hand-rendered table, and links the summary to
the real table ID. The earlier whole-form recursive renderer is removed.

## Evidence

- **Historical, 2026-11-26** (base `0387fb94` + consolidated patch, which is the same tree as the MR):
  19 tests / 62 assertions passing after (10 failures before), full Inline Form Errors suite 28/147,
  functional tableselect 9/30, FunctionalJavascript 2/19, uninstall filter 1/8, uninstall regression
  and kernel test passing, lint PASS, Chromium evidence in light/dark/forced colours, keyboard focus
  and Guidepup. Details and limits: [EVIDENCE.md](EVIDENCE.md#historical-results-2026-11-26).
- **Equivalence, 2026-11-30**: the consolidated patch applied to `0387fb94` yields the MR change
  commit's tree exactly; the published `.diff` applied to `7208feae` yields the MR head's tree.
- **Fresh local run on `7208feae` (2026-11-30)**: pair `2848307-mr17981` built; PHPUnit on the exact
  `.diff` — IFE **28/147**, uninstall **3/90**, tableselect **9/30** + **2/19**, uninstall filter
  **1/8**, all OK. Same numbers as November, now observed on the MR's own base.
- **Updated to current main (2026-12-01)**: base `d559a2ed`; IFE **32/163**, functional **15/37**,
  uninstall **3/90**, tableselect **9/30** and **2/19**. The two fixture scenarios now live in
  `form_test`, so the functional test covers them.
- **CI**: pipeline `1070185` was green on the previous base; it reruns after the MR is updated.

## Outstanding

1. **Two implementation defects, reproduced** ([EVIDENCE.md](EVIDENCE.md#weakness-investigation-2026-11-30)):
   a descendant's own error is discarded (no inline message, no `aria-invalid`) whenever its table
   also has an error — even when the two messages differ; and a table inside a `#tree => FALSE`
   container is never flagged, so the summary link points at a table that cannot take focus. Evidence:
   [after](lab/2026-11-30T08-27-48-569Z-weaknesses/SUMMARY.md),
   [before](lab/2026-11-30T08-27-57-161Z-weaknesses/SUMMARY.md). A minimal fix design is in EVIDENCE;
   no corrective interdiff has been written yet.
2. **Human review** of the patch, the evidence and the MR text.
3. **Accessibility gaps**: no real screen reader, no axe scan, no Firefox/WebKit, no measured contrast.
4. **Evaluator and axe on the fresh pair**, plus a human keyboard and screen-reader pass. The PHPUnit
   side is done; the browser evaluator has not been re-run against `7208feae`.

## Files

| What | Where |
|---|---|
| Provenance of every patch and revision | [BRANCHES.md](BRANCHES.md) |
| Implementation and rejected alternatives | [IMPLEMENTATION.md](IMPLEMENTATION.md) |
| Verification record and limits | [EVIDENCE.md](EVIDENCE.md) |
| Commands for the current and historical comparison | [REPRODUCE.md](REPRODUCE.md) |
| Upstream state and next actions | [UPSTREAM.md](UPSTREAM.md) |
| Generated status snapshot (2026-11-30) | [status.json](status.json), [STATUS-2026-11-30.md](STATUS-2026-11-30.md) |
| Dated status note | [STATUS.md](STATUS.md) |
| Comment draft (superseded) | [ISSUE-COMMENT-DRAFT.md](ISSUE-COMMENT-DRAFT.md) |
| Historical AI work-log | [ISSUE_2848307_WORK_SUMMARY.md](ISSUE_2848307_WORK_SUMMARY.md) |
