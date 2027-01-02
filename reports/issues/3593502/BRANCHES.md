# Branches and patches for #3593502

## Current

| Patch | Source | SHA-256 | Base |
|---|---|---|---|
| `branches/patch-1-mr-15975-0292d615.patch` | [MR !15975 diff](https://git.drupalcode.org/project/drupal/-/merge_requests/15975.diff), downloaded 2027-01-02, revision `0292d6159c619de41545314ed10dd27f5e6b1d2e` | `6c3307dc9da0b50116081d56df3033f369c65f6d8e31ab6231bdbd3f6177ade9` | core `d4d93a8341fe0e5c445b51216d8e2607f4053ccd` |

Applied to that base, the patch gives exactly the merge request's tree. It is
used alone: the October interdiff below no longer applies and is not needed.

## October 2026 revision (historical)

The `-pinned`, `-mr-only` and `-interdiff` variants apply these files in order:

| Order | Patch | Source | SHA-256 | Purpose |
|---:|---|---|---|---|
| 1 | `branches/patch-1-mr-15975.patch` | [MR !15975 diff](https://git.drupalcode.org/project/drupal/-/merge_requests/15975.diff), downloaded 2026-10-16; reviewed revision `6d566c319bcfecba885938b1d789115beb830834` | `1cca1f0893d2b0a6aba2f46c212c3c14c7fa4b31290877c79c096a3a64b77ebb` | The complete existing MR |
| 2 | `interdiff/15975-to-review-fixes.interdiff` | Lab review of MR !15975 | `f998897b3e4c4bbddd05c35050c1816cb73685ad28a9b1c4dae14ad7b73bd68c` | CSRF readiness, search dismissal tests, and forced-colours treatment |

`branches/3593502-follow-up-review-fixes.patch` is retained as a conveniently
named standalone follow-up. It is byte-identical to patch 2. Do not apply both
copies.

`lab/patch-stack-baselines.patch` changes Drupal Core Lab, not Drupal core. It
adds named Before and After patch stacks and validates both stacks. It must not
be included in a Drupal core merge request or issue patch queue. See
`lab/README.md`.

See `INTERDIFF.md` for an explanation of every changed file and the exact
static validation performed. See `REPRODUCE.md` for the DDEV lab procedure.
