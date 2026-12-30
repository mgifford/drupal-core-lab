// Tests for tools/compare/prereqs.mjs: a missing program, and Docker installed but not running, stop setup.mjs and lab-env.mjs start
// before they do anything. The process runner is injected; the end-to-end cases use stand-in `ddev` and `docker` on a PATH of their
// own, so no real DDEV or Docker is needed or touched. Run: node --test tests/lab/prereqs.test.mjs
import test, { after } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawnSync, execFileSync } from 'node:child_process';
import { labRoot, variants } from '../../tools/compare/lib.mjs';
import { noChangeProblem } from '../../tools/compare/change-under-test.mjs';
import { prereqProblems, prereqMessage } from '../../tools/compare/prereqs.mjs';

// A fake spawnSync: `answers` maps "tool arg" to a result; anything not listed is a program that is not installed.
const fake = (answers) => { const calls = []; const run = (cmd, argv) => { const k = `${cmd} ${argv[0]}`; calls.push(k); return answers[k] || { status: null, error: { code: 'ENOENT' } }; }; return { run, calls }; };
const ok = { status: 0 };
const all = { 'git --version': ok, 'ddev --version': ok, 'docker --version': ok, 'docker info': ok };

test('everything installed and Docker running: no problems', () => {
  const f = fake(all);
  assert.deepEqual(prereqProblems(['git', 'ddev', 'docker'], f), []);
  assert.deepEqual(f.calls, ['git --version', 'ddev --version', 'docker --version', 'docker info']);
});

test('Docker installed but not running is named, with what to do', () => {
  const p = prereqProblems(['git', 'ddev', 'docker'], fake({ ...all, 'docker info': { status: 1 } }));
  assert.equal(p.length, 1);
  assert.match(p[0], /^Docker is installed but not running\. Start Docker Desktop \(or OrbStack, or Colima with `colima start`\)/);
});

test('a docker info that hangs is reported as not answering', () => {
  const p = prereqProblems(['docker'], fake({ 'docker --version': ok, 'docker info': { status: null, signal: 'SIGTERM', error: { code: 'ETIMEDOUT' } } }));
  assert.match(p[0], /not running \(`docker info` did not answer in 20 s\)/);
});

test('missing programs are each named with where to get them; docker info is not tried without docker', () => {
  const f = fake({ 'git --version': ok });
  const p = prereqProblems(['git', 'ddev', 'docker'], f);
  assert.deepEqual(p.map((x) => x.split(' ')[0]), ['ddev', 'docker']);
  assert.match(p[0], /^ddev is not installed \(or not on PATH\)\. Install DDEV: https:\/\/ddev\.com\/get-started\//);
  assert.match(p[1], /^docker is not installed .*Docker Desktop, OrbStack or Colima/);
  assert.ok(!f.calls.includes('docker info'));
});

test('git only (--check-patches, --checkout-only): Docker is not asked about', () => {
  const f = fake({ 'git --version': ok });
  assert.deepEqual(prereqProblems(['git'], f), []); assert.deepEqual(f.calls, ['git --version']);
});

test('the message lists each problem and points to doctor', () => {
  assert.equal(prereqMessage('build x', ['A.', 'B.'], 'x'), 'Not ready to build x. Nothing has been changed.\n  - A.\n  - B.\nTo check everything the lab needs: node scripts/doctor.mjs x');
});

test('Node reports a spawnSync timeout as ETIMEDOUT, which the module relies on', () => {
  const r = spawnSync(process.execPath, ['-e', 'setTimeout(() => {}, 5000)'], { timeout: 200 });
  assert.equal(r.error && r.error.code, 'ETIMEDOUT');
});

// End to end: a PATH holding only git and stand-ins. `docker --version` works, `docker info` fails as it does with the daemon stopped.
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'prereqs-test-')), bin = path.join(tmp, 'bin'), leaseFile = path.join(tmp, 'leases.json');
after(() => fs.rmSync(tmp, { recursive: true, force: true }));
fs.mkdirSync(bin);
fs.symlinkSync(execFileSync('sh', ['-c', 'command -v git'], { encoding: 'utf8' }).trim(), path.join(bin, 'git'));
fs.writeFileSync(path.join(bin, 'ddev'), '#!/bin/sh\necho "ddev version v1.24.0"\n', { mode: 0o755 });
fs.writeFileSync(path.join(bin, 'docker'), '#!/bin/sh\nif [ "$1" = info ]; then echo "Cannot connect to the Docker daemon at unix:///var/run/docker.sock. Is the docker daemon running?" >&2; exit 1; fi\necho "Docker version 27.0.0"\n', { mode: 0o755 });
const slug = variants().find((v) => !v.retired && !noChangeProblem(v)).slug;
const node = (script, ...a) => spawnSync(process.execPath, [path.join(labRoot, script), ...a], { cwd: labRoot, encoding: 'utf8', env: { ...process.env, PATH: bin, LAB_LEASE_FILE: leaseFile } });

test('setup.mjs stops first, before the resource preflight, the lock or the core fetch, when Docker is not running', () => {
  const r = node('tools/compare/setup.mjs', slug);
  assert.equal(r.status, 1, `${r.stdout}\n${r.stderr}`);
  assert.match(r.stderr, new RegExp(`^Not ready to build ${slug}\\. Nothing has been changed\\.\\n  - Docker is installed but not running`));
  assert.equal(r.stdout, '', 'nothing after the check ran');
});

test('setup.mjs --dry-run reports the problem and still lists the plan', () => {
  const r = node('tools/compare/setup.mjs', slug, '--dry-run');
  assert.equal(r.status, 0, r.stderr); assert.match(r.stderr, /Docker is installed but not running[\s\S]*--dry-run: listing the plan anyway\./); assert.match(r.stdout, /== Drupal core/);
});

test('lab-env.mjs start stops before its lease and the first ddev start when Docker is not running', () => {
  const r = node('scripts/lab-env.mjs', 'start', slug);
  assert.equal(r.status, 1, `${r.stdout}\n${r.stderr}`);
  assert.match(r.stderr, new RegExp(`^Not ready to start ${slug}\\. Nothing has been changed\\.\\n  - Docker is installed but not running`));
  assert.doesNotMatch(`${r.stdout}${r.stderr}`, /router|retrying/);
  assert.ok(!fs.existsSync(leaseFile), 'no lease was written');
});
