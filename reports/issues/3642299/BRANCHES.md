# Branch patches for #3642299

There is no merge request and no issue fork branch for this issue (checked 2026-11-28). The fixture below is written in the lab
and is **test support on both sides**, never the change under test. A candidate correction is added later with
`node scripts/capture-patch.mjs` and gets its own row.

Every patch is identified by content (sha256), not by a mutable URL. `3642299-parent-mr15536-c76e9244.patch` was extracted from
the #2951317 merge request at the commit named in its filename and checked that it applies to this issue's pinned core.

| Patch | Source | Tip | Base | Files | sha256 (first 16) |
|---|---|---|---|---|---|
| `3642299-shared-fixture.patch` | Written in this lab: test-only module `lab_radios_3642299`. Listed on both sides. | n/a | core `c706424d7efb` | 20 | `d678d81964681cff` |
| `3642299-parent-mr15536-c76e9244.patch` | #2951317 merge request !15536, branch `2951317-radios-element-missing-required-attr` | `c76e9244` | merge base `29b0a0b2256e` with core `c706424d7efb` | 10 | `37a4e7ee99dab89c` |

## Notes on each

**`3642299-shared-fixture.patch`** adds one test-only module under `core/modules/system/tests/modules/`:

- `LabRadiosFormBase` (shared scaffolding; reports the scalar values a submit actually received),
- per-scenario form classes for static groups, option values, conditional states, isolation, server-side validation,
  custom validity, AJAX, semantics, errors, keyboard, presentation, and two forms on one page,
- an index controller and a two-forms controller,
- one test-support JavaScript file that sets constraint-validation messages the fixture owns.

Revision 1 (`98405d7e6a568eb1`) failed on its first render: `LabRadiosFormBase::radio()` declared `string $title` but callers pass a
`TranslatableMarkup`, so every scenario page raised a TypeError. Revision 2 (`d678d81964681cff`) widens the type and was re-applied to
both sides with `setup.mjs 3642299-pinned --refresh-patches`. No run was taken against revision 1.

The module implements no production radio behaviour and compensates for nothing in core. It is installed by `repro_3642299` on
both sides. If it is ever changed, both sides get the same new file and the change is recorded here.

**`3642299-parent-mr15536-c76e9244.patch`** is not this issue's code. It is #2951317's merge request at the exact commit, kept
here so the `3642299-parent-comparison` variant can distinguish "the MR did this" from "core already did this". It must not be
edited in place; a new push gets a new patch with a new name. It changes `core/misc/states.js`, `core/lib/Drupal/Core/Render/Element/Radios.php`,
`core/lib/Drupal/Core/Form/FormPreprocess.php`, form_test fixtures and tests, and one compiled Starterkit CSS file without a
matching PostCSS source change. That last point is a review observation for #2951317, not a repair made here.

## Only one candidate at a time

The After side starts with the fixture patch only. When a correction is written in the After environment,
`node scripts/capture-patch.mjs 3642299-pinned --name <short-name>` appends a row above with its own base and hash. The fixture
patch stays first in the stack; a candidate never rewrites it.
