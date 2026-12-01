// Read-only worktree inventory: parsing `git worktree list --porcelain`, the branch-name issue association, dirty counts, and the
// promise that nothing is pruned, removed, locked, cleaned or fetched. Local temporary repositories only; git runs with an empty
// configuration and safe.bareRepository=explicit.
// Run: node --test tests/lab/worktree-inventory.test.mjs
import test, { after } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import {
  SAFETY,
  issueFromBranch,
  parseWorktreePorcelain,
  countPorcelainStatus,
  inventoryWorktrees,
  formatInventory,
} from '../../tools/compare/worktree-inventory.mjs';

const labRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const root = fs.mkdtempSync(path.join(os.tmpdir(), 'worktree-inventory-test-'));
after(() => fs.rmSync(root, { recursive: true, force: true }));
fs.writeFileSync(path.join(root, 'gitconfig'), '');
Object.assign(process.env, {
  GIT_CONFIG_GLOBAL: path.join(root, 'gitconfig'),
  GIT_CONFIG_NOSYSTEM: '1',
  GIT_CONFIG_PARAMETERS: "'safe.bareRepository=explicit'",
  GIT_TERMINAL_PROMPT: '0',
});
const git = (args, o = {}) => spawnSync('git', ['-c', 'user.name=Lab Owner', '-c', 'user.email=owner@example.test', ...args], { encoding: 'utf8', cwd: o.cwd || root, env: process.env });
const ok = (r) => { assert.equal(r.status, 0, `${r.stderr}${r.stdout}`); return r.stdout.trim(); };
const commit = (dir, file, text, message) => { const f = path.join(dir, file); fs.mkdirSync(path.dirname(f), { recursive: true }); fs.writeFileSync(f, text); ok(git(['add', '-A'], { cwd: dir })); ok(git(['commit', '-qm', message], { cwd: dir })); };

// One repository with: main, a dirty linked worktree on an issue branch, a detached worktree, a locked worktree, and a worktree
// whose directory was removed (git then calls it prunable). Built once; no test changes git's view.
const repo = path.join(root, 'lab');
fs.mkdirSync(repo);
ok(git(['init', '-q', '-b', 'main'], { cwd: repo }));
commit(repo, 'README.md', 'one\n', 'init');
const linked = path.join(root, 'lab-3642299');
ok(git(['worktree', 'add', '-q', '-b', '3642299-radio-group-environment', linked], { cwd: repo }));
fs.writeFileSync(path.join(linked, 'README.md'), 'changed\n');
fs.writeFileSync(path.join(linked, 'new.txt'), 'untracked\n');
const detached = path.join(root, 'lab-detached');
ok(git(['worktree', 'add', '-q', '--detach', detached, 'HEAD'], { cwd: repo }));
const locked = path.join(root, 'lab-locked');
ok(git(['worktree', 'add', '-q', '-b', 'review/locked-branch', locked], { cwd: repo }));
ok(git(['worktree', 'lock', locked], { cwd: repo }));
const gone = path.join(root, 'lab-gone');
ok(git(['worktree', 'add', '-q', '-b', 'gone-branch', gone], { cwd: repo }));
fs.rmSync(gone, { recursive: true, force: true });

const find = (report, name) => report.worktrees.find((w) => path.basename(w.path) === name);

test('parses porcelain blocks, including detached, locked and prunable entries', () => {
  const text = [
    'worktree /a', 'HEAD 1111111', 'branch refs/heads/main', '',
    'worktree /b', 'HEAD 2222222', 'detached', '',
    'worktree /c', 'HEAD 3333333', 'branch refs/heads/x', 'locked a reason', '',
    'worktree /d', 'HEAD 4444444', 'branch refs/heads/y', 'prunable gitdir file points to non-existent location', '',
  ].join('\n');
  const entries = parseWorktreePorcelain(text);
  assert.equal(entries.length, 4);
  assert.deepEqual(entries[0], { path: '/a', head: '1111111', ref: 'refs/heads/main' });
  assert.equal(entries[1].detached, true);
  assert.equal(entries[2].locked, 'a reason');
  assert.equal(entries[3].prunable, 'gitdir file points to non-existent location');
});

test('an issue is taken from the branch name only, and never from a directory name', () => {
  assert.deepEqual(issueFromBranch('3642299-radio-group-environment'), { nid: '3642299', source: 'branch-name' });
  assert.deepEqual(issueFromBranch('review/3604037-review-fixes'), { nid: '3604037', source: 'branch-name' });
  assert.deepEqual(issueFromBranch('refs/heads/3545814-evidence'), { nid: '3545814', source: 'branch-name' });
  assert.equal(issueFromBranch('main'), null);
  assert.equal(issueFromBranch('docs/handover-2026-12-01'), null, 'a date is not an issue');
  assert.equal(issueFromBranch('infra/worktree-inventory-2026-12-01'), null);
  assert.equal(issueFromBranch('a11y-mcp-checkpoints'), null);
  assert.equal(issueFromBranch(''), null);
});

test('counts status records once, skipping the original path of a rename', () => {
  assert.deepEqual(countPorcelainStatus(''), { total: 0, staged: 0, modified: 0, deleted: 0, untracked: 0, conflicted: 0 });
  const counts = countPorcelainStatus(' M readme\0?? new.txt\0R  new-name\0old-name\0D  gone.txt\0');
  assert.equal(counts.total, 4);
  assert.equal(counts.staged, 2, 'the rename and the staged deletion');
  assert.equal(counts.modified, 1, 'the unstaged readme edit; a staged-only record is not a worktree edit');
  assert.equal(counts.deleted, 1);
  assert.equal(counts.untracked, 1);
});

test('inventory reports every worktree with branch, issue, dirty counts, scope and state', () => {
  const report = inventoryWorktrees({ repo });
  assert.equal(report.safety, SAFETY);
  assert.equal(report.summary.total, 5);
  assert.equal(report.summary.external, 4);
  assert.equal(report.summary.prunable, 1);
  assert.equal(report.summary.missing, 0, 'a prunable worktree is reported once, as prunable');
  assert.equal(report.summary.locked, 1);

  const main = report.worktrees[0];
  assert.equal(main.main, true);
  assert.equal(main.branch, 'main');
  assert.equal(main.external, false);
  assert.equal(main.state, 'clean');

  const issue = find(report, 'lab-3642299');
  assert.equal(issue.branch, '3642299-radio-group-environment');
  assert.deepEqual(issue.issue, { nid: '3642299', source: 'branch-name' });
  assert.equal(issue.external, true);
  assert.equal(issue.state, 'dirty');
  assert.equal(issue.status.total, 2);
  assert.equal(issue.status.modified, 1);
  assert.equal(issue.status.untracked, 1);

  const det = find(report, 'lab-detached');
  assert.equal(det.detached, true);
  assert.equal(det.branch, null);
  assert.equal(det.issue, null, 'no branch means no declared issue');

  assert.ok(find(report, 'lab-gone').prunable, 'a worktree whose directory is gone is prunable');
  assert.equal(find(report, 'lab-gone').status, null);
  assert.ok(find(report, 'lab-locked').locked);

  const kinds = report.findings.map((f) => f.kind).sort();
  assert.deepEqual(kinds, ['locked', 'prunable']);
  assert.match(formatInventory(report), /Safety: read-only/);
  assert.match(formatInventory(report), /never prunes/);
});

test('the inventory is read-only: no worktree, ref or directory changes', () => {
  const beforeList = ok(git(['worktree', 'list', '--porcelain'], { cwd: repo }));
  const beforeRefs = ok(git(['for-each-ref'], { cwd: repo }));
  const beforeFiles = ok(git(['status', '--porcelain', '-z', '-uall'], { cwd: repo }));
  inventoryWorktrees({ repo });
  inventoryWorktrees({ repo });
  assert.equal(ok(git(['worktree', 'list', '--porcelain'], { cwd: repo })), beforeList, 'worktree list is unchanged');
  assert.equal(ok(git(['for-each-ref'], { cwd: repo })), beforeRefs, 'no ref was written');
  assert.equal(ok(git(['status', '--porcelain', '-z', '-uall'], { cwd: repo })), beforeFiles, 'the repository working tree is unchanged');
  assert.equal(fs.existsSync(gone), false, 'nothing was recreated or pruned');
});

test('cli --json returns the same report; a path that is not a repository exits 2 without changing anything', () => {
  const script = path.join(labRoot, 'scripts/worktree-inventory.mjs');
  const json = spawnSync(process.execPath, [script, '--repo', repo, '--json'], { encoding: 'utf8', env: process.env });
  assert.equal(json.status, 0, json.stderr);
  const report = JSON.parse(json.stdout);
  assert.equal(report.summary.total, 5);
  assert.equal(report.safety, SAFETY);

  const text = spawnSync(process.execPath, [script, '--repo', repo], { encoding: 'utf8', env: process.env });
  assert.equal(text.status, 0, text.stderr);
  assert.match(text.stdout, /Worktrees: 5/);
  assert.match(text.stdout, /3642299/);

  const notRepo = spawnSync(process.execPath, [script, '--repo', root], { encoding: 'utf8', env: process.env });
  assert.equal(notRepo.status, 2, 'a non-repository is an error, not a crash');
  assert.match(notRepo.stderr, /worktree-inventory/);
});
