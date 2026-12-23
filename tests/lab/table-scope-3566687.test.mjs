import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { CASES, VARIANTS } from '../../reports/issues/3566687/fixtures/cases.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const read = (file) => fs.readFileSync(path.join(root, file), 'utf8');
const issueVariants = JSON.parse(read('reports/issues/3566687/variants.json'));

test('3566687 fixture covers Drupal table configurations and negative controls', () => {
  assert.equal(CASES.length, 19);
  for (const id of ['simple-columns', 'simple-row-headers', 'offset-row-header', 'all-header-row', 'full-width-section', 'footer-totals', 'explicit-scope-preserved', 'explicit-headers-id', 'colspan-rowspan', 'empty-state', 'tableselect', 'tabledrag']) {
    assert.ok(CASES.some((item) => item.id === id), `missing fixture case ${id}`);
  }
  assert.ok(CASES.filter((item) => item.intended.negative === true || item.intended.negative === 'ambiguous').length >= 2, 'expected negative controls for ambiguous table headers');
  assert.equal(VARIANTS.find((item) => item.id === 'col-only')?.autoRow, false);
});

test('3566687 pinned and latest variants use the Drupal recipe and column-only patch stack', () => {
  const pinned = issueVariants.find((item) => item.slug === '3566687-col-only');
  const latest = issueVariants.find((item) => item.slug === '3566687-col-only-latest');
  assert.ok(pinned);
  assert.ok(latest);
  assert.equal(pinned.recipe, 'repro_3566687');
  assert.equal(pinned.testExtensions, true);
  assert.deepEqual(pinned.before.patches, ['reports/issues/3566687/branches/3566687-fixture.patch']);
  assert.deepEqual(pinned.after.patches, [
    'reports/issues/3566687/branches/3566687-fixture.patch',
    'reports/issues/3566687/branches/3566687-col-only.patch',
  ]);
  assert.equal(latest.extends, pinned.slug);
  assert.equal(latest.core.ref, 'main');
});

test('3566687 replay captures screenshots, accessibility trees and synthetic speech', () => {
  const script = read('tools/playwright/evaluate-3566687.mjs');
  assert.match(script, /table\.screenshot/);
  assert.match(script, /ariaSnapshot/);
  assert.match(script, /virtualPhrases/);
  assert.match(script, /axeScan/);
  assert.match(script, /not a real VoiceOver or NVDA session/);
});
