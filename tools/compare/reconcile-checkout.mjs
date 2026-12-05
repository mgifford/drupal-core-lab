// Reconcile a dirty checkout with a target branch (normally origin/main), by content rather than by `git status`.
//
// The lab's shared checkout drifts: other sessions leave thousands of untracked or modified files, many of which are already
// byte-identical to main. `git merge origin/main` then refuses to run, because git will not overwrite an untracked file or a
// local edit even when its bytes equal the incoming ones (checked with git 2.43 on 2026-12-05). This module answers, for every
// dirty path, "would the merge lose anything here?" and lets a person clear only the paths where the answer is provably no.
//
// What this module guarantees:
//   - classify() is read-only: `status`, `ls-tree`, `hash-object` (without -w), `rev-list`, `merge-base`, `diff` and
//     `merge-tree --write-tree` (which writes no ref, index or working file), all with --no-optional-locks. It never fetches;
//   - moveAside() moves only paths classified `same-as-target` (bytes equal the target's blob) into a backup directory outside
//     the repository, re-hashes each one immediately before moving it, writes a MANIFEST.json, and never deletes a byte: an
//     untracked file is moved; a tracked file is copied, verified and then reset to HEAD for that one path;
//   - verifyAside() is read-only: after the person's merge it confirms each backed-up file now has the same bytes in the tree;
//   - nothing here merges, resets, cleans, stashes, switches branches, deletes a backup or pushes. The merge is the person's.
//
// scripts/reconcile-checkout.mjs is the command line; tests/lab/reconcile-checkout.test.mjs is the test.
// See docs/WORKSPACE-HYGIENE.md ("Finishing a reconciliation").
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

export const SAFETY = 'read-only: nothing is merged, reset, cleaned, stashed, switched, fetched, deleted or pushed';

// Classes, each with whether it stops `git merge <target>` and whether moveAside() may clear it.
export const CLASSES = {
  'same-as-target': { blocks: true, movable: true, meaning: 'bytes equal the target; the merge writes the same file' },
  'differs-from-target': { blocks: true, movable: false, meaning: 'the target has this path with other bytes; a person decides' },
  'local-edit': { blocks: false, movable: false, meaning: 'edited here, unchanged on the target; survives the merge as an edit' },
  unique: { blocks: false, movable: false, meaning: 'untracked and absent from the target and every branch; commit it or decide' },
  'unique-on-branch': { blocks: false, movable: false, meaning: 'untracked, absent from the target, same bytes on another branch' },
  deleted: { blocks: false, movable: false, meaning: 'deleted here; stays deleted after the merge; confirm the intent' },
  'deleted-target-changed': { blocks: false, movable: false, meaning: 'deleted here but changed on the target; the merge brings it back' },
  staged: { blocks: true, movable: false, meaning: 'staged in the index; the index must be empty first' },
  conflicted: { blocks: true, movable: false, meaning: 'an unresolved conflict' },
  other: { blocks: true, movable: false, meaning: 'a symlink, submodule or unusual name; inspect by hand' },
};

const defaultRun = (args, input) => spawnSync('git', ['--no-optional-locks', ...args], {
  encoding: 'utf8', input, maxBuffer: 512 * 1024 * 1024, env: { ...process.env, GIT_LITERAL_PATHSPECS: '1' },
});

function gitText(run, args, { input, okStatus = [0] } = {}) {
  const result = run(args, input);
  if (result.error) throw result.error;
  if (!okStatus.includes(result.status)) {
    const error = new Error((result.stderr || result.stdout || `git ${args.join(' ')} failed`).trim());
    error.status = result.status;
    throw error;
  }
  return result;
}

// `git status --porcelain=v1 -z -uall`: "XY path\0", and for a rename or copy "XY new\0old\0".
export function parseStatusZ(text) {
  const records = [];
  const parts = String(text || '').split('\0');
  for (let i = 0; i < parts.length; i++) {
    const record = parts[i];
    if (!record) continue;
    const xy = record.slice(0, 2);
    const entry = { xy, path: record.slice(3) };
    if (xy[0] === 'R' || xy[0] === 'C') entry.from = parts[++i];
    records.push(entry);
  }
  return records;
}

// `git ls-tree -r -z --full-tree <ref>`: "<mode> <type> <oid>\t<path>\0". Only blobs; a submodule is recorded as 'commit'.
export function parseLsTreeZ(text) {
  const blobs = new Map();
  for (const record of String(text || '').split('\0')) {
    if (!record) continue;
    const tab = record.indexOf('\t');
    const [mode, type, oid] = record.slice(0, tab).split(' ');
    blobs.set(record.slice(tab + 1), type === 'blob' ? { oid, mode } : { oid: null, mode, type });
  }
  return blobs;
}

// The issue a path belongs to, for grouping only: reports/issues/<nid>, recipes/repro_<nid>, a file named for the issue.
export function issueOfPath(p) {
  const m = p.match(/^reports\/issues\/(\d{5,7})\//) || p.match(/^recipes\/repro_(\d{5,7})\//)
    || p.match(/(?:^|\/)(?:evaluate-|viewer-)?(\d{5,7})(?=[-_.])/);
  if (m) return m[1];
  const top = p.split('/')[0];
  return p.includes('/') ? `${top}/` : '(root)';
}

const treeOf = (run, repo, ref) => parseLsTreeZ(gitText(run, ['-C', repo, 'ls-tree', '-r', '-z', '--full-tree', ref]).stdout);

// Hash working files as `git add` would (filters applied, nothing written). Paths with a newline cannot go through
// --stdin-paths; they are classified 'other'.
function hashWorkingFiles(run, repo, paths) {
  const hashes = new Map();
  const list = paths.filter((p) => !p.includes('\n'));
  for (let i = 0; i < list.length; i += 2000) {
    const chunk = list.slice(i, i + 2000);
    const out = gitText(run, ['-C', repo, 'hash-object', '--stdin-paths'], { input: chunk.join('\n') + '\n' }).stdout.trim().split('\n');
    chunk.forEach((p, n) => hashes.set(p, out[n]));
  }
  return hashes;
}

function isRegularFile(file) {
  try { return fs.lstatSync(file).isFile(); } catch { return false; }
}

// Every blob at every path on every local and remote branch other than HEAD and the target: "is this content kept anywhere?"
function branchBlobIndex(run, repo, skip) {
  const index = new Map();
  const refs = gitText(run, ['-C', repo, 'for-each-ref', '--format=%(objectname) %(refname)', 'refs/heads', 'refs/remotes']).stdout
    .trim().split('\n').filter(Boolean).map((line) => line.split(' ')).filter(([oid, ref]) => !skip.has(oid) && !ref.endsWith('/HEAD'));
  const seen = new Set();
  for (const [oid, ref] of refs) {
    if (seen.has(oid)) continue;
    seen.add(oid);
    for (const [p, blob] of treeOf(run, repo, oid)) {
      if (!blob.oid) continue;
      if (!index.has(p)) index.set(p, new Map());
      if (!index.get(p).has(blob.oid)) index.get(p).set(blob.oid, ref.replace(/^refs\/(heads|remotes)\//, ''));
    }
  }
  return index;
}

function inProgressOperation(gitDir) {
  for (const [file, name] of [['MERGE_HEAD', 'merge'], ['CHERRY_PICK_HEAD', 'cherry-pick'], ['REVERT_HEAD', 'revert'],
    ['rebase-merge', 'rebase'], ['rebase-apply', 'rebase or am'], ['BISECT_LOG', 'bisect']]) {
    if (fs.existsSync(path.join(gitDir, file))) return name;
  }
  return null;
}

export function classify({ repo = process.cwd(), target = 'origin/main', run = defaultRun } = {}) {
  const root = gitText(run, ['-C', path.resolve(repo), 'rev-parse', '--show-toplevel']).stdout.trim();
  const gitDir = path.resolve(root, gitText(run, ['-C', root, 'rev-parse', '--git-dir']).stdout.trim());
  const head = gitText(run, ['-C', root, 'rev-parse', 'HEAD']).stdout.trim();
  const branch = gitText(run, ['-C', root, 'branch', '--show-current']).stdout.trim() || null;
  const targetSha = gitText(run, ['-C', root, 'rev-parse', '--verify', `${target}^{commit}`]).stdout.trim();
  const [ahead, behind] = gitText(run, ['-C', root, 'rev-list', '--left-right', '--count', `HEAD...${targetSha}`]).stdout.trim().split(/\s+/).map(Number);

  const headTree = treeOf(run, root, head);
  const targetTree = treeOf(run, root, targetSha);

  // Commits on this branch that the target lacks: is their content already on the target (for example replayed in a PR)?
  const branchOnly = [];
  let branchFiles = 0;
  if (ahead > 0) {
    const base = gitText(run, ['-C', root, 'merge-base', head, targetSha]).stdout.trim();
    for (const p of gitText(run, ['-C', root, 'diff', '--name-only', '-z', '--no-renames', base, head]).stdout.split('\0').filter(Boolean)) {
      branchFiles++;
      if (headTree.get(p)?.oid !== targetTree.get(p)?.oid) branchOnly.push(p);
    }
  }

  // Conflicts between the committed trees, predicted without touching the index or the working tree (git 2.38 and later).
  let committedConflicts = null;
  if (behind > 0 && ahead > 0) {
    const r = run(['-C', root, 'merge-tree', '--write-tree', '--name-only', '--no-messages', '-z', head, targetSha]);
    if (r.status === 0) committedConflicts = [];
    else if (r.status === 1) committedConflicts = [...new Set(r.stdout.split('\0').slice(1).filter(Boolean))];
  } else committedConflicts = [];

  const records = parseStatusZ(gitText(run, ['-C', root, 'status', '--porcelain=v1', '-z', '-uall']).stdout);
  const needsHash = records.filter((r) => r.xy !== ' D' && r.xy[0] === ' ' || r.xy === '??').map((r) => r.path)
    .filter((p) => isRegularFile(path.join(root, p)));
  const hashes = hashWorkingFiles(run, root, needsHash);
  let elsewhere = null; // built only when an untracked file is absent from the target

  const entries = records.map((r) => {
    const h = headTree.get(r.path)?.oid, t = targetTree.get(r.path)?.oid, w = hashes.get(r.path);
    let cls;
    if (r.xy[0] === 'U' || r.xy[1] === 'U' || r.xy === 'AA' || r.xy === 'DD') cls = 'conflicted';
    else if (r.xy === '??') {
      if (!w) cls = 'other';
      else if (t === undefined) {
        elsewhere ||= branchBlobIndex(run, root, new Set([head, targetSha]));
        cls = elsewhere.get(r.path)?.has(w) ? 'unique-on-branch' : 'unique';
      } else cls = w === t ? 'same-as-target' : 'differs-from-target';
    } else if (r.xy[0] !== ' ') cls = 'staged';
    else if (r.xy[1] === 'D') cls = h === t ? 'deleted' : 'deleted-target-changed';
    else if (!w) cls = 'other';
    else if (w === t) cls = 'same-as-target';
    else cls = h === t ? 'local-edit' : 'differs-from-target';
    const entry = { path: r.path, xy: r.xy, class: cls, issue: issueOfPath(r.path), tracked: r.xy !== '??' };
    if (w) entry.blob = w;
    if (cls === 'unique-on-branch') entry.branch = elsewhere.get(r.path).get(w);
    return entry;
  });

  const byClass = Object.fromEntries(Object.keys(CLASSES).map((c) => [c, 0]));
  for (const e of entries) byClass[e.class]++;
  const blocking = entries.filter((e) => CLASSES[e.class].blocks);
  const movable = entries.filter((e) => CLASSES[e.class].movable);
  const inProgress = inProgressOperation(gitDir);
  const indexLock = fs.existsSync(path.join(gitDir, 'index.lock'));

  let verdict;
  if (inProgress || indexLock) verdict = 'busy';
  else if (behind === 0 && entries.length === 0) verdict = 'current';
  else if (behind === 0) verdict = 'current-but-dirty';
  else if (blocking.length === movable.length && (committedConflicts?.length ?? 1) === 0) verdict = movable.length ? 'move-aside-then-merge' : 'ready-to-merge';
  else verdict = 'needs-owner';

  return {
    repo: root, gitDir, branch, head, target, targetSha, ahead, behind, inProgress, indexLock,
    branchCommits: { files: branchFiles, onTarget: branchFiles - branchOnly.length, branchOnly },
    committedConflicts, entries, byClass, blocking: blocking.length, movable: movable.length, verdict, safety: SAFETY,
  };
}

const VERDICTS = {
  busy: 'a git operation is in progress or the index is locked: wait for it, or ask who started it',
  current: 'already at the target and clean: nothing to reconcile',
  'current-but-dirty': 'not behind the target; the dirty paths are ordinary local work to commit or decide',
  'ready-to-merge': 'nothing blocks a normal merge',
  'move-aside-then-merge': 'every blocking path has the target\'s exact bytes: move them aside, then merge',
  'needs-owner': 'some blocking paths differ from the target or conflict: a person decides each one before the merge',
};

export function formatReport(report, { list = [] } = {}) {
  const short = (sha) => sha.slice(0, 8);
  const lines = [
    `Checkout: ${report.repo}`,
    `Branch:   ${report.branch || '(detached)'} at ${short(report.head)}; target ${report.target} at ${short(report.targetSha)}; ${report.ahead} ahead, ${report.behind} behind`,
  ];
  if (report.ahead) {
    const b = report.branchCommits;
    lines.push(`Branch commits: ${b.files} files changed since the merge base; ${b.onTarget} already have the same bytes on the target, ${b.branchOnly.length} do not${b.branchOnly.length ? ' (the merge keeps them; list: --list branch-only)' : ''}`);
  }
  if (report.committedConflicts === null) lines.push('Committed conflicts: unknown (git merge-tree --write-tree needs git 2.38 or later)');
  else if (report.committedConflicts.length) lines.push(`Committed conflicts: ${report.committedConflicts.length} path(s) conflict between the branch and the target (list: --list committed-conflicts)`);
  lines.push('', `Dirty paths: ${report.entries.length} (counted with -uall); ${report.blocking} block the merge, ${report.movable} of them can be moved aside`);
  for (const [cls, info] of Object.entries(CLASSES)) {
    if (report.byClass[cls]) lines.push(`  ${String(report.byClass[cls]).padStart(6)}  ${cls.padEnd(23)} ${info.blocks ? 'BLOCKS ' : '       '}${info.meaning}`);
  }
  const groups = new Map();
  for (const e of report.entries) {
    if (e.class === 'same-as-target') continue;
    const g = groups.get(e.issue) || {};
    g[e.class] = (g[e.class] || 0) + 1;
    groups.set(e.issue, g);
  }
  if (groups.size) {
    lines.push('', 'Needing a decision, by issue or folder (same-as-target left out):');
    for (const [issue, g] of [...groups].sort()) lines.push(`  ${issue.padEnd(14)} ${Object.entries(g).map(([c, n]) => `${n} ${c}`).join(', ')}`);
  }
  for (const what of list) {
    const paths = what === 'branch-only' ? report.branchCommits.branchOnly
      : what === 'committed-conflicts' ? report.committedConflicts || []
        : report.entries.filter((e) => e.class === what).map((e) => `${e.path}${e.branch ? `  (on ${e.branch})` : ''}`);
    lines.push('', `${what} (${paths.length}):`, ...paths.map((p) => `  ${p}`));
  }
  lines.push('', `Verdict: ${report.verdict}: ${VERDICTS[report.verdict]}.`, `Safety: ${report.safety}.`);
  return lines.join('\n');
}

const inside = (child, parent) => { const rel = path.relative(parent, child); return rel === '' || (!rel.startsWith('..') && !path.isAbsolute(rel)); };
// The real path of p, or of its nearest existing ancestor joined with the rest (p need not exist yet; /tmp is a symlink on macOS).
function realish(p) {
  const rest = [];
  let at = path.resolve(p);
  while (!fs.existsSync(at)) { rest.unshift(path.basename(at)); at = path.dirname(at); }
  return path.join(fs.realpathSync(at), ...rest);
}

// Move the same-as-target paths into `to` (outside the repository), so `git merge <target>` can write the same bytes back.
// dryRun lists what would move. Refuses on a busy repository, a staged index or a non-empty backup directory.
export function moveAside({ report, to, dryRun = false, run = defaultRun, now = new Date() }) {
  const dest = path.resolve(to);
  if (inside(realish(dest), fs.realpathSync(report.repo))) throw new Error(`the backup directory must be outside the repository: ${dest}`);
  if (fs.existsSync(dest) && fs.readdirSync(dest).length) throw new Error(`the backup directory is not empty: ${dest}`);
  if (report.verdict === 'busy') throw new Error('a git operation is in progress or the index is locked');
  if (report.byClass.staged || report.byClass.conflicted) throw new Error('the index has staged or conflicted paths; it must be empty first');

  const candidates = report.entries.filter((e) => CLASSES[e.class].movable);
  const result = { to: dest, dryRun, moved: [], skipped: [] };
  if (dryRun) { result.moved = candidates.map((e) => e.path); return result; }

  fs.mkdirSync(dest, { recursive: true });
  const restore = [];
  for (const e of candidates) {
    const src = path.join(report.repo, e.path);
    const current = isRegularFile(src) ? hashWorkingFiles(run, report.repo, [e.path]).get(e.path) : null;
    if (current !== e.blob) { result.skipped.push({ path: e.path, reason: 'changed since the report' }); continue; }
    const copy = path.join(dest, e.path);
    fs.mkdirSync(path.dirname(copy), { recursive: true });
    fs.copyFileSync(src, copy, fs.constants.COPYFILE_EXCL);
    if (!fs.readFileSync(copy).equals(fs.readFileSync(src))) { result.skipped.push({ path: e.path, reason: 'backup copy differs' }); continue; }
    if (e.tracked) restore.push(e.path); else fs.unlinkSync(src);
    result.moved.push(e.path);
  }
  // Tracked files: reset only these paths to HEAD; the merge then writes the target's bytes, which equal the backup.
  if (restore.length) {
    gitText(run, ['-C', report.repo, 'restore', '--worktree', '--source=HEAD', '--pathspec-from-file=-', '--pathspec-file-nul'], { input: restore.join('\0') });
  }
  const manifest = {
    created: now.toISOString(), repo: report.repo, branch: report.branch, head: report.head, target: report.target,
    targetSha: report.targetSha, note: 'Each file had the target blob\'s exact bytes when moved. Restore: copy the tree back over the checkout.',
    entries: report.entries.filter((e) => result.moved.includes(e.path)).map(({ path: p, blob, tracked }) => ({ path: p, blob, tracked })),
  };
  fs.writeFileSync(path.join(dest, 'MANIFEST.json'), JSON.stringify(manifest, null, 2) + '\n');
  return result;
}

// After the merge: does every backed-up path now hold the same bytes in the checkout? Read-only; it never deletes the backup.
export function verifyAside({ repo, from, run = defaultRun }) {
  const manifest = JSON.parse(fs.readFileSync(path.join(path.resolve(from), 'MANIFEST.json'), 'utf8'));
  const root = gitText(run, ['-C', path.resolve(repo || manifest.repo), 'rev-parse', '--show-toplevel']).stdout.trim();
  const present = manifest.entries.filter((e) => isRegularFile(path.join(root, e.path)));
  const hashes = hashWorkingFiles(run, root, present.map((e) => e.path));
  const identical = [], differ = [], missing = [];
  for (const e of manifest.entries) {
    if (!hashes.has(e.path)) missing.push(e.path);
    else if (hashes.get(e.path) === e.blob) identical.push(e.path);
    else differ.push(e.path);
  }
  return { from: path.resolve(from), repo: root, total: manifest.entries.length, identical: identical.length, differ, missing };
}
