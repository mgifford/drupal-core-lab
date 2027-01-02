# Reproduce issue 3643847

The tested local DDEV comparison is `3643847-latest`. Both sides used Drupal
core commit `5387fbc6a99a4023e682da2d261865a3a69d6359` and
[`recipes/repro_3643847/recipe.yml`](../../../recipes/repro_3643847/recipe.yml).
Before had no patches. After applied the unmodified
[MR patch](branches/3643847-some-border-colors.patch), extracted from MR 18192
tip `50b2e271de44920b4b4403a0e12bce7359b7af8d`, SHA-256
`aa34553e1cea559412bfff086d10c1e00183247b8080defff18d55bfd7070a33`.
There were no local follow-up patches.

From the Lab root, with Docker and DDEV available:

```bash
node tools/compare/setup.mjs 3643847-latest --check-patches
node tools/compare/setup.mjs 3643847-latest
node scripts/lab-env.mjs start 3643847-latest
```

Open the viewer URL printed by the last command, then:

1. Log in both sides and open Article's Manage fields page.
2. Select **Create a new field** and compare the field-type card borders and descriptions.
3. Select **Formatted text** and compare the subtype cards.
4. Repeat in light and dark mode. Measure description text against 4.5:1 and
   required component boundaries against 3:1, using their adjacent colors.

The `3643847-pinned` variant uses core
`9565581cf3b25fc98ae8f64c29f77a23eb58ceae`; it was not built in this session.
The `latest` variant follows core main, so a later run may use a different commit.
Record its resolved commit and patch hash with any new results.
