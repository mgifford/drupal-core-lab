# Final decision matrices

**Status: DRAFT — not reviewed by a person.** Every conclusion links to its evidence in
`evidence/`; the per-scenario detail is in [COMPATIBILITY.md](COMPATIBILITY.md).

## 1. Per issue

| Issue | Root cause established? | Existing MR sufficient? | Related fixes required? | Regression tests | Recommendation |
|---|---|---|---|---|---|
| #3635418 | **Yes** — `errorElement()` returns the item container, not `$element['value']` (`contract-pristine.txt`) | **Yes for its own shapes**; test hygiene needs a fix | **No** | `ERR-001/002` in `tests/`, plus a text-module test | Continue MR !17698 with a **test-only interdiff**: own class, `protected` helper, no leading underscore, `@param`. Do not claim it fixes #3557245 or #3589057. |
| #3557245 | **Partly** — the `#attributes['id']` mechanism is real, but it does not reach the reported image widget; the guard is always true | **No** — ERR-005 still fails; ERR-016 regresses | **Yes** — needs a rendered-target rule, shared with #3589057 | `ERR-003/005/016` in `tests/` | Ask for a corrective change: real emptiness guard, and descend to the first rendered focusable control for field widgets. Add a functional image-field test. |
| #3589057 | **No as described** — the name resolves correctly; the failure is a non-printed target | **No** — fixes nothing measured and regresses the file widget; does not apply to `main` | **Yes** — same resolver as #3557245 | `ERR-007/008/009/006` in `tests/` | Supply the reproduction and correct the summary; keep postponed until the resolver exists. Do **not** close as a duplicate. |
| #3083103 | **Yes** — no error-content identity; the August 6 traversal recurses through `#groups` (upstream comment #85 confirms it and proposes `Element::children()`) | **No as evaluated** — !15692 and the August 6 patch both fail; the **newest** head, !7080 (`32d4ece`, 2026-11-26), is a fatal error on current `main` with IFE enabled, so it cannot be evaluated until rerolled | **No** — orthogonal to navigation | existing `ErrorAssociationTest` (7 tests) | Build on comment #85, not a second fix. Re-evaluate !7080 after a reroll: it has no recursive traversal and is closer to the "id travels with the error content" direction. Keep `aria-describedby` as the required association. |

## 2. Per scenario

`PASS` = the shared assertion held. `FAIL` = it did not. `TIMEOUT` = bounded execution did not
complete. `NOT TESTED` = not run in this session. Missing results are never counted as passes.

| Test scenario | Core | !17698 | !16520 | #3589057 candidate (!16017, port) | #3083103 candidate (PoC) | Combined (!17698+!16520) |
|---|---|---|---|---|---|---|
| ERR-001 required textfield widget | FAIL | **PASS** | FAIL | FAIL | NOT TESTED | **PASS** |
| ERR-002 required textarea widget | FAIL | **PASS** | FAIL | FAIL | NOT TESTED | **PASS** |
| ERR-003 `#attributes['id']` differs from `#id` | FAIL | FAIL | **PASS** | FAIL | NOT TESTED | **PASS** |
| ERR-004 managed_file element | PASS | PASS | PASS | PASS | NOT TESTED | PASS |
| ERR-005 image field widget | FAIL | FAIL | FAIL | FAIL | NOT TESTED | **FAIL** |
| ERR-006 file field widget | PASS | PASS | PASS | **FAIL** | NOT TESTED | PASS |
| ERR-007 setErrorByName nested container | FAIL | FAIL | **PASS** | FAIL | NOT TESTED | **PASS** |
| ERR-008 setErrorByName parent container | FAIL | FAIL | **PASS** | FAIL | NOT TESTED | **PASS** |
| ERR-009 setErrorByName leaf | PASS | PASS | PASS | PASS | NOT TESTED | PASS |
| ERR-010 vertical tabs + `#group` | PASS | PASS | PASS | PASS | **PASS** | PASS |
| ERR-012 two form instances | NOT TESTED | NOT TESTED | NOT TESTED | NOT TESTED | **FAIL** | NOT TESTED |
| ERR-016 identifier guard (unit) | FAIL (4) | NOT TESTED | **FAIL (4 different)** | NOT TESTED | NOT TESTED | NOT TESTED |
| — August 6 grouped form (bounded) | — | — | — | — | n/a | **TIMEOUT** (180 s) |

## 3. What the matrices show

1. **No proposal is sufficient for its own issue except !17698.**
2. **!16520 is directionally right but not sufficient**, and it introduces a real regression
   (empty-fragment links).
3. **!16017 is the weakest**: it fixes nothing measured and regresses a passing case.
4. **The August 6 patch is unsafe**: it does not terminate on grouped forms.
5. **The combination is the strongest result**: 9 of 10 scenarios pass, and the single remaining
   failure is the field-widget target problem that none of the three summary-link patches solves.
6. That single remaining failure is the only real case for a **shared resolver** — and it has
   exactly two consumers (#3557245, #3589057).
