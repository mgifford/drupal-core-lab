# Simplicity and maintainability review methodology

**Status:** DRAFT. Use with [the overview](../SIMPLICITY.md), [the metrics guide](02-metrics.md), [the gates](03-gates.md)
and [the review prompt](../../prompts/simplicity-review.md).

## 1. The principle

For every proposal, ask:

> What is the simplest implementation that meets the demonstrated requirements, preserves existing contracts and
> remains robust under regression testing?

The implementation should:

1. **Solve the demonstrated problem.** Not a related problem, not a future problem.
2. **Preserve existing behaviour.** Public APIs, render arrays, theme variables, JavaScript behaviour, supported
   configurations, error handling and accessibility.
3. **Reuse existing functionality.** Core APIs, helpers, lifecycle mechanisms, markup and tests.
4. **Introduce the fewest necessary concepts.** Each new class, service, hook, render key, template variable,
   behaviour, cache or state mechanism is a maintenance obligation.
5. **Minimise maintenance obligations.** Including tests, performance budgets, theme overrides and documentation
   that must change with the code.
6. **Remain understandable to future contributors.** Explicit and readable beats clever and short.

**Do not equate simplicity with brevity.** A shorter ternary that hides the decision is worse than an explicit
branch. A smaller patch that weakens a contract is not simpler; it moves cost to every site that relies on the
contract. Follow Drupal core's current coding standards and repository instructions.

## 2. Reuse the Lab's infrastructure

Do not create an independent review system. The mapping:

| Need | Use | Do not |
|---|---|---|
| MR intake | `scripts/issue-intake.mjs fetch`, `scripts/issue-status.mjs --write` | Re-fetch or paraphrase the thread by hand. |
| Patch extraction | `tools/compare/setup.mjs`, `scripts/capture-patch.mjs`, `branches/*.patch` | Reconstruct a patch from a mutable `.diff` URL. |
| Source comparison | `envs/core.git` at the declared commit, `tools/compare/diff.mjs`, `scripts/code-map.mjs` | Judge a function from a hunk alone. |
| Regression testing | `scripts/try-tests.mjs`, core's PHPUnit, existing `playwright/*/results.json` | Claim a run that did not happen. |
| Issue relationships | `intake/BRIEF.md`, the Lab's cross-issue research notes, `scripts/simplicity.mjs cross-issue` | Turn similarity into a duplicate decision. |
| Resource accounting | `scripts/measure-resources.mjs`, the resource ledger, `resources/*.json` | Re-run an expensive measurement because it is easier than reading. |
| Evidence generation | `reports/issues/<nid>/` and its `README.md` | Write to a parallel evidence tree. |
| Static analysis | `scripts/lint.mjs` (core's PHPCS/PHPStan/ESLint/Stylelint) | Reimplement a linter inside the profiler. |
| Browser evidence | `tools/playwright/`, `tools/a11y-mcp/`, `tree-diff.mjs` | Treat a static profile as accessibility evidence. |

The profiler is a **review trigger and evidence organiser**, not a second linter or a second test runner.

## 3. Generate a complexity profile

Compare unmodified Core with the proposal. Where practical, collect:

- production lines added and removed;
- test lines added and removed;
- production files modified;
- functions, methods and classes introduced;
- cyclomatic complexity, cognitive complexity and nesting depth;
- new public APIs;
- new dependencies;
- additional state;
- additional recursive traversals;
- repeated DOM queries;
- duplicated logic;
- raw and optimised asset sizes;
- relevant runtime and memory measurements.

The machine-readable form is [`schemas/simplicity-profile.schema.json`](../../schemas/simplicity-profile.schema.json).
The implementation is `scripts/simplicity.mjs`, built from pure modules in `tools/simplicity/`.

Rules:

- **Baseline and candidate are separate.** A changed function shows before → after. An added function shows the
  candidate only and is labelled added.
- **Unavailable is not zero.** If a base file cannot be replayed, the profile says `base_available: false` and the
  affected functions are patch-only. If an optimised asset size cannot be measured, it says `not-measured`.
- **Approximations are labelled.** Complexity is counted from masked source; it is not a PHPStan or SonarQube
  result. Do not compare PHP and JavaScript numbers as if they were the same scale.
- **No overall score.** Metrics are never combined into a single number. A score would hide the trade-off the
  review exists to expose.
- **No arbitrary maximum.** No universal line count or complexity threshold decides the outcome.

## 4. Establish a requirements-to-code mapping

For every significant production change, identify the requirement it satisfies and classify it:

- **Essential functionality** — the demonstrated problem cannot be solved without it.
- **Backward compatibility** — an existing contract must keep working.
- **Regression prevention** — it preserves behaviour that would otherwise break.
- **Error handling** — it handles a supported failure or edge case.
- **Performance optimisation** — it measurably improves a resource that matters.
- **Refactoring** — it moves or restructures without changing behaviour.
- **Speculative functionality** — no demonstrated current consumer.
- **Unrelated cleanup** — it is not required by this problem.
- **Unclassified** — no judgement yet; a prompt to look, not a finding.

For each change record:

- the requirement (quote the issue, a test or a documented contract);
- the evidence that it is necessary;
- whether it is necessary **for this problem**.

A change with no demonstrated purpose is a finding. "It is defensive", "it might be useful" or "it matches the
pattern" is not a purpose unless the pattern is itself a contract.

**Defensive code.** Ask whether the guarded edge case is part of the supported API contract. If it is, keeping it
can be correct even when reproducing it is hard. If it is not, explain why it is needed now. Do not remove
required compatibility or error handling merely because it is difficult to reproduce.

## 5. Require consideration of simpler alternatives

Before accepting a non-trivial implementation, investigate and record all eight:

1. Can the problem be solved using an existing Core API?
2. Can it be solved by changing existing markup?
3. Can it be solved within an existing function?
4. Can an existing lifecycle mechanism be reused (render pipeline, preprocess, validation, AJAX command, messenger,
   theme hook, library attachment, cache metadata, event subscriber, `once()`)?
5. Can additional state be avoided (derive it, pass it, keep it in the existing structure)?
6. Can additional traversal be avoided (one pass, reuse the element array or the existing query result)?
7. Can existing helpers replace new helpers?
8. Can the scope be reduced without leaving the original problem unresolved?

Compare **credible** alternatives. Do not invent a strawman to satisfy the requirement. "No credible simpler
alternative" is a valid result when it is evidenced. Record why the selected implementation is preferable, not
merely that it was selected.

## 6. Review architectural complexity

Pay particular attention to newly introduced:

- recursive functions;
- state management;
- event listeners;
- mutation observers;
- caches;
- `WeakMap` and `WeakSet`;
- services;
- public helper methods;
- render-array transformations;
- template variables;
- JavaScript behaviours;
- cross-module dependencies.

These mechanisms are not inherently undesirable. Require, for each:

- why it is necessary;
- why a simpler existing mechanism is insufficient;
- its lifecycle (created, replaced, cleaned up, AJAX/BigPipe);
- what happens when it runs twice, zero times, or after a partial replacement;
- which test covers that behaviour.

The absence of a justification is the finding, not the mechanism itself.

## 7. Introduce subtractive testing

An optional, bounded workflow for an existing working candidate:

1. Establish the regression-test baseline.
2. Identify potentially redundant production changes.
3. Create an isolated simplification candidate.
4. Remove or simplify **one** logical change.
5. Rerun the relevant tests.
6. Check compatibility and the supported edge cases.
7. Compare the resulting implementation.
8. Retain the simplification only when justified.

Record which test establishes that a particular functionality is necessary. If removing a supposedly essential
change produces no failure, investigate whether the code is redundant **or** the tests are incomplete.

Do not automatically delete code because tests pass. Do not weaken tests to make a simpler implementation appear
viable. The full procedure and commands are in [04-subtractive-testing.md](04-subtractive-testing.md).

## 8. Integrate cross-issue analysis

Use the developing relationship and compatibility capabilities to identify:

- multiple MRs introducing similar helpers;
- repeated solutions to the same architectural problem;
- overlapping traversals;
- competing approaches to state management;
- redundant regression tests;
- an existing fix that makes another proposal unnecessary.

Recommend consolidation only where the evidence supports it. A shared abstraction needs **demonstrated consumers
with compatible requirements**. Do not introduce a speculative abstraction for hypothetical future use. The
command and its limits are in [05-cross-issue.md](05-cross-issue.md).

## 9. Establish an independent review stage

Where an agent has implemented a solution, perform a separate review focused on simplification. The reviewer
challenges the implementation rather than confirming the original agent's decisions.

Provide the reviewer with:

- the original issue requirements;
- the current Core implementation;
- the proposed diff;
- the regression tests;
- the relevant compatibility requirements;
- related issues;
- the existing complexity measurements.

The packet command assembles exactly this:

```bash
node scripts/simplicity.mjs packet <slug> --write
```

Ask the reviewer to identify the simplest viable alternative, record findings with evidence, and fill the
requirements and alternatives. **Do not modify the implementation until the review findings have been evaluated.**
The reviewer returns a `review.json` that is merged, not applied to the code:

```bash
node scripts/simplicity.mjs profile <slug> --review <review.json> --write
```

See [06-review-stage.md](06-review-stage.md) and the reusable prompt.

## 10. Generate a simplicity report

For each relevant issue, produce a concise `SIMPLICITY.md` or integrate equivalent information into the existing
canonical report. Include:

- baseline complexity;
- candidate complexity;
- significant new abstractions;
- existing mechanisms reused;
- alternative approaches considered;
- unnecessary changes removed;
- remaining complexity and its justification;
- regression-test results;
- performance implications;
- unresolved risks.

The profiler writes `reports/issues/<nid>/SIMPLICITY.md` and
`reports/issues/<nid>/simplicity/profile.json`. The viewer exposes the latest profile through its Simplicity panel.
The machine-readable profile is the canonical data; the Markdown is its readable projection.

## 11. Introduce proportionate review gates

Use deterministic warnings to identify potentially excessive complexity. Examples:

- a small markup defect introduces a large JavaScript implementation;
- a local bug fix introduces a new public API;
- multiple new helpers duplicate existing Core functionality;
- a patch adds a full-form or DOM traversal;
- asset size increases substantially;
- several unrelated components are modified;
- a new render-array key or template variable appears without a consumer;
- new state, cache, observer or recursion appears without a lifecycle answer.

These warnings trigger **review**, not automatic rejection. A complex problem may legitimately require a complex
solution. Do not impose arbitrary maximum line counts or complexity thresholds across all issues. The catalogue is
in [03-gates.md](03-gates.md).

## 12. Evaluate resource implications

Reuse the Lab's resource accounting. Where relevant, measure:

- runtime impact;
- browser processing;
- database queries;
- memory consumption;
- network payload;
- additional dependencies;
- AI token consumption required to develop and review the solution.

Consider the long-term operational cost for the sites that ship the code, not only the cost of developing the
patch. Avoid expensive repeated evaluations while cached evidence remains valid. The profiler reads the latest
`resources/*.json` and never triggers a new measurement. See [07-resource-cost.md](07-resource-cost.md).

## 13. Pilot the methodology

Use existing investigations as initial examples:

- **#2279111** — Form API `item` elements should not use the `for` attribute;
- **#2942404** — system messages landmarks;
- **#3083103** — programmatic error associations;
- the related form-error navigation issues (#2848307, #3557245, #3589057, #3635418).

Compare existing proposals before creating new implementations. Determine whether the methodology identifies
meaningful simplifications while preserving tested behaviour. Results: [09-pilot.md](09-pilot.md).

## 14. Roles and definition of done

| Role | Responsibility |
|---|---|
| Author / implementing agent | Produces the candidate and states its requirements. Does not mark its own review complete. |
| Profiler (`scripts/simplicity.mjs`) | Produces deterministic metrics, gates, requirements skeleton and packet. Makes no judgement. |
| Independent reviewer | Challenges the implementation, fills requirements/alternatives, records findings and a verdict. Does not edit code. |
| Person | Reviews the evidence, decides what to share, and is the only one who posts to drupal.org or pushes a branch. |

A review is done when:

- every significant production change has a category, purpose and necessity judgement;
- all eight alternative questions have a credible answer or a reason why none exists;
- each new architectural mechanism has a justification and a lifecycle answer;
- the test that makes each functional change necessary is named;
- remaining complexity is stated with justification;
- resource implications are measured or the gap is named;
- the verdict and the simplest viable alternative are recorded;
- nothing was modified, pushed or posted by the reviewer.

## Non-goals

- Ranking merge requests against each other.
- Deciding whether a bug is real (the Lab's Before/After evidence does that).
- Replacing accessibility, security, performance or API-compatibility review.
- Automatically closing issues, deleting code or rewriting patches.
- Enforcing one architecture across Core.
