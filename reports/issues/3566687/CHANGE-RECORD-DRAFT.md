# Draft change record: table render element adds `scope` to header cells

<!-- DRAFT. Do not publish. This describes the output change of the recommended boundary (column scope plus a
first-cell row rule), not the current MR's broader row rule. Adjust the wording if the MR lands differently.
Check the final text against core's change-record template and the committed code. -->

**Title:** Table render element now adds `scope` to header cells

**Issue:** https://www.drupal.org/project/drupal/issues/3566687

## What changed

Tables built with the `#type => 'table'` render element (and the `tableselect`/`tabledrag` tables built on it)
now render `scope="col"` on header cells in `#header` that do not already have a `scope` attribute. A header
cell in `#rows` or `#footer` gets `scope="row"` only when it is the first cell of a row that also contains data
cells, and only when no `scope` attribute is already set.

Explicit `scope` values (`row`, `col`, `rowgroup`, `colgroup`) and explicit `headers`/`id` attributes are never
replaced. Data cells never get a `scope`.

Before:

```html
<table>
  <thead>
    <tr><th>Name</th><th>Age</th></tr>
  </thead>
  <tbody>
    <tr><th>Ana</th><td>34</td></tr>
  </tbody>
</table>
```

After:

```html
<table>
  <thead>
    <tr><th scope="col">Name</th><th scope="col">Age</th></tr>
  </thead>
  <tbody>
    <tr><th scope="row">Ana</th><td>34</td></tr>
  </tbody>
</table>
```

## Why

`scope` makes the direction of a header explicit in the markup. Simple one-header-row tables do not need it to
be programmatically determinable (WCAG technique H63 says `th` alone is sufficient there), but two-header and
irregular tables benefit, and an explicit attribute avoids depending on a browser's inference of an ambiguous
case. The column half also matches what Views table templates have done for years.

## What does not change automatically

- A row that contains only header cells, such as a sub-heading inside `tbody`, does **not** get `scope="row"`.
- A full-width `th` section heading (`colspan` across the table) does **not** get `scope="row"`.
- A header cell that is not the first cell of its row does **not** get an automatic scope.
- An offset row header after a checkbox/selection column is left to the developer.
- Multi-level headers and complex tables still need `id`/`headers` (technique H43) written by the module or theme.

Those boundaries are intentional: the table processing model classifies a row of header cells and a full-width
heading as column headers, and a blanket row scope would replace a correct answer with an incorrect one. The
Table element documentation states this boundary.

## Impact on contrib and custom code

- HTML output changes: tables gain `scope` attributes. CSS that styles `th` by tag is unaffected; no core CSS
  selector depends on `scope`.
- Tests that compare serialized `<th>` markup (for example `assertRaw('<th>Title</th>')` or
  `responseContains('<th>Language</th>')`) can fail and need a structural assertion such as
  `elementExists('xpath', '//th[@scope="col" and text()="Title"]')`. Four core functional tests needed this
  change in the MR; contributed tests with the same pattern will need it too.
- No API change. Existing explicit `scope`, `headers` and `id` values keep working.

## Timeline

Target: Drupal 12 development. Not backported. If the row rule is split out (as proposed in the issue), the
column rule can land first; the change record then drops the first-cell row paragraph.

## Related

- #2962585 (entity label as a row header) would create row headers in entity list tables; this change only
  adds `scope` when a developer has already set `header => TRUE`.
- #893530 (multi-row headers) and #2770835 (Views two-header tables) remain separate.
- #3612047 (empty table header on the People page) is unrelated to this output but is visible in the same
  tables; the select-all header cell remains empty.
