# Shared-checkout reconciliation plan — 2026-12-01

Status: **partly executed**. 11 per-issue commits are on `3083103-error-association-evaluation`; one large issue commit, the
owner-review groups and the merge to `main` are deliberately left for a person. This document is a record, not permission to
merge, push, prune or delete anything.

- Checkout: `/Users/mgifford/drupal-core-lab`
- Branch: `3083103-error-association-evaluation`, was `4ccd2fe`, now `1254421` (11 reconciliation commits on top)
- `origin/main`: `38666e4` (the local `main` ref is stale at `9927213`; this plan uses `origin/main`)
- Divergence: 8 commits ahead / 148 behind before the reconciliation commits; 19 ahead / 148 behind after them
- Safety: no `git add -A`, no `git add .`, no reset/clean/stash/switch/pull, no push, no merge, no prune, no raw evidence
  deleted, moved or compressed

## 1. What the handover's "353 dirty paths" actually is

| Measure | Value |
|---|---|
| `git status --porcelain` (collapses an untracked directory to one entry) | **353** at the start of this session |
| `git status --porcelain -uall` (lists every file) | **5,378** at 02:14, **5,209** after the reconciliation commits |
| Tracked modifications / deletions / untracked directories | 106 / 6 / 261 (collapsed, after commits) |

The handover counted the collapsed form. The real backlog is ~5.2k paths, but most are not unique work (next section). The
collapsed count can *rise* after a partial commit because a directory that becomes tracked starts listing its remaining
untracked files individually.

## 2. Classification method (read-only)

1. Snapshot outside the repository: `git status --porcelain -uall -z` and `git diff --stat` into `/tmp/lab-2026-12-01/`.
2. Hash every existing dirty path with `git hash-object --stdin-paths`; compare with the blob at `origin/main 38666e4`
   (`git ls-tree -r -z origin/main`).
3. Compare the same hash with every local and remote branch's tree (`git for-each-ref`, `git ls-tree -r -z <ref>`) to find
   content already committed elsewhere.
4. Group the rest by issue folder / recipe / evaluator / shared file.

Result over 5,209 dirty paths after the commits:

| Kind | Paths | Meaning | Action |
|---|---:|---|---|
| identical to `origin/main` | **3,817** | files `main` added or changed since the branch point; the working tree already has `main`'s exact bytes | no commit; a normal merge reconciles them |
| unique and already on another branch | **23** | committed in another worktree/branch | no commit |
| uncommitted unique | **1,363** | not on `main` and on no branch | 1,312 committed/deferred as #3642299; 51 need a decision (below) |
| of which deletions | 6 | 5 recipe files under `recipes/repro_3419891/config/install/`, 1 zip in `reports/issues/3370946/` | confirm intent with the deleting session/owner; do not restore or delete blind |
| of which differing copies of files `main` owns | 37 | older/altered versions of paths already in `main` (see §5) | owner diff; do not commit |

## 3. Committed per issue (11 commits, 172 paths, explicit path lists only)

Every commit used `git add --pathspec-from-file=<NUL-separated list> --pathspec-file-nul`; the staged count was checked against
the list before each commit and the index was empty afterwards. No push.

| Issue / group | Paths | Commit |
|---|---:|---|
| #2158943 intake | 3 | `b94cd56` |
| #2574721 two Playwright runs | 12 | `905d7c2` |
| #2847425 managed_file #states screenshots | 46 | `1e640c8` |
| #2951317 intake refresh | 3 | `d9d12aa` |
| #3466040 deferred review probe | 1 | `1f4c557` |
| #3566687 table-scope evidence, fixtures, drafts | 71 | `bb962ef` |
| #3618405 intake | 3 | `02c6e00` |
| #3619127 two Playwright runs | 24 | `21aa1a2` |
| #3636990 intake | 3 | `2a393e8` |
| #3637246 intake | 3 | `2509360` |
| #3640810 intake | 3 | `1254421` |

Each commit message says the paths were produced by an earlier lab session, are byte-unique against `origin/main` and are
preserved rather than discarded, and carries the AI-assisted disclosure. #3619127 and #2574721 were on the 2026-11-26
commit-request's "owner should decide archive vs discard" list; committing preserves them without deleting anything and is
reversible, but the owner may still decide to drop them.

## 4. Deferred: #3642299 (1,312 paths, 144.5 MB)

The 2026-11-30 pinned and native-validation runs (71 scenarios each) and their metadata are genuinely uncommitted; the session
that produced them is not active (no lease, no non-Mutagen process, no write since 2026-11-30 18:49).

Deferred for one reason: disk. Free space was **8.1 GB after stopping the unleased pair** and a concurrent `#2848307` build was
running (free had dipped to 7.0 GB while it started). A 144.5 MB commit would take free space to about 7.96 GB, under the lab's
8 GB block threshold, during another session's build. This is a timing decision, not a judgment on the evidence.

Exact path list: `reports/infrastructure/reconciliation-2026-12-01/paths-3642299.txt` (1,312 lines; on this branch and, for
execution, in the shared checkout as an untracked helper). Run this in the shared checkout when free space is comfortable and no
build is running:

```bash
cd /Users/mgifford/drupal-core-lab
test "$(git branch --show-current)" = "3083103-error-association-evaluation"
test "$(git diff --cached --name-only | wc -l)" = "0"
git add --pathspec-from-file=reports/infrastructure/reconciliation-2026-12-01/paths-3642299.txt
git diff --cached --name-only | wc -l    # expect 1312
git commit -m "Record #3642299 radio-group pinned and native-validation run evidence" \
  -m "Path-scoped reconciliation: 1312 paths that are byte-unique against origin/main 38666e4 and absent from every branch; produced by the 2026-11-30 #3642299 session. No raw evidence was deleted, moved or compressed. Not pushed." \
  -m "Generated with the help of an LLM (DeepSeek Harness). AI-assisted development and evaluation disclosure."
```

The one remaining #3642299 path in the classification is `main-only-changed` (a file `main` owns with different bytes); it is
not in the list and needs a diff before it is touched.

## 5. Owner-review groups (not committed)

| Group | Paths | What it is | Why not committed |
|---|---:|---|---|
| `reports/infrastructure/` | 19 | 9 new `COORDINATION-*`/`COMMIT-REQUESTS-*` notes; 10 generated a11y-mcp report files with different bytes from `main` | coordination notes are a person's call; the report files differ only in generated output/timestamps |
| `docs/` + root docs | 9 | `AGENTS.md`, `AI-LEARNING.md`, `docs/COMMANDS.md`, `PITFALLS.md`, `README.md`, `RESULTS-LAYOUT.md`, `TESTING-TOOLS.md` modified; 2 differing copies | diff against `main`: the working copies are **older** (main has ~408 more lines in these files); main already carries the a11y-mcp/Node-24/publication edits |
| `tools/compare/` + lockfile | 4 | `issue-tracking.mjs`, `setup.mjs`, `variants.json`, `package-lock.json` | both behavioural edits are already on `main` (`retestReason()` validates `mr.sha`; `setup.mjs` rebuilds cache after `test:extensions-enable`), and `main`'s variants/lockfile are newer — committing the shared copies would revert `main` |
| `scripts/` | 2 | `coverage.mjs`, `selftest.mjs` | older than `main` |
| `cloud/variants.json` | 1 | generated | regenerate with `node scripts/build-cloud.mjs` after the merge, never hand-commit |
| `reports/issues/FOCUS.md`, `reports/issues/README.md`, `COMMIT-REQUESTS-2026-11-29-3604037.md` (root) | 3 | generated indexes + a mis-placed coordination note | regenerate the indexes; move/decide the note |
| `issue-3419891` | 1 + 5 deletions | generated `COVERAGE.md`; the recipe's `config/install/*.yml` deletions | the 2026-11-26 commit request calls the recipe move "half-finished"; owner decides the location |
| `issue-3466040` | 9 | differing copies of files `main` already owns | confirm they are older, then let the merge bring `main`'s version |
| `issue-3534229` | 1 | `tools/playwright/evaluate-3534229.mjs` differs from `main` and is on no branch | inspect; it may be a local edit worth keeping |
| `issue-3370946` | 1 deletion | `3370946-supporting-artifacts.zip` | the 2026-11-26 note says it appeared modified then vanished; confirm intent |
| `issue-2848307` | 12 | active session; its files are already on `2848307-update-main`, and it is writing new test output now | leave alone while it runs |
| other branches | 23 | unique paths already committed on another local/remote branch | no action |

## 6. Merge to `main` (requires explicit owner approval)

The handover's plan is a **normal merge**, not a reset: `git merge origin/main`. It is blocked on the owner's explicit approval
and should wait for a quiet window (no other session building or writing).

Before merging, decide:

1. the 3,817 files that are byte-identical to `main` but untracked in this branch (a merge may refuse to overwrite untracked
   paths; they are `main`'s own bytes);
2. the 37 differing copies of `main`-owned files (restore/keep each one deliberately);
3. the 6 deletions;
4. the 51 review paths above.

After the merge: `node scripts/index-issues.mjs`, `node scripts/focus-issues.mjs --write`, `node scripts/coverage.mjs` refreshes,
`node scripts/build-cloud.mjs`, then `node scripts/selftest.mjs`. Never `git reset --hard main`, `git rebase`, `git clean`, or a
push without approval.

## 7. What was not done

- No merge, push, upstream post, Docker prune or `git worktree prune` (the inventory command only reported 4 prunable external
  worktrees: `/private/tmp/lab-3545814-pr`, `lab-3630425-index`, `lab-a11y-mcp`, `preflight-main`).
- No raw evidence deleted, untracked or compressed. The evidence-budget report remains warn-only; the ~460 MB raw-scan
  decision and any untracking/compression need a backup and a reviewed decision.
- The #3642299 DDEV pair was stopped (not deleted; database volumes are kept). Its evidence is untouched.

## 8. Records read

The 2026-12-01 handover (on branch `docs/handover-2026-12-01`, not yet on `main`), `AGENTS.md`,
`docs/WORKSPACE-HYGIENE.md`, and the coordination records in the shared checkout's `reports/infrastructure/` (still untracked
there at the time of writing): COMMIT-REQUESTS-2026-11-26.md, COMMIT-REQUESTS-2026-11-27-a11y-mcp.md,
COORDINATION-2026-11-26-session-e1488034.md, COORDINATION-2026-11-28-3642299-radio-groups.md,
COORDINATION-2026-11-29-2951317.md, plus COMMIT-REQUESTS-2026-11-29-3604037.md at the checkout root.

## Addendum — cleanup and follow-through (same session, later on 2026-12-01)

With the owner's approval, after this plan was written:

- Regenerable trim (`lab-env trim all --deep`): **~5.2 GB** (core `node_modules`, test output, PHPUnit results).
- Deleted completed issue environments (~10 GB) with `lab-env delete` and checked `ddev delete` + `git worktree remove`:
  #2848307, #2942404, #2951317, #3466040, #3534229, #3545814, #3566687, #3604037, #3636987. Kept `baseline-main`
  (undeclared tracked changes), `envs/3604037-review`, #3642299, #3619127-vanilla and `envs/core.git`.
- Removed the stale external checkouts `/private/tmp/lab-docs-node` and `/private/tmp/lab-pr-3642299` (both clean;
  their branches were pushed).
- `docker builder prune -af`: **4.18 GB**.
- Disk went from **3.3 GB to 31 GB free**; the #2848307 pair was already stopped. Not pruned: Docker images/volumes
  (~3.5 GB reclaimable), the prunable worktree metadata, and `.lab-cache/push2|push3-2848307` (owner did not select
  them).

**§4 is resolved for the evidence commit:** the 1,312 paths are now committed (local shared branch `da58f3ec`,
replayed on `main` as `7adf4c20`) and pushed in PR #169. The PRs are #166 (evidence, 172 paths), #167 (this plan +
read-only worktree inventory) and #169 (#3642299 evidence); none is pushed to `main` and nothing is merged.

The same session then implemented the handover's "cleanup should be better" follow-up: **PR #171** adds the environment
retention policy (`environments.max: 6`, `idle_days: 14`, `keep`), a read-only `lab-env gc` with a safe `--apply`, a
build refusal over the cap, a `doctor` warning and `close-out --gc`. It does not delete any environment by itself; after it
merges, `node scripts/lab-env.mjs gc` (then `--apply`) reduces the remaining 7 directories. PR #166's one CI failure was
generated data (`reports/issues/README.md`, `FOCUS.md` out of date after adding issue folders) and was fixed by
regenerating them in `cf39e721`.

## Addendum — 2026-12-05: finishing the merge

- **Git refuses §6's merge over files it would write with the same bytes.** Checked with git 2.43 in a scratch repository: an
  untracked file identical to the incoming one stops `git merge` ("untracked working tree files would be overwritten"), and so
  does a tracked file whose local edit already equals the incoming version ("Your local changes ... would be overwritten").
  A local deletion does not stop it, but if `main` changed the file, the merge silently brings it back. So the 3,817
  identical files are not harmless to a merge: they must be moved aside first.
- **`scripts/reconcile-checkout.mjs` does §2's classification again on demand and clears only the provable cases.** The
  default run is read-only and reports each dirty path's class, which ones block the merge, how many branch commits already
  have their bytes on `main`, and the committed conflicts `git merge-tree` predicts. `--move-aside <dir> --yes` moves only
  `same-as-target` paths to a backup outside the repository with a manifest; `--verify-aside <dir>` checks them after the
  merge. It never fetches, merges, resets, cleans or deletes. Procedure: `docs/WORKSPACE-HYGIENE.md`, "Finishing a reconciliation".
- **The ~460 MB raw-scan decision (§7) is made:** see `RAW-EVIDENCE-2026-12-05.md`. Once this lands, the twelve raw files no
  longer arrive with a merge of `main`, so they cannot block one either.
- The merge in the shared checkout itself was not run from here: the session that prepared this had no access to that machine.

