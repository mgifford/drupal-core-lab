// Environment retention: a hard cap on the lab's `envs/` directories plus an idle-retirement rule, so the machine does not
// accumulate one Drupal checkout per issue forever (it reached 30 environments / 13 GB on 2026-12-01).
//
// This module only decides and reads. It never deletes, stops or prunes anything. `scripts/lab-env.mjs gc --apply` performs a
// deletion, after re-checking every protection below; `tools/compare/setup.mjs` refuses to build over the cap.
//
// Protected (never retired): a running environment, an active lease, an environment listed in `environments.keep`, one whose
// issue evidence is uncommitted or not on any remote branch, and a baseline with tracked changes the variant does not declare.
// A pair is retired together: if one side is protected, the other is kept, so a half pair is never left behind.
import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';

export const DEFAULTS = { max: 6, idle_days: 14, keep: '' };
export const DAY_MS = 24 * 60 * 60 * 1000;
const MAX_WALK_FILES = 20000;
const defaultGit = (args) => spawnSync('git', args, { encoding: 'utf8', maxBuffer: 32 * 1024 * 1024 });

export const parseKeep = (value) => String(value == null ? '' : value).split(',').map((s) => s.trim()).filter(Boolean);

// The `environments` section of lab.config.yml, normalised. max 0 disables the hard cap (idle retirement still applies).
export function retentionSettings(value = {}) {
  const max = Number(value && value.max);
  const idle = Number(value && value.idle_days);
  return {
    max: Number.isFinite(max) && max >= 0 ? Math.floor(max) : DEFAULTS.max,
    idleDays: Number.isFinite(idle) && idle > 0 ? idle : DEFAULTS.idle_days,
    keep: parseKeep(value && value.keep),
  };
}

// Why the evidence of one issue folder may not be retired yet. Committed-but-unpushed counts as unsafe: a remote branch is what
// survives this laptop. `--not --remotes` is reachability, so a commit on any remote branch (not only main or the upstream) is safe.
export function evidenceProblems({ labRoot, rel, run = defaultGit } = {}) {
  const problems = [];
  if (!labRoot || !rel) return problems;
  const out = (args) => run(['-C', labRoot, ...args]);
  const dirty = out(['status', '--porcelain', '--', rel]);
  if (dirty.status === 0 && String(dirty.stdout || '').trim()) problems.push(`${rel} has uncommitted changes`);
  const unpushed = out(['rev-list', 'HEAD', '--not', '--remotes', '--', rel]);
  // A local commit whose content was pushed on a PR branch has a different hash, so commit reachability alone would protect it
  // forever. Fall back to content: every tracked file under the issue folder must exist at the same path with the same blob on
  // some remote branch.
  if (unpushed.status === 0 && String(unpushed.stdout || '').trim() && !contentOnRemote({ labRoot, rel, run })) {
    problems.push(`commits touching ${rel} are not on any remote branch and its current files are not on one either`);
  }
  return problems;
}

// Is every tracked file under `rel` present with the same path and content on some remote-tracking branch? Read-only.
export function contentOnRemote({ labRoot, rel, run = defaultGit } = {}) {
  const parse = (stdout) => {
    const files = new Map();
    for (const record of String(stdout || '').split('\0')) {
      if (!record) continue;
      const tab = record.indexOf('\t');
      if (tab < 0) continue;
      const [mode, type, sha] = record.slice(0, tab).split(' ');
      if (type === 'blob') files.set(record.slice(tab + 1), sha);
    }
    return files;
  };
  const head = run(['-C', labRoot, 'ls-tree', '-r', '-z', 'HEAD', '--', rel]);
  if (head.status !== 0) return false;
  const wanted = parse(head.stdout);
  if (!wanted.size) return true;
  const refs = run(['-C', labRoot, 'for-each-ref', '--format=%(refname)', 'refs/remotes']);
  if (refs.status !== 0) return false;
  for (const ref of String(refs.stdout || '').split('\n').filter(Boolean)) {
    const tree = run(['-C', labRoot, 'ls-tree', '-r', '-z', ref, '--', rel]);
    if (tree.status !== 0) continue;
    for (const [file, sha] of parse(tree.stdout)) if (wanted.get(file) === sha) wanted.delete(file);
    if (!wanted.size) return true;
  }
  return wanted.size === 0;
}

// Tracked changes in an environment checkout that its variant does not declare (AGENTS.md rule 1); such a baseline is kept.
export function trackedDirty(dir, { run = defaultGit } = {}) {
  const r = run(['-C', dir, 'status', '--porcelain', '--untracked-files=no']);
  return r.status === 0 ? String(r.stdout || '').trim() : '';
}

function newestFileMtime(dir) {
  let newest = 0, seen = 0;
  const stack = [dir];
  while (stack.length && seen < MAX_WALK_FILES) {
    const current = stack.pop();
    let entries;
    try { entries = fs.readdirSync(current, { withFileTypes: true }); } catch { continue; }
    for (const entry of entries) {
      const at = path.join(current, entry.name);
      if (entry.isDirectory()) { stack.push(at); continue; }
      try { const m = fs.statSync(at).mtimeMs; if (m > newest) newest = m; } catch { /* unreadable file */ }
      if (++seen >= MAX_WALK_FILES) break;
    }
  }
  return newest;
}

// The most recent sign of use: the environment's own files, the newest file (and last commit) in the issue's evidence folder, and
// any lease timestamps. Reported in milliseconds; null when nothing can be read.
export function lastActivityMs({ labRoot, envDir, reportDirs = [], leaseTimes = [], run = defaultGit } = {}) {
  let newest = 0;
  const bump = (ms) => { if (Number.isFinite(ms) && ms > newest) newest = ms; };
  try { bump(fs.statSync(envDir).mtimeMs); } catch { /* gone */ }
  try { bump(fs.statSync(path.join(envDir, '.ddev/config.yaml')).mtimeMs); } catch { /* not built yet */ }
  for (const rel of reportDirs) {
    if (!rel) continue;
    bump(newestFileMtime(path.join(labRoot, rel)));
    const r = run(['-C', labRoot, 'log', '-1', '--format=%ct', '--', rel]);
    const seconds = Number(String(r.stdout || '').trim());
    if (Number.isFinite(seconds) && seconds > 0) bump(seconds * 1000);
  }
  for (const ms of leaseTimes) bump(ms);
  return newest || null;
}

// The plan. `environments` rows: { env, variants, running, lease ('active'|'expired'|'stale'|null), evidenceSafe,
// evidenceReason, baselineDirty, lastActivityMs }. `pairs` are [beforeEnv, afterEnv] per variant. Pure: no I/O.
export function planRetention({ environments = [], pairs = [], max = DEFAULTS.max, idleDays = DEFAULTS.idle_days, keep = [], now = Date.now() } = {}) {
  const rows = new Map(environments.map((e) => [e.env, { ...e, protect: [], action: 'keep', reason: '' }]));
  const keepSet = new Set(keep);
  for (const row of rows.values()) {
    if (row.running) row.protect.push('running');
    if (row.lease === 'active') row.protect.push('active lease');
    if (keepSet.has(row.env)) row.protect.push('listed in environments.keep');
    if (row.evidenceSafe === false) row.protect.push(row.evidenceReason || 'issue evidence is not safe to retire');
    if (row.baselineDirty) row.protect.push('baseline has tracked changes the variant does not declare');
  }

  const partners = new Map();
  for (const [a, b] of pairs) {
    if (!partners.has(a)) partners.set(a, []);
    if (!partners.has(b)) partners.set(b, []);
    partners.get(a).push(b);
    partners.get(b).push(a);
  }
  // Pair protection to a fixed point: never leave half a pair.
  let changed = true;
  while (changed) {
    changed = false;
    for (const [env, others] of partners) {
      const row = rows.get(env);
      if (!row || row.protect.length) continue;
      const protectedPartner = others.map((x) => rows.get(x)).find((x) => x && x.protect.length);
      if (protectedPartner) { row.protect.push(`kept with its pair ${protectedPartner.env}`); changed = true; }
    }
  }

  const cap = Number.isFinite(max) ? max : DEFAULTS.max;
  const capOn = cap > 0;
  const idle = Number.isFinite(idleDays) && idleDays > 0 ? idleDays : DEFAULTS.idle_days;
  const idleMs = idle * DAY_MS;
  const ageDays = (row) => (row.lastActivityMs == null ? Infinity : Math.max(0, (now - row.lastActivityMs) / DAY_MS));
  const candidates = [...rows.values()].filter((row) => !row.protect.length)
    .sort((a, b) => (a.lastActivityMs ?? 0) - (b.lastActivityMs ?? 0) || a.env.localeCompare(b.env));

  const chosen = new Set();
  // Pairs are retired together: if one side of a pair is chosen, take the other too. Used after both selection steps, so an
  // over-cap eviction cannot leave a half pair behind.
  const expandPairs = () => {
    let grew = true;
    while (grew) {
      grew = false;
      for (const env of [...chosen]) for (const partner of partners.get(env) || []) {
        const row = rows.get(partner);
        if (row && !row.protect.length && !chosen.has(partner)) { chosen.add(partner); grew = true; }
      }
    }
  };
  for (const row of candidates) if (ageDays(row) > idle) chosen.add(row.env);
  expandPairs();
  // Over the cap: retire the oldest remaining safe environments until the count fits, even when they are recent.
  for (const row of candidates) {
    if (!capOn || rows.size - chosen.size <= cap) break;
    chosen.add(row.env);
  }
  expandPairs();

  const total = rows.size;
  const projected = total - chosen.size;
  const describe = (row) => {
    if (row.protect.length) return { env: row.env, variants: row.variants || [], verdict: 'keep', reason: row.protect.join('; '), lastActivityMs: row.lastActivityMs ?? null };
    if (chosen.has(row.env)) {
      const age = ageDays(row);
      const why = Number.isFinite(age) && age > idle ? `idle ${Math.floor(age)} days` : `over the cap (${total} > ${cap}); oldest safe environment`;
      return { env: row.env, variants: row.variants || [], verdict: 'retire', reason: why, lastActivityMs: row.lastActivityMs ?? null };
    }
    return { env: row.env, variants: row.variants || [], verdict: 'keep', reason: row.lastActivityMs == null ? 'no recorded activity' : `used ${Math.floor(ageDays(row))} days ago`, lastActivityMs: row.lastActivityMs ?? null };
  };
  const all = [...rows.values()].map(describe);
  const retire = all.filter((r) => r.verdict === 'retire').sort((a, b) => (a.lastActivityMs ?? 0) - (b.lastActivityMs ?? 0) || a.env.localeCompare(b.env));
  return {
    total, cap, capOn, idleDays: idle, projected,
    blocked: capOn && projected > cap,
    overCap: capOn && projected > cap ? projected - cap : 0,
    retire, keep: all.filter((r) => r.verdict === 'keep'), environments: all,
  };
}
