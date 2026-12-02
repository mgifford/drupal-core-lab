# Subtractive testing plan: #2279111

> DRAFT plan. Nothing is deleted by this command. Run each experiment in an isolated candidate, rerun the relevant tests, and keep a simplification only when the evidence supports it.

## 1. Baseline

Establish the regression-test baseline before touching anything. Record the exact core commit, patch revision and test command. Existing evidence: _none found; run the relevant tests first._

## 2. Candidates (ranked by missing evidence, not by size)

| Id | Change | File | Why it is a candidate | Tests that mention it |
|---|---|---|---|---|
| R03 | method ElementInfoManager::buildInfo | core/lib/Drupal/Core/Render/ElementInfoManager.php | reviewer marked it unnecessary or speculative | core/tests/Drupal/Tests/Core/Form/FormBuilderTest.php, core/tests/Drupal/Tests/Core/Form/FormStateDecoratorBaseTest.php, core/tests/Drupal/Tests/Core/Render/ElementInfoManagerTest.php |


A candidate is **not** a recommendation to delete. It is a question: is this change necessary, and which test proves it?

### Reviewer's candidate experiments

| Candidate | Change | Tests | Result | Retained? | Reason |
|---|---|---|---|---|---|
| R03 | Remove ElementInfoManager.php:125 and the ElementInfoManagerTest hunks | the four kernel classes above | not-run | ? | Expected: all pass except the added #labelable expectations; the line is redundant, not the tests. |
| R04 | Restore the base isset($element['#markup']) wrapper condition | the same tests plus password_confirm markup | not-run | ? | Expected: item assertions unchanged; password_confirm regains its wrapper id. |

## 3. Bounded workflow

1. Establish the baseline: `node scripts/try-tests.mjs <slug> <tests...> --report reports/issues/<nid>/simplicity/subtractive-baseline.md`.
2. Pick **one** logical change from the table above.
3. Make an isolated candidate: edit only the After checkout, then `node scripts/capture-patch.mjs <slug> --name subtract-<id>`.
4. Rerun the same tests on both sides. Keep the run evidence.
5. Check compatibility and the supported edge cases in the issue brief before believing a green run.
6. Compare the candidate with the original. Record the result in the review JSON under `subtractive.attempts`.
7. Keep the simplification only when it is justified; otherwise revert the experiment.
8. If removing a supposedly essential change produces no test failure, investigate whether the code is redundant **or** the tests are incomplete. Do not conclude either without evidence.

## 4. Stop conditions and rules

- Stop when a candidate weakens a documented contract, accessibility behaviour, error handling or a tested edge case.
- Do not delete code merely because tests pass.
- Do not weaken or delete a test to make a simpler implementation appear viable.
- Do not push the experiment, modify the imported patch, or post it upstream.
- A simplification is a separate proposal with its own full patch and interdiff (`AGENTS.md` rule 17).
