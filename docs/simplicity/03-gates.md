# Proportionate review gates and CI checks

**Status:** DRAFT. Gates are review triggers, not failures. There is no universal maximum line count or complexity
threshold.

## 1. Why gates, and why not thresholds

A merge request can be locally reasonable and still add a disproportionate mechanism: a four-line template fix
that brings a 200-line observer, a local bug fix that adds a public API, or three components changed for one
symptom. No absolute line limit detects that; the shape of the change does.

Each gate below is a **deterministic predicate over the profile**. It names what fired, why, and what to examine.
It never rejects, scores or ranks. A complex problem may legitimately fire several gates.

## 2. Catalogue

| Gate | Severity | Trigger | What the review should establish |
|---|---|---|---|
| `markup-defect-large-js` | warning | Twig production additions ≤ 15 **and** JS production additions ≥ 60 | Whether existing markup, an existing behavior or a server-side fix solves the problem; why the JS lifecycle is required. |
| `new-js-implementation` | warning | JS additions ≥ 80 **and** ≥ 2 new JS functions/arrows/methods | The lifecycle, ownership, cleanup, and which tests exercise it. |
| `local-fix-new-public-api` | warning | Production files ≤ 3 **and** any new public API item | Whether an existing API can serve the requirement; whether the visibility is required by a consumer. |
| `duplicate-helper-candidate` | warning | An added function/method name matches a Core symbol in another file | Override, reusable helper, or genuine duplicate. A name match is not proof. |
| `internal-duplication` | warning | Two added bodies ≥ 20 tokens with similarity ≥ 0.60 | Whether they are one helper with two callers. |
| `new-dom-traversal` | warning | ≥ 3 added DOM query calls | Whether one traversal can serve the requirement; whether a query result can be reused. |
| `repeated-dom-query` | info | The same selector is added more than once | Whether the second query is necessary after a DOM change. |
| `asset-size-increase` | warning | Known raw asset delta ≥ 10 KiB **or** ≥ 25% | Whether the growth is required; the optimised size and the network effect. |
| `optimized-asset-unmeasured` | info | Changed assets have no measured optimised size | Measure before quoting a performance effect; do not infer payload from source bytes. |
| `unrelated-components` | warning | Production changes touch ≥ 3 top-level components | Whether each component is required; whether unrelated cleanup is bundled. |
| `new-state-mechanism` | warning | New `WeakMap`, `WeakSet`, `MutationObserver`, listener, cache or static state | Why the mechanism is necessary, its lifecycle, and its cleanup. |
| `additional-state` | info | A new class property is declared | Whether the value can be derived or passed. |
| `new-recursion` | warning | An added function calls itself, or a changed one becomes recursive | Termination, depth limits, and whether an existing traversal does this. |
| `production-without-tests` | warning | Production additions ≥ 20 **and** test additions = 0 | Which existing test covers it, or a new test. |
| `defensive-code-unproven` | info | A significant change is classed as error handling **and** no test lines are added | Whether the guarded case is in the supported contract and recorded by a test. |
| `requirements-unmapped` | warning | Every significant production change has `mapped: false` | Complete the requirements table before accepting the implementation. This is a workflow gate, not a claim of speculation. |
| `generated-css-missing` | warning | A `.pcss.css` changed and no `.css` companion is in the patch | Core CI fails a merge request whose compiled CSS does not match its source. Use `scripts/css-build.mjs`. |
| `dependency-added` | warning | A Composer/npm/module/library dependency is added | The maintenance obligation and the demonstrated consumer. |
| `new-public-surface` | info | A service, route, library or behavior is added | A demonstrated consumer and a test for each. |
| `new-render-contract` | warning | A new non-standard `#` render key, Twig `set` variable or macro | The consumer, the default, the backward-compatibility statement and the test. Render keys and template variables are relied on by themes and modules. |
| `removal-without-test` | info | Production removals ≥ 20 **and** test additions = 0 | Which existing test covers the removed behaviour, or that the removal is intentional. |

Thresholds in this table are **relative and deliberately low**: they are cheap ways to find the interesting
places. They are not quality bars. Do not copy them into a repository-wide policy.

## 3. Interpreting a gate

1. Read the gate's evidence in `profile.json`; do not act on the one-line detail alone.
2. Read the named source and test.
3. Ask the requirement question: what demonstrated problem does this mechanism solve?
4. Record a finding or an explicit "justified" answer. A gate can fire and be justified.
5. If a gate is consistently noise, change the gate and its documentation together; do not silently suppress it.

## 4. CI recommendations

The aim is **proportionate** CI: cheap, deterministic, changed-files only, and never a second full test suite.

### Recommended (low cost, safe)

- **Run the deterministic self-tests** in the existing `selftest` job:
  `node scripts/simplicity.mjs self-test` and `node --test tests/lab/simplicity.test.mjs`.
- **On a pull request that changes `reports/issues/*/branches/*.patch`**, generate a profile for the changed
  patches and upload `profile.json` + `SIMPLICITY.md` as an artifact. **Do not fail on warnings.**
- **Fail only on a stale committed profile**: `node scripts/simplicity.mjs check <slug>` exits 1 when a patch hash
  no longer matches the saved profile. That is a factual inconsistency, not a style judgement.
- **Cache** the Core symbol index (`.lab-cache/simplicity/symbols-*.json`) and the base files; the profiler is
  already offline and deterministic.
- **Never** run a browser, a DDEV build or `measure-resources.mjs` in this job. Reuse the existing test/resource
  jobs and their artifacts.

### Optional (higher value, higher cost)

- A scheduled **cross-issue** job (`cross-issue --write --since-days=30`) that opens a report, not a failure.
- A **dashboard** entry in the viewer showing the latest profile and gates for the current issue.
- A **review queue** for profiles whose `review.status` is `not-run`: a human or an independent agent reviews them.

### Not recommended

- A repository-wide maximum complexity or line count.
- Failing a merge request because a gate fired.
- Re-running the full test suite to compute complexity.
- Sending issue or patch content to a model in CI without an explicit, documented decision.
- Comparing profiles across different languages or different core bases as if the numbers were absolute.

## 5. Example workflow (not enabled by default)

```yaml
name: simplicity-profile
on:
  pull_request:
    paths:
      - 'reports/issues/*/branches/*.patch'
      - 'tools/simplicity/**'
      - 'scripts/simplicity.mjs'
      - 'schemas/simplicity-profile.schema.json'
jobs:
  profile:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-node@v4
        with: { node-version: '22' }
      - run: node scripts/simplicity.mjs self-test
      - run: node --test tests/lab/simplicity.test.mjs
      # Optional: profile one registered variant. Never fail on gates.
      # - run: node scripts/simplicity.mjs profile <slug> --write
      # - uses: actions/upload-artifact@v4
      #   with: { name: simplicity-profile, path: reports/issues/<nid>/simplicity/ }
```

The workflow is intentionally **not** enabled in this repository yet: the pilot profiles use local base commits
and are not part of every pull request. The phased plan in
[08-implementation-plan.md](08-implementation-plan.md) says when to enable it.

## 6. Reviewer response template

For each fired gate, answer one of:

- **Justified** — the mechanism is required by requirement `R0n`, and test `T` establishes it. (Record the answer.)
- **Simplify** — alternative `A1` meets the same requirement with less state/traversal/API. (Record the
  subtractive experiment.)
- **Follow-up** — not required for this problem; split it into a separate issue/MR with its own requirement and
  test. (Do not delete it silently.)
- **Gate is wrong** — the predicate misread this change. Record why, and adjust the gate and its documentation.

A gate with no answer is unfinished review, not a pass.
