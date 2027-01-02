# Evidence: issue 3643847

**DRAFT.** AI-assisted setup and observations, 2026-12-21.

- Drupal core on Before and After: `5387fbc6a99a4023e682da2d261865a3a69d6359`.
- Before: no patches. After: MR 18192 tip `50b2e271de44920b4b4403a0e12bce7359b7af8d`;
  [patch details](BRANCHES.md). The imported patch was not changed.
- Local DDEV setup and the Article recipe completed on both sides. The baseline
  checkout had no tracked changes.
- The viewer responded with HTTP 200. Browser inspection showed Manage fields,
  the field-type dialog, and the formatted-text subtype dialog on both sides.
  Browser and operating-system versions were not recorded for this inspection.
- [CSS source/output check](css-build/2026-12-21-3643847-latest-after.md):
  PASS for both changed PostCSS files. This is not an accessibility result.
- The owner reported marking the issue RTBC after looking at the comparison.
  The specific checks and observations were not recorded in the Lab.

## Not verified

Contrast ratios were not measured by the Lab. No Lab keyboard, real screen
reader, forced-colors, mobile, cross-browser, or Stylelint result was recorded.
The earlier keyboard and screen-reader report concerned a different issue.
MR review discussions returned HTTP 401 and were not read.
