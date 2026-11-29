# Branch patches for #2951317

DRAFT. October 2026 provenance is preserved below; the extended 2026-11-27/28 comparison adds the rows after it.

## October 2026 (preserved)

Extracted 2026-10-17 from https://git.drupalcode.org/issue/drupal-2951317.git with `git diff <merge-base> <branch tip>`: only the branch's own changes.
Not rebased onto current `main`. The MR on drupal.org is the source of truth.

| Patch | Source | Tip | Base | Base date and subject | Files |
|---|---|---|---|---|---|
| [`branches/2951317-radios-element-missing-required-attr.patch`](branches/2951317-radios-element-missing-required-attr.patch) | https://git.drupalcode.org/issue/drupal-2951317.git `2951317-radios-element-missing-required-attr` | ab7ab046 | ad11ba71c0f0 | 2026-10-15 fix: #3628096 Default Admin attaches a library it doesn't define | 11 |

Shared lab fixture: `branches/2951317-shared-fixture.patch` is locally authored test support, applied first on both sides. It changes no production core implementation. The second After patch is the MR unchanged.

## Extended regression comparison (2026-11-27/28)

The latest MR tip was verified against upstream with `git ls-remote` on
`https://git.drupalcode.org/issue/drupal-2951317.git`:

- tip `c76e92449272afc950f8973ed14ccf02ff4a10be`, equal to local `refs/review/2951317-latest`;
- merge base `29b0a0b2256eb5ed27df6ec5e4e4e33142a717e8` (the merge commit's second parent, upstream `main` at merge time).

| Patch | Source | Tip | Base | Files | SHA-256 |
|---|---|---|---|---|---|
| [`branches/2951317-mr-c76e9244.patch`](branches/2951317-mr-c76e9244.patch) | issue fork, `git diff 29b0a0b22 c76e9244` | c76e9244 | 29b0a0b22 | 10 | `fa2a0c70a226d78bc372b611096e57cf5993ef738e2e1a0a81e71328f2b6ecf6` |
| [`branches/2951317-shared-fixture-v2.patch`](branches/2951317-shared-fixture-v2.patch) | locally authored test support | c76e9244-compatible | 29b0a0b22 | 7 (new module files) | `1110174f7b75bd793df378478b087b78d9944eb39eef77584f3cbaf6b45ad396` |

`2951317-mr-c76e9244.patch` is a pinned diff from the declared merge base, not a mutable MR `.diff` URL. It contains
only the MR's own ten files; the branch's upstream merge (2,106 files between `ab7ab046` and `c76e9244`) is excluded.
The local Core clone is shallow; the merge base was established from the merge commit's parents and the MR patch's
pre-image, not by a local `git merge-base` against current `main`.

`2951317-shared-fixture-v2.patch` creates the test-only `lab_radios_2951317` module under
`core/modules/system/tests/modules/`. It retains the original form and route and adds the A–I regression form and a
minimal native-validation form. It changes no production Core implementation and is applied identically to both
sides. The October `2951317-shared-fixture.patch` is retained byte-for-byte for the historical run.

Patch order for `2951317-regression`: Before = fixture v2; After = fixture v2, then the MR patch. Patch order for
`2951317-native-validation`: Before = fixture v2; After = fixture v2, then the MR patch; the recipe additionally sets
`enable_html5_validation` on both sides.

## Corrective experiment (built and run)

| Patch | Starting tree | Change | SHA-256 |
|---|---|---|---|
| [`branches/2951317-foreign-custom-validity-guard.patch`](branches/2951317-foreign-custom-validity-guard.patch) | MR tip `c76e9244` (After) | `core/misc/states.js`: set the MR's "Select an option." message only when no foreign custom validity message is present. Does not touch the MR patch. | `5cb5f49c218a5c74f41e31c69db873c181a7f51c701867673a72a634415c8446` |

The corrected variant (`2951317-corrected`) uses `issue-2951317-regression` as Before and `issue-2951317-corrected`
as After. The After environment for the main comparison remains the **unmodified MR**; the guard is only in this
separate experiment. Both sides were built and the guard was evaluated in
`playwright/2026-11-29T11-09-00-543Z-chromium-light-1280x900/`: G2 fails on the MR-only side and passes with the guard,
and every other After-side outcome is unchanged.
