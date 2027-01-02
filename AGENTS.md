# AGENTS.md

> New session? Read the first 20 lines of `AI-LEARNING.md` (how this owner works, standing rules). The rest of it is history: `grep -n` it when something fails.

## What this repository is

A **workspace for evaluating Drupal core changes**. Drupal core is not part of this repository. Core checkouts live in `envs/`
(gitignored) and are disposable. What is kept over time is the evidence in `reports/`, the tooling, and the accessibility skills in
`.agents/` and `.claude/`.

The job: reproduce a problem on pristine upstream, apply an issue fork's branch or a patch, compare the two under the same
conditions, and write the result up so a human can post it to drupal.org. Each issue can be **reproduced again later, on the same
core or on updated core**: see `reports/issues/README.md`, `docs/NEW-ISSUE.md`, and an issue's own `REPRODUCE.md`.

Instruction precedence: `ACCESSIBILITY.md`, then this file, then `STYLES.md`, then `.agents/DRUPAL_AGENTS.md`. When they conflict,
choose the safer, more accessible option. (`.agents/DRUPAL_AGENTS.md` still describes the old layout with core at the repository
root; where it disagrees with this file, this file wins.)

For a browser-visible Drupal core change, the deliverable is a registered Before/After comparison in the Lab viewer. In DDEV Coder, start with `node scripts/test-mr.mjs <issue number>` (it updates the checkout and runs scripts/cloud-bootstrap.mjs; the issue's CODER-PROMPT.md lists the errors it can stop with and what each means). Creating two independent sites does not complete this task. Each issue must identify its variant, recipe or explicit Standard-install precondition, exact patch revision, reproduction steps and evidence gaps.

## Before implementation: agent checklist

State these five items before changing files or writing setup commands:

- Issue number and URL, plus the selected MR or local proposal.
- Execution environment: local DDEV, DDEV Coder Freeform, or preparation only without Docker.
- Exact registered comparison slug; if missing, scaffold and register it first.
- Recipe path, including optional post-recipe scripts, or an explicit plain Standard-install precondition.
- Ordered Before and After patch stacks and their revisions/hashes; distinguish the MR from local follow-ups.

For Coder handoffs, put the issue-specific scenario in the variant's `steps`, `expected`, `actual`, `checks` and `observe`.
Generate the common instructions with `node scripts/coder-prompt.mjs <slug> --write`; do not write an independent-site setup.
The shared template is `prompts/coder-prompt.md`. Regenerate after changing a scenario or patch stack.

## Resources: preflight, checkpoints, shutdown (in full: `docs/AGENT-RULES.md`)

- Run `node scripts/preflight.mjs` before anything that creates, starts, installs or builds (`setup.mjs`, `lab-env.mjs start`,
  `ddev start`, `composer install`, `yarn install`, `test-mr.mjs`, an evidence run), and again before each new stage.
  **block** (exit 3): stop and report; do not build. **warn**: finish the stage you are in, then ask; do not add a pair.
- Stop at a boundary, never mid-write (Composer/Yarn extraction, `drupal install`, `git apply`, an evidence write). Before
  stopping, record the preflight output, the last completed stage, the next command and each environment's state.
- Never run `docker system prune` or `docker volume prune`. To free space: `lab-env.mjs trim`, `release-deps`, `reconcile`.

## Start here (the normal sequence for an issue)

    node scripts/doctor.mjs [slug]                       1. is this machine ready? fix what it reports (read-only)
    node tools/compare/setup.mjs <slug>                  2. FIRST TIME ONLY: build Before and After (10-20 min, resumable; re-run if it stops)
    node scripts/lab-env.mjs start <slug> [--browser]    3. every time: both sites + the viewer (https://drupal-compare.ddev.site or http://localhost:8100); --browser opens it in the lab browser (forced-colours switch, own profile in .lab-browser)
    node tools/playwright/evaluate-<nid>.mjs <slug>      4. scripted replay with real input, on tools/playwright/lib/lab-run.mjs (records theme, modules, AJAX
                                                         commands and announcements on every run); evidence goes to reports/issues/<nid>/. walkthrough.mjs is #3619127's.
    node scripts/lint.mjs <slug>                         4b. core's own code checks (the CI ones) on the patched files; report in reports/issues/<nid>/lint/
    (write up: REPRODUCE/EVIDENCE/STATUS, drafts only)    5. then: node scripts/coverage.mjs <nid>; node scripts/check-draft.mjs <nid>; node scripts/index-issues.mjs
    node scripts/lab-env.mjs stop <slug>                 6. when done (nothing is lost)
    node scripts/close-out.mjs <nid> [--commit]          7. BEFORE the next issue: nothing uncommitted, no orphaned evidence (local commit only; pushing still needs approval)

New issue: `node scripts/new-issue.mjs <nid> --branch <fork-branch>`, then `docs/NEW-ISSUE.md`. People: `docs/FIRST-RUN.md`, `docs/USER-GUIDE.md`.
Slugs and environments are in `tools/compare/variants.json`; `node scripts/lab-env.mjs status` shows what exists and runs.

## Commands
All are `node <path> ...` from the repository root. Every script with its flags, one line each: `docs/COMMANDS.md`.
To locate and read code, use `scripts/code-map.mjs <env|folder> <symbol|file>` (definition, body, callers, tests in ONE call)
instead of a grep, sed, cat chain. Its first pass is deliberately small: 20 body/member lines, one definition and five callers per group.
Expand only the needed part with `--lines N`, `--defs N` or `--refs N`.

## Read on demand (not loaded every session)
| When | Read |
|---|---|
| a command fails or something behaves oddly | `docs/PITFALLS.md` (search it for the error text first) |
| several sessions share this checkout, or uncommitted work is not yours | `docs/WORKSPACE-HYGIENE.md` (safe triage, the never-run list, coordination records) |
| the exact flags of a lab script | `docs/COMMANDS.md` |
| building, resetting or removing an environment; which environments exist; the manual fallback | `docs/ENVIRONMENTS.md` |
| changing the viewer (`tools/compare/index.html`, `serve.mjs`) | `docs/VIEWER-DEV.md` (the security rules are there) |
| writing results into `reports/issues/<nid>/` | `docs/RESULTS-LAYOUT.md` |
| a DDEV Coder task, before writing commands | `docs/CLOUD-QUICKSTART.md` and `tools/compare/cloud/README.md` |
| generating a Coder handoff | `prompts/README.md`; `node scripts/coder-prompt.mjs <slug> --write` |
| starting a new issue | `docs/NEW-ISSUE.md` |
| testing the state a page reaches after interaction, not just the page load | `docs/DYNAMIC-A11Y-CHECKPOINTS.md` |
| preflight says warn or block; a build stops; freeing disk; stopping environments | `docs/AGENT-RULES.md` (resources) |
| before a push or pull request; changing a patch or `.pcss.css`; a selftest failure; a unit test | `docs/AGENT-RULES.md` (rules 13, 14, 17 to 24) |

## Rules for agents

1. **Do not edit the baseline.** If `git status` there shows tracked changes, stop and say so (setup warns about them and a run refuses until they are reverted). One declared exception: a variant may list `before.patches` for a *test-support* change that must be the same on both sides (for example #3604037's `form_test` page); it is named in the variant and the issue's REPRODUCE.md, and is never code under test.
2. **Record the commit** (`git rev-parse --short HEAD`) of every environment behind every result, and the tool, browser and OS
   versions for manual tests. The walkthrough does this for you.
3. **Snapshot before anything destructive** on a site database (`ddev snapshot --name <label>`).
4. **Never post to drupal.org, push to any remote, or comment on an issue** without the user's explicit approval. Draft for review.
5. **Never put tokens or passwords in this repository**, in chat, or in commands. Use an environment variable or a `chmod 600`
   file outside the repo. Log in with the one-time link from `ddev drupal login`, not by typing a password into a form.
6. **Do not add Drush or other dependencies** to a core checkout's `composer.json`. Use `core/scripts/dr` or the add-on.
7. **Testing tools and scope:** see `docs/TESTING-TOOLS.md`. The synthetic Guidepup virtual screen reader is evidence, not enough on
   its own: a person's manual review is always better (owner, 2026-10-19). The lab does not run real VoiceOver/NVDA passes unless the
   user asks, so say that one was not done. Read both sides at every step of the Steps to Reproduce with `await rec.step(id, text, action,
   { read: css })`: the run gets `STEPS.md`, a log per side and their diff.
8. **Say what was not verified.** Automated results do not replace a person's keyboard pass; use real (trusted) input, not
   script-generated events, for anything about focus or activation. Evidence stays DRAFT until a person has reviewed it.
9. **When a result looks wrong, find the cause before reporting it.** (Examples from this lab: a "fail" caused by a script click, a
   test error caused by a missing `core/.env`, noise in the diff caused by timestamps.)
10. **AI-assisted disclosure** on commits and drafted comments.
11. Do not copy code from external projects without a compatible licence and attribution. Dependencies (Playwright, axe-core,
    Guidepup, jsdom) are installed from npm, not vendored.
12. **Cloud (DDEV Coder workspaces) is opt-in** (`tools/compare/cloud/README.md`, `scripts/cloud-bootstrap.mjs`, `docs/CLOUD-PLAN.md`). Do not sign in to Coder, create or change workspaces, or publish anything without the user.
13. **Auto-fix is on by default and never silent.** After opening a pull request, turn CI auto-fix on when `node scripts/lab-config.mjs auto_fix.enabled` prints `true`. An auto-fix that changes a patch file records it with `scripts/patch-change.mjs record` in the same commit.
14. **Before any push, run `node scripts/ready-to-push.mjs`.** A push still needs the owner's approval; this only says whether it is ready.
15. **A review reads more than the diff:** the issue and its comments, its parent, related, child and mentioned issues, and the review
    threads of every merge request, closed ones included. `node scripts/issue-intake.mjs fetch <nid>` gets all of them (since 2026-10-16);
    read the brief's related-issues table and unresolved threads before judging a change or drafting a comment, and fetch again before
    anyone posts an older draft. If drupal.org or git.drupalcode.org is unreachable, say that nothing was read; do not judge from a search summary.
16. **A possible security vulnerability is never made public.** If something found in the lab might be a vulnerability in Drupal core or
    a contributed project (cross-site scripting, access bypass, information disclosure, CSRF), do not write it into an issue, a comment
    draft, a commit, a report, a pull request or a finding here. Stop, tell the person, and let them report it privately to the Drupal
    Security Team ("Report a security issue", linked from https://www.drupal.org/security). Lab sites are private test sites: never
    point lab tools at a site other people use. Issues already public (a security advisory, a hardening issue in the public queue) are
    not covered.
17. **A proposed revision includes a full patch and an interdiff**, each checked with `scripts/patch-validate.mjs`.
18. **Generated CSS.** A patch that changes a `.pcss.css` includes its rebuilt `.css` (`node scripts/css-build.mjs <slug> --build`).
19. **Reviewing generated CSS.** Report inconsistent generated files (`css-build.mjs <slug> --check`); never change an imported patch quietly, and never call it passing because the lab repaired it.
20. **Dependencies are installed, never committed.** In a secondary worktree run `node scripts/deps.mjs link`.
21. **Static unit tests are hermetic:** never the real `ddev`, `docker`, `mutagen`, `gh` or a remote; use `standIn` (`tools/compare/hermetic.mjs`).
22. **After a failed selftest, rerun one test, not the suite.** A PERMISSION failure about local ports is the sandbox, not the lab.
23. **A result counts only from the site it names.** Run PHPUnit through `scripts/try-tests.mjs`.
24. **Before proposing a push to an issue fork, run `node scripts/prepare-push.mjs <nid>`** (read-only). Never force-push over someone else's change; never `--unshallow`.

Rules 13, 14 and 17 to 24 in full, with their reasons: `docs/AGENT-RULES.md`. Read the full rule before doing what it governs.

### Shell Compatibility (macOS / zsh)
- **Never include `#` comments inside executable shell blocks.** In interactive zsh (the macOS default), `#` is treated as an unknown command unless the user has `setopt INTERACTIVE_COMMENTS` set.
- All explanations, notes, and numbering must be written in Markdown prose outside code blocks so blocks can be safely copied and pasted.
