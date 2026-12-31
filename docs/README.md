# docs/

Current documentation for this lab (written or verified 2026-10-01), plus a `legacy/` folder.

| Document | What it covers |
|---|---|
| [FIRST-RUN.md](FIRST-RUN.md) | **Start here on a fresh clone:** prerequisites, the doctor check, building and starting your first comparison. |
| [USER-GUIDE.md](USER-GUIDE.md) | **Then:** how to use the viewer to test an issue, with screenshots, how to read the results, and what to do when something looks wrong. |
| [NEW-ISSUE.md](NEW-ISSUE.md) | Starting a new issue: scaffold, recipe, variant, steps and checks, evidence, and coming back to it later. |
| [ISSUE-PACK.md](ISSUE-PACK.md) | Bring your own issue: a chat assistant writes one YAML "issue pack" from a Drupal.org issue; the lab validates it (`scripts/issue-pack.mjs`) and imports it as a draft. |
| [ISSUE-TO-LAB.md](ISSUE-TO-LAB.md) | The shortest path: an issue URL with an open merge request to a built Before/After. The glue (`scripts/issue-from-url.mjs`), AI-drafted recipes (`--ai-recipe`) and the cloud hooks (`--core-url`, `--use-existing-core`). |
| [STATUS-MESSAGES.md](STATUS-MESSAGES.md) | Every Drupal core status message type (status, warning, error), its ARIA role, accessible name and announcement, and why; with a visual page, [examples/status-messages.html](examples/status-messages.html). |
| [ISSUE-DEMOS.md](ISSUE-DEMOS.md) | Publishing a standalone, accessible HTML demonstration for an issue on GitHub Pages: the `reports/issues/<nid>/demo/` convention, the build, validation and Playwright check. |
| [TESTING-TOOLS.md](TESTING-TOOLS.md) | Each tool (axe-core, Playwright, Guidepup virtual screen reader, the viewer, the diff report, Accessibility Insights) and what it can and cannot tell you. |
| [CLOUD-PLAN.md](CLOUD-PLAN.md) | Plan and status for running the lab in DDEV Coder workspaces (opt-in; access is gated). Opt-in only; see `../tools/compare/cloud/README.md` for the tested steps. |
| [CLOUD-QUICKSTART.md](CLOUD-QUICKSTART.md) | Browser-only walkthrough: create a DDEV Coder workspace, bootstrap before/after, open the viewer, handle lifespan/restarts. |
| [ADDON-TRIAL-2026-10-01.md](ADDON-TRIAL-2026-10-01.md) | Trial of the DDEV add-on `justafish/ddev-drupal-core-dev`, with gotchas (Mutagen, router, SQLite). |
| [FRAME-LOADING-2026-10-01.md](FRAME-LOADING-2026-10-01.md) | Why viewer frames sometimes did not load, what was measured and fixed, how to diagnose it. |
| [observability/](observability/README.md) | Optional execution tracing: architecture, setup, evidence schema, privacy, Playwright correlation, upstream research and limitations. Off by default. |
| [RESOURCE-MONITORING.md](RESOURCE-MONITORING.md) | Resource accounting: AI tokens and estimated cost, process CPU/RSS, Docker samples, GitHub Actions, local ledger, budgets, dashboard and baseline. |
| [RESOURCE-PRIVACY.md](RESOURCE-PRIVACY.md) | What resource data is collected, what is public, the export allowlist, retention and removal. |
| [SIMPLICITY.md](SIMPLICITY.md) | **Simplicity and maintainability review:** the principle, complexity profile, requirements mapping, alternative questions, subtractive testing, independent review packet and proportionate gates. |
| [CONTRIBUTIONS.md](CONTRIBUTIONS.md) | Curated human/AI contribution history: origin, AI additions, human corrections, rejected approaches and verification; never inferred from commits. |
| [EVIDENCE-BUDGET.md](EVIDENCE-BUDGET.md) | Warn-only evidence inventory by issue: raw, structured, human and image categories, duplicate runs and configurable limits. |
| [GIT-HISTORY-AND-PUBLICATION.md](GIT-HISTORY-AND-PUBLICATION.md) | Shallow history, bounded deepening, the shared Git lock, external worktrees, and publication readiness. |
| [GITLAB-ACCESS.md](GITLAB-ACCESS.md) | Read-only access to merge-request metadata, discussions and pipelines: where the token lives, how `scripts/gitlab-api.mjs` reads it, and how to rotate it. |
| [WORKSPACE-HYGIENE.md](WORKSPACE-HYGIENE.md) | Several agent sessions share one checkout: safe triage, the never-run list, coordination records and ownership. |
| [HANDOVER-2026-12-01.md](HANDOVER-2026-12-01.md) | Status, roadmap position, risks and the start prompt for the next session. |


Elsewhere:
- `../AGENTS.md`: how to work here, and the rules (kept short: every agent session loads it). The reference material it points to:
  [AGENT-RULES.md](AGENT-RULES.md) (resource rules and rules 13, 14, 17 to 24 in full), [COMMANDS.md](COMMANDS.md) (usage of each script), [ENVIRONMENTS.md](ENVIRONMENTS.md) (environments, how they are made, manual fallback, teardown),
  [PITFALLS.md](PITFALLS.md) (symptom and fix), [VIEWER-DEV.md](VIEWER-DEV.md) (rules for changing the viewer), [RESULTS-LAYOUT.md](RESULTS-LAYOUT.md) (where results go).
- `../reports/issues/README.md`: every issue evaluated, and how to come back to it (generated).
- `../tools/compare/README.md`: the side-by-side viewer, diff report, variants format.
- `../tools/playwright/README.md`: scripted walkthroughs and the virtual screen reader.
- `../MIGRATION.md`: how this repository was built from the old `mgifford/drupal-core` fork.

## legacy/
Everything inherited from the old `mgifford/drupal-core` fork before the lab existed (process notes, nightly pipeline,
`reset-core` workflow, old README/AGENTS/CLAUDE files, a Drupal.org documentation draft). **They describe a workflow that no
longer exists here**: commands, scripts and paths in them (`ddev reset-core`, `reports/axe-results/`, a core checkout at the
repository root) will not work. Read them for ideas and history; do not follow their commands without checking.
