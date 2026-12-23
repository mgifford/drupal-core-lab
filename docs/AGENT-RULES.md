# Agent rules in full: resources, pushes, patches, generated CSS, tests

Moved out of `AGENTS.md` on 2026-12-01 so that file, which every session loads, stays short (AI-usage option C: scope the
starting context; it had grown from 7 KB to 22.5 KB since 2026-10-15). The text is unchanged. These are rules, not background:
`AGENTS.md` keeps a one-line version of each, with its number, and says when to read the full text here.

## Resource preflight (before every build)

Run `node scripts/preflight.mjs` (or `node scripts/doctor.mjs`, which includes it) before any command that creates, starts,
installs or builds: `setup.mjs`, `lab-env.mjs start`, `ddev start`, `composer install`, `yarn install`, `test-mr.mjs`,
`new-issue.mjs --build`, and a Playwright evidence run.

- **block (exit 3)**: stop. Report the constraint; do not build. `setup.mjs` refuses with exit 6 and `lab-run.mjs` with
  exit 3; `--ignore-resources` is only for an owner-approved exception.
- **warn**: ask before starting, and do not add another pair. Current thresholds: 15 GB free disk (block below 8 GB),
  30% free memory (block below 20%), and 70% Docker memory (block at 85%). Swap occupancy is reported for context but does not
  trigger a warning or block by itself because this one-time sample does not measure active swap rate.
- **During a long build**, `lab-run.mjs` re-checks the host every 30 seconds and stops the child if it falls below the
  floor. Never run two `setup.mjs`, `composer install` or `yarn install` at once.
- **On `ENOSPC`**: stop builds. Do not run `docker system prune` or `docker volume prune`. Free regenerable space first
  (`lab-env.mjs trim`, `trim --deep`), then report what was freed.

## Resource checkpoints (during a session)

The start-of-session preflight is not enough: other sessions allocate between your commands. Re-run
`node scripts/preflight.mjs` before the first build, start, install or test, and again before each new stage or
allocation: a worktree, a pair, `composer install`, `yarn install`, `ddev start`, an evidence batch.

- `warn`: finish the stage you are in, then ask before starting another. Do not add a pair.
- `block`: do not start the next command. If a write is already running, let that one command finish, then stop. The
  `lab-run.mjs` 30-second watchdog is a last resort, not a substitute for stopping at a boundary.

Stop at a boundary, not mid-write. Safe boundaries: a command has returned, a setup stage has completed, a test or
evidence run has finished, a pair is stopped. Do not interrupt Composer/Yarn extraction, `drupal install`, a database
import or migration, Mutagen sync, a `git apply`/commit, or an evidence write. If an interruption is unavoidable, mark
the environment `unknown`, do not reuse it, and say what was interrupted.

Before stopping, record the preflight output, the last completed stage, the next command, and whether each environment
is running, stopped or unknown. `setup.mjs` is resumable; the record is what makes the stop safe.

Build-only dependencies are not evidence. After a lint or CSS build, release `core/node_modules` from stopped
environments with `node scripts/lab-env.mjs release-deps <slug> --yes`; it reinstalls on demand. `vendor` is runtime:
release it only with `--vendor`, and `lab-env.mjs start` restores it with `ddev composer install` before the site is used.

## Environment ownership and shutdown

`lab-env.mjs start` claims a 120-minute lease that names the DSH session (`DSH_SESSION_ID`), and `stop` releases it.
`close-out.mjs` stops the issue's own environments by default (`--keep-running` keeps them) and leaves a shared
baseline alone while another running variant uses it. `lab-env.mjs reconcile [--apply]` shows every running project
with its lease/session and stops only the ones that are safe (no live session, recent evidence or active process);
dry run is the default. Never use `docker system prune`/`docker volume prune` for this.

## Rules 13 and 14

13. **Auto-fix is on by default and never silent.** `lab.config.yml` sets `auto_fix.enabled` (read it with `node scripts/lab-config.mjs auto_fix.enabled`; a person can also switch it off for one pull request in the app's CI popover). After opening a pull request, turn CI auto-fix on for it when that prints `true`; leave it off when `false`. An auto-fix commit starts with `autofix:` and its body names the failing check and every file it changed. Changing a patch file (`reports/issues/*/branches/*.patch`, the change under test) is the one thing it must never do quietly: run `node scripts/patch-change.mjs record <patch> --by auto-fix --reason "<why>"` in the same commit (it keeps the original in `original-patches/` and adds a row to `reports/issues/<nid>/PATCH-CHANGES.md`) and say so in the commit body. `selftest` fails a changed patch that has no record.
14. **Before any push, run `node scripts/ready-to-push.mjs`.** CI tests the pull request merged with the current `main`, so a branch that passes alone can fail there (PR #13 did, on a probe that arrived with `main`). The script fetches the base, stops if the branch is behind it (merge it first), and runs `selftest`. A push still needs the owner's approval; this only says whether it is ready.

## Rules 17 to 24

17. **A proposed revision includes a full patch and an interdiff.** Identify the exact prior patch/MR tip and the core base for each
    artifact. The full patch includes any fixtures its tests require; the interdiff shows only changes from the prior proposal.
    Verify that each applies to its declared starting tree and that the resulting proposals are equivalent after accounting for core-base
    changes (`node scripts/patch-validate.mjs <full> --base <rev> --interdiff <interdiff> --prior-tip <rev>` checks both). Link both from the issue summary and draft handoff. A mutable MR `.diff` URL alone is not a pinned comparison.

18. **Generated CSS.** Whenever Drupal Core CSS source files ending in `.pcss.css` are modified during patch authoring, rebuild their compiled `.css` counterparts using the exact checkout's supported build toolchain, verify consistency, run applicable code-quality checks, and include both files in the final patch. `node scripts/css-build.mjs <slug> --build` does it with core's own `yarn run build:css` (only the affected files, After checkout only), and `scripts/capture-patch.mjs` runs it before it writes a patch. Core's CI fails a merge request whose `.css` does not match its `.pcss.css`.
19. **Reviewing generated CSS.** When reviewing imported patches, report inconsistent generated artifacts without silently modifying the proposal. `node scripts/css-build.mjs <slug> --check` reports them (PASS, FAIL, BLOCKED, SKIPPED) and labels applicability: `NOT APPLICABLE` when a changed plain `.css` has no `.pcss.css` source, `skipped` when a source exists but no build was run, `applicable` or `blocked` otherwise. A repair is a separate, explicit `--build --corrective` in the After checkout that leaves the imported patch byte for byte unchanged and writes a follow-up patch and an interdiff. Never report the original MR as passing because the lab repaired its files, never write into Before, and never substitute an approximate CSS transformation: if the toolchain cannot run, the result is BLOCKED. A passing CSS build says nothing about accessibility.
20. **Dependencies are installed, never committed.** No `node_modules`, `.deps` or symlink that leaves the repository is tracked (`selftest` fails one). In a secondary worktree run `node scripts/deps.mjs link` instead of a second install; it refuses unless the lockfiles match. Check a task's packages with `node scripts/deps.mjs check --for=<task>` before a long run, not after it fails.
21. **Static unit tests are hermetic.** They never call the real `ddev`, `docker`, `mutagen` or `gh`, a remote host or a remote git URL, and never read personal git configuration: `selftest` runs them behind refusing stand-ins and fails on any refused call. A test that needs a tool writes its own with `standIn` (`tools/compare/hermetic.mjs`); a server listens on 127.0.0.1. Never stop, unlist or change a DDEV project to make a test pass.
22. **After a failed selftest, rerun one test, not the suite.** Read the failure's class, root error and `rerun:` line (or `.lab-cache/selftest-last.json`), fix it, run that command until it passes, then run `selftest` once. A PERMISSION failure about local ports is the sandbox, not the lab: say so rather than "fixing" the test.
23. **A result counts only from the site it names.** A folder name is not identity: DDEV runs a command from an unregistered folder against the project around it. Run PHPUnit through `scripts/try-tests.mjs`, which checks project, approot, container bytes, base, patches and (for Functional tests) the web server before running, and stops on a mismatch. By hand, check first that `ddev describe -j` in that folder reports that folder as `approot`.
24. **Before proposing a push to an issue fork, run `node scripts/prepare-push.mjs <nid>`** (read-only), or `node scripts/doctor.mjs --issue <nid> --purpose publish` for the same check. Its `--fetch` / doctor `--repair-history` take a shared repository lock and fetch only the bounded plan; never push in the same command. PUBLISHED means do not push
    again; a branch someone else changed is integrated with a new commit, never force-pushed over; NEED at a shallow boundary is
    unknown ancestry, not unrelated history (fetch what it lists, or `--fetch`; never `--unshallow` or `--allow-unrelated-histories`).
    Validate a stored patch with `scripts/patch-validate.mjs`, not `git diff --check` on the .patch file. The push still needs the owner (rule 4).
