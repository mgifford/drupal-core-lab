# Subtractive testing plan: #3083103

> DRAFT plan. Nothing is deleted by this command. Run each experiment in an isolated candidate, rerun the relevant tests, and keep a simplification only when the evidence supports it.

## 1. Baseline

Establish the regression-test baseline before touching anything. Record the exact core commit, patch revision and test command. Existing evidence: [playwright 2026-11-26T06-49-21-012Z-chromium-light-1280x900](playwright/2026-11-26T06-49-21-012Z-chromium-light-1280x900/results.json), [playwright 2026-11-26T06-47-46-613Z-chromium-light-1280x900](playwright/2026-11-26T06-47-46-613Z-chromium-light-1280x900/results.json)

## 2. Candidates (ranked by missing evidence, not by size)

| Id | Change | File | Why it is a candidate | Tests that mention it |
|---|---|---|---|---|
| R01 | method FormErrorHandler::getErrorId | core/lib/Drupal/Core/Form/FormErrorHandler.php | reviewer marked it unnecessary or speculative | core/modules/inline_form_errors/tests/src/Unit/FormErrorHandlerTest.php (added line) |
| R03 | method FormErrorHandler::isInsideTable | core/lib/Drupal/Core/Form/FormErrorHandler.php | no changed test names this symbol in the patch | none in the changed tests |
| R08 | file-level code core/modules/inline_form_errors/src/FormErrorHandler.php | core/modules/inline_form_errors/src/FormErrorHandler.php | no changed test names this symbol in the patch | none in the changed tests |


A candidate is **not** a recommendation to delete. It is a question: is this change necessary, and which test proves it?

### Reviewer's candidate experiments

| Candidate | Change | Tests | Result | Retained? | Reason |
|---|---|---|---|---|---|
| R08 | Revert the IFE remaining-errors loop to $this->messenger->addError($error) | the four suites above | not-run | ? | Expected: no failure (no test reaches it; unit tests disable IFE) and the duplicate-id finding disappears. |
| R01 | Make getErrorId private, replace the setErrors fallback with #error_id only | FormErrorHandlerTest, ErrorAssociationTest | not-run | ? | Expected: no failure after rewriting testErrorIdResolution through handleFormErrors(); removes the public API. |
| R03 | Delete isInsideTable() | ErrorAssociationTest::testTablesDoNotGetAnAssociation | not-run | ? | Expected: no failure; the #type check alone meets the tested requirement. |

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
