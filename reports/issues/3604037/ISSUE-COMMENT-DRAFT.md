<!-- DRAFT for a human to review. Rewrite it in your own words before posting. Nothing has been posted.
     Replace the placeholder links with attachment URLs. Updated 2026-11-28. -->

**AI-assisted:** yes. A large language model helped prepare this summary.

I prepared a corrective interdiff against `18339ce7de` for the November 27 review. It is not pushed.

The interdiff restores `76350c2fb34`, so `--vertical-tabs-border-color` is `var(--admin-color-border-input)` again. It drops
the "Details" fallback title, so an existing title, including `"0"`, is kept. It moves the separating space into the
indicator span in every core details template, including Umami and Starterkit. It also removes the dead `::after` rule,
calculates `child_error_count` once in `FormPreprocess` from `#children_errors`, and sets the Umami stylesheet baseline to
`931549`, the value pipeline 1068160 measured.

`DetailsTest` and a new kernel template test fail on `18339ce7de` and pass with the interdiff. The interdiff and the review
response are attached.

Functional JavaScript tests, the Umami performance test, and browser checks were not run locally. Keyboard, screen reader,
real Windows High Contrast and the performance measurement still need a person.

Generated with the help of an LLM.
