# Handoff: review, performance and token fixes (2026-12-01)

ModelCheck | model=anthropic/claude-opus-5-5 | tier=A | fit=review findings across security, CI, docs and tooling, each needing a measured check | escalate_if=a fix changes evidence or a patch under test

## Task Context

- Task: a read-only review (slop, security and privacy, alignment, abandoned code), then a performance, energy and token
  review, then the fixes from both that need no decision from the owner.
- Project: drupal-core-lab.
- Mission or ticket: none.
- Date: 2026-12-01.
- Owner: Mike Gifford.

## What Changed

Seven commits on branch `infra/search-ignore-ci-dedupe`, based on `origin/main` `bf3aee2b`. Nothing is pushed.

| Commit | Change | Check |
|---|---|---|
| `50f2a192` | `.ignore` keeps raw run captures out of ripgrep searches; selftest CI runs once per pull request push, cancels superseded runs, caches npm | `aria-describedby`: 18.4 MB to 1.0 MB of output; `data-drupal-selector`: 52.7 MB to 4.4 MB |
| `fea41d8d` | The MCP init hook accepts `__labReport` and `engines()` only from Lab or loopback pages | new `tests/lab/a11y-mcp-origin.test.mjs`: 3 pass; with the old hook, 2 fail |
| `49e4c8b6` | `ACCESSIBILITY.md` points at the lab's real tools; 12 npm scripts with no target removed; `gitlab-auth.mjs check` exits 3 for any scope besides `read_api` | stubbed fetch: `read_api` exits 0, with `api` exits 3 |
| `7eec1292` | `lab-env.mjs start` stops the pair's idle Selenium Chrome (about 285 MiB each) unless `--chrome` | stand-in `ddev`, `docker`, `pkill`, `node` on `PATH` |
| `fde44ec2` | The viewer skips its colour-scheme stylesheet sweep while OS dark emulation is off | Chromium: 20 media writes to 0 per 20 mutations, colours unchanged |
| `d075aba4` | `AGENTS.md` from 22,544 to 12,600 bytes; detail moved word for word to `docs/AGENT-RULES.md` and `docs/COMMANDS.md`; selftest fails above 14,000 bytes | every moved line found word for word; a 15,000-byte file fails the check |
| this commit | Lessons in `AI-LEARNING.md`; this handoff | |

## Evidence

- `node scripts/check-docs.mjs`: 997 references in 243 documents, 0 missing.
- `node scripts/selftest.mjs` (outside the sandbox, which refuses loopback ports): **not green on this machine on
  2026-12-01.** A full run earlier the same day passed. The two final runs gave 15 of 16 checks ok. The 16th, "unit
  tests: lab tools", hit its own 600 s limit (`spawnSync node ETIMEDOUT`; whole runs 738 s and 698 s) while the host
  showed 90% swap. Instead: each of the 82 `tests/lab` files was run alone in selftest's hermetic environment, and all
  pass (685 s in total; the new origin test 3.2 s; no live tool called). The first timeout left `setup-contrib` fixtures
  that failed three checks. Those were moved aside, not deleted, to the session scratchpad, and each check then passed
  alone. Not shown: one uninterrupted green selftest run after the last commit. CI on the pull request would show it.
- MCP integration, fixtures, negative and origin tests: 22 pass, 0 skipped.

## Learnings

See "Learnings from the review, performance and token pass (2026-12-01)" in `AI-LEARNING.md`. In short: measure before
recommending and before writing a number down; `.ignore` helps only ripgrep; a cut with no gate grows back.

## Risks And Open Questions

- Residual risks: `AGENTS.md` is estimated at about 5k tokens (12,600 bytes at about 2.5 bytes per token), not measured
  with the client's `/context` as option C was. The one-line rules are summaries; the full rules are one read away.
- Unknowns: whether the pull request trigger change suits how the owner uses branch pushes without a pull request
  (`workflow_dispatch` still runs it by hand).
- Decisions pending, all the owner's:
  - push the branch and open a pull request;
  - the licence (GPL-2.0-or-later in `package.json`, GPL-3.0 text in `LICENSE`);
  - personal data in tracked files;
  - deleting the legacy files listed in the review (`tests/playwright`, three root `.js` tools, `docs/legacy`, root
    `HANDOFF.md`, `MIGRATION.md`, `GEMINI.md`, `RESOURCES.md`, `STYLE.md`, `.drupal-a11y-module-config.json`);
  - editing skills and `.claude/agents` that still name `core/tests/playwright`;
  - `pages-check.yml`, which has the same double trigger and repeats selftest's `build-cloud --check`;
  - `lab-env.mjs` `pkill -f tools/compare/serve.mjs`, which stops every viewer on the machine;
  - `ACCESSIBILITY.md` sections 8.4, 8.7 and 8.8, which describe gates that do not exist;
  - the shared checkout's uncommitted work, which belongs to other sessions;
  - selftest's 600 s limit for the "lab tools" group, which a loaded machine exceeds (685 s timed file by file), and
    `setup-contrib.test.mjs`, whose fixtures survive a kill and fail the next run.

## AI Assistance And Provenance

- AI-assisted: yes
- Tool used: Claude Code (Claude Opus 5.5)
- External code copied: no
- External sources consulted: the `actions/setup-node` v7 `action.yml` (for `cache` and `cache-dependency-path`)
- Copyright concern: none known

## Next Step

- Immediate next action: the owner reviews the seven commits and decides on the push.
- Suggested model tier and tool: tier B for the `pkill` fix and `pages-check.yml`; tier A for the licence question.
- Owner: Mike Gifford.
- Target time: none set.
