# Evidence: issue 3619387

Status: **DRAFT — human review pending.**

## User-reported review on 2026-12-21

The user reported that keyboard and screen-reader checks both passed using
VoiceOver, Chrome and macOS. They also reported reviewing the MR threads and
UX review with no open concerns. They reported that the 200% zoom and
forced-colours or high-contrast checks both passed.
Browser and operating-system versions, viewport details and exact observations
were not supplied.

## Run on 2026-12-21

Both sites used core `5387fbc6a99a4023e682da2d261865a3a69d6359`,
Standard, Default Admin, PHP 8.5.13 and the same recipe. Before had no patch.
After used MR !17013 tip `0f86eaf020865998fd01c4a6463d1d6ec905a51f`,
patch SHA-256 prefix `06f42e4fbea5`. The patch applied cleanly to that core.

- [Browser runs and screenshots](playwright/README.md): Chromium 159 on macOS
  at 480, 1000 and 1280 CSS pixels. Both forms returned the alias error.
  The After toggle carried the error text and badge; the wide After sidebar
  opened. The fresh forms did not retain the badge. The 480-pixel run was
  repeated with emulated forced colours, without a human visual assessment.
- The error-state axe scans reported zero violations on each side in these
  runs. This does not establish accessibility conformance.
- The MR's `AdminTest` passed: one test, 11 assertions.
- [Core lint and generated CSS checks](lint/2026-12-21-3619387-latest-after.md)
  passed.
- [Served-file comparison](compare/3619387-latest/SUMMARY.md): Article form
  returned 200 on both sides; three of 207 page and asset items differed.
  This is the initial form, not the error state.
- The first exploratory browser run stopped because the sidebar close control
  was covered by the top bar. The later runs used the sidebar toggle instead.
  This observation was not independently reviewed as an issue finding.
- Lab self-test: 542 unit tests passed; the generated cloud variants check
  failed because `cloud/variants.json` is out of date. The existing comment
  stub also failed the draft-format check; it was not updated or posted.
- The refreshed imported patch makes `git diff --check` flag a blank context
  line in the patch file. The patch was not altered to suppress this warning.

The older review material in [`issue-3619387-sidebar-errors/`](issue-3619387-sidebar-errors/)
was produced for an earlier revision and is not evidence for the current MR.

## Not verified

- GitLab returned HTTP 401 for MR review threads, so the assistant could not
  independently read them. Do not treat the intake brief's zero count as proof;
  the user's review is recorded above.
- Firefox and WebKit remain untested; see [COVERAGE.md](COVERAGE.md). The
  generated coverage report has no viewer log for the user-reported checks.
- The assistant did not change the issue status or post a comment. A status
  refresh on 2026-12-21 found the issue marked Reviewed & tested by the
  community and a new comment from the user. Re-fetch before anyone posts.
