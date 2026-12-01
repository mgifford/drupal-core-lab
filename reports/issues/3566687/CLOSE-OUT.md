# Close-out note: #3566687 (2026-11-27)

Draft. This records the state at the end of the evaluation session, what is safe to commit, and what is not.
It does not commit, push, post or change any upstream status.

## State

- Evaluation complete and DRAFT: summary, evidence, standards basis, MR assessment, browser matrix, fixture,
  variants A/B/C/D, regression results, screen-reader procedure, issue-summary revision, change record and the
  comment draft answering #24.
- The After DDEV site was installed through a manual path (bind mount after Mutagen stalls; fixture module
  enabled with `dr pm:enable` because the recipe validator rejected the test module). Its rendered HTML matches
  the standalone MR edition per table; its platform AX roles were not measured.
- `scripts/preflight.mjs` requested by the session instruction **does not exist** in this checkout. No build,
  start, install or test was started after that request; only read-only captures and documentation edits ran.
- No environment was deleted and no Docker prune happened after the request. (One build-cache prune happened
  earlier, before the request.)

## Why a repo-wide close-out/commit was not run

`node scripts/close-out.mjs 3566687` (without `--commit`) reports:

- **71 uncommitted paths belong to this issue** (the report folder, recipe, two `variants.json` entries).
- **2041 uncommitted paths belong to other work** in the shared workspace. Other sessions are actively building
  #3545814, #3466040, #3636987, #3534229 and #3083103, and the current branch is
  `3083103-error-association-evaluation`. Committing here would put this issue's evidence on another issue's
  branch.
- `close-out --commit` stages only "this issue" paths, but it also stages the shared `tools/compare/variants.json`
  (which now contains other sessions' additions) and its commit message hardcodes a Copilot co-author trailer.
  Neither is acceptable without the owner deciding the branch and the disclosure line.
- `node scripts/index-issues.mjs` **cannot refresh the issue list**: `reports/issues/3603162/status.json` has an
  `mr` object without `sha`, and `tools/compare/issue-tracking.mjs:112` calls `.toLowerCase()` on it. That file
  belongs to another session; it was not edited. `coverage.mjs` did refresh and writes `COVERAGE.md`.
- `COVERAGE.md` shows the three scripted walkthrough environments as NOT TESTED. That is accurate: the
  evidence in this issue comes from the custom fixture measurement scripts, not from `walkthrough.mjs`, which
  needs the DDEV pair.

The general approach for the 2,183-path backlog (group by issue, commit per group on its own branch, never `git reset`/`clean`/`stash` in the shared checkout) is in [docs/WORKSPACE-HYGIENE.md](../../../docs/WORKSPACE-HYGIENE.md). It is documentation for future work; no cleanup was attempted now.

## Recommended finish (owner)

1. On a quiet workspace, create/switch to a branch for this issue (for example `3566687-table-scope-evaluation`)
   and commit only the issue-scoped paths:
   `git add reports/issues/3566687 recipes/repro_3566687 tools/compare/variants.json` then commit with an
   accurate AI disclosure line. Do not use the close-out script's default message.
2. Re-run `node tools/compare/setup.mjs 3566687-pinned` so the After site exists through the documented recipe
   path, then capture the After platform roles with `fixtures/measure-drupal.mjs`. The After HTML already matches
   the standalone MR edition, so this is confirmation, not new evidence.
3. If Safari evidence is wanted: enable Safari > Settings > Advanced > Show features for web developers, then
   Develop > Allow Remote Automation; run `fixtures/standalone/safari-computed-role.mjs`; then do the VoiceOver
   procedure in `SCREEN-READER.md`. Record the result in `EVIDENCE.md` and `BROWSER-MATRIX.md` rather than
   leaving "outstanding".
4. A person rewrites `ISSUE-SUMMARY-DRAFT.md` and `ISSUE-COMMENT-DRAFT.md` in their own words, checks every
   sentence against `EVIDENCE.md`, and posts only with approval.
5. Ask accessibility maintainers to agree the boundary in `MR-ASSESSMENT.md` (column scope + first-cell row
   rule, or the column half alone). Do not recommend RTBC: the row rule is not agreed, the pipeline was not
   readable, and no real AT pass has happened.

## Environment state

- `issue-3566687`: running when this note was written; stopped before the session ends.
- `baseline-3566687`: stopped after its fixture and eight admin pages were captured.
- Other sessions' environments: untouched.

## Lessons

Recorded in `AI-LEARNING.md` under "2026-11-27: #3566687 automatic table scope, fixture parity and the
concurrency tax": shared-workspace detection, DDEV router/Mutagen collisions, host PHPUnit as a DDEV-free
fallback, CDP AX-tree capture, real-Firefox Marionette settings, why macOS/WKWebView/Safari AX is closed to the
agent, the `/login` suffix for `ddev drupal login`, recipe-validator fallback, Default Admin sticky-header
duplication, and the fixture lesson that negative controls are the evidence.
