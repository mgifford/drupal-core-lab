# Process benchmark for Drupal Core Lab investigations

This benchmark records how an issue is investigated, where time and resources go, and what causes repeated work. It complements `scripts/measure-resources.mjs`, which measures paired-site requests and container use. It does not score the accessibility conclusion or replace evidence review.

## Baseline case

The first case is the retrospective review of [Drupal issue #3566687](https://www.drupal.org/project/drupal/issues/3566687). Its available counts and known workflow friction are recorded in [`process-benchmark-3566687.json`](process-benchmark-3566687.json), derived from the issue's Lab report. Historical wall time, command count, and token use were not recorded, so those values remain `null`.

This case is useful because it includes issue and MR review, fixture design, test execution, browser accessibility-tree checks, and an environment setup workaround. It demonstrates why a benchmark should record both the investigation path and the quality or limits of its evidence.

## Record for each future run

Use one run record per investigation. For each phase, note start and finish time, tools or commands used, and whether it completed on the first attempt. Record retry count and cause rather than counting every repeated command as useful work.

Required phases:

1. Intake: issue, comments, related issues, MR revisions and review state.
2. Reproduction: baseline identity, setup, exact reproduction and environment friction.
3. Change review: patch application, code review, and relevant tests.
4. Accessibility evidence: browser/AT coverage, automation results, and manual gaps.
5. Synthesis: conclusion, report artifacts, and next action.

Capture these measures where available:

- elapsed minutes per phase and total active time;
- repeated or failed setup/test steps and their causes;
- number of distinct commands, tests, browser cases, and evidence artifacts;
- environment identity and start/end resource snapshots, including active pair count and swap pressure;
- input/output tokens when the client reports them, otherwise `null`;
- validated findings and unresolved evidence gaps;
- report files created or changed, noting duplicate or superseded status documents.

Keep observations factual. Mark unknown values `null`, identify whether a figure is measured or derived, and link raw evidence. Do not infer model-token use from text bytes in this benchmark.

## How to compare runs

Compare runs only when they cover the same issue scope and acceptance checks. Report both workflow cost and evidence coverage: fewer minutes or artifacts are not an improvement if a relevant test, browser, or accessibility review was skipped. Separate resource-intensive DDEV setup from static review so a run that safely avoids an unnecessary environment build is visible as an improvement.

The first 3566687 record is retrospective and incomplete. Use it to refine what to capture, not as a timed performance target. Future runs should use the same phase names and record a before/after snapshot around any setup or test stage that starts containers.
