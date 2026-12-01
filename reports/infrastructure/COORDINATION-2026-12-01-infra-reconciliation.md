# Coordination: 2026-12-01 infrastructure session — 3642299 pair stopped, shared checkout partly reconciled

**From** the 2026-12-01 infrastructure session (root `lead`, DSH)
**To** whoever shares `/Users/mgifford/drupal-core-lab`, and the lab owner
**When** 2026-12-01 ~02:25 Asia/Bangkok
**Status** local commits only. Nothing pushed, merged, posted, pruned or deleted.

## 1. The unleased 3642299 pair was stopped

`ddev stop repro-baseline-3642299 repro-issue-3642299` at ~02:16. Evidence that nobody owned it:

- `node scripts/lab-env.mjs leases` (main tooling): **no leases**;
- no non-Mutagen process references 3642299;
- no file under `reports/issues/3642299/` or `envs/*3642299*` written since **2026-11-30 18:49**;
- the coordination note says the two full runs finished on 2026-11-30 and warns only against stopping mid-install.

Stop is non-destructive: database volumes are kept, `ddev start` brings both back. `drupal-compare` and the active
`repro-issue-2848307-mr17981` pair were not touched.

## 2. Eleven path-scoped per-issue commits on `3083103-error-association-evaluation`

HEAD was `4ccd2fe`; it is now `1254421` (19 ahead / 148 behind `origin/main` `38666e4`). Each commit used
`git add --pathspec-from-file` with a NUL list, checked the staged count against the list, and left the index empty.
**No push, no merge.** 172 previously untracked/modified paths that are byte-unique against `origin/main` and on no branch:

| Issue | Paths | Commit |
|---|---:|---|
| #2158943 | 3 | `b94cd56` |
| #2574721 | 12 | `905d7c2` |
| #2847425 | 46 | `1e640c8` |
| #2951317 | 3 | `d9d12aa` |
| #3466040 | 1 | `1f4c557` |
| #3566687 | 71 | `bb962ef` |
| #3618405 | 3 | `02c6e00` |
| #3619127 | 24 | `21aa1a2` |
| #3636990 | 3 | `2a393e8` |
| #3637246 | 3 | `2509360` |
| #3640810 | 3 | `1254421` |

A full analysis and the remaining work are in
`reports/infrastructure/RECONCILIATION-PLAN-2026-12-01.md` on branch `infra/worktree-inventory-2026-12-01`
(committed, not pushed). In short: of 5,209 dirty files, 3,817 are byte-identical to `origin/main` and need no commit;
23 are already on another branch; 1,312 (#3642299) are deferred; 51 need an owner decision.

## 3. Deferred on purpose: #3642299 evidence (1,312 paths, 144.5 MB)

Do not `git add -A`. When disk is comfortable and no build is running, follow §4 of the reconciliation plan. The exact
path list is `reports/infrastructure/reconciliation-2026-12-01/paths-3642299.txt` in this checkout (untracked helper;
also committed on the branch). It was deferred because free space was 8.1 GB after the stop, a concurrent `#2848307`
build was running, and the commit would take free space below the 8 GB block.

## 4. New read-only worktree inventory (P1 slice)

Branch `infra/worktree-inventory-2026-12-01` off `origin/main` `38666e4`; commits `8c69fb0a` (tool, CLI, tests, docs) and
`939f8ce8` (reconciliation plan). `node scripts/worktree-inventory.mjs [--repo <dir>] [--json]` lists every worktree,
branch/HEAD, the issue declared by the **branch name** only, internal vs external, dirty counts, and
prunable/missing/locked entries. It never prunes, removes, locks, cleans or fetches. Tests:
`node --test tests/lab/worktree-inventory.test.mjs` (6 pass).

Observed prunable external worktrees at 02:20 (inspect, do not prune):
`/private/tmp/lab-3545814-pr`, `/private/tmp/lab-3630425-index`, `/private/tmp/lab-a11y-mcp`, `/private/tmp/preflight-main`.

## 5. Do not touch

- `#2848307` is **active** (`repro-issue-2848307-mr17981` started at ~02:13, PHPUnit running). Leave its project,
  `envs/issue-2848307-mr17981` and `reports/issues/2848307/` alone.
- 3,817 files identical to `main`, 37 differing copies of files `main` owns, and 6 deletions (5 recipe files under
  `recipes/repro_3419891/config/install/`, 1 zip in `reports/issues/3370946/`) are owner decisions, not cleanup work.
- Shared docs/tools/scripts/variants files in this checkout are **older than `main`** (main already has the a11y-mcp,
  Node-24 and publication edits, and both #3642299 shared one-liners). Do not commit them.

No raw evidence was deleted, moved, untracked or compressed. `drupal-compare` and the active pair were left running.

## 6. Update — PRs opened and owner-approved cleanup executed

Pull requests (all open, mergeable, none pushed to `main`, nothing merged):

- **#166** — 11 per-issue evidence commits, 172 paths.
- **#167** — read-only worktree inventory + the reconciliation plan (this checkout's plan with a cleanup addendum).
- **#169** — the 1,312-path #3642299 pinned/native-validation run evidence (the deferred group).
- **#168** is the #2848307 session's own lessons PR, not this session's. That session stopped its pair and opened
  #168; its evidence is also in #166.

Owner-approved cleanup executed after the first note:

| Action | Reclaimed |
|---|---:|
| `lab-env trim all --deep` (regenerable `node_modules`, test output) | ~5.2 GB |
| Deleted completed issue environments: #2848307, #2942404, #2951317 (5), #3466040, #3534229 (3), #3545814 (3), #3566687, #3604037 (2), #3636987 | ~10 GB |
| Removed stale external checkouts `/private/tmp/lab-docs-node`, `/private/tmp/lab-pr-3642299` (clean, branches pushed) | ~2.8 GB |
| `docker builder prune -af` | 4.18 GB |

Free disk went **3.3 GB → 32 GB**; swap is still ~90% (machine-level). Kept: `envs/baseline-main` (undeclared
tracked changes), `envs/3604037-review`, the #3642299 environments, `envs/issue-3619127-vanilla`, `envs/core.git`,
and `.lab-cache/push2|push3-2848307` (not selected). Still reclaimable if the owner wants: dangling Docker images
(~3.5 GB), Docker volumes (~1.2 GB), the `.lab-cache` #2848307 caches (~3.2 GB), and prunable worktree metadata
(no disk).

#3642299 evidence is committed locally as `da58f3ec` on `3083103-error-association-evaluation` (replayed on
`main` as `7adf4c20` in PR #169). **DDEV's global project list still lists deleted projects** because writing
`~/.ddev/project_list.yaml` was denied by the sandbox during `ddev delete`; it is cosmetic and DDEV can rewrite it
next time it runs outside the sandbox.


## 7. Update — environment retention policy (PR #171)

Next priority implemented and pushed for review. `lab.config.yml` gains `environments: { max: 6, idle_days: 14, keep }`;
`node scripts/lab-env.mjs gc` is a dry run that lists every environment with its variants, state, last use, verdict and why,
and `--apply` retires only idle, evidence-safe, unleased, non-running environments — DDEV project/database and git worktree,
never `reports/` or `envs/core.git`, and pairs are retired together. `tools/compare/setup.mjs` refuses to build over the cap
(`--allow-over-cap` overrides); `doctor` warns over it; `close-out --gc` retires after a clean close-out; `retire` now treats
files present on any remote branch as pushed (same path and content, not only the upstream commit).

PR: #171 (3 commits, mergeable). **No environment was deleted by this change.** After it merges, run
`node scripts/lab-env.mjs gc` then `--apply` against the current 7 directories: `baseline-main` (undeclared tracked changes)
and `envs/3604037-review` (dirty checkout) are protected, and the first safe candidates will come from the #3642299 pair.

## 8. Wrap-up (end of session, 2026-12-01 ~07:45 Asia/Bangkok)

- **PRs (all green and mergeable at hand-off):** #166 evidence (172 paths; CI fix `cf39e721` regenerated
  `reports/issues/README.md` and `FOCUS.md` after adding issue folders), #167 worktree inventory + this plan, #169
  #3642299 evidence (1,312 paths), #171 environment retention (4 commits). #168 and #170 belong to other sessions.
- **Loose ends cleared:** DDEV's global project registry was rewritten (stale-project warnings gone); the four prunable
  worktree metadata entries were pruned (their directories were already gone, nothing was deleted); `envs/README.md` was
  restored after a smoke test; no background jobs remain. The npm install needed for selftest lives only in the
  `/private/tmp/lab-handover` worktree and is gitignored.
- **Remaining owner actions:** review/merge the four PRs; after #171 lands run `node scripts/lab-env.mjs gc` then
  `--apply`; merge `origin/main` into the shared checkout in a quiet window (normal merge, not reset). Optional space
  **not** selected/approved earlier: `.lab-cache/push2|push3-2848307` (~3.2 GB), dangling Docker images (~3.5 GB),
  Docker volumes (~1.2 GB).
- **Shared checkout at hand-off:** branch `3083103-error-association-evaluation`, HEAD `da58f3ec`, 20 ahead / 150 behind
  `origin/main`, 3,899 dirty files (3,817 byte-identical to main, 37 differing copies, 6 deletions, 51 owner-review
  paths). Nothing was pushed from that branch and nothing was merged.
- **Environments:** 7 directories + `envs/core.git`: `3604037-review`, `baseline-3642299`,
  `issue-3642299`, `baseline-3642299-native-validation`, `issue-3642299-native-validation`, `baseline-main`,
  `issue-3619127-vanilla`. Only `drupal-compare` is running; 29 GB free.
- **Lessons:** `AI-LEARNING.md`, section "2026-12-01: shared-checkout reconciliation, environment retention, and the
  '353-path' backlog" (branch `docs/session-lessons-2026-12-01`).
