# Status snapshot: #3566687, 2026-11-27

DRAFT. Local evidence only; nothing posted. Supersedes the scaffolded `STATUS-2026-11-27.md` snapshot.

## drupal.org / GitLab state (fetched 2026-11-27)

- Issue status **Needs work (13)**, priority Normal, category Bug report, component theme system, version main.
  Created 2026-01-09, last changed 2026-10-21. 24 comments fetched.
- MR !14474 `3566687-scope-fix` -> `main`, **opened**, head `3f333cb183de`, updated 2026-10-21. Diff 16,318 bytes.
- Historical MRs !14451 and !14473, both **closed** 2026-01-27. Refs no longer on the remote; diffs saved.
- Review threads and current pipeline **not readable** (GitLab API HTTP 401 for anonymous requests).
- Related: #1645308 Closed (works as designed) 2015; #864006 and #1831162 Closed (cannot reproduce) 2014/2015;
  #893530 Needs work; #2962585 Active; #2770835 Needs work; #3566386 Active (Commerce); #3612047 Needs work;
  #2974071 Active (META). See `intake/related-states.txt`.

## What the lab did

- Read all 24 comments and the MR diff; reviewed the MR's tests and the four core functional tests it changes.
- Built a 19-case fixture through `#type => 'table'` plus a tableselect/tabledrag form, with hand-written intended
  relationships and five negative/ambiguous controls. Same model drives standalone HTML and the Drupal module.
- Measured platform accessibility roles in Chromium 159, Google Chrome 157 and real Firefox 161; ran axe-core
  in Chromium, Firefox and WebKit; captured the pristine Drupal site, the same fixture rendered on the After
  site, and eight real admin pages.
- Ran the MR's `TableTest` on both sides with host PHPUnit, ran a proposed structural test on pristine, MR and
  the narrow-row alternative.
- Did not modify the MR patch, did not post, push or change any issue status.

## Result

- The reported problem did **not reproduce as a role-mapping failure** in Chromium/Chrome/Firefox on the
  fixture. Unscoped header cells already received the intended roles for normal tables.
- `scope="col"` changed no role in either engine. It is a robustness/consistency change consistent with Views,
  not a demonstrated fix for current Chromium/Firefox.
- `scope="row"` on every body header cell changed three cells in both engines (all-header sub-heading row and
  full-width section heading) from `columnheader` to `rowheader`. Negative controls; the proposed boundary
  leaves them alone.
- Explicit scope, headers and id are preserved.
- axe-core found no difference before/after.
- The MR's own `TableTest` passes on the MR (20 tests) and fails 11 times on pristine; a proposed structural
  test passes under the narrow rule (23/23), fails 4 boundary cases under the MR, and fails 11 on pristine.

## Environment state

- `baseline-3566687`: built, installed, fixture module enabled; its rendered fixture and eight admin pages were
  captured. Containers were stopped by the shared router churn after capture.
- `issue-3566687`: built, installed (manually, bind mount after Mutagen stalls), fixture module enabled; fixture
  page captured. The recipe validation rejected the test module, so the module was enabled with
  `core/scripts/dr pm:enable table_scope_fixture`. Running at the end of the session.
- Other Lab sessions in this workspace were building #3636987, #3534229, #3545814 and #3466040 throughout;
  `scripts/preflight.mjs` referenced by the session instruction does not exist in this checkout.
- Disk was tight (~4 GB free); Docker build cache was pruned once before the builds, no environments were
  deleted.

## Readiness

| Gate | State |
|---|---|
| Reproduction addressable | Yes, with the caveat that the "bug" is not a current Chromium/Firefox role failure |
| Standards basis | Drafted (`STANDARDS.md`) |
| Benefit/limitation per option | Drafted (`MR-ASSESSMENT.md`) |
| Safe boundary identified | Yes: column scope + first-cell row rule only, or the column half alone |
| Tests | Proposal runs; four boundary failures on the MR are the point |
| Compatibility | Assessed statically; contrib serialized-markup tests are the expected impact |
| Real Safari | **Outstanding** |
| Real VoiceOver/NVDA | **Outstanding** |
| Current pipeline / review threads | **Unreadable** |
| Drupal After site the documented way (`setup.mjs`) | **Manual workaround used; re-run on a quiet workspace** |
| Owner review of drafts | **Required** |

## Next step

Owner reviews `ISSUE-SUMMARY-DRAFT.md`, `MR-ASSESSMENT.md` and `ISSUE-COMMENT-DRAFT.md`; then ask accessibility
maintainers to agree the boundary (comment #24 asked for this). If Safari evidence is wanted, enable Safari
remote automation once and run `fixtures/standalone/safari-computed-role.mjs`, then the VoiceOver procedure.
