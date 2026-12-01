# Simplicity and maintainability review

**Status:** DRAFT methodology and working tooling. Pilots are evidence, not upstream reviews. Nothing here posts to
drupal.org, pushes a branch, or deletes code automatically.

The Lab already reproduces a bug, applies a proposal and compares the result. This extension asks a further
question about the proposal itself:

> **What is the simplest implementation that meets the demonstrated requirements, preserves existing contracts and
> remains robust under regression testing?**

It is not a style review and it is not a score. It produces a **complexity profile**, a **requirements-to-code
mapping**, a **subtractive-testing plan** and an **independent review packet** for one merge request or lab
proposal. Warnings trigger a review; they never reject a change.

## The principle

Every implementation should:

1. Solve the demonstrated problem.
2. Preserve existing behaviour.
3. Reuse existing functionality.
4. Introduce the fewest necessary concepts.
5. Minimise maintenance obligations.
6. Remain understandable to future contributors.

**Simplicity is not brevity.** Readable explicit code may be preferable to a shorter expression that hides intent.
Drupal core's current coding standards and repository instructions still apply.

## Quick start

```bash
node scripts/simplicity.mjs profile <slug|nid> --write      # SIMPLICITY.md + simplicity/profile.json
node scripts/simplicity.mjs packet <slug|nid> --write       # simplicity/review-packet.md for an independent reviewer
node scripts/simplicity.mjs subtract-plan <slug|nid> --write # bounded simplification candidates
node scripts/simplicity.mjs cross-issue --write             # shared helpers/mechanisms across recorded patches
node scripts/simplicity.mjs check <slug|nid>                # is the saved profile stale for these patches?
node scripts/simplicity.mjs self-test                       # deterministic parser, metric and schema checks
```

A patch with no variant:

```bash
node scripts/simplicity.mjs profile \
  --patch=reports/issues/3083103/branches/3083103-candidate-describedby.patch \
  --issue=3083103 --base-commit=0387fb948f786bc344a5cc54aa0d98b8f552e378 --write
```

The profiler makes **no model call, no network request and no site build**. It reads the patch stack, replays it
in memory against the declared base, and reuses the Lab's existing evidence and resource accounting.

## What was built, and what already existed

| Capability | Existing Lab mechanism | How the simplicity work reuses it |
|---|---|---|
| MR intake | `scripts/issue-intake.mjs`, `scripts/issue-status.mjs` | Reads `reports/issues/<nid>/intake/BRIEF.md`, `status.json`, related issues and review-thread gaps. |
| Patch extraction | `tools/compare/setup.mjs`, `scripts/capture-patch.mjs` | Profiles the same `branches/*.patch` and variant patch stacks; never re-fetches or rewrites them. |
| Source comparison | `tools/compare/diff.mjs`, `scripts/code-map.mjs` | Base files come from `envs/core.git` at the declared commit; the profile replays the patch in memory. |
| Regression testing | `scripts/try-tests.mjs`, PHPUnit evidence | Links existing test evidence; the subtractive plan names the tests that establish necessity. |
| Issue relationships | `scripts/issue-intake.mjs` and the Lab's cross-issue research notes, where present | Cross-issue scan groups shared helpers/selectors/state mechanisms across recorded patches. |
| Resource accounting | `scripts/measure-resources.mjs`, `scripts/resource*.mjs` | Reads the latest `reports/issues/<nid>/resources/` measurement; never re-runs it. |
| Evidence generation | `reports/issues/<nid>/`, `scripts/run-readmes.mjs` | Writes `SIMPLICITY.md` and `simplicity/` beside the canonical report; DRAFT by construction. |
| Static analysis | `scripts/lint.mjs` (core's PHPCS/PHPStan/ESLint) | Does not duplicate it: the profile is a coarse review trigger; lint remains the code-quality gate. |

## The workflow

1. **Profile** the candidate against its declared base. Record what changed, where, and the approximate
   complexity. Mark unavailable measurements as unavailable.
2. **Map** each significant production change to a requirement and a category. Defensive code is kept when the
   guarded case is part of the supported contract.
3. **Challenge** the implementation with the eight alternative questions and the architectural-mechanism
   questions.
4. **Review independently.** The packet gives a reviewer the issue, the base, the diff, the tests, the related
   issues and the metrics. The reviewer records findings and a verdict in `review.json`.
5. **Subtract only with evidence.** Optional and bounded: remove one logical change, rerun the relevant tests,
   record which test made it necessary. Never delete merely because a test passes.
6. **Report** the baseline, candidate, alternatives, reused mechanisms, removed changes, remaining complexity,
   tests, resource implications and unresolved risks.
7. **Gate proportionately.** A relative shape (small markup, large JS; local fix, new public API; several
   components; new traversal) triggers a review. No universal maximum line count or complexity threshold.

## Deliverables

| Deliverable | Where |
|---|---|
| Simplicity-review methodology | this file; [`simplicity/01-methodology.md`](simplicity/01-methodology.md) |
| Reusable agent review prompt | [`prompts/simplicity-review.md`](../prompts/simplicity-review.md) |
| Complexity measurement schema | [`schemas/simplicity-profile.schema.json`](../schemas/simplicity-profile.schema.json); [`simplicity/02-metrics.md`](simplicity/02-metrics.md) |
| Integration with MR review workflows | `scripts/simplicity.mjs`; [`simplicity/06-review-stage.md`](simplicity/06-review-stage.md); the viewer's Simplicity panel |
| Example simplicity reports | [`reports/issues/2942404/SIMPLICITY.md`](../reports/issues/2942404/SIMPLICITY.md), [`reports/issues/3083103/SIMPLICITY.md`](../reports/issues/3083103/SIMPLICITY.md), [`reports/issues/2279111/SIMPLICITY.md`](../reports/issues/2279111/SIMPLICITY.md); related form-error navigation: [`#3557245`](../reports/issues/3557245/SIMPLICITY.md), [`#3589057`](../reports/issues/3589057/SIMPLICITY.md), [`#3635418`](../reports/issues/3635418/SIMPLICITY.md) |
| Proportionate CI recommendations | [`simplicity/03-gates.md`](simplicity/03-gates.md) |
| Resource-cost assessment | [`simplicity/07-resource-cost.md`](simplicity/07-resource-cost.md) |
| Phased implementation plan | [`simplicity/08-implementation-plan.md`](simplicity/08-implementation-plan.md) |
| Pilot comparison | [`simplicity/09-pilot.md`](simplicity/09-pilot.md) |
| Subtractive testing | [`simplicity/04-subtractive-testing.md`](simplicity/04-subtractive-testing.md) |
| Cross-issue analysis | [`simplicity/05-cross-issue.md`](simplicity/05-cross-issue.md) |

## Pilot headlines

These are provisional and AI-assisted; see the pilot document and each `SIMPLICITY.md` for evidence.

- **#2942404 (system messages):** the consolidated proposal adds 184 production lines (160 JavaScript), three new
  JS helpers, a `WeakMap` and a `WeakSet`, and 4,869 raw JS bytes (+57.8%) to maintain a landmark. A Twig-only
  variant adds 18 lines and no JavaScript. The JS lifecycle is justified only for containers created after load;
  the two Weak collections look replaceable by the existing ownership data attribute and an instance property.
  The independent review reached the same conclusion (`simpler-viable`): the issue's proposed resolution is Twig-only,
  so the JS lifecycle is a separately justified enhancement.
- **#3083103 (programmatic error association):** the corrected candidate is 172 production lines and 532 test
  lines. It adds a **public** static `getErrorId()` that is only used inside the class. Making it non-public is a
  concrete reduction of public surface; the remainder needs the reviewer's evidence about `#error_id` state.
- **#2279111 (non-labelable item elements):** the newer MR !16464 is smaller than !16441 in production lines
  (41 vs 62) with fewer changed test files (4 vs 10), and introduces one new render contract (`#labelable`) and a
  `tag` template variable. The profile flags the new render contract; each theme override still needs a consumer.

In the related form-error navigation cluster, the same method makes the contrast explicit: #3635418 is a two-line
`errorElement()` fix with 75 test lines, #3557245 is a four-line rendered-id fix with a truthiness bug, and #3589057
adds a 40-line parent-widget helper that targets an unprinted id and regresses the file widget. The evidence does
not justify a shared abstraction there.

The methodology found these without reading the whole thread into a model: the deterministic profile selected the
places to read. It did **not** prove a bug or verify accessibility. A person still reviews every report.

## What this is not

- **Not a quality score.** Metrics are separate comparisons. There is deliberately no combined number.
- **Not an automatic rejector.** A gate is a review trigger. A complex problem may require a complex solution.
- **Not an automatic deleter.** The subtractive workflow is optional, bounded and recorded.
- **Not a replacement for tests, lint or a person.** It reuses their evidence and links it.
- **Not an upstream review.** Nothing is posted or pushed. A human decides what, if anything, to share.

## Evidence status

- The parser, complexity counts and gates have deterministic self-tests (`node scripts/simplicity.mjs self-test`;
  `tests/lab/simplicity.test.mjs`).
- The pilot profiles are generated from pinned patches and recorded base commits. Their issue metadata and
  resource links come from the Lab's intake and evidence folders.
- The pilot **review findings** are DRAFT until a person reviews them. The independent agent reviews are recorded
  separately and are not a substitute for a maintainer's judgement.
- Real browser, screen-reader and keyboard passes are not part of this tool. The methodology links to the Lab's
  existing evidence instead of duplicating it.
