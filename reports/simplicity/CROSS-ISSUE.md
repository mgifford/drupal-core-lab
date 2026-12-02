# Cross-issue simplicity candidates

> DRAFT, evidence-based. These are shared mechanisms found in recorded patch files, not proof that the issues are duplicates or that a shared abstraction is warranted. A shared abstraction needs demonstrated consumers with compatible requirements, and a maintainer confirms a duplicate or a consolidation.

Generated 2026-12-01T13:28:36.579Z from 120 patch file(s) across 56 issue folder(s).

## Repeated helpers and mechanisms

| Kind | Name | Issues | Patches | What to check |
|---|---|---|---|---|
| symbol | handleFormErrors | #2848307, #3083103 | `reports/issues/2848307/branches/2848307-a-ownership-full.patch`<br>`reports/issues/2848307/branches/2848307-b-lookup-full.patch`<br>`reports/issues/2848307/branches/2848307-mr17981.patch`<br>`reports/issues/2848307/branches/2848307-table-inline-errors.patch`<br>`reports/issues/2848307/branches/2848307-updated-full.patch`<br>`reports/issues/3083103/branches/3083103-aria-error-association-main.patch` | check whether one helper, or an existing Core helper, can serve all of these |
| symbol | preRenderRadiosFormElement | #2951317, #3642299 | `reports/issues/2951317/branches/2951317-mr-c76e9244.patch`<br>`reports/issues/2951317/branches/2951317-radios-element-missing-required-attr.patch`<br>`reports/issues/3642299/branches/3642299-parent-mr15536-c76e9244.patch` | check whether one helper, or an existing Core helper, can serve all of these |
| symbol | setAttributes | #2951317, #3642299 | `reports/issues/2951317/branches/2951317-mr-c76e9244.patch`<br>`reports/issues/2951317/branches/2951317-radios-element-missing-required-attr.patch`<br>`reports/issues/3642299/branches/3642299-parent-mr15536-c76e9244.patch` | check whether one helper, or an existing Core helper, can serve all of these |
| symbol | updateValidity | #2951317, #3642299 | `reports/issues/2951317/branches/2951317-mr-c76e9244.patch`<br>`reports/issues/2951317/branches/2951317-radios-element-missing-required-attr.patch`<br>`reports/issues/3642299/branches/3642299-parent-mr15536-c76e9244.patch` | check whether one helper, or an existing Core helper, can serve all of these |


## Competing state mechanisms

| Issue | Mechanism | Count | Patch |
|---|---|---|---|
| 2942404 | weakmap | 1 | `reports/issues/2942404/branches/2942404-consolidated-full-v2.patch` |
| 2942404 | weakset | 1 | `reports/issues/2942404/branches/2942404-consolidated-full-v2.patch` |
| 2942404 | weakmap | 1 | `reports/issues/2942404/branches/2942404-consolidated-full.patch` |
| 2942404 | weakset | 1 | `reports/issues/2942404/branches/2942404-consolidated-full.patch` |
| 2942404 | weakmap | 1 | `reports/issues/2942404/branches/2942404-consolidated-ownership.patch` |
| 2942404 | weakset | 1 | `reports/issues/2942404/branches/2942404-consolidated-ownership.patch` |
| 3419891 | event-listener | 1 | `reports/issues/3419891/branches/3419891-consolidated.patch` |
| 3419891 | event-listener | 1 | `reports/issues/3419891/branches/3419891-followup.patch` |
| 3419891 | event-listener | 1 | `reports/issues/3419891/branches/3419891-increase-size-of.patch` |
| 3593502 | cache | 1 | `reports/issues/3593502/branches/patch-1-mr-15975.patch` |
| 3593502 | event-listener | 6 | `reports/issues/3593502/branches/patch-1-mr-15975.patch` |
| 3593502 | weakset | 1 | `reports/issues/3593502/branches/patch-1-mr-15975.patch` |
| 3619154 | event-listener | 2 | `reports/issues/3619154/branches/sidebar-toggle-fixes.patch` |


## How to use this

1. Read the issue brief and the review threads for each issue before recommending consolidation (`AGENTS.md` rule 15).
2. Check whether one patch's fix makes another proposal unnecessary.
3. Recommend consolidation only where the consumers and requirements are compatible and there is evidence.
4. Do not introduce a speculative abstraction for hypothetical future use.
