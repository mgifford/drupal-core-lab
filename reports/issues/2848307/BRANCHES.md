# Branches, patches and provenance: #2848307

Verified 2026-11-30 against git.drupalcode.org. Core `main` moves; every revision below is pinned.

## Current contribution: MR !17981

| | |
|---|---|
| Merge request | https://git.drupalcode.org/project/drupal/-/merge_requests/17981 |
| Author | `mgifford` |
| Opened | 2026-11-26T20:36:59Z (2026-11-27 03:36 Asia/Bangkok) |
| State | opened, not draft |
| Source | project `issue/drupal-2848307` (id 236590), branch `2848307-table-inline-errors` |
| Target | `main` |
| Head | `6b32368ac0db99f19cd6f1d591d1de2e2fdb8eae` (a merge commit: `f0189f2` + `origin/main` `7208feae`) |
| Change commit | `f0189f2c5896e2dd3adc86a466f42b7663f82af6`, parent `0387fb948f786bc344a5cc54aa0d98b8f552e378` |
| Diff refs | base and start `7208feae113a1a3d06e6385772efadb8a90a4a39`, head `6b32368ac0db` |
| Pipeline | `1070185`, **success**, ref `refs/merge-requests/17981/merge`, SHA `c92b1b7c87daaf340f0f470a46416b2e18b57356` (the merge result, not the head) |
| Mergeability | `mergeable`, no conflicts, all blocking discussions resolved |
| Review threads | none: the only note is the Tugboat preview comment (2026-11-26) |
| Changed files | 14 (`changes_count`), 1043 insertions, 7 deletions |

## Earlier proposal: MR !16355

| | |
|---|---|
| Merge request | https://git.drupalcode.org/project/drupal/-/merge_requests/16355 |
| Author | `mgifford`, opened 2026-07-18 |
| Head | `46e9b7e78a5be5c254074da5b1c750f45afb4a7c` |
| Diff base | `a8ea302aa8e7ebbba33d2346e63d2a87989f7e4e` |
| Branch | `2848307-inline-errors-not` (made **hidden** 2026-11-26, issue comment #31) |
| State | opened, `detailed_merge_status: conflict`, 2 files |
| Pipeline | `893767`, **failed**, on the branch ref |
| Review threads | none |

This MR is history: the consolidated implementation replaced its recursive renderer. It is not the base for any interdiff in this report.

## Patch artifacts

| File | SHA-256 | Applies to | Role |
|---|---|---|---|
| [branches/2848307-mr17981.patch](branches/2848307-mr17981.patch) | `a4c7c991d1bb1f269d3e53aca3b0c67f580c688ed72ac25150ad3aecb015ccc7` | `7208feae113` (MR diff base) | **Current canonical MR patch.** The exact `.diff` fetched from the MR, saved unmodified, pinned by head SHA `6b32368ac0db`. 50343 bytes. |
| [branches/2848307-table-inline-errors.patch](branches/2848307-table-inline-errors.patch) | `76eb82ba98a5a89ef76e10c32f868ef98dfa953853383e725b9f97e556dc0862` | `0387fb948f7` (the MR's change-commit parent) | Historical consolidated Lab patch. **Same tree as the MR's change commit** (proved below). Kept because the November evidence was produced with it. |
| [branches/2848307-tests-only.patch](branches/2848307-tests-only.patch) | `d7dc0f08e1019498dd78f1cacf324206e45a3cfcc61ef01b865ef6e16503ea1b` | `0387fb948f7` and `7208feae113` (verified on both) | Test fixture for the Before side: form_test route and form, test classes, UninstallTest assertions. No production change. |
| [branches/2848307-lab-weakness-fixture.patch](branches/2848307-lab-weakness-fixture.patch) | `41c35ad18665248849b79e09d9c8c08274ebdf01094a6855f602298a8c3b802d` | `0387fb948f7` and `7208feae113` (verified on both) | **Lab-only.** A test module with four routes for the two weakness probes. Not part of the MR and not in the variant; applied to both checkouts after setup and enabled with `dr en`. |
| [branches/2848307-b-lookup-interdiff.patch](branches/2848307-b-lookup-interdiff.patch) | `9f598289862fc7a50352d75c87979e3bf6246c0a00aaf63c00a7977c6864b36a` | `6b32368ac0db` (MR head) | **Correction B**, interdiff: find the element by `#parents` and take its reference through `#array_parents`. 3448 bytes. |
| [branches/2848307-b-lookup-full.patch](branches/2848307-b-lookup-full.patch) | `333c5956ac0a4878d00339778ad46929000c7574159ba86b7d41cbdbb959460a` | `7208feae113` | **Correction B**, full patch: the MR plus correction B. 51391 bytes. |
| [branches/2848307-a-ownership-interdiff.patch](branches/2848307-a-ownership-interdiff.patch) | `0f9ddaa099331ea1081db35f3c32415d0636ff5759b2890f734243eafdd749a0` | B tree `dc0bac2f0e21` | **Correction A**, interdiff on top of B: ownership marker and own-message preservation. 7994 bytes. |
| [branches/2848307-a-ownership-full.patch](branches/2848307-a-ownership-full.patch) | `b16f0eba38424e6700208c968ddccd9ea08313cff936ca8735459417573e7768` | `7208feae113` | **Correction A**, full patch: the MR plus B and A. 54450 bytes; produces tree `763b9b781`. |
| [branches/2848307-updated-full.patch](branches/2848307-updated-full.patch) | `f233115452d10c9ced2f1686d50614e05752863c78988fc36eed5d5ca20e8312` | `d559a2ede5` (current main, 2026-11-30) | **Current stack**: MR + B + A + the two scenarios moved into `form_test`. 14 files, 56571 bytes; produces tree `18d20a5baaa2`. |
| [branches/2848307-fixtures-interdiff.patch](branches/2848307-fixtures-interdiff.patch) | `b574e05c9546c055d8214f51b600d00970dd132ef7def22765e6109b4c31c870` | MR + B + A tree `9b3c25671300` (on `d559a2ed`) | Interdiff that only moves the two scenarios into `form_test`; produces `18d20a5baaa2`. |
| [branches/2848307-interdiff-experimental-to-consolidated.patch](branches/2848307-interdiff-experimental-to-consolidated.patch) | `5508a8712a1d416ec0677cf7881c0790ef22066dd28cdb2be769118bb26f4797` | experimental combined patch tree `edaefd2a76ed` | Historical interdiff only. **Not** an interdiff from !16355 and **not** against !17981. |

The experimental combined patch it starts from is outside the repository:
`~/patches/2848307/2848307-combined-experimental.patch`, SHA-256
`bc8f2b1a1681f5194ac4e7fc754d8ee772a1f5c41d910ae60b8ce5505eb40d08` (verified 2026-11-30).

## Equivalence proof

Applied with a temporary index against the shared bare repository (`envs/core.git`), so nothing in the
working checkouts changed:

1. `0387fb94` + `2848307-table-inline-errors.patch` → tree `8c37c5865ffd147c31e5435ef8648d22a0d98609`.
2. `f0189f2^{tree}` (the MR's change commit) → `8c37c5865ffd147c31e5435ef8648d22a0d98609`. **Identical.**
3. `7208feae` + `2848307-mr17981.patch` (the published `.diff`) → tree `fa90d691ac566bd55e3f797ff71b79be5ffcee6c`.
4. `6b32368^{tree}` (MR head) → `fa90d691ac566bd55e3f797ff71b79be5ffcee6c`. **Identical.**
5. `0387fb94` + experimental patch → `edaefd2a76ed`; then the interdiff → `8c37c5865ffd`. **Identical to (1).**

The two patch **texts** differ by more than the base: the Lab patch writes abbreviated `index` lines
(8 hex characters where Git writes 10 or 12) and uses class-level rather than method-level hunk
context. Those are formatting differences from a different Git version, not content differences;
the tree hashes settle it.

Between the two bases, core moved 58 files (+886/−365). None of them is in the MR's 14-file change.
That is why the published `.diff` is 50343 bytes and the Lab patch is 49447: same change, different
surrounding core.

## Local checkouts

- `~/drupal-2848307-review` (branch `2848307-table-inline-errors`): **no longer exists** (checked 2026-11-30). Its state was recorded in [EVIDENCE.md](EVIDENCE.md).
- `envs/core.git` has `refs/heads/2848307-table-inline-errors` at `0387fb948f7` — the core base commit, not a patched tree. Treat it as a base pointer, not as the contribution.
- The MR head `6b32368ac0db` was fetched into `envs/core.git` from `https://git.drupalcode.org/issue/drupal-2848307.git` (branch `2848307-table-inline-errors`) for the verification above.

## What was imported and what was tested

- The November tests and browser run used the **Lab consolidated patch on `0387fb94`** (tree `8c37c58`).
- That tree is byte-for-byte the MR's change commit `f0189f2`. So the November evidence describes the
  implementation now published, on the base it was authored against — not on the MR's merge base
  `7208feae`, which is two days newer.
- Fresh runs against `7208feae` + the exact published `.diff` are recorded in
  [EVIDENCE.md](EVIDENCE.md) under "Fresh verification (2026-11-30)". Five PHPUnit suites pass
  (IFE 28/147, uninstall 3/90, tableselect 9/30 + 2/19, uninstall filter 1/8).
- The Lab-only weakness module was applied **after** setup, to both checkouts; the variant does not
  list it, so a plain rebuild produces the MR pair without the four probe routes.
