<!-- DRAFT for a human to review and post. Do not post automatically.
     Answers Alex ua's comment #24 (2026-10-21) on https://www.drupal.org/project/drupal/issues/3566687.
     Every factual sentence below is backed by reports/issues/3566687/EVIDENCE.md, BROWSER-MATRIX.md and MR-ASSESSMENT.md.
     Rewrite it in your own words before posting. Check with: node scripts/check-draft.mjs 3566687 -->

Reviewed MR !14474 at 3f333cb1 on main bd6c80ae0b with an 18-case fixture built through the table render element.

Platform accessibility roles were measured in Chromium 159 and Firefox 161. In the pristine build, every unscoped header cell in a normal table already had a columnheader or rowheader role. Adding scope="col" changed no role in either browser. Key results: the column half is defensive, not a current role fix.

Adding scope="row" to every body header changed three cases in both browsers. All-header sub-heading rows and full-width section headings changed from columnheader to rowheader. Those cells have no data cells to label. axe-core reported the same result in both builds. Explicit scope, headers and id values are preserved.

A safe boundary: add scope="col" to header cells. Add scope="row" only when the header is the first cell of a row that has data cells. Keep multi-level headers and headers/id wiring with the developer, and add a change record.

Real Safari and a screen-reader pass were not tested. Safari remote automation is off in this environment.

Generated with the help of an LLM.
