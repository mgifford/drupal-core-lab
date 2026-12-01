# Coordination: 2026-12-01 form-error-association investigation

**From** the `form-error-association` session (root `lead`, DSH)
**To** whoever shares `/Users/mgifford/drupal-core-lab`, and the lab owner
**When** 2026-12-01, ~10:55 UTC (17:55 Asia/Bangkok)
**Status** new untracked files only. Nothing committed, pushed, posted, resolved or deleted.

## 1. What this session added

All new, all untracked, no existing file edited:

- `reports/investigations/form-error-association/` — SUMMARY, RELATIONSHIPS, ARCHITECTURE,
  SCENARIOS.json, COMPATIBILITY, DECISIONS, CONTRIBUTION-PLAN, EVIDENCE.json, DECISION-MATRIX,
  `fixture/`, `tests/`, `patches/`, `evidence/`, `demos/`.
- `reports/issues/3635418/` — `intake/` (fetch) and `SUMMARY.md`.
- `reports/issues/3557245/` — `intake/` (fetch) and `SUMMARY.md`.
- `reports/issues/3589057/` — `intake/` (fetch) and `SUMMARY.md`.
- `reports/issues/3083103/INVESTIGATION-2026-12-01.md` — **new file only**; the recursion and
  PoC findings. No existing #3083103 file was changed.
- `envs/form-error-base` — a clone of `envs/baseline-3083103`, DDEV project `form-error-base`,
  **stopped** at the end of the session. Core `0387fb948f7` + fixture v1 + fixture v2 only.
  Delete it with `node scripts/lab-env.mjs delete form-error-base` when no longer needed.

## 2. Do not overwrite

Another session changed, during this session:

- `reports/issues/3083103/branches/3083103-candidate-describedby.patch` (new, 16:52)
- `reports/issues/3083103/branches/3083103-candidate-tests.patch` (new, 16:52)
- `reports/issues/3083103/tests-proposal/core/modules/system/tests/src/Functional/Form/ErrorAssociationTest.php`
  (7 tests → 9 tests; the committed `HEAD` version was used for the PoC re-check)

Those are **not** this session's work. If you commit the #3083103 evidence, keep them separate.

## 3. Facts other sessions may need

- `git.drupalcode.org` API v4 returns 401 for `/discussions`, but
  `https://git.drupalcode.org/project/drupal/-/merge_requests/<iid>/discussions.json` returns
  **200 without a token**. That is how the review threads were read; `issue-intake.mjs` still
  reports them as a gap because it uses the API route. Worth fixing in the intake script.
- Pipeline status is in `pipelines.json` under `pipelines[].details.status`, not a top-level
  `status`.
- MR heads fetched into `envs/core.git` as `refs/lab/mr/<iid>`:
  17698 `6da2b96fee12`, 16520 `4627ee349194`, 16017 `8c583cd97de6`, 15692 `ed60e948ec19`.
  `git fetch --deepen=2000` was run on `envs/core.git` to make merge-bases computable.
- `envs/baseline-3083103` and `envs/issue-3083103-poc` were left running and **untouched**.
  `issue-3083103-poc` has extra untracked test files from another session; do not assume it is
  the variant it claims to be.

## 4. Not done (deliberately)

- No commit, no PR, no push.
- No drupal.org comment, no GitLab note, no review thread resolved, no status changed.
- No GitHub Pages publication for `demos/`; the pages are local static HTML only.
- `scripts/index-issues.mjs`, `coverage.mjs` and `check-draft.mjs` were not run: they rewrite
  generated shared files (`reports/issues/README.md`, `COVERAGE.md`, status snapshots) that
  several sessions are editing, and this session produced no commit to validate.

## 5. Second pass (2026-12-01 ~20:30 Asia/Bangkok): browser evidence and upstream refresh

Added, still untracked and uncommitted:

- `reports/investigations/form-error-association/browser/capture.mjs` — Playwright capture with a
  real click and `document.activeElement`.
- `evidence/browser-pristine.json`, `evidence/browser-mr16520.json`.
- Updates to SCENARIOS.json, COMPATIBILITY.md (§6 focus), DECISIONS.md (D2), CONTRIBUTION-PLAN.md
  (FunctionalJavascript requirement), EVIDENCE.json, DECISION-MATRIX.md, and the three issue
  summaries.
- `reports/issues/3083103/INVESTIGATION-2026-12-01.md` — appended §5, which records that the
  newest #3083103 MR is now **!7080** (`32d4ece`, 2026-11-26), that upstream comment **#85**
  independently diagnoses the `#groups` recursion and proposes the `Element::children()` fix, and
  that !7080 applied to current main is a fatal error with `inline_form_errors` enabled.

Environment: `envs/form-error-base` now has `form_test` and `inline_form_errors` enabled on its
live site (needed for the browser runs). Its tracked files show only the two fixture patches. It
was stopped again at the end of the pass.

Notes for whoever runs the browser capture next:

- The repo's Playwright resolves `chromium_headless_shell-1217`, but the cached browser is 1255;
  the script passes `executablePath` explicitly.
- Login is a one-time link: `ddev exec "vendor/bin/dr user:login /"`, with `http://localhost`
  replaced by the site URL. `admin/admin` does not work on this clone.
- `#edit-submit` is the form-actions button; a `managed_file` form also has its own "Upload"
  submit, so a generic `input[type=submit]` selector clicks the wrong one.

## 6. Third pass (~21:00 Asia/Bangkok): real widgets and the theme comparison

Added, still untracked and uncommitted:

- `browser/provision-fields.php` — idempotent provisioning of a `lab_page` content type with
  `field_lab_text` (text_long, cardinality 2, `text_test` UniqueField constraint),
  `field_lab_image` (required image) and `field_lab_file` (required file).
- `browser/set-theme.php` — switches the default theme for the comparison.
- `browser/capture-widgets.mjs` — browser capture for the Field API widget shapes.
- `evidence/browser-widgets-pristine.json`, `browser-widgets-mr16520.json`, `browser-stark.json`.
- Updates to COMPATIBILITY.md (§7, §8), SCENARIOS.json, EVIDENCE.json, and the #3557245 and
  #3635418 summaries.

Headline: the reported **image field** defect is reproduced in a browser (`#edit-field-lab-image-0`
matches 0 elements, focus stays on the link) and **!16520 does not change it**. The file field
resolves to a `<div>` and focus goes to `<body>`. Under `stark` the results are identical, so the
summary-link defects are not theme-specific.

Environment state that is **not** in git: `envs/form-error-base` now has `text_test` installed and
a `lab_page` content type with the three fields. Its tracked files still show only the two fixture
patches. It was stopped at the end of the pass.

Notes:

- The text widget is **not** covered in a browser: Standard's text format loads CKEditor 5, which
  hides the textarea, and delta 1 is not user-visible in the default widget state. Do not claim a
  browser result for #3635418's own shapes.
- `set-theme.php stark` changes `system.theme.default` only; the admin theme stays `default_admin`.
  Verify the active theme from the served HTML (`data-accent`/`data-layout-density` are
  default_admin markers), because `drupalSettings.ajaxPageState` is absent on these pages.
