# Subtractive testing: a bounded simplification workflow

**Status:** DRAFT and optional. Nothing in this workflow deletes code automatically.

Subtractive testing asks a narrow question about an existing, working candidate:

> If this production change were absent or smaller, which test would fail?

If the answer is "none", the code may be redundant **or** the test may be incomplete. Those are different findings
and both need evidence. A green run after a removal is not, by itself, permission to delete the code.

## 1. When to use it

Use it when a candidate is already working and reviewed enough to have a regression baseline, and when the profile
or the reviewer has identified a specific mechanism whose necessity is unclear. Typical candidates:

- a new helper whose name already exists in Core;
- a new public method with no external caller;
- a defensive branch with no test;
- a cache, observer, `WeakMap`/`WeakSet` or event listener whose lifecycle is not explained;
- two added helpers with similar bodies;
- a render-array key or template variable with no consumer.

Do **not** use it to re-litigate the whole design, to remove compatibility code that is hard to reproduce, or to
make a failing test pass.

## 2. The bounded workflow

1. **Establish the baseline.** Run the relevant tests on both sides and keep the result.

   ```bash
   node scripts/try-tests.mjs <slug> <tests...> \
     --report reports/issues/<nid>/simplicity/subtractive-baseline.md
   ```

   If the sites are not running, start only what the tests need. Do not re-run a full suite that already has
   valid evidence.

2. **Pick one logical change.** Use `node scripts/simplicity.mjs subtract-plan <slug> --write`; it ranks
   candidates by missing evidence, not by size.

3. **Create an isolated candidate.** Edit only the After checkout, then capture it:

   ```bash
   node scripts/capture-patch.mjs <slug> --name subtract-<id>
   ```

   The original imported patch is never modified. A simplification is a separate proposal with its own full patch
   and interdiff (`AGENTS.md` rule 17).

4. **Remove or simplify exactly one change.** Do not combine a helper removal with a state change.

5. **Rerun the same tests, on both sides.** Keep the run folder and its `results.json`; do not overwrite the
   original run.

6. **Check compatibility and the supported edge cases.** Read the issue brief and the related issues. A test suite
   that always runs in Stark, or with Inline Form Errors disabled, may not exercise the configuration the
   requirement is about.

7. **Compare the resulting implementation.** Use a fresh profile:

   ```bash
   node scripts/simplicity.mjs profile <slug> --write
   ```

8. **Retain the simplification only when justified.** Record the result in `review.json` under
   `subtractive.attempts`, then merge it:

   ```bash
   node scripts/simplicity.mjs profile <slug> --review review.json --write
   ```

## 3. What to record

Each attempt:

| Field | Meaning |
|---|---|
| `candidate` | Requirement id or mechanism name. |
| `change` | The one logical change removed or simplified. |
| `tests` | Exact test classes/commands and the run folder. |
| `result` | `failed-as-expected`, `passed` (no test caught it), `error`, or `not-run`. |
| `retained` | `true` only when the simplification is justified; `false` when reverted; `null` when undecided. |
| `reason` | Why the result does or does not prove redundancy. |

A `passed` result is **not** `retained: true`. It means the tests do not establish necessity. Investigate:

- Is the behaviour covered by an existing test outside the changed files?
- Is the test asserting a PHP array instead of the rendered DOM?
- Does the test switch theme/module configuration away from the supported case?
- Is the code defensive for a contract that the project does not test?
- Is the removal actually behaviour-preserving, or did the test not reach the branch?

## 4. Rules

- **Do not delete code merely because tests pass.** The tests may be incomplete.
- **Do not weaken or delete a test** to make a simpler implementation appear viable.
- **Do not remove required compatibility or error handling** merely because it is difficult to reproduce.
- **Do not modify the imported patch.** A simplification is a new proposal; the original stays byte for byte.
- **Do not push the experiment or post it upstream.**
- **Stop** when a candidate weakens a documented contract, accessibility behaviour, error handling or a tested
  edge case.
- **One change per attempt.** A combined removal cannot tell you which change mattered.

## 5. Worked candidate: #2942404

The consolidated proposal adds two module-level collections to `core/misc/message.js`:

- `defaultInstances = new WeakSet()` — marks instances that use the default system messages container.
- `landmarks = new WeakMap()` — records the role/label values Drupal assigned so cleanup can leave later changes
  by another script in place.

The subtractive question is not "is the landmark feature needed?" (the issue demonstrates it). It is:

> Are the two collections necessary, given the DOM already carries `data-drupal-messages-landmark` and the
> assigned values are constants?

Two experiments, one at a time:

1. Replace `defaultInstances.has(this)` with an instance property set in the constructor. Rerun the JS and
   functional tests. If they pass, the WeakSet was bookkeeping, not state with a lifecycle requirement.
2. Replace the `landmarks` WeakMap with the existing data attribute plus the constants (`role="region"`,
   `Drupal.t('System messages')`). Rerun the same tests. If they pass, the WeakMap duplicated information already
   in the DOM; if they fail, the test that fails is the evidence for keeping it.

Neither experiment is applied by this repository. The plan is recorded here and in
[`reports/issues/2942404/simplicity/subtract-plan.md`](../../reports/issues/2942404/simplicity/subtract-plan.md)
after generation.

## 6. Worked candidate: #3083103

The corrected candidate adds `public static function getErrorId(array $element)`. Search the patch: the calls are
`static::getErrorId()` and `FormErrorHandler::getErrorId()` inside the same class. No other production file calls
it. The experiment:

1. Change `public` to `protected` (or inline the two calls).
2. Rerun the unit and functional tests in the candidate's test patch.
3. If they pass, the public visibility was unnecessary surface. Record it as a reduction of public API, not as a
   behaviour change. If a test calls it directly, that test is evidence about the intended contract; evaluate it
   rather than weakening it.

## 7. Reporting

The `SIMPLICITY.md` section "Subtractive testing" lists the baseline, the candidates and the attempts. The review
JSON is the canonical record. A removal that is retained becomes a separate proposal with its own tests; it is
never folded silently into the original patch.
