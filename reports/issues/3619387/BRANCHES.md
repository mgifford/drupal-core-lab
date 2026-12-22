# Branch patches for #3619387

Extracted 2026-10-01 from the drupal.org issue fork(s) with
`git diff <merge-base with upstream main> <branch tip>`: only the branch's own
changes, **not rebased** onto current `main`. Re-check against the issue before
use: the MR on drupal.org is the source of truth. Apply to a core worktree with
`git apply branches/<file>.patch` (may need a reroll if the base is old).

| Patch | Source | Tip | Base | Tip date | Files | Commits |
|---|---|---|---|---|---|---|
| `original-patches/3619387-sidebar-child-errors.148ec9b1.patch` | issue-fork drupal-3619387 (MR !17013), historical | cb915a4891b | eaba66f4188 | 2026-09-24 | 7 | 11 |
| [`branches/3619387-sidebar-child-errors.patch`](branches/3619387-sidebar-child-errors.patch) | https://git.drupalcode.org/issue/drupal-3619387.git `3619387-sidebar-child-errors` | 0f86eaf0 | 7542ad5ba4d9 | 2026-12-17 fix: #3645644 AssertContentTrait::getRawContent and ::getDrupalSettings should throw an exception if called before a request is made | 7 |
