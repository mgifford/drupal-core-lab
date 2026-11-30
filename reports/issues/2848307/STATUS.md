# Status of #2848307

**Current snapshot: 2026-11-30.** Generated and hand-checked. The machine-readable copy is
[status.json](status.json); the change note written by the tool is
[STATUS-2026-11-30.md](STATUS-2026-11-30.md).

| Field | Value |
|---|---|
| Issue | https://www.drupal.org/project/drupal/issues/2848307 |
| Issue status | **Needs review** (was Needs work until 2026-11-26) |
| Comments | 32 |
| Current MR | !17981, opened 2026-11-26, head `6b32368ac0db`, base `7208feae113`, mergeable, not draft |
| CI | pipeline `1070185` success; two allowed PHP 8.6 unit failures in unrelated classes |
| Review threads | none; the only note is Tugboat's preview |
| Earlier MR | !16355, conflicting, pipeline failed, branch hidden — superseded |
| Lab comparison | `2848307-mr17981` (registered 2026-11-30) |
| Evidence | 2026-11-26 results on `0387fb94`; 2026-11-30 PHPUnit on `7208feae` with the exact MR diff (all suites OK). Two implementation defects reproduced on 2026-11-30. |
| Posted / pushed by the lab | **No** |

## Next actions

1. Decide on a correction for the two reproduced defects; the fix design is in
   [EVIDENCE.md](EVIDENCE.md#what-a-minimal-correction-would-change). They are confirmed, so a minimal
   interdiff against `6b32368` is justified — but not written yet.
2. A person reviews the patch, the evidence and the (superseded) comment draft.
3. Run the evaluator and axe on the fresh pair, and a human keyboard/screen-reader pass.
4. If a correction is approved: produce the interdiff, re-run the weakness probe and the suites, and
   update !17981 ([UPSTREAM.md](UPSTREAM.md)). Do not open a new MR.

## Historical

The 2026-11-26 snapshot said *Needs work*, 28 comments, and listed !16355 as the MR. That is kept in
git history and in [STATUS-2026-11-30.md](STATUS-2026-11-30.md)'s "since the last check" line; it is
not current.
