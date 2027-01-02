# Where results go

Moved out of `AGENTS.md` on 2026-10-15 so that file, which every session loads, stays short (AI-usage option C: scope the starting context). The text is unchanged except where noted.


One directory per issue: `reports/issues/<nid>/`.

- `SUMMARY.md`: **the entry point** (written by `scripts/issue-pack.mjs`, or by hand): the issue summary, what was and was not
  verified, and links to every file below. `scripts/index-issues.mjs` links each issue in `reports/issues/README.md` to it when it exists.
- `REPRODUCE.md`: how to reproduce, pinned and on latest core, what each outcome means, how to re-pin.
- `branches/*.patch` and `BRANCHES.md`: patches from the issue fork with source, tip, base, date; numbered `patch-N-*.patch` if stacked.
- `EVIDENCE.md`: how it was validated, results with exact commits. DRAFT until a person has reviewed them. (`VALIDATION.md` is the old name; rename it.)
- `STATUS.md`: the current status snapshot; `STATUS-<date>.md` is a dated snapshot kept for history. Related issues and review threads. Statuses go stale; re-check on drupal.org.
- `SIMPLICITY.md` (`scripts/simplicity.mjs`, [SIMPLICITY.md](SIMPLICITY.md)): the readable simplicity profile for the issue's proposal — separate baseline/candidate metrics (never a combined score), significant abstractions, requirements mapping, alternatives, subtractive candidates, review gates, resource implications and unresolved risks. DRAFT until a person reviews it.
- `simplicity/profile.json`: the machine-readable profile ([schema](../schemas/simplicity-profile.schema.json)); `simplicity/review-packet.md` for an independent reviewer; `simplicity/subtract-plan.md` for the optional simplification experiments. Named comparisons (for example `simplicity/mr-15692/`) keep their own `profile.json` and `SIMPLICITY.md`.
- `checkpoints/` (`tools/a11y-mcp/`, [docs/DYNAMIC-A11Y-CHECKPOINTS.md](DYNAMIC-A11Y-CHECKPOINTS.md)): named accessibility checkpoints captured on a live page through Playwright MCP or a scenario replay. Each session folder has `session.json` (canonical index), `checkpoints/NNN-<id>.json` (the record), `evidence/` (raw engine output, accessibility-tree views, visual measurements, screenshots), `SUMMARY.md` and an accessible `report.html` generated from the JSON. Raw axe output is kept complete except `passes`/`inapplicable`, which are reduced to rule ids above 2 MB and the record says so. Exploratory MCP sessions for a local fixture live in `.lab-cache/a11y-mcp/` (not committed).
- `playwright/`, `screenreader/`, `compare/`: generated, dated evidence. Each summary records the core commits. A run that logs its steps
  (`rec.step()`) also has `STEPS.md` (the Steps to Reproduce, Before and After, step by step: focus, announcements and the Guidepup virtual
  screen reader's reading, differences only), `steps-before.log` and `steps-after.log` (one item per line, dates and times masked) and
  `steps.diff` (their unified diff). EVIDENCE.md links the `STEPS.md` of the runs it relies on.
  Run `node scripts/run-readmes.mjs <nid>` after new runs: it writes a `README.md` in each run folder (paired Before/After images, what each state means) and an index `playwright/README.md`; `--check` exits 1 if any is out of date.
- `variants.json`: the issue's own variants (written by a pack import). Older issues keep theirs in `tools/compare/variants.json`; `tools/compare/lib.mjs` merges both.
- `BUG.feature` (`scripts/bug-feature.mjs`, added 2026-10-16): the bug summary in Gherkin, one behaviour per scenario, each with its Before and After result and sources. `@draft` until a person reviews it. See `docs/BUG-FEATURE.md`.
- `ISSUE-COMMENT-DRAFT.md`: a draft for the human to post.
- `contributions.json`, `CONTRIBUTIONS.md` and `CONTRIBUTIONS-DRAFT.md` (`scripts/contributions.mjs`): the curated human/AI contribution history — original human insight, inherited decisions, AI additions, AI testing discoveries, human corrections, rejected approaches, human decisions, independent verification and remaining uncertainty. Nothing is inferred from commit authorship and nothing is posted automatically.
- `communication.json` and `COMMUNICATION.md` (`scripts/communication.mjs`): finding-level upstream state — draft, awaiting review, ready to post, posted (with URL), independently addressed, superseded or withdrawn. This is communication state, not a test verdict. Nothing here is posted automatically. New drafts follow core's `AGENTS.md` rules for drupal.org prose (template in `reports/_templates/`); check with `scripts/check-draft.mjs`.
- `intake/` (`scripts/issue-intake.mjs`): `BRIEF.md` (deterministic extract: identity of the issue and merge request, limits and gaps of the fetch, related issues (parent, related, child, reverse-related, mentioned) with their state, the unresolved review threads on the merge requests verbatim, the comments that carry decisions, proposals, questions or revisions verbatim and quoted as data, what was left out), `comment-index.json` (one entry per comment), `sources.json` (the manifest: each source's id, revision, fetch time and hash). The complete snapshot is in `.lab-cache/` and is not committed.
- `handoffs/<stage>.json` (`issue-intake.mjs handoff`): a short summary, facts and open questions that each cite `comment:<n>`, `source:<id>` or `file:<path>`, pointers to files that hold the detail, and the hash of every source cited (`based_on`). `handoff check` says which are stale. Written by a model or a person; the brief is not.
- `PATCH-CHANGES.md` and `original-patches/` (`scripts/patch-change.mjs`): who changed a patch under `branches/`, when and why, with the version it replaced.
- `status.json`: the issue's state on drupal.org and GitLab as of the last change `scripts/issue-status.mjs --write` found (it is
  rewritten only when something changed; `since` is when the lab first saw that state). `STATUS-<date>.md` records each change after the first.
- `ARCHIVED.md` (`scripts/issue-archive.mjs`): the issue is finished and archived in place; why, when, and which variants were retired
  ([ISSUE-LIFECYCLE.md](ISSUE-LIFECYCLE.md)).
- `variants.json` of a new issue carries `coverage.matrix`: the browser, scheme and width combinations that count as tested (`tools/compare/coverage-matrix.mjs`).
  The coverage ledger's Pinned column uses the designated pinned variant only; other comparisons, including local experiments,
  are listed under Other runs and cannot fill a pinned environment gap.

Cross-issue infrastructure evidence (for example the live Before/After checkpoint verification of the integration itself) goes in `reports/infrastructure/a11y-mcp/`, not in an issue folder.

Barriers found outside an issue's question go in `reports/findings/` (`scripts/findings.mjs`), not in the issue's folder.

Reports are Markdown plus small artifacts. Do not commit large raw scan output (multi-MB JSON); summarise it and say where it lives.
Built zips go in `bundles/`.

### Evidence budget

`node scripts/evidence-budget.mjs <nid>` inventories the issue's evidence and warns when it exceeds
`evidence-budgets.yml`; `--all --write` produces `reports/issues/EVIDENCE-BUDGET.md`. It is warn-only and never deletes,
moves or untracks. See [EVIDENCE-BUDGET.md](EVIDENCE-BUDGET.md).

### Checking the reports tree

`node scripts/reports-audit.mjs [--json] [--max-mb=5] [--warn]` is a read-only check for the rules above: tracked files over the size ceiling,
tracked files that `.gitignore` already excludes, files directly under `reports/`, issue folders missing their
canonical documents, and untracked report paths. It does not move or delete anything; use `--json` for a machine
summary or `--warn` to keep the exit status at 0 during a migration.
