# #3604037 hover contrast attribution (3604037-review-fixes)

Run 2026-11-29T14:10:58.429Z. Before `baseline-3604037-review-fixes`, After `issue-3604037-review-fixes`.

Each row hovers a summary on the Article form. The plain summary has no error, so its markup and CSS are what unmodified core renders; the error summary is the case the November 17 run measured.

| Side | Colour mode | Error summary (hover) | Plain summary (hover) | Same? |
|---|---|---|---|---|
| before | light | 4.17:1 (#015efe on #d9e7ff) | 4.79:1 (#1256e7 on #d9e7ff) | no |
| after | light | 4.17:1 (#015efe on #d9e7ff) | 4.79:1 (#1256e7 on #d9e7ff) | no |
| before | dark | 9.48:1 (#c4d1ff on #2a2a2d) | 6.8:1 (#cbd5ff on #41434c) | no |
| after | dark | 9.48:1 (#c4d1ff on #2a2a2d) | 6.8:1 (#cbd5ff on #41434c) | no |

A matching ratio means the hover text colour and background come from the same pre-existing declarations in both cases, so the finding is not introduced by the change under test.

Screenshots: `hover-error-summary-<side>-<scheme>.png`, `hover-plain-summary-<side>-<scheme>.png`.

Generated with the help of an LLM.
