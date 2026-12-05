// reconcile-checkout: classification by content, the merge blockers git really enforces, the read-only promise, and a guarded
// move-aside that loses no byte. Local temporary repositories only; git runs with an empty configuration.
// Run: node --test tests/lab/reconcile-checkout.test.mjs
import test, { after } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import crypto from 'node:crypto';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import {
  parseStatusZ, parseLsTreeZ, issueOfPath, classify, formatReport, moveAside, verifyAside,
} from '../../tools/compare/reconcile-checkout.mjs';

const labRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const root = fs.mkdtempSync(path.join(os.tmpdir(), 'reconcile-checkout-test-'));
after(() => fs.rmSync(root, { recursive: true, force: true }));
fs.writeFileSync(path.join(root, 'gitconfig'), '');
Object.assign(process.env, {
  GIT_CONFIG_GLOBAL: path.join(root, 'gitconfig'),
  GIT_CONFIG_NOSYSTEM: '1',
  GIT_CONFIG_PARAMETERS: "'safe.bareRepository=explicit'",
  GIT_TERMINAL_PROMPT: '0',
});
const git = (args, cwd) => spawnSync('git', ['-c', 'user.name=Lab Owner', '-c', 'user.email=owner@example.test', ...args], { encoding: 'utf8', cwd, env: process.env });
const ok = (r) => { assert.equal(r.status, 0, `${r.stderr}${r.stdout}`); return r.stdout.trim(); };
const write = (dir, file, text) => { const f = path.join(dir, file); fs.mkdirSync(path.dirname(f), { recursive: true }); fs.writeFileSync(f, text); };
const commitAll = (dir, files, message) => { for (const [f, t] of Object.entries(files)) write(dir, f, t); ok(git(['add', '-A'], dir)); ok(git(['commit', '-qm', message], dir)); };
const sha = (file) => crypto.createHash('sha256').update(fs.readFileSync(file)).digest('hex');

// The shared-checkout shape: an old evaluation branch, main moving ahead (some of the branch replayed onto it), another branch
// holding one unique file, and a working tree with every kind of dirt.
function sharedCheckout(name) {
  const repo = path.join(root, name);
  fs.mkdirSync(repo);
  ok(git(['init', '-q', '-b', 'main'], repo));
  commitAll(repo, {
    'shared.txt': 'shared v1\n', 'tools/tool.mjs': 'tool v1\n', 'docs/A.md': 'a v1\n', 'docs/B.md': 'b v1\n',
    'keep-deleted.txt': 'k v1\n', 'recipes/repro_3419891/config/install/a.yml': 'a: 1\n',
  }, 'base');
  ok(git(['checkout', '-q', '-b', '3083103-error-association-evaluation'], repo));
  commitAll(repo, { 'reports/issues/3083103/EVIDENCE.md': 'evidence\n' }, 'branch-only evidence');
  commitAll(repo, { 'reports/issues/2574721/run.json': '{"run":1}\n' }, 'evidence later replayed on main');
  commitAll(repo, { 'docs/B.md': 'b branch\n' }, 'branch edit that main also changes');
  ok(git(['checkout', '-q', 'main'], repo));
  commitAll(repo, {
    'reports/issues/2574721/run.json': '{"run":1}\n', 'reports/issues/3642299/run/a.json': '{"a":1}\n',
    'reports/issues/3642299/run/b.json': '{"b":"main"}\n', 'tools/tool.mjs': 'tool v2\n', 'docs/A.md': 'a v2\n',
    'docs/B.md': 'b main\n', 'keep-deleted.txt': 'k v2\n',
  }, 'main moves on');
  ok(git(['checkout', '-q', '-b', 'other', 'main'], repo));
  commitAll(repo, { 'reports/issues/3466040/probe.txt': 'probe\n' }, 'kept on another branch');
  ok(git(['checkout', '-q', '3083103-error-association-evaluation'], repo));
  return repo;
}

const full = sharedCheckout('full');
write(full, 'reports/issues/3642299/run/a.json', '{"a":1}\n'); // untracked, main's bytes
write(full, 'reports/issues/3642299/run/b.json', '{"b":"local"}\n'); // untracked, main has other bytes
write(full, 'tools/tool.mjs', 'tool v2\n'); // tracked, edited to main's bytes
write(full, 'docs/A.md', 'a local\n'); // tracked, main changed it differently
write(full, 'shared.txt', 'shared local\n'); // tracked, main did not change it
write(full, 'reports/issues/9999999/new.md', 'new\n'); // untracked, nowhere else
write(full, 'reports/issues/3466040/probe.txt', 'probe\n'); // untracked, same bytes on branch "other"
fs.rmSync(path.join(full, 'recipes/repro_3419891/config/install/a.yml')); // deleted, main did not change it
fs.rmSync(path.join(full, 'keep-deleted.txt')); // deleted, main changed it

test('parses status records, including a rename, and ls-tree blobs', () => {
  assert.deepEqual(parseStatusZ('?? a b.txt\0R  new.md\0old.md\0 M x\0'), [
    { xy: '??', path: 'a b.txt' }, { xy: 'R ', path: 'new.md', from: 'old.md' }, { xy: ' M', path: 'x' },
  ]);
  const tree = parseLsTreeZ('100644 blob 1111\tdocs/a b.md\x00160000 commit 2222\tvendor/mod\x00');
  assert.deepEqual(tree.get('docs/a b.md'), { oid: '1111', mode: '100644' });
  assert.equal(tree.get('vendor/mod').oid, null);
});

test('groups paths by issue, then by top folder', () => {
  assert.equal(issueOfPath('reports/issues/3642299/run/a.json'), '3642299');
  assert.equal(issueOfPath('recipes/repro_3419891/config/install/a.yml'), '3419891');
  assert.equal(issueOfPath('tools/playwright/evaluate-3534229.mjs'), '3534229');
  assert.equal(issueOfPath('reports/infrastructure/a11y-mcp/2026-11-27T19-11-46-live/x.json'), 'reports/');
  assert.equal(issueOfPath('AGENTS.md'), '(root)');
});

test('classifies every dirty path by content against the target', () => {
  const report = classify({ repo: full, target: 'main' });
  const cls = Object.fromEntries(report.entries.map((e) => [e.path, e.class]));
  assert.deepEqual(cls, {
    'docs/A.md': 'differs-from-target',
    'keep-deleted.txt': 'deleted-target-changed',
    'recipes/repro_3419891/config/install/a.yml': 'deleted',
    'reports/issues/3466040/probe.txt': 'unique-on-branch',
    'reports/issues/3642299/run/a.json': 'same-as-target',
    'reports/issues/3642299/run/b.json': 'differs-from-target',
    'reports/issues/9999999/new.md': 'unique',
    'shared.txt': 'local-edit',
    'tools/tool.mjs': 'same-as-target',
  });
  assert.equal(report.entries.find((e) => e.class === 'unique-on-branch').branch, 'other');
  assert.equal(report.blocking, 4);
  assert.equal(report.movable, 2);
  assert.equal(report.verdict, 'needs-owner');
  assert.equal(report.ahead, 3);
  assert.equal(report.behind, 1);
  assert.deepEqual(report.branchCommits, { files: 3, onTarget: 1, branchOnly: ['docs/B.md', 'reports/issues/3083103/EVIDENCE.md'] });
  assert.deepEqual(report.committedConflicts, ['docs/B.md']);
  const text = formatReport(report, { list: ['branch-only'] });
  assert.match(text, /Verdict: needs-owner/);
  assert.match(text, /3642299\s+1 differs-from-target/);
  assert.match(text, /branch-only \(2\):\n {2}docs\/B\.md/);
});

test('classify changes nothing: status, index and files are byte-identical afterwards', () => {
  const status = () => ok(git(['status', '--porcelain=v1', '-z', '-uall'], full));
  const before = { status: status(), index: sha(path.join(full, '.git/index')), head: ok(git(['rev-parse', 'HEAD'], full)) };
  classify({ repo: full, target: 'main' });
  assert.deepEqual({ status: status(), index: sha(path.join(full, '.git/index')), head: ok(git(['rev-parse', 'HEAD'], full)) }, before);
  assert.ok(!fs.existsSync(path.join(full, '.git/MERGE_HEAD')));
});

test('move-aside refuses a backup inside the repository, a non-empty backup and a staged index', () => {
  const report = classify({ repo: full, target: 'main' });
  assert.throws(() => moveAside({ report, to: path.join(full, 'backup') }), /outside the repository/);
  const busy = path.join(root, 'busy-backup');
  write(busy, 'x', 'x');
  assert.throws(() => moveAside({ report, to: busy }), /not empty/);
  ok(git(['add', 'shared.txt'], full));
  try {
    assert.throws(() => moveAside({ report: classify({ repo: full, target: 'main' }), to: path.join(root, 'b1') }), /staged/);
  } finally { ok(git(['restore', '--staged', 'shared.txt'], full)); }
  assert.ok(!fs.existsSync(path.join(root, 'b1')));
});

test('a checkout whose only blockers are main\'s own bytes: move aside, merge, verify, nothing lost', () => {
  const repo = sharedCheckout('movable');
  ok(git(['reset', '-q', '--hard', 'HEAD~1'], repo)); // drop the conflicting docs/B.md commit for this scenario
  write(repo, 'reports/issues/3642299/run/a.json', '{"a":1}\n');
  write(repo, 'tools/tool.mjs', 'tool v2\n');
  write(repo, 'reports/issues/9999999/new.md', 'new\n');
  const keep = sha(path.join(repo, 'reports/issues/9999999/new.md'));

  const report = classify({ repo, target: 'main' });
  assert.equal(report.verdict, 'move-aside-then-merge');
  const merge = () => git(['merge', '--no-edit', 'main'], repo);
  assert.notEqual(merge().status, 0, 'git itself refuses to merge over identical untracked and edited files');

  const backup = path.join(root, 'backup-movable');
  const dry = moveAside({ report, to: backup, dryRun: true });
  assert.deepEqual(dry.moved.sort(), ['reports/issues/3642299/run/a.json', 'tools/tool.mjs']);
  assert.ok(!fs.existsSync(backup));
  assert.ok(fs.existsSync(path.join(repo, 'reports/issues/3642299/run/a.json')));

  const moved = moveAside({ report, to: backup });
  assert.equal(moved.moved.length, 2);
  assert.deepEqual(moved.skipped, []);
  const manifest = JSON.parse(fs.readFileSync(path.join(backup, 'MANIFEST.json'), 'utf8'));
  assert.equal(manifest.targetSha, report.targetSha);
  assert.equal(fs.readFileSync(path.join(backup, 'tools/tool.mjs'), 'utf8'), 'tool v2\n');
  assert.equal(classify({ repo, target: 'main' }).verdict, 'ready-to-merge');

  ok(merge());
  const v = verifyAside({ repo, from: backup });
  assert.deepEqual({ total: v.total, identical: v.identical, differ: v.differ, missing: v.missing }, { total: 2, identical: 2, differ: [], missing: [] });
  assert.ok(fs.existsSync(path.join(backup, 'reports/issues/3642299/run/a.json')), 'the backup is never deleted');
  assert.equal(sha(path.join(repo, 'reports/issues/9999999/new.md')), keep, 'unique work is untouched');
});

test('move-aside skips a file that changed after the report', () => {
  const repo = sharedCheckout('changed');
  write(repo, 'reports/issues/3642299/run/a.json', '{"a":1}\n');
  const report = classify({ repo, target: 'main' });
  write(repo, 'reports/issues/3642299/run/a.json', '{"a":"edited since"}\n');
  const r = moveAside({ report, to: path.join(root, 'backup-changed') });
  assert.deepEqual(r.moved, []);
  assert.deepEqual(r.skipped, [{ path: 'reports/issues/3642299/run/a.json', reason: 'changed since the report' }]);
  assert.equal(fs.readFileSync(path.join(repo, 'reports/issues/3642299/run/a.json'), 'utf8'), '{"a":"edited since"}\n');
});

test('the command line reports, dry-runs without --yes and rejects bad usage', () => {
  const cli = (...a) => spawnSync(process.execPath, [path.join(labRoot, 'scripts/reconcile-checkout.mjs'), ...a], { encoding: 'utf8', env: process.env });
  const report = cli('--repo', full, '--target', 'main', '--list', 'unique');
  assert.equal(report.status, 1, report.stderr);
  assert.match(report.stdout, /Verdict: needs-owner/);
  assert.match(report.stdout, /unique \(1\):\n {2}reports\/issues\/9999999\/new\.md/);
  const backup = path.join(root, 'backup-cli');
  const dry = cli('--repo', full, '--target', 'main', '--move-aside', backup);
  assert.equal(dry.status, 0, dry.stderr);
  assert.match(dry.stdout, /Dry run: 2 path\(s\)/);
  assert.ok(!fs.existsSync(backup));
  assert.equal(cli('--list', 'nonsense').status, 2);
  const inside = cli('--repo', full, '--target', 'main', '--move-aside', path.join(full, 'inside'), '--yes');
  assert.equal(inside.status, 3);
});
