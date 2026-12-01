# Subtractive testing plan: #2942404

> DRAFT plan. Nothing is deleted by this command. Run each experiment in an isolated candidate, rerun the relevant tests, and keep a simplification only when the evidence supports it.

## 1. Baseline

Establish the regression-test baseline before touching anything. Record the exact core commit, patch revision and test command. Existing evidence: [playwright 2026-11-26T03-33-47-385Z-chromium-light-1280x900](playwright/2026-11-26T03-33-47-385Z-chromium-light-1280x900/results.json), [playwright 2026-11-25T23-27-54-093Z-chromium-light-1280x900](playwright/2026-11-25T23-27-54-093Z-chromium-light-1280x900/results.json), [playwright 2026-11-26T00-41-15-177Z-chromium-light-1280x900](playwright/2026-11-26T00-41-15-177Z-chromium-light-1280x900/results.json), [playwright 2026-11-26T00-26-06-562Z-chromium-light-1280x900](playwright/2026-11-26T00-26-06-562Z-chromium-light-1280x900/results.json)

## 2. Candidates (ranked by missing evidence, not by size)

| Id | Change | File | Why it is a candidate | Tests that mention it |
|---|---|---|---|---|
| R01 | arrow addLandmark | core/misc/message.js | no changed test names this symbol in the patch | none in the changed tests |
| R02 | arrow removeLandmark | core/misc/message.js | no changed test names this symbol in the patch | none in the changed tests |
| R03 | arrow updateLandmark | core/misc/message.js | no changed test names this symbol in the patch | none in the changed tests |


A candidate is **not** a recommendation to delete. It is a question: is this change necessary, and which test proves it?

### Reviewer's candidate experiments

| Candidate | Change | Tests | Result | Retained? | Reason |
|---|---|---|---|---|---|
| R01-R03 + WeakSet/WeakMap | Remove the JS lifecycle, both collections, the test-theme hunk and the new lifecycle tests; keep the Twig region and server assertions | the five suites above | not-run | ? | Expected: JsMessageTest lifecycle methods and MessageCommandTest region additions fail; MessageLandmarkTest server assertions, BigPipeMessagesTest and BigPipeTest pass. Not a weakening of issue coverage if the JS goal is deferred. |
| WeakSet | Replace defaultInstances with an instance property | JsMessageTest, MessageLandmarkTest, MessageCommandTest, BigPipeMessagesTest | not-run | ? | Expected: no test fails; the WeakSet is bookkeeping, not lifecycle state. |
| WeakMap | Store the assigned label on the element (or compare the constant) and drop the module-level map | JsMessageTest, MessageLandmarkTest | not-run | ? | Expected: only testLandmarkNameChange fails; that test is the sole evidence for the WeakMap. |
| isMessage/.messages detection | Use container.querySelector('[data-drupal-message-id]') | JsMessageTest, MessageLandmarkTest | not-run | ? | Expected: no test fails, including testMessageDetection; the .messages branch is only needed for a no-region server container that no core test constructs. |
| :scope wrapper query | Delete the :scope > .messages__wrapper branch and rely on firstElementChild | the five suites | not-run | ? | Expected: no test fails; every core .messages__wrapper is the first child. |
| R05-R08 | Remove the Twig region | MessageLandmarkTest, BigPipeMessagesTest, BigPipeTest | not-run | ? | Expected: server-region assertions and the BigPipe fixture fail; this is the demonstrated requirement and must stay. |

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
