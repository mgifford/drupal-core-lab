#!/usr/bin/env node
// Generates the Drupal fixture module for #3566687 from the same case model as the standalone HTML.
// The module is a test-support patch (applied to both Before and After); it is never code under test.
//
// Usage: node reports/issues/3566687/fixtures/build-drupal-module.mjs
// Writes fixtures/drupal/table_scope_fixture/ (info.yml, routing.yml, controller, form).
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { CASES } from './cases.mjs';

const here = path.dirname(fileURLToPath(import.meta.url));
const out = path.join(here, 'drupal', 'table_scope_fixture');
fs.rmSync(path.join(here, 'drupal'), { recursive: true, force: true });
fs.mkdirSync(path.join(out, 'src', 'Controller'), { recursive: true });
fs.mkdirSync(path.join(out, 'src', 'Form'), { recursive: true });

const q = (s) => "'" + String(s).replace(/\\/g, '\\\\').replace(/'/g, "\\'") + "'";
const isMarkup = (s) => typeof s === 'string' && /<[a-z][\s\S]*>/i.test(s);

function content(v) {
  if (isMarkup(v)) return `Markup::create(${q(v)})`;
  return q(v);
}

function phpCell(cell, { headerRow = false, sortable = false } = {}) {
  if (typeof cell === 'string') {
    return sortable ? q(cell.replace(/<[^>]+>/g, '')) : content(cell);
  }
  const a = [];
  // `data` first, then attributes in a stable order.
  a.push(`'data' => ${content(cell.data)}`);
  if (headerRow) {
    if (cell.header === false) a.push(`'header' => FALSE`);
    if (cell.field) a.push(`'field' => ${q(cell.field)}`);
    if (cell.sort) a.push(`'sort' => ${q(cell.sort)}`);
  }
  else if (cell.header === true) {
    a.push(`'header' => TRUE`);
  }
  for (const key of ['scope', 'id', 'headers']) {
    if (cell[key] !== undefined) a.push(`${q(key)} => ${q(cell[key])}`);
  }
  for (const key of ['colspan', 'rowspan']) {
    if (cell[key] !== undefined) a.push(`${q(key)} => ${Number(cell[key])}`);
  }
  if (cell.class) a.push(`'class' => [${[].concat(cell.class).map(q).join(', ')}]`);
  return `[${a.join(', ')}]`;
}

function phpRows(rows) {
  if (!rows?.length) return '[]';
  const parts = rows.map((row) => `[\n          ${row.map((c) => phpCell(c)).join(',\n          ')},\n        ]`);
  return `[\n        ${parts.join(',\n        ')},\n      ]`;
}

function phpHeader(header) {
  if (!header?.length) return '[]';
  const parts = header.map((c) => phpCell(c, { headerRow: true, sortable: true }));
  return `[\n        ${parts.join(',\n        ')},\n      ]`;
}

function phpColgroups(groups) {
  if (!groups?.length) return '';
  const parts = groups.map((g) => {
    const attrs = Object.entries(g.attrs || {}).map(([k, v]) => `${q(k)} => ${q(v)}`);
    if (g.cols?.length) {
      const cols = g.cols.map((col) => `[${Object.entries(col.attrs || {}).map(([k, v]) => `${q(k)} => ${q(v)}`).join(', ')}]`);
      return `[\n        ${attrs.join(', ')},\n        'data' => [${cols.join(', ')}],\n      ]`;
    }
    return `[${attrs.join(', ')}]`;
  });
  return `\n      '#colgroups' => [\n        ${parts.join(',\n        ')},\n      ],`;
}

const staticCases = CASES.filter((c) => !['tableselect', 'tabledrag'].includes(c.id));

const tableCalls = staticCases.map((c) => {
  const options = [];
  if (c.empty) options.push(`'#empty' => ${q(c.empty)}`);
  options.push(`'#responsive' => ${c.responsive ? 'TRUE' : 'FALSE'}`);
  options.push(`'#sticky' => FALSE`);
  return `    $build[${q('case_' + c.id)}] = [
      '#type' => 'table',
      '#caption' => ${q(c.caption)},
      '#attributes' => ['id' => ${q('t-' + c.id)}, 'data-case' => ${q(c.id)}],
      '#header' => ${phpHeader(c.header)},
      '#rows' => ${phpRows(c.rows)},
${c.footer ? `      '#footer' => ${phpRows(c.footer)},\n` : ''}${phpColgroups(c.colgroups)}${options.length ? `\n      ${options.join(',\n      ')},\n` : ''}    ];
`;
}).join('\n');

const intro = `<p>Fixture for Drupal core issue #3566687 (automatic <code>th</code> scope). Tables are built with the
<code>#type =&gt; 'table'</code> render element; the tableselect and tabledrag tables are a form.
Each table has a stable id and caption. Test-support only: this module is not part of the change under test.</p>`;

fs.writeFileSync(path.join(out, 'table_scope_fixture.info.yml'), `name: 'Table scope fixture'
type: module
description: 'Fixture tables for Drupal core issue #3566687 (automatic th scope).'
package: Testing
version: VERSION
`);
fs.writeFileSync(path.join(out, 'table_scope_fixture.routing.yml'), `table_scope_fixture.page:
  path: '/repro-3566687'
  defaults:
    _controller: '\\Drupal\\table_scope_fixture\\Controller\\TableScopeFixtureController::build'
    _title: 'Table scope fixture (#3566687)'
  requirements:
    _access: 'TRUE'
`);
fs.writeFileSync(path.join(out, 'src', 'Controller', 'TableScopeFixtureController.php'), `<?php

namespace Drupal\\table_scope_fixture\\Controller;

use Drupal\\Core\\Controller\\ControllerBase;
use Drupal\\Core\\Render\\Markup;

/**
 * Renders fixture tables for #3566687.
 *
 * Test-support code. It builds its tables with the public table render element so
 * that the markup is produced by core, not by the fixture.
 */
class TableScopeFixtureController extends ControllerBase {

  /**
   * Builds the fixture page.
   *
   * @return array
   *   A render array.
   */
  public function build() {
    $build = [];
    $build['intro'] = ['#markup' => Markup::create(${q(intro)})];
${tableCalls}
    $build['form'] = $this->formBuilder()->getForm('Drupal\\table_scope_fixture\\Form\\TableScopeFixtureForm');
    return $build;
  }

}
`);
fs.writeFileSync(path.join(out, 'src', 'Form', 'TableScopeFixtureForm.php'), `<?php

namespace Drupal\\table_scope_fixture\\Form;

use Drupal\\Core\\Form\\FormBase;
use Drupal\\Core\\Form\\FormStateInterface;

/**
 * Tableselect and tabledrag fixture tables for #3566687.
 */
class TableScopeFixtureForm extends FormBase {

  /**
   * {@inheritdoc}
   */
  public function getFormId() {
    return 'table_scope_fixture_form';
  }

  /**
   * {@inheritdoc}
   */
  public function buildForm(array $form, FormStateInterface $form_state) {
    $form['#attributes']['id'] = 'table-scope-fixture-form';

    $form['tableselect_table'] = [
      '#type' => 'tableselect',
      '#caption' => 'Tableselect with a selection column',
      '#attributes' => ['id' => 't-tableselect', 'data-case' => 'tableselect'],
      '#header' => [
        'task' => 'Task',
        'owner' => 'Owner',
      ],
      '#options' => [
        'row-a' => ['task' => 'Ship order', 'owner' => 'Ana'],
        'row-b' => ['task' => 'Invoice', 'owner' => 'Ben'],
      ],
      '#js_select' => TRUE,
    ];

    $form['tabledrag_table'] = [
      '#type' => 'table',
      '#caption' => 'Tabledrag rows',
      '#attributes' => ['id' => 't-tabledrag', 'data-case' => 'tabledrag'],
      '#header' => ['Item', 'Weight'],
      '#tabledrag' => [
        [
          'action' => 'order',
          'relationship' => 'sibling',
          'group' => 'table-scope-fixture-weight',
        ],
      ],
    ];
    for ($i = 0; $i < 2; $i++) {
      $key = 'row-' . $i;
      $form['tabledrag_table'][$key] = [
        '#attributes' => ['class' => ['draggable']],
        'item' => ['#plain_text' => 'Item ' . ($i + 1)],
        'weight' => [
          '#type' => 'textfield',
          '#size' => 4,
          '#default_value' => $i,
          '#attributes' => [
            'class' => ['table-scope-fixture-weight'],
            'aria-label' => 'Weight for Item ' . ($i + 1),
          ],
        ],
      ];
    }

    $form['actions']['submit'] = [
      '#type' => 'submit',
      '#value' => 'Save',
    ];
    return $form;
  }

  /**
   * {@inheritdoc}
   */
  public function submitForm(array &$form, FormStateInterface $form_state) {
    $this->messenger()->addStatus('Saved.');
  }

}
`);

console.log(`wrote Drupal fixture module to ${path.relative(process.cwd(), out)}`);
