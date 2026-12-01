// The viewer's simplicity summary: safe reads, capped output, no absolute paths, no crash on corrupt profiles.
//   node --test tests/lab/simplicity-summary.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { latestSimplicity, reportsRel, MAX_GATES, MAX_DETAIL } from '../../tools/compare/simplicity-summary.mjs';

const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'lab-simplicity-'));
const write = (rel, value) => { const file = path.join(tmp, rel); fs.mkdirSync(path.dirname(file), { recursive: true }); fs.writeFileSync(file, typeof value === 'string' ? value : JSON.stringify(value)); return file; };

test.after(() => fs.rmSync(tmp, { recursive: true, force: true }));

test('reportsRel prefers a reports folder and otherwise uses the issue', () => {
  assert.equal(reportsRel({ reports: 'reports/special', issue: '1' }), 'reports/special');
  assert.equal(reportsRel({ issue: 1 }), path.join('reports/issues', '1'));
});

test('returns a capped, sanitised summary for a valid profile', () => {
  const gates = Array.from({ length: 80 }, (_, i) => ({ id: `g${i}`, severity: i % 2 ? 'warning' : 'info', title: 't'.repeat(400), detail: 'd'.repeat(1200) }));
  write('reports/issues/1/simplicity/profile.json', {
    generated_at: '2026-12-01T00:00:00.000Z',
    subject: { issue: { nid: '1' }, slug: '1-latest', core: { base: 'abc' }, base_available: true },
    metrics: { lines: { production: { added: 2 }, tests: { added: 3 } }, files: { production: 1 }, symbols: {}, complexity: { totals: { addedCognitive: 4 } }, assets: { deltaBytes: null, percent: null, files: [] } },
    requirements: [{ mapped: true }, { mapped: false }],
    gates: { items: gates },
    review: { status: 'done', verdict: 'simpler-viable', simplest_alternative: 'x' },
  });
  write('reports/issues/1/SIMPLICITY.md', '# report');
  const out = latestSimplicity({ slug: '1-latest', issue: '1' }, { root: tmp });
  assert.equal(out.found, true);
  assert.equal(out.report, path.join('reports/issues/1/SIMPLICITY.md'));
  assert.equal(out.gates.length, MAX_GATES);
  assert.equal(out.gate_total, 80);
  assert.equal(out.gate_warnings, 40);
  assert.ok(out.gates.every((g) => g.detail.length <= MAX_DETAIL && g.title.length <= 200));
  assert.deepEqual(out.requirements, { total: 2, mapped: 1 });
  assert.equal(out.review.verdict, 'simpler-viable');
  assert.equal(out.metrics.production.added, 2);
  assert.equal(out.subject.base_available, true);
});

test('returns a reason, never a crash, when the profile is missing or corrupt', () => {
  const missing = latestSimplicity({ slug: '2-latest', issue: '2' }, { root: tmp });
  assert.equal(missing.found, false);
  assert.match(missing.reason, /No simplicity profile/);
  assert.match(missing.command, /simplicity/);

  write('reports/issues/3/simplicity/profile.json', '{not json');
  const corrupt = latestSimplicity({ slug: '3-latest', issue: '3' }, { root: tmp });
  assert.equal(corrupt.found, false);
  assert.match(corrupt.reason, /could not be read/);
});

test('a custom reports folder is honoured and no variant is handled', () => {
  write('reports/special/simplicity/profile.json', { metrics: {}, gates: { items: [] }, requirements: [] });
  const out = latestSimplicity({ slug: 'x', reports: 'reports/special' }, { root: tmp });
  assert.equal(out.found, true);
  assert.equal(out.file, path.join('reports/special/simplicity/profile.json'));
  const none = latestSimplicity(null, { root: tmp });
  assert.equal(none.found, false);
  assert.match(none.reason, /No comparison/);
});
