<!-- DRAFT for a human to review. Rewrite it in your own words before posting. Nothing has been posted.
     Replace the placeholder links with attachment URLs. Updated 2026-11-28. -->

**AI-assisted:** yes. A large language model helped prepare this summary.

I prepared a corrective interdiff against `18339ce7de` for the November 27 review. It is not pushed.

The interdiff restores `76350c2fb34`, so `--vertical-tabs-border-color` is `var(--admin-color-border-input)` again. It drops
the "Details" fallback title, so an existing title, including `"0"`, is kept. It moves the separating space into the
indicator span in every core details template, including Umami and Starterkit. It also removes the dead `::after` rule,
calculates `child_error_count` once in `FormPreprocess` from `#children_errors`, and sets the Umami stylesheet baseline to
`931549`, the value pipeline 1068160 measured.

`DetailsTest`, a new kernel template test and the functional tests pass with the interdiff. The new tab-name assertions fail
on `18339ce7de`. In a browser the active tab border changes from `#d4d4d8` to `#8e929c` in light mode, and from `#43454a`
to `#999` in dark mode. Tab names gain the missing space.

The Umami performance measurement, 480 px and right-to-left runs, keyboard, screen reader and real Windows High Contrast
still need a person.

Generated with the help of an LLM.
