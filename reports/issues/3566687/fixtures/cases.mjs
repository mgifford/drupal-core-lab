// Shared table-semantics fixture for #3566687.
//
// One case model drives two things:
//   - the standalone HTML files (fixtures/standalone/*.html), for browser interoperability testing without Drupal;
//   - the Drupal fixture module (branches/3566687-fixture.patch), which builds the same tables through the
//     #type => 'table' render element.
//
// The model is deliberately close to Drupal's render-array cell format:
//   header: [ 'Name', ['data' => 'Group', 'colspan' => 2, 'header' => FALSE], ... ]
//   rows:   [ [ 'Ana', ['data' => 'Revenue', 'header' => TRUE], ... ], ... ]
// A string header cell is a <th>; ['header' => FALSE] makes it a <td>. A string row cell is a <td>;
// ['header' => TRUE] makes it a <th>.
//
// Intended relationships are written here by hand, from the visual/semantic design, NOT derived from any
// scope-adding implementation. `intended` entries name the header cells that a correct table model must
// associate with each data cell. `intendedRole` on a header cell is what assistive technology should receive.
//
// Negative controls (markup that is deliberately incorrect or ambiguous) are marked `negative`.

export const VARIANTS = [
  {
    id: 'baseline',
    label: 'A. Pristine core main: no automatic scope',
    autoCol: false,
    autoRow: false,
  },
  {
    id: 'mr',
    label: 'B. MR !14474: scope=col on thead cells, scope=row on every body/footer header cell',
    autoCol: true,
    autoRow: 'all',
  },
  {
    id: 'col-only',
    label: 'C. Minimal alternative: scope=col on thead cells only',
    autoCol: true,
    autoRow: false,
  },
  {
    id: 'narrow-row',
    label: 'D. Alex\'s narrower rule: col, plus row when the header cell is the first cell and the row has data cells',
    autoCol: true,
    autoRow: 'first-with-data',
  },
];

/**
 * Grid helpers. `header` is one row (Drupal's render element supports one header row).
 * Row/header cells keep their literal index, so assertions never renumber anything.
 */
const colHeader = (text, extra = {}) => ({ data: text, ...extra });

export const CASES = [
  // ---------------------------------------------------------------------------------------------
  {
    id: 'simple-columns',
    caption: 'Simple column headers',
    summary: 'One header row and ordinary data cells. The most common core table.',
    header: ['Name', 'Role', 'Score'],
    rows: [
      ['Ana', 'Editor', '92'],
      ['Ben', 'Viewer', '78'],
    ],
    intended: {
      colHeaders: ['Name', 'Role', 'Score'],
      rowHeaders: {},
      headerRoles: { thead: ['columnheader', 'columnheader', 'columnheader'] },
      notes: 'No row headers. Every data cell is associated with the column header above it and with no row header.',
    },
  },
  // ---------------------------------------------------------------------------------------------
  {
    id: 'simple-row-headers',
    caption: 'Simple row headers',
    summary: 'The first cell of each body row is a header (header => TRUE), the rest are data.',
    header: ['Metric', 'Q1', 'Q2'],
    rows: [
      [{ data: 'Revenue', header: true }, '100', '120'],
      [{ data: 'Costs', header: true }, '60', '70'],
    ],
    intended: {
      colHeaders: ['Metric', 'Q1', 'Q2'],
      rowHeaders: { 0: 'Revenue', 1: 'Costs' },
      headerRoles: {
        thead: ['columnheader', 'columnheader', 'columnheader'],
        body: { '0:0': 'rowheader', '1:0': 'rowheader' },
      },
      notes: 'The first-column header labels its row. "100" and "120" need both "Revenue" and their quarter.',
    },
  },
  // ---------------------------------------------------------------------------------------------
  {
    id: 'both-headers',
    caption: 'Both row and column headers',
    summary: 'A cross-tab: region row headers and quarter column headers. Values are meaningless without both.',
    header: ['Region', 'Q1', 'Q2'],
    rows: [
      [{ data: 'North', header: true }, '10', '20'],
      [{ data: 'South', header: true }, '30', '40'],
    ],
    intended: {
      colHeaders: ['Region', 'Q1', 'Q2'],
      rowHeaders: { 0: 'North', 1: 'South' },
      headerRoles: {
        thead: ['columnheader', 'columnheader', 'columnheader'],
        body: { '0:0': 'rowheader', '1:0': 'rowheader' },
      },
      notes: 'Every numeric data cell is associated with one row header and one column header.',
    },
  },
  // ---------------------------------------------------------------------------------------------
  {
    id: 'ambiguous-values',
    caption: 'Ambiguous values that require header context',
    summary: 'Bare numbers and short labels whose meaning depends entirely on the row and column headers.',
    header: ['Measure', 'Control', 'Treatment'],
    rows: [
      [{ data: 'Blood pressure', header: true }, '120', '118'],
      [{ data: 'Heart rate', header: true }, '72', '70'],
    ],
    intended: {
      colHeaders: ['Measure', 'Control', 'Treatment'],
      rowHeaders: { 0: 'Blood pressure', 1: 'Heart rate' },
      headerRoles: {
        thead: ['columnheader', 'columnheader', 'columnheader'],
        body: { '0:0': 'rowheader', '1:0': 'rowheader' },
      },
      notes: '"118" alone conveys nothing: a reader must receive "Treatment" and "Blood pressure".',
    },
  },
  // ---------------------------------------------------------------------------------------------
  {
    id: 'offset-row-header',
    caption: 'Offset row header after a checkbox column',
    summary: 'A selection column precedes the row header, as with #type => tableselect. The row header is not the first cell.',
    header: ['', 'Task', 'Owner'],
    rows: [
      [{ data: '<input type="checkbox" aria-label="Select Prepare report">' }, { data: 'Prepare report', header: true }, 'Ana'],
      [{ data: '<input type="checkbox" aria-label="Select Review report">' }, { data: 'Review report', header: true }, 'Ben'],
    ],
    rawHeader: true,
    intended: {
      colHeaders: [null, 'Task', 'Owner'],
      rowHeaders: { 0: 'Prepare report', 1: 'Review report' },
      headerRoles: {
        thead: ['columnheader', 'columnheader', 'columnheader'],
        body: { '0:1': 'rowheader', '1:1': 'rowheader' },
      },
      notes: 'The first column has no name (select all in Drupal). The row header sits in column 2. A rule that only looks at "the first cell of the row" does not reach it.',
    },
  },
  // ---------------------------------------------------------------------------------------------
  {
    id: 'mixed-header-data',
    caption: 'Mixed header and data cells in one row',
    summary: 'One row has two header cells and one data cell. A header cell can in principle label the row and the cell beside it.',
    header: ['Item', 'Result', 'Notes'],
    rows: [
      [{ data: 'Widget A', header: true }, { data: 'Pass', header: true }, 'Checked twice'],
      [{ data: 'Widget B', header: true }, 'Fail', 'Retest'],
    ],
    intended: {
      colHeaders: ['Item', 'Result', 'Notes'],
      rowHeaders: { 0: 'Widget A', 1: 'Widget B' },
      headerRoles: {
        thead: ['columnheader', 'columnheader', 'columnheader'],
        body: { '0:0': 'rowheader', '0:1': 'rowheader', '1:0': 'rowheader' },
      },
      notes: 'Two header cells in the same row cannot both be the row header. "Pass" is a value that happens to be marked header; an automatic rule has no way to know. Ambiguous by design.',
      negative: 'ambiguous',
    },
  },
  // ---------------------------------------------------------------------------------------------
  {
    id: 'all-header-row',
    caption: 'All-header row used as a sub-heading inside tbody',
    summary: 'A whole row of <th> in the middle of the body acts as a section label, not as row headers.',
    header: ['Item', 'Value'],
    rows: [
      ['Apples', '5'],
      [{ data: 'Fruit totals', header: true }, { data: 'See below', header: true }],
      ['Pears', '8'],
    ],
    intended: {
      colHeaders: ['Item', 'Value'],
      rowHeaders: {},
      headerRoles: {
        thead: ['columnheader', 'columnheader'],
        body: { '1:0': 'undetermined', '1:1': 'undetermined' },
      },
      notes: 'The middle row is a sub-heading for the rows that follow. It has no data cells of its own. Adding scope=row to both cells claims they label that row, which is false. Negative control.',
      negative: true,
    },
  },
  // ---------------------------------------------------------------------------------------------
  {
    id: 'full-width-section',
    caption: 'Full-width section heading inside tbody',
    summary: 'A single header cell with colspan covering the table labels the following rows.',
    header: ['Item', 'Value'],
    rows: [
      ['Apples', '5'],
      [{ data: 'Fruit', header: true, colspan: 2 }],
      ['Pears', '8'],
    ],
    intended: {
      colHeaders: ['Item', 'Value'],
      rowHeaders: {},
      headerRoles: { thead: ['columnheader', 'columnheader'], body: { '1:0': 'undetermined' } },
      notes: 'The full-width heading labels the group below it (a rowgroup heading), not its own row. scope=row on it is wrong. Negative control.',
      negative: true,
    },
  },
  // ---------------------------------------------------------------------------------------------
  {
    id: 'middle-header',
    caption: 'Header cell in the middle of a data row',
    summary: 'A <th> appears after two data cells. Whatever it labels, it is not the row header at the start of the row.',
    header: ['Item', 'Status', 'Notes'],
    rows: [
      ['Widget A', { data: 'Approved', header: true }, 'Checked'],
      ['Widget B', 'Rejected', 'Retest'],
    ],
    intended: {
      colHeaders: ['Item', 'Status', 'Notes'],
      rowHeaders: {},
      headerRoles: {
        thead: ['columnheader', 'columnheader', 'columnheader'],
        body: { '0:1': 'undetermined' },
      },
      notes: 'A header cell in the middle of a row is valid HTML but its purpose is the developer\'s decision. scope=row would say it labels the row; that is a guess. Negative control.',
      negative: 'ambiguous',
    },
  },
  // ---------------------------------------------------------------------------------------------
  {
    id: 'footer-totals',
    caption: 'Footer totals',
    summary: 'A tfoot row whose first cell is a header ("Total") and whose second cell is a total value.',
    header: ['Description', 'Amount'],
    rows: [
      ['Item 1', '10'],
      ['Item 2', '20'],
    ],
    footer: [[{ data: 'Total', header: true }, '30']],
    intended: {
      colHeaders: ['Description', 'Amount'],
      rowHeaders: { footer0: 'Total' },
      headerRoles: {
        thead: ['columnheader', 'columnheader'],
        footer: { '0:0': 'rowheader' },
      },
      notes: 'The footer header labels the totals row. "30" needs "Total" and "Amount".',
    },
  },
  // ---------------------------------------------------------------------------------------------
  {
    id: 'explicit-scope-preserved',
    caption: 'Explicit rowgroup and colgroup scope',
    summary: 'Developer-provided scope values plus explicit colgroup attributes must survive any automatic rule.',
    header: [
      colHeader('Region', { scope: 'colgroup', id: 'rg-region' }),
      'Q1',
      'Q2',
    ],
    rows: [
      [{ data: 'North', header: true, scope: 'rowgroup' }, '10', '20'],
      ['South', '30', '40'],
    ],
    colgroups: [
      { attrs: { class: 'fixture-colgroup-region' }, cols: [{ attrs: { class: 'fixture-col-region' } }] },
      { attrs: { class: 'fixture-colgroup-quarters' }, cols: [{ attrs: { class: 'fixture-col-q1' } }, { attrs: { class: 'fixture-col-q2' } }] },
    ],
    intended: {
      colHeaders: ['Region', 'Q1', 'Q2'],
      rowHeaders: { 0: 'North' },
      headerRoles: {
        thead: ['columnheader', 'columnheader', 'columnheader'],
        body: { '0:0': 'rowheader' },
      },
      notes: 'scope=colgroup and scope=rowgroup are developer statements and must not be replaced. Negative-ish control for override behaviour.',
    },
  },
  // ---------------------------------------------------------------------------------------------
  {
    id: 'explicit-headers-id',
    caption: 'Explicit headers and id associations',
    summary: 'Header cells carry ids; data cells name them in headers=. The explicit graph must be left alone.',
    header: [
      { data: 'Name', id: 'h-name' },
      { data: 'Age', id: 'h-age' },
      { data: 'City', id: 'h-city' },
    ],
    rows: [
      [
        { data: 'Ana', header: true, id: 'r-ana' },
        { data: '34', headers: 'h-age r-ana' },
        { data: 'Lisbon', headers: 'h-city r-ana' },
      ],
      [
        { data: 'Ben', header: true, id: 'r-ben' },
        { data: '41', headers: 'h-age r-ben' },
        { data: 'Porto', headers: 'h-city r-ben' },
      ],
    ],
    intended: {
      colHeaders: ['Name', 'Age', 'City'],
      rowHeaders: { 0: 'Ana', 1: 'Ben' },
      headerRoles: {
        thead: ['columnheader', 'columnheader', 'columnheader'],
        body: { '0:0': 'rowheader', '1:0': 'rowheader' },
      },
      notes: 'The headers= values are the authoritative association: 34 -> "Age" + "Ana". An automatic scope must extend, not replace, this graph.',
    },
  },
  // ---------------------------------------------------------------------------------------------
  {
    id: 'colspan-rowspan',
    caption: 'Colspan and rowspan',
    summary: 'A spanning row header labels two rows; a spanning column header covers two columns.',
    header: [
      { data: 'Item', rowspan: 1 },
      { data: 'Scores', colspan: 2 },
      'Notes',
    ],
    rows: [
      [{ data: 'Group A', header: true, rowspan: 2 }, '10', '20', 'First'],
      ['11', '21', 'Second'],
    ],
    intended: {
      colHeaders: ['Item', 'Scores', 'Scores', 'Notes'],
      rowHeaders: { 0: 'Group A', 1: 'Group A' },
      headerRoles: {
        thead: ['columnheader', 'columnheader', 'columnheader'],
        body: { '0:0': 'rowheader' },
      },
      notes: 'Group A spans rows 1-2, so it is the row header for both rows. Only the first two data columns are under "Scores".',
    },
  },
  // ---------------------------------------------------------------------------------------------
  {
    id: 'empty-state',
    caption: 'Empty table',
    summary: 'A header row and no data rows; the empty message is one cell spanning all columns.',
    header: ['Name', 'Value'],
    rows: [],
    empty: 'No records found.',
    intended: {
      colHeaders: ['Name', 'Value'],
      rowHeaders: {},
      headerRoles: { thead: ['columnheader', 'columnheader'] },
      notes: 'The empty message is not a data cell and has no header association. It must not get scope.',
    },
  },
  // ---------------------------------------------------------------------------------------------
  {
    id: 'sortable',
    caption: 'Sortable columns',
    summary: 'Header cells are sort links with aria-sort on the active column, as Drupal table sorting renders them.',
    header: [
      { data: '<a href="?order=name&amp;sort=asc">Name</a>', field: 'name', sort: 'asc', class: ['is-active'] },
      { data: '<a href="?order=score&amp;sort=desc">Score</a>', field: 'score' },
    ],
    rawHeader: true,
    rows: [
      ['Ana', '92'],
      ['Ben', '78'],
    ],
    sortable: true,
    intended: {
      colHeaders: ['Name', 'Score'],
      rowHeaders: {},
      headerRoles: { thead: ['columnheader', 'columnheader'] },
      notes: 'Sortable header cells are still column headers. The sort link is the cell content, not its role.',
    },
  },
  // ---------------------------------------------------------------------------------------------
  {
    id: 'responsive',
    caption: 'Responsive columns',
    summary: 'Header cells carry priority classes that Drupal copies onto the body cells and hides at narrow widths.',
    header: [
      'Name',
      { data: 'Role', class: ['priority-medium'] },
      { data: 'Score', class: ['priority-low'] },
    ],
    rows: [
      ['Ana', 'Editor', '92'],
      ['Ben', 'Viewer', '78'],
    ],
    responsive: true,
    intended: {
      colHeaders: ['Name', 'Role', 'Score'],
      rowHeaders: {},
      headerRoles: { thead: ['columnheader', 'columnheader', 'columnheader'] },
      notes: 'Priority classes are presentation only. At narrow widths hidden cells are removed from the visual table; the header relationships that remain must still hold.',
    },
  },
  // ---------------------------------------------------------------------------------------------
  {
    id: 'tableselect',
    caption: 'Tableselect with a selection column',
    summary: 'The selection column is added before the developer headers and row cells, exactly as Table::processTable does.',
    header: ['', 'Task', 'Owner'],
    rows: [
      [{ data: '<input type="checkbox" aria-label="Select Ship order">' }, 'Ship order', 'Ana'],
      [{ data: '<input type="checkbox" aria-label="Select Invoice">' }, 'Invoice', 'Ben'],
    ],
    rawHeader: true,
    tableselect: true,
    intended: {
      colHeaders: [null, 'Task', 'Owner'],
      rowHeaders: {},
      headerRoles: { thead: ['columnheader', 'columnheader', 'columnheader'] },
      notes: 'No row headers here: the task name is data, not a header. The select-all cell is a column header with no name. The checkbox controls get their names from aria-label.',
    },
  },
  // ---------------------------------------------------------------------------------------------
  {
    id: 'tabledrag',
    caption: 'Tabledrag rows',
    summary: 'A draggable row: drag handle cell, weight field, label. Header cells describe columns only.',
    header: [{ data: 'Item <span class="tabledrag-toggle-weight"></span>', field: 'item' }, 'Weight'],
    rows: [
      [{ data: '<a href="#" class="tabledrag-handle" aria-label="Reorder Item 1"></a>', class: ['tabledrag-cell'] }, '<input type="text" size="4" value="0" aria-label="Weight for Item 1">'],
      [{ data: '<a href="#" class="tabledrag-handle" aria-label="Reorder Item 2"></a>', class: ['tabledrag-cell'] }, '<input type="text" size="4" value="1" aria-label="Weight for Item 2">'],
    ],
    rawHeader: true,
    tabledrag: true,
    intended: {
      colHeaders: ['Item', 'Weight'],
      rowHeaders: {},
      headerRoles: { thead: ['columnheader', 'columnheader'] },
      notes: 'Tabledrag row cells are form controls and data, never row headers. A rule that treats the first cell as a row header would be wrong here.',
    },
  },
  // ---------------------------------------------------------------------------------------------
  {
    id: 'wrong-explicit-scope',
    caption: 'Deliberately wrong explicit scope (negative control)',
    summary: 'Explicit scope values contradict the visual table. Tests must not silently "fix" developer intent, and AT output should be wrong.',
    header: [
      colHeader('Quarter', { scope: 'row' }),
      colHeader('Q1', { scope: 'col' }),
      colHeader('Q2', { scope: 'col' }),
    ],
    rows: [
      [{ data: 'Revenue', header: true, scope: 'col' }, '10', '20'],
    ],
    intended: {
      colHeaders: ['Quarter', 'Q1', 'Q2'],
      rowHeaders: { 0: 'Revenue' },
      headerRoles: {
        thead: ['undetermined', 'columnheader', 'columnheader'],
        body: { '0:0': 'undetermined' },
      },
      notes: 'Negative control: HTML is valid but the explicit scope is wrong (a column header marked row, a row header marked col). An automatic rule must preserve it; AT will report the wrong thing. Do not treat observed role as a bug in the automatic rule.',
      negative: true,
    },
  },
];

/** Column-header text for a grid column, expanding colspan. Used only to write INTENDED.md. */
export function intendedColumnHeaders(c) {
  const out = [];
  for (const cell of c.header || []) {
    const text = typeof cell === 'string' ? cell : cell.data;
    const plain = text.replace(/<[^>]+>/g, '').trim();
    const span = (typeof cell === 'object' && cell.colspan) || 1;
    for (let i = 0; i < span; i++) out.push(c.intended?.colHeaders?.[out.length] ?? plain ?? null);
  }
  return out;
}
