#!/usr/bin/env node
// Builds the standalone HTML editions of the #3566687 table fixture and INTENDED.md / intended.json.
//
// The same CASES model that this file renders is also emitted as a Drupal fixture module by
// build-drupal-module.mjs, so the browser tests can run without Drupal or DDEV and then be checked
// against captured Drupal output.
//
// Usage: node reports/issues/3566687/fixtures/standalone/build.mjs
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { CASES, VARIANTS } from '../cases.mjs';

const here = path.dirname(fileURLToPath(import.meta.url));
const outDir = here;

const esc = (s) => String(s ?? '')
  .replace(/&/g, '&amp;')
  .replace(/"/g, '&quot;')
  .replace(/</g, '&lt;')
  .replace(/>/g, '&gt;');
// Fixture content may deliberately contain markup (links, inputs). Anything with a tag is inserted as-is.
// The fixture is authored here; no untrusted input reaches this file.
const isMarkup = (s) => typeof s === 'string' && /<[a-z][\s\S]*>/i.test(s);
const text = (s) => (isMarkup(s) ? String(s) : esc(s));

const priorityClasses = ['priority-medium', 'priority-low'];

/** Place cells into visual grid positions, honouring colspan/rowspan. */
function grid(cells, occupied = [], rowIndex = 0) {
  const placed = [];
  let col = 0;
  for (let i = 0; i < cells.length; i++) {
    while (occupied[`${rowIndex}:${col}`]) col++;
    const cell = cells[i];
    const colspan = (typeof cell === 'object' && cell.colspan) || 1;
    const rowspan = (typeof cell === 'object' && cell.rowspan) || 1;
    placed.push({ cell, index: i, col, colspan, rowspan });
    for (let dr = 0; dr < rowspan; dr++) {
      for (let dc = 0; dc < colspan; dc++) occupied[`${rowIndex + dr}:${col + dc}`] = true;
    }
    col += colspan;
  }
  return placed;
}

function layout(c) {
  const occupied = {};
  const head = grid(c.header || [], occupied, 0);
  const headRows = 1;
  const body = [];
  let r = 0;
  for (const rowCells of c.rows || []) {
    body.push({ rowIndex: r, cells: grid(rowCells, occupied, headRows + r) });
    r++;
  }
  const footer = [];
  let f = 0;
  for (const rowCells of c.footer || []) {
    footer.push({ rowIndex: f, cells: grid(rowCells, {}, f) });
    f++;
  }
  return { head, body, footer, headRows };
}

function colHeadersByVcol(c, lay) {
  const map = {};
  for (const h of lay.head) {
    const label = typeof h.cell === 'string' ? h.cell : h.cell.data;
    const plain = String(label ?? '').replace(/<[^>]+>/g, '').trim();
    for (let dc = 0; dc < h.colspan; dc++) map[h.col + dc] = plain || null;
  }
  return map;
}

function rowClasses(c, index) {
  if (c.sortable) return index % 2 === 0 ? 'odd' : 'even';
  return index % 2 === 0 ? 'odd' : 'even';
}

function cellAttrs(cell, extra = {}, extraClass = []) {
  const a = [];
  const classes = [];
  if (typeof cell === 'object' && cell) {
    for (const [k, v] of Object.entries(cell)) {
      if (['data', 'header', 'field', 'sort', 'class'].includes(k)) continue;
      if (v === undefined || v === null || v === false) continue;
      a.push(`${k}="${esc(v)}"`);
    }
    if (cell.class) classes.push(...[].concat(cell.class));
  }
  classes.push(...extraClass.filter(Boolean));
  if (classes.length) a.push(`class="${esc([...new Set(classes)].join(' '))}"`);
  for (const [k, v] of Object.entries(extra)) if (v !== undefined && v !== null) a.push(`${k}="${esc(v)}"`);
  return a.length ? ' ' + a.join(' ') : '';
}

function scopeFor(stage, variant, tag, sourceIndex, hasDataCell, rowCells) {
  if (tag !== 'th') return null;
  const explicit = typeof rowCells?.[sourceIndex] === 'object' ? rowCells[sourceIndex].scope : undefined;
  if (explicit) return explicit;
  if (stage === 'thead') return variant.autoCol ? 'col' : null;
  if (stage === 'body' || stage === 'footer') {
    if (variant.autoRow === 'all') return 'row';
    if (variant.autoRow === 'first-with-data' && sourceIndex === 0 && hasDataCell) return 'row';
  }
  return null;
}

function renderHead(c, lay, variant) {
  if (!lay.head.length) return '';
  const tds = lay.head.map((h) => {
    const isHeader = !(typeof h.cell === 'object' && h.cell.header === false);
    const tag = isHeader ? 'th' : 'td';
    const scope = scopeFor('thead', variant, tag, h.index, true, c.header);
    const extra = { 'data-cell': `${c.id}:h${h.col}` };
    if (scope) extra.scope = scope;
    return `        <${tag}${cellAttrs(h.cell, extra)}>${text(typeof h.cell === 'string' ? h.cell : h.cell.data)}</${tag}>`;
  }).join('\n');
  return `      <thead>\n        <tr>\n${tds}\n        </tr>\n      </thead>`;
}

function responsiveClasses(c, lay, col) {
  if (!c.responsive) return [];
  const h = lay.head.find((x) => x.col === col || (col >= x.col && col < x.col + x.colspan));
  if (!h || typeof h.cell !== 'object' || !Array.isArray(h.cell.class)) return [];
  return h.cell.class.filter((x) => priorityClasses.includes(x));
}

function renderRows(c, lay, variant) {
  const headMap = colHeadersByVcol(c, lay);
  const rows = lay.body.map((row) => {
    const hasDataCell = row.cells.some((x) => !(typeof x.cell === 'object' && x.cell.header === true));
    const tds = row.cells.map((x) => {
      const isHeader = typeof x.cell === 'object' && x.cell.header === true;
      const tag = isHeader ? 'th' : 'td';
      const scope = scopeFor('body', variant, tag, x.index, hasDataCell, (c.rows || [])[row.rowIndex]);
      const extra = { 'data-cell': `${c.id}:r${row.rowIndex}c${x.col}` };
      if (scope) extra.scope = scope;
      const extraClasses = responsiveClasses(c, lay, x.col);
      return `            <${tag}${cellAttrs(x.cell, extra, extraClasses)}>${text(typeof x.cell === 'string' ? x.cell : x.cell.data)}</${tag}>`;
    }).join('\n');
    return `          <tr class="${rowClasses(c, row.rowIndex)}">\n${tds}\n          </tr>`;
  }).join('\n');
  if (!c.rows?.length) {
    if (!c.empty) return '';
    const cols = (c.header || []).reduce((n, x) => n + ((typeof x === 'object' && x.colspan) || 1), 0);
    return `      <tbody>\n          <tr class="odd">\n            <td colspan="${cols}" class="empty message" data-cell="${c.id}:empty">${esc(c.empty)}</td>\n          </tr>\n      </tbody>`;
  }
  return `      <tbody>\n${rows}\n      </tbody>`;
}

function renderFooter(c, lay, variant) {
  if (!c.footer?.length) return '';
  const rows = lay.footer.map((row) => {
    const hasDataCell = row.cells.some((x) => !(typeof x.cell === 'object' && x.cell.header === true));
    const tds = row.cells.map((x) => {
      const isHeader = typeof x.cell === 'object' && x.cell.header === true;
      const tag = isHeader ? 'th' : 'td';
      const scope = scopeFor('footer', variant, tag, x.index, hasDataCell, c.footer[row.rowIndex]);
      const extra = { 'data-cell': `${c.id}:f${row.rowIndex}c${x.col}` };
      if (scope) extra.scope = scope;
      return `            <${tag}${cellAttrs(x.cell, extra)}>${text(typeof x.cell === 'string' ? x.cell : x.cell.data)}</${tag}>`;
    }).join('\n');
    return `          <tr>\n${tds}\n          </tr>`;
  }).join('\n');
  return `      <tfoot>\n${rows}\n      </tfoot>`;
}

function renderColgroups(c) {
  if (!c.colgroups?.length) return '';
  const groups = c.colgroups.map((g) => {
    const attrs = g.attrs || {};
    const a = Object.entries(attrs).map(([k, v]) => `${k}="${esc(v)}"`).join(' ');
    if (g.cols?.length) {
      const cols = g.cols.map((col) => {
        const ca = Object.entries(col.attrs || {}).map(([k, v]) => `${k}="${esc(v)}"`).join(' ');
        return `          <col${ca ? ' ' + ca : ''}>`;
      }).join('\n');
      return `        <colgroup${a ? ' ' + a : ''}>\n${cols}\n        </colgroup>`;
    }
    return `        <colgroup${a ? ' ' + a : ''}></colgroup>`;
  }).join('\n');
  return groups;
}

function renderTable(c, variant) {
  const lay = layout(c);
  if (c.sortable && lay.head[0]) {
    const cell = lay.head[0].cell;
    if (typeof cell === 'object') cell.sortAttr = 'ascending';
  }
  const tableClass = [
    c.responsive ? 'responsive-enabled' : '',
  ].filter(Boolean);
  const tableAttrs = [];
  tableAttrs.push(`id="t-${c.id}"`);
  tableAttrs.push(`data-case="${c.id}"`);
  if (tableClass.length) tableAttrs.push(`class="${tableClass.join(' ')}"`);
  if (c.tabledrag) tableAttrs.push(`data-drupal-tabledrag="t-${c.id}"`);
  if (!c.tableselect) tableAttrs.push('data-striping="1"');
  const label = esc(c.caption);
  const thead = renderHead(c, lay, variant);
  const tbody = renderRows(c, lay, variant);
  const tfoot = renderFooter(c, lay, variant);
  const colgroups = renderColgroups(c);
  return `<section class="case" id="case-${c.id}">
    <h2>${esc(c.id)}: ${esc(c.caption)}</h2>
    <p class="case-summary">${esc(c.summary)}${c.negative ? ' <strong class="negative">Negative control.</strong>' : ''}</p>
    <table ${tableAttrs.join(' ')} aria-describedby="desc-${c.id}">
      <caption>${esc(c.caption)}</caption>
${colgroups ? colgroups + '\n' : ''}${thead}
${tbody}
${tfoot ? tfoot + '\n' : ''}    </table>
    <p id="desc-${c.id}" class="case-desc">${esc(c.summary)}</p>
  </section>`;
}

function page(variant) {
  const tables = CASES.map((c) => renderTable(c, variant)).join('\n\n');
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>#3566687 table semantics fixture - ${esc(variant.label)}</title>
<style>
  body { font: 16px/1.5 system-ui, sans-serif; margin: 1rem 2rem; max-width: 70rem; }
  table { border-collapse: collapse; margin: 0.5rem 0 1rem; min-width: 30rem; }
  caption { text-align: left; font-weight: 600; padding: 0.25rem 0; }
  th, td { border: 1px solid #767676; padding: 0.3rem 0.6rem; text-align: left; vertical-align: top; }
  thead th { background: #eee; }
  tfoot th, tfoot td { border-top: 3px double #333; }
  .case { border-top: 1px solid #ccc; padding-top: 0.5rem; margin-top: 1.5rem; }
  .case-summary, .case-desc { margin: 0.25rem 0; }
  .negative { color: #8a1f11; }
  [scope="rowgroup"], [scope="colgroup"] { outline: 2px dashed #8a1f11; }
</style>
</head>
<body>
<h1>#3566687 table semantics fixture</h1>
<p>Edition: <strong>${esc(variant.label)}</strong>. Cases are identical across editions except for attributes added by the automatic-scope rule under test. Captions are the accessible names.</p>
${tables}
</body>
</html>
`;
}

// -------------------------------------------------------------------------------------------------
// Intended relationships
// -------------------------------------------------------------------------------------------------
function plainText(s) {
  return String(s ?? '').replace(/<[^>]+>/g, '').replace(/\s+/g, ' ').trim();
}

function intendedModel(c) {
  const lay = layout(c);
  const headMap = colHeadersByVcol(c, lay);
  const roleOf = (stage, rowIndex, col, sourceIndex) => {
    const key = stage === 'thead' ? `${sourceIndex}` : `${rowIndex}:${col}`;
    const table = c.intended?.headerRoles?.[stage] || {};
    if (stage === 'thead') {
      const arr = Array.isArray(table) ? table : [];
      return arr[sourceIndex] ?? arr[col] ?? 'undetermined';
    }
    return table[key] ?? (c.intended?.rowHeaders?.[`${rowIndex}`] && col === 0 ? 'rowheader' : 'undetermined');
  };
  const cells = [];
  for (const h of lay.head) {
    const isHeader = !(typeof h.cell === 'object' && h.cell.header === false);
    cells.push({
      key: `${c.id}:h${h.col}`,
      sample: `${c.id}:h${h.col}`,
      stage: 'thead',
      role: isHeader ? roleOf('thead', 0, h.col, h.index) : 'cell',
      text: plainText(typeof h.cell === 'string' ? h.cell : h.cell.data),
      intendedRowHeaders: [],
      intendedColumnHeaders: [],
    });
  }
  for (const row of lay.body) {
    for (const x of row.cells) {
      const isHeader = typeof x.cell === 'object' && x.cell.header === true;
      const text = plainText(typeof x.cell === 'string' ? x.cell : x.cell.data);
      const rowHeaderText = c.intended?.rowHeaders?.[`${row.rowIndex}`] ?? null;
      const colText = headMap[x.col] ?? null;
      if (isHeader) {
        cells.push({
          key: `${c.id}:r${row.rowIndex}c${x.col}`,
          stage: 'body',
          role: roleOf('body', row.rowIndex, x.col, x.index),
          text,
          intendedRowHeaders: [],
          intendedColumnHeaders: [],
        });
      } else {
        cells.push({
          key: `${c.id}:r${row.rowIndex}c${x.col}`,
          stage: 'body',
          role: 'cell',
          text,
          intendedRowHeaders: rowHeaderText ? [rowHeaderText] : [],
          intendedColumnHeaders: colText ? [colText] : [],
        });
      }
    }
  }
  for (const row of lay.footer) {
    for (const x of row.cells) {
      const isHeader = typeof x.cell === 'object' && x.cell.header === true;
      const text = plainText(typeof x.cell === 'string' ? x.cell : x.cell.data);
      const rowHeaderText = c.intended?.rowHeaders?.[`footer${row.rowIndex}`] ?? null;
      const colText = headMap[x.col] ?? null;
      cells.push({
        key: `${c.id}:f${row.rowIndex}c${x.col}`,
        stage: 'footer',
        role: isHeader ? roleOf('footer', row.rowIndex, x.col, x.index) : 'cell',
        text,
        intendedRowHeaders: isHeader ? [] : (rowHeaderText ? [rowHeaderText] : []),
        intendedColumnHeaders: isHeader ? [] : (colText ? [colText] : []),
      });
    }
  }
  return { case: c, cells };
}

function intendedMarkdown() {
  const lines = [];
  lines.push('# Intended header relationships for the #3566687 fixture');
  lines.push('');
  lines.push('Hand-written from the visual/semantic design of each table, before and independently of any implementation');
  lines.push('under test. `role` is what assistive technology should receive for that cell. For data (`cell`) rows the two');
  lines.push('association columns name the header cells a correct header graph must provide. `undetermined` means the markup');
  lines.push('is deliberately a negative or ambiguous control: there is no single correct automatic answer, and an');
  lines.push('implementation must not guess.');
  lines.push('');
  lines.push(`Generated ${new Date().toISOString().slice(0, 10)} by \`fixtures/standalone/build.mjs\`; source of truth: \`fixtures/cases.mjs\`.`);
  lines.push('');
  for (const c of CASES) {
    const model = intendedModel(c);
    lines.push(`## ${c.id}: ${c.caption}`);
    lines.push('');
    lines.push(c.summary);
    lines.push('');
    if (c.notes ?? c.intended?.notes) {
      lines.push(`_Intended reading:_ ${c.intended?.notes ?? c.notes}`);
      lines.push('');
    }
    lines.push('| Cell | Text | Intended role | Row header(s) | Column header(s) |');
    lines.push('|---|---|---|---|---|');
    for (const cell of model.cells) {
      const rh = cell.intendedRowHeaders.length ? cell.intendedRowHeaders.join(', ') : '—';
      const ch = cell.intendedColumnHeaders.length ? cell.intendedColumnHeaders.join(', ') : '—';
      lines.push(`| \`${cell.key}\` | ${cell.role === 'cell' ? '' : ''}${cell.text.replace(/\|/g, '\\|') || '—'} | ${cell.role} | ${rh} | ${ch} |`);
    }
    lines.push('');
    if (c.negative) {
      lines.push(`**Negative control.** ${c.negative === 'ambiguous' ? 'Ambiguous by design; no automatic scope should be inferred.' : 'Markup intentionally contradicts the intended table.'}`);
      lines.push('');
    }
  }
  lines.push('## Notes that are not per-cell');
  lines.push('');
  lines.push('- A `th` element\'s scope is a statement about which cells it labels; it does not change the header cell\'s own content.');
  lines.push('- Where a column header spans columns (`Scores`), both covered columns share that header.');
  lines.push('- `Group A` spans two rows, so it is the row header for both; a row header is not necessarily one row deep.');
  lines.push('- Rows used as sub-headings (all-header rows, full-width sections) have no data cells of their own.');
  lines.push('- `tableselect`/`tabledrag` rows contain form controls; their cell content is not a table header.');
  return lines.join('\n') + '\n';
}

let wrote = 0;
for (const variant of VARIANTS) {
  fs.writeFileSync(path.join(outDir, `${variant.id}.html`), page(variant));
  wrote++;
}
fs.writeFileSync(path.join(outDir, 'INTENDED.md'), intendedMarkdown());
fs.writeFileSync(path.join(outDir, 'intended.json'), JSON.stringify(
  Object.fromEntries(CASES.map((c) => [c.id, intendedModel(c)])),
  null, 2,
) + '\n');
console.log(`wrote ${wrote} editions + INTENDED.md + intended.json to ${path.relative(process.cwd(), outDir)}`);
