// Environment retention: the hard cap, idle retirement, the protections that must never be overridden, pair handling, and the
// evidence/activity readers the gc command uses. Local temporary repositories and directories only; nothing here deletes.
// Run: node --test tests/lab/retention.test.mjs
import test, { after } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import {
  DEFAULTS, DAY_MS, parseKeep, retentionSettings, evidenceProblems, contentOnRemote, trackedDirty, lastActivityMs, planRetention,
} from '../../tools/compare/retention.mjs';

const root = fs.mkdtempSync(path.join(os.tmpdir(), 'retention-test-'));
after(() => fs.rmSync(root, { recursive: true, force: true }));
const NOW = Date.UTC(2026, 11, 1, 0, 0, 0);
const daysAgo = (days) => NOW - days * DAY_MS;
const env = (name, over = {}) => ({ env: name, variants: [], running: false, lease: null, evidenceSafe: true, baselineDirty: false, lastActivityMs: daysAgo(1), ...over });
const find = (plan, name) => plan.environments.find((r) => r.env === name);

test('settings: defaults, numeric strings from YAML, comma-separated keep, and bad values fall back', () => {
  assert.deepEqual(retentionSettings({}), { max: 6, idleDays: 14, keep: [] });
  assert.deepEqual(retentionSettings({ max: 3, idle_days: 7, keep: 'baseline-main, issue-3619127-vanilla' }), { max: 3, idleDays: 7, keep: ['baseline-main', 'issue-3619127-vanilla'] });
  assert.deepEqual(retentionSettings({ max: '4', idle_days: '9' }), { max: 4, idleDays: 9, keep: [] });
  assert.deepEqual(retentionSettings({ max: -2, idle_days: 0 }), { max: DEFAULTS.max, idleDays: DEFAULTS.idle_days, keep: [] });
  assert.deepEqual(parseKeep(' , a ,, b '), ['a', 'b']);
  assert.deepEqual(parseKeep(''), []);
});

test('under the cap: a recent environment is kept, an idle one is retired', () => {
  const plan = planRetention({ environments: [env('fresh', { lastActivityMs: daysAgo(2) }), env('old', { lastActivityMs: daysAgo(30) })], max: 6, idleDays: 14, now: NOW });
  assert.deepEqual(plan.retire.map((r) => r.env), ['old']);
  assert.match(find(plan, 'old').reason, /idle 30 days/);
  assert.equal(plan.projected, 1);
  assert.equal(plan.blocked, false);
});

test('over the cap: the oldest safe environments are retired until the count fits, even when recent', () => {
  const environments = ['a', 'b', 'c', 'd', 'e'].map((name, i) => env(name, { lastActivityMs: daysAgo(1 + i) }));
  const plan = planRetention({ environments, max: 2, idleDays: 14, now: NOW });
  assert.deepEqual(plan.retire.map((r) => r.env).sort(), ['c', 'd', 'e'], 'the three oldest');
  assert.equal(plan.projected, 2);
  assert.match(find(plan, 'e').reason, /over the cap/);
  assert.equal(plan.blocked, false);
});

test('protections are never overridden: running, active lease, keep list, unsafe evidence, dirty baseline', () => {
  const environments = [
    env('running', { running: true, lastActivityMs: daysAgo(90) }),
    env('leased', { lease: 'active', lastActivityMs: daysAgo(90) }),
    env('kept', { lastActivityMs: daysAgo(90) }),
    env('unsafe', { evidenceSafe: false, evidenceReason: 'reports/issues/1 has uncommitted changes', lastActivityMs: daysAgo(90) }),
    env('dirty', { baselineDirty: true, lastActivityMs: daysAgo(90) }),
    env('free', { lastActivityMs: daysAgo(90) }),
  ];
  const plan = planRetention({ environments, max: 6, idleDays: 14, keep: ['kept'], now: NOW });
  assert.deepEqual(plan.retire.map((r) => r.env), ['free']);
  assert.match(find(plan, 'running').reason, /running/);
  assert.match(find(plan, 'leased').reason, /active lease/);
  assert.match(find(plan, 'kept').reason, /environments.keep/);
  assert.match(find(plan, 'unsafe').reason, /uncommitted changes/);
  assert.match(find(plan, 'dirty').reason, /baseline has tracked changes/);
});

test('pairs move together: a protected side keeps the other, and a retired side takes the other', () => {
  const kept = planRetention({
    environments: [env('before-a', { running: true }), env('after-a', { lastActivityMs: daysAgo(90) })],
    pairs: [['before-a', 'after-a']], max: 6, idleDays: 14, now: NOW,
  });
  assert.deepEqual(kept.retire, []);
  assert.match(find(kept, 'after-a').reason, /kept with its pair before-a/);

  const retired = planRetention({
    environments: [env('before-b', { lastActivityMs: daysAgo(40) }), env('after-b', { lastActivityMs: daysAgo(1) })],
    pairs: [['before-b', 'after-b']], max: 6, idleDays: 14, now: NOW,
  });
  assert.deepEqual(retired.retire.map((r) => r.env).sort(), ['after-b', 'before-b']);
});

test('an over-cap eviction never leaves half a pair: the partner is retired too', () => {
  const environments = [
    env('a-before', { lastActivityMs: daysAgo(3) }), env('a-after', { lastActivityMs: daysAgo(4) }),
    env('b', { lastActivityMs: daysAgo(2) }), env('c', { lastActivityMs: daysAgo(1) }),
  ];
  const plan = planRetention({ environments, pairs: [['a-before', 'a-after']], max: 3, idleDays: 14, now: NOW });
  assert.deepEqual(plan.retire.map((r) => r.env).sort(), ['a-after', 'a-before'], 'the evicted side takes its partner, never a half pair');
  assert.equal(plan.projected, 2);
});

test('blocked when protected environments alone exceed the cap; max 0 disables the cap, idle retirement still applies', () => {
  const blocked = planRetention({ environments: [env('a', { running: true }), env('b', { lease: 'active' })], max: 1, idleDays: 14, now: NOW });
  assert.equal(blocked.blocked, true);
  assert.equal(blocked.overCap, 1);
  assert.deepEqual(blocked.retire, []);

  const uncapped = planRetention({ environments: [env('a'), env('b'), env('c', { lastActivityMs: daysAgo(30) })], max: 0, idleDays: 14, now: NOW });
  assert.equal(uncapped.capOn, false);
  assert.deepEqual(uncapped.retire.map((r) => r.env), ['c'], 'idle retirement still applies');
});

// ---- the readers gc uses, on temporary repositories
fs.writeFileSync(path.join(root, 'gitconfig'), '');
Object.assign(process.env, {
  GIT_CONFIG_GLOBAL: path.join(root, 'gitconfig'), GIT_CONFIG_NOSYSTEM: '1',
  GIT_CONFIG_PARAMETERS: "'safe.bareRepository=explicit'", GIT_TERMINAL_PROMPT: '0',
});
const git = (args, cwd) => spawnSync('git', ['-c', 'user.name=Lab Owner', '-c', 'user.email=owner@example.test', ...args], { cwd, encoding: 'utf8' });
const ok = (r) => { assert.equal(r.status, 0, `${r.stderr}${r.stdout}`); return r.stdout.trim(); };

test('evidence is safe only when clean and on a remote branch; unpushed or uncommitted evidence is a problem', () => {
  const repo = path.join(root, 'repo');
  fs.mkdirSync(path.join(repo, 'reports/issues/123'), { recursive: true });
  ok(git(['init', '-q', '-b', 'main'], repo));
  fs.writeFileSync(path.join(repo, 'reports/issues/123/a.md'), 'evidence\n');
  ok(git(['add', '-A'], repo)); ok(git(['commit', '-qm', 'evidence'], repo));

  assert.match(evidenceProblems({ labRoot: repo, rel: 'reports/issues/123' }).join(' '), /not on any remote branch/);
  ok(git(['update-ref', 'refs/remotes/origin/main', 'HEAD'], repo));
  assert.deepEqual(evidenceProblems({ labRoot: repo, rel: 'reports/issues/123' }), [], 'a commit on a remote branch is safe even though main is not the upstream');

  fs.writeFileSync(path.join(repo, 'reports/issues/123/a.md'), 'changed\n');
  assert.match(evidenceProblems({ labRoot: repo, rel: 'reports/issues/123' }).join(' '), /uncommitted changes/);
  assert.deepEqual(evidenceProblems({ labRoot: repo, rel: 'reports/issues/999' }), [], 'another issue folder is unaffected');
});

test('evidence pushed as a different commit on a PR branch is still safe: content, not commit hash', () => {
  const repo = path.join(root, 'repo-content');
  fs.mkdirSync(path.join(repo, 'reports/issues/9'), { recursive: true });
  ok(git(['init', '-q', '-b', 'main'], repo));
  fs.writeFileSync(path.join(repo, 'reports/issues/9/a.md'), 'v1\n');
  ok(git(['add', '-A'], repo)); ok(git(['commit', '-qm', 'v1'], repo));
  const v1 = ok(git(['rev-parse', 'HEAD'], repo));
  ok(git(['update-ref', 'refs/remotes/origin/main', v1], repo));
  assert.deepEqual(evidenceProblems({ labRoot: repo, rel: 'reports/issues/9' }), []);

  fs.writeFileSync(path.join(repo, 'reports/issues/9/a.md'), 'v2\n');
  ok(git(['add', '-A'], repo)); ok(git(['commit', '-qm', 'v2 local'], repo));
  assert.match(evidenceProblems({ labRoot: repo, rel: 'reports/issues/9' }).join(' '), /not on any remote branch and its current files/);
  assert.equal(contentOnRemote({ labRoot: repo, rel: 'reports/issues/9' }), false);

  // A remote branch with the same tree but a different commit object (the lab's PR-cherry-pick case).
  const tree = ok(git(['rev-parse', 'HEAD^{tree}'], repo));
  const same = ok(git(['commit-tree', tree, '-p', v1, '-m', 'v2 on a PR branch'], repo));
  ok(git(['update-ref', 'refs/remotes/origin/pr-9', same], repo));
  assert.deepEqual(evidenceProblems({ labRoot: repo, rel: 'reports/issues/9' }), [], 'the same files are on a remote branch');
  assert.equal(contentOnRemote({ labRoot: repo, rel: 'reports/issues/9' }), true);
});

test('trackedDirty ignores untracked files and reports tracked changes', () => {
  const repo = path.join(root, 'checkout');
  fs.mkdirSync(repo);
  ok(git(['init', '-q', '-b', 'main'], repo));
  fs.writeFileSync(path.join(repo, 'core.txt'), 'one\n');
  ok(git(['add', '-A'], repo)); ok(git(['commit', '-qm', 'init'], repo));
  fs.writeFileSync(path.join(repo, 'untracked.txt'), 'new\n');
  assert.equal(trackedDirty(repo), '', 'untracked files are not a baseline edit');
  fs.writeFileSync(path.join(repo, 'core.txt'), 'two\n');
  assert.match(trackedDirty(repo), /core\.txt/);
});

test('lastActivityMs sees the environment, the evidence folder, and lease timestamps', () => {
  const checkout = path.join(root, 'envs/example');
  fs.mkdirSync(path.join(checkout, '.ddev'), { recursive: true });
  fs.writeFileSync(path.join(checkout, '.ddev/config.yaml'), 'name: example\n');
  const evidence = path.join(root, 'reports/issues/123');
  fs.mkdirSync(evidence, { recursive: true });
  const reportFile = path.join(evidence, 'run.json');
  fs.writeFileSync(reportFile, '{}\n');
  const at = Date.UTC(2026, 10, 20, 12);
  fs.utimesSync(reportFile, at / 1000, at / 1000);
  fs.utimesSync(path.join(checkout, '.ddev/config.yaml'), at / 1000, at / 1000);
  fs.utimesSync(checkout, at / 1000, at / 1000);
  const lease = Date.UTC(2026, 10, 25, 12);
  const newest = lastActivityMs({ labRoot: root, envDir: checkout, reportDirs: ['reports/issues/123'], leaseTimes: [lease], run: () => ({ status: 1, stdout: '' }) });
  assert.equal(newest, lease, 'the newest signal wins');
  const onlyReport = lastActivityMs({ labRoot: root, envDir: checkout, reportDirs: ['reports/issues/123'], run: () => ({ status: 1, stdout: '' }) });
  assert.ok(onlyReport >= at, 'the report file is seen when the environment is older');
});
