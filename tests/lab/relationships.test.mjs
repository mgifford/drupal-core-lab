// The cross-issue graph prototype (tools/relationships/lib.mjs): diff parsing, hunk overlap, provenance,
// deterministic output and the reviewer-facing report. Pure: no network, no disk, no browser.
//   node --test tests/lab/relationships.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import {
  canonical, checkGraph, buildGraph, fileOverlap, issueBundle, parseDiff, parsePhpFile, renderIndex, renderIssueReport,
  sha256, symbolAt, classPath, ASSERTION_TYPES,
} from '../../tools/relationships/lib.mjs';

const NOW = '2026-12-01T12:00:00.000Z';
const mr = (iid, sha) => ({ iid, sha, state: 'opened', branch: `${iid}-branch`, url: `https://git.drupalcode.org/project/drupal/-/merge_requests/${iid}` });

function diff(files) {
  const out = [];
  for (const f of files) {
    out.push(`diff --git a/${f.path} b/${f.path}`, `--- a/${f.path}`, `+++ b/${f.path}`);
    for (const h of f.hunks) {
      out.push(`@@ -${h.oldStart},${h.oldLines} +${h.newStart},${h.newLines} @@`);
      out.push(' context');
      out.push('+added');
      out.push('-removed');
    }
  }
  return out.join('\n');
}

function input(nid, { status = '13', title = `Issue ${nid}`, related = [], comments = [], files = [], iid = Number(nid), sha = `${nid}`.padEnd(40, 'a') } = {}) {
  return {
    nid: String(nid),
    snapshotSha: sha256(`snapshot-${nid}`),
    statusRecord: null,
    snapshot: {
      fetchedAt: '2026-11-30T00:00:00Z',
      url: `https://www.drupal.org/project/drupal/issues/${nid}`,
      node: { title, status, component: 'forms system', priority: '200', category: '1' },
      related,
      comments,
      mr: mr(iid, sha),
      diff: { text: diff(files) },
    },
  };
}

test('parseDiff extracts files, hunks, ranges and line counts', () => {
  const d = parseDiff(diff([
    { path: 'core/lib/Foo.php', hunks: [{ oldStart: 10, oldLines: 6, newStart: 10, newLines: 8 }] },
    { path: 'core/modules/foo/tests/src/Unit/FooTest.php', hunks: [{ oldStart: 5, oldLines: 3, newStart: 5, newLines: 4 }] },
  ]));
  assert.equal(d.files.length, 2);
  assert.deepEqual(d.files[0].ranges, [[10, 17]]);
  assert.equal(d.insertions, 2);
  assert.equal(d.deletions, 2);
});

test('fileOverlap distinguishes source overlap, same file and test files', () => {
  const a = parseDiff(diff([{ path: 'core/lib/Foo.php', hunks: [{ oldStart: 10, oldLines: 6, newStart: 10, newLines: 8 }] }]));
  const b = parseDiff(diff([{ path: 'core/lib/Foo.php', hunks: [{ oldStart: 15, oldLines: 3, newStart: 15, newLines: 5 }] }]));
  const c = parseDiff(diff([{ path: 'core/lib/Foo.php', hunks: [{ oldStart: 100, oldLines: 2, newStart: 100, newLines: 2 }] }]));
  assert.equal(fileOverlap(a, b).source[0].overlaps.length, 1);
  assert.equal(fileOverlap(a, c).source[0].overlaps.length, 0);
});

test('buildGraph records provenance, references, overlaps and shared tests', () => {
  const graph = buildGraph([
    input('1001', {
      related: [{ nid: '1002', how: ['related'] }],
      comments: [{ n: 1, text: 'Related to #1002', sha8: 'c1' }],
      files: [{ path: 'core/lib/Foo.php', hunks: [{ oldStart: 10, oldLines: 6, newStart: 10, newLines: 8 }] }, { path: 'core/modules/foo/tests/src/Unit/FooTest.php', hunks: [{ oldStart: 5, oldLines: 3, newStart: 5, newLines: 4 }] }],
    }),
    input('1002', {
      status: '3',
      related: [{ nid: '1001', how: ['lists this issue as related'] }],
      files: [{ path: 'core/lib/Foo.php', hunks: [{ oldStart: 15, oldLines: 3, newStart: 15, newLines: 5 }] }, { path: 'core/modules/foo/tests/src/Unit/FooTest.php', hunks: [{ oldStart: 5, oldLines: 3, newStart: 5, newLines: 4 }] }],
    }),
    input('1003', { status: '1', title: 'Unrelated issue' }),
  ], { now: NOW });

  const types = graph.assertions.map((a) => a.type);
  for (const t of ['explicitly_linked', 'references', 'overlaps_patch', 'shares_test', 'modifies']) assert.ok(types.includes(t), `missing ${t}`);
  assert.equal(types.filter((t) => t === 'explicitly_linked').length, 1, 'the related link is one symmetric assertion, not two');
  const overlap = graph.assertions.find((a) => a.type === 'overlaps_patch');
  assert.equal(overlap.status, 'supported');
  assert.ok(overlap.reason_codes.includes('same_hunk_range'));
  assert.equal(overlap.review.status, 'unreviewed');
  const issue2 = graph.nodes.find((n) => n.id === 'issue:1002');
  assert.equal(issue2.attrs.status, 'Closed (duplicate)');
  assert.equal(issue2.attrs.duplicate_target_unresolved, true);
  assert.deepEqual(checkGraph(graph), []);
  for (const a of graph.assertions) assert.ok(ASSERTION_TYPES.has(a.type));
});

test('output is deterministic for the same snapshot data and timestamp', () => {
  const rows = [
    input('1001', { related: [{ nid: '1002', how: ['related'] }], files: [{ path: 'core/lib/Foo.php', hunks: [{ oldStart: 10, oldLines: 4, newStart: 10, newLines: 4 }] }] }),
    input('1002', { files: [{ path: 'core/lib/Foo.php', hunks: [{ oldStart: 11, oldLines: 4, newStart: 11, newLines: 4 }] }] }),
  ];
  assert.equal(canonical(buildGraph(rows, { now: NOW })), canonical(buildGraph(rows, { now: NOW })));
});

test('reports explain the evidence and the unknowns', () => {
  const graph = buildGraph([
    input('1001', { related: [{ nid: '1002', how: ['related'] }], comments: [{ n: 1, text: 'See #1002', sha8: 'c1' }], files: [{ path: 'core/lib/Foo.php', hunks: [{ oldStart: 10, oldLines: 6, newStart: 10, newLines: 8 }] }, { path: 'core/modules/foo/tests/src/Unit/FooTest.php', hunks: [{ oldStart: 5, oldLines: 3, newStart: 5, newLines: 4 }] }] }),
    input('1002', { files: [{ path: 'core/lib/Foo.php', hunks: [{ oldStart: 15, oldLines: 3, newStart: 15, newLines: 5 }] }, { path: 'core/modules/foo/tests/src/Unit/FooTest.php', hunks: [{ oldStart: 5, oldLines: 3, newStart: 5, newLines: 4 }] }] }),
  ], { now: NOW });
  const report = renderIssueReport(graph, '1001');
  assert.match(report, /Tracker links/);
  assert.match(report, /Code overlap/);
  assert.match(report, /does not establish a shared root cause/);
  assert.match(report, /overlapping lines/);
  const bundle = issueBundle(graph, '1001');
  assert.equal(bundle.issue.id, 'issue:1001');
  assert.ok(bundle.assertions.some((a) => a.type === 'overlaps_patch'));
  const index = renderIndex(graph);
  assert.match(index, /Relationship prototype index/);
  const row = index.split('\n').find((l) => l.includes('[#1001]'));
  const cells = row.split('|').map((x) => x.trim());
  assert.equal(cells[5], '1', '1001 has one other tracker-linked issue');
  assert.equal(cells[6], '1', '1001 overlaps one patch');
  assert.equal(cells[7], '1', '1001 shares one test file');
});

test('a parent link is one directional fact, not two reversed edges', () => {
  const graph = buildGraph([
    input('2001', { related: [{ nid: '2002', how: ['parent'] }] }),
    input('2002', { related: [{ nid: '2001', how: ['child (names this issue as its parent)'] }] }),
  ], { now: NOW });
  const parents = graph.assertions.filter((a) => a.type === 'parent_of');
  assert.equal(parents.length, 1);
  assert.equal(parents[0].subject, 'issue:2002');
  assert.equal(parents[0].object, 'issue:2001');
});

test('status.json labels are not mistaken for numeric codes', () => {
  const row = input('3001');
  row.statusRecord = { status: 'Needs work', statusCode: 13, priority: 'Normal', category: 'Bug report', component: 'forms system', tags: ['Accessibility'] };
  const graph = buildGraph([row], { now: NOW });
  const issue = graph.nodes.find((n) => n.id === 'issue:3001');
  assert.equal(issue.attrs.priority, 'Normal');
  assert.equal(issue.attrs.category, 'Bug report');
  assert.deepEqual(issue.attrs.tags, ['Accessibility']);
});

test('parsePhpFile resolves classes, methods, aliases and parents', () => {
  const text = `<?php
namespace Drupal\\inline_form_errors;

use Drupal\\Core\\Form\\FormErrorHandler as CoreFormErrorHandler;

class FormErrorHandler extends CoreFormErrorHandler {
  public function displayErrorMessages(array $form): void {
    $id = $form['#id'] ?? null;
    if ($id) {
      return;
    }
  }
}
`;
  const parsed = parsePhpFile(text);
  assert.equal(parsed.classes.length, 1);
  assert.equal(parsed.classes[0].fqn, 'Drupal\\inline_form_errors\\FormErrorHandler');
  assert.equal(parsed.classes[0].parent_fqn, 'Drupal\\Core\\Form\\FormErrorHandler');
  assert.equal(parsed.classes[0].methods[0].name, 'displayErrorMessages');
  const sym = symbolAt(parsed, 7, 8);
  assert.equal(sym.fqn, 'Drupal\\inline_form_errors\\FormErrorHandler::displayErrorMessages');
  assert.equal(classPath('Drupal\\Core\\Form\\FormErrorHandler'), 'core/lib/Drupal/Core/Form/FormErrorHandler.php');
});

test('symbol overlap and inheritance coupling are recorded when a checkout is readable', () => {
  const child = `<?php
namespace Drupal\\inline_form_errors;

use Drupal\\Core\\Form\\FormErrorHandler as CoreFormErrorHandler;

class FormErrorHandler extends CoreFormErrorHandler {
  public function displayErrorMessages(array $form): void {
    $id = $form['#id'] ?? null;
    if ($id) {
      return;
    }
  }
}
`;
  const parent = `<?php
namespace Drupal\\Core\\Form;

class FormErrorHandler {
  public function handleFormErrors(array $form): void {
    $messages = [];
  }
}
`;
  const files = {
    'core/modules/inline_form_errors/src/FormErrorHandler.php': child,
    'core/lib/Drupal/Core/Form/FormErrorHandler.php': parent,
  };
  const graph = buildGraph([
    input('4001', { files: [{ path: 'core/modules/inline_form_errors/src/FormErrorHandler.php', hunks: [{ oldStart: 7, oldLines: 2, newStart: 7, newLines: 2 }] }] }),
    input('4002', { files: [{ path: 'core/modules/inline_form_errors/src/FormErrorHandler.php', hunks: [{ oldStart: 8, oldLines: 2, newStart: 8, newLines: 2 }] }] }),
    input('4003', { files: [{ path: 'core/lib/Drupal/Core/Form/FormErrorHandler.php', hunks: [{ oldStart: 5, oldLines: 2, newStart: 5, newLines: 2 }] }] }),
  ], { now: NOW, readFile: (p) => files[p] || null, symbolSource: 'test-checkout' });
  const overlap = graph.assertions.find((a) => a.type === 'overlaps_patch' && a.reason_codes.includes('same_symbol'));
  assert.ok(overlap, 'a same-symbol overlap is present');
  assert.equal(overlap.status, 'supported');
  const coupling = graph.assertions.find((a) => a.type === 'architecturally_coupled');
  assert.ok(coupling, 'inheritance coupling is present');
  assert.match(coupling.explanation, /FormErrorHandler/);
  assert.ok(graph.nodes.some((n) => n.id.includes('::displayErrorMessages')));
  assert.deepEqual(checkGraph(graph), []);
});

test('a snapshot MR that differs from status.json is recorded, not hidden', () => {
  const row = input('5001');
  row.statusRecord = { status: 'Needs work', statusCode: 13, mr: { iid: 9999 } };
  const graph = buildGraph([row], { now: NOW });
  const issue = graph.nodes.find((n) => n.id === 'issue:5001');
  assert.equal(issue.attrs.mr_mismatch, true);
  assert.equal(issue.attrs.snapshot_mr_iid, 5001);
  assert.equal(issue.attrs.status_mr_iid, 9999);
  assert.match(renderIssueReport(graph, '5001'), /Snapshot\/status mismatch/);
});
