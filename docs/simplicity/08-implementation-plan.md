# Phased implementation plan

**Status:** DRAFT. Phases 0–3 are implemented in this checkout; phase 4 is proposed. Nothing is enabled in CI or
upstream by this plan.

## Phase 0 — Principle, method and contract (done)

**Deliverables**

- The six-point simplicity principle, including "do not equate simplicity with brevity".
- This methodology, the eight alternative questions and the architectural-mechanism checks.
- The reusable review prompt (`prompts/simplicity-review.md`).
- The JSON Schema (`schemas/simplicity-profile.schema.json`).
- The gate catalogue and the resource/review stages.

**Acceptance:** a person can read the docs and run the workflow by hand; the schema describes every profile field;
no step requires a model, network or site build.

**Cost:** documentation only. No production code and no upstream change.

## Phase 1 — Deterministic profiler (done)

**Deliverables**

- `tools/simplicity/patch.mjs` — unified-diff parsing, classification, in-memory replay.
- `tools/simplicity/lang.mjs` — masked PHP/JS scanners, approximate complexity, mechanisms.
- `tools/simplicity/profile.mjs` — profile builder, requirements skeleton, gates.
- `tools/simplicity/report.mjs` — `SIMPLICITY.md`, review packet, subtract plan, cross-issue report.
- `scripts/simplicity.mjs` — CLI: `profile`, `packet`, `subtract-plan`, `cross-issue`, `check`, `self-test`.
- `tests/lab/simplicity.test.mjs` — pure-module tests; picked up by `scripts/selftest.mjs`.

**Acceptance:** `self-test` passes; a profile is reproducible from the same patches and base commit; unavailable
measurements are labelled; no score; no automatic rejection or deletion.

**Cost:** ~1.5k lines of new tooling; 0.2–3 s per profile; no new dependencies.

**Risks:** the PHP/JS scanners are approximate. Mitigation: label every number approximate; use the profile to
choose where to read; keep `scripts/lint.mjs` as the code-quality gate.

## Phase 2 — Integration with the Lab (mostly done)

**Deliverables**

- `SIMPLICITY.md` and `simplicity/profile.json` in the existing `reports/issues/<nid>/` layout.
- A review packet in `simplicity/review-packet.md`.
- A subtractive plan in `simplicity/subtract-plan.md`.
- The viewer's `/api/simplicity` endpoint and Simplicity panel (latest profile, gate count, review status, link).
- A command entry in `docs/COMMANDS.md`, a link from the docs index, and an entry in `docs/RESULTS-LAYOUT.md`.

**Remaining work**

- Generate the packet/report automatically after `scripts/lint.mjs` or `scripts/try-tests.mjs` when a variant is
  known; today it is an explicit command.
- ~~Add the profile to `scripts/close-out.mjs` as a warning when an issue has patches but no profile.~~ Done: the
  close-out output now names a missing profile or an unreviewed profile, without failing the close-out.
- Decide whether archived issues keep their profiles (they should; they are historical evidence).

**Acceptance:** a person can open the viewer for an issue and see the latest profile, its gates and its review
status without leaving the Lab.

**Cost:** one endpoint, one panel, no new storage.

## Phase 3 — Pilots (done, DRAFT)

**Deliverables**

- `reports/issues/2942404/SIMPLICITY.md` and `simplicity/` (full v2, region-only, MR !6112 comparisons).
- `reports/issues/3083103/SIMPLICITY.md` and `simplicity/` (candidate, MR !15692, August 6 comparisons).
- `reports/issues/2279111/SIMPLICITY.md`, `simplicity/` and `BRANCHES.md` (MR !16464 vs !16441).
- `reports/simplicity/CROSS-ISSUE.md` and `cross-issue.json`.
- Related form-error navigation profiles: #3557245, #3589057 and #3635418, with their shared investigation's measured
  verdict and the `SIMPLICITY.md` shape/cost comparison.
- Independent agent reviews in #2279111, #2942404 and #3083103's `simplicity/`.

**Acceptance:** the methodology identifies at least one evidence-bound simplification without weakening a test; the
pilot reports state what was not verified; nothing is posted or pushed.

**Cost:** three issue folders; no new environments were built for the pilots. The profiles reuse the recorded
patches and `envs/core.git`.

**Limitation:** #2279111's MR !16441 base replay was partial (one theme file is absent at the chosen base); the
report labels it. The form-error navigation issues #3557245, #3589057 and #3635418 had no patches in the Lab at the
pilot, so the cross-issue scan could not compare them.

## Phase 4 — Proportionate adoption (proposed)

### 4a. CI, warn-only

- Run `self-test` and the unit tests in the existing selftest job (already cheap).
- On a PR that changes a patch, generate a profile and upload it as an artifact. **Never fail on gates.**
- Fail only on a stale committed profile (`check`) or a broken schema.
- Cache the symbol index; no Docker, no browser, no test suite.

**Acceptance:** a PR review page links a profile artifact in under a minute of added CI time.

### 4b. Review queue

- List issues whose `review.status` is `not-run` and whose gates include a warning.
- A person picks one; an independent agent runs the packet; a person evaluates the findings.
- Do not auto-merge, auto-approve or auto-close.

**Cost:** one model review per selected issue. Measure it with the resource ledger; do not run it for every MR.

### 4c. Cross-issue graph integration

- Feed the cross-issue groups into the existing relationship workflow as candidates (not assertions).
- Require the evidence ladder and a named decision owner before a consolidation recommendation.
- Do not introduce a shared abstraction for one caller.

### 4d. Deeper analysis, only with demonstrated value

- Twig control-flow complexity (today only lines and variables).
- Query-count and payload measurement by reusing `measure-resources.mjs` rather than adding a new sampler.
- A trend view of complexity per module over time. Do not turn it into a league table or a score.

### 4e. Schema evolution

- Version the schema; additive changes only within a major version.
- Keep the profile usable when a field is absent; never reinterpret "unavailable" as zero.
- Add a migration note to `SIMPLICITY.md` when a field changes meaning.

## What is deliberately not planned

- A repository-wide complexity or line-count gate.
- An automatic "simplify this patch" agent that edits a merge request.
- A single quality score or ranking of contributors.
- Posting reviews to drupal.org or GitLab from the Lab.
- Replacing accessibility, security, performance or API-compatibility review.

## Dependencies and risks

| Risk | Mitigation |
|---|---|
| Approximate metrics are mistaken for a verdict | Every report says "approximate", "review trigger", "not a score". |
| A reviewer rubber-stamps the author | The packet and prompt require the eight alternatives and a named test per change. |
| A gate becomes an arbitrary threshold | Gates are relative shapes with documented triggers; change the gate and its docs together. |
| CI cost grows | Changed patches only; cache; no Docker/model/test suite. |
| Base drift makes a profile stale | `check` detects patch-hash mismatch; `problems[]` and `base_available` label partial replays. |
| A simplification weakens a contract | Subtractive testing is bounded, one change at a time, with the test named; no automatic deletion. |
| Cross-issue noise becomes duplicate closure | Groups are candidates; the existing relationship workflow and a maintainer decide. |
