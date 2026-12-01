// Worktree inventory: read-only. What worktrees does this repository have, which branch and commit is each on, which issue does
// its branch name declare, and how dirty is it? It exists because the lab shares one checkout, `envs/` and external contribution
// worktrees, and a stale or prunable worktree is easy to misread as "nobody is using this".
//
// What this module guarantees:
//   - it runs only `git worktree list --porcelain`, `git rev-parse --git-common-dir`, `git status --porcelain` and
//     `git for-each-ref`-free reads; it never prunes, removes, locks, unlocks, cleans or fetches anything;
//   - `git status` runs with `--no-optional-locks`, so it does not even refresh the index on disk;
//   - it does not infer an issue number from a directory name: only the branch name is a declared association;
//   - a prunable, missing or locked worktree is reported with advice, never acted on.
//
// scripts/worktree-inventory.mjs is the command line; tests/lab/worktree-inventory.test.mjs is the test.
// See docs/GIT-HISTORY-AND-PUBLICATION.md ("Worktree inventory").
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

export const SAFETY = 'read-only: nothing is pruned, removed, locked, cleaned or fetched';

// Drupal issue ids in this lab are 5-7 digits. A branch name is the only declared association (never a directory name).
const ISSUE_IN_BRANCH = /(?:^|[^0-9])(\d{5,7})(?=$|[^0-9])/;

export function issueFromBranch(branch) {
  if (!branch) return null;
  const name = String(branch).replace(/^refs\/heads\//, '');
  const match = name.match(ISSUE_IN_BRANCH);
  return match ? { nid: match[1], source: 'branch-name' } : null;
}

// `git worktree list --porcelain` blocks are separated by a blank line; each key is one line, and `locked`/`prunable` may carry
// a reason. The bare repository itself is an entry too.
export function parseWorktreePorcelain(text) {
  const entries = [];
  let current = null;
  for (const line of String(text || '').split('\n')) {
    if (line === '') { if (current) { entries.push(current); current = null; } continue; }
    if (line.startsWith('worktree ')) {
      if (current) entries.push(current);
      current = { path: line.slice('worktree '.length) };
      continue;
    }
    if (!current) continue;
    if (line.startsWith('HEAD ')) current.head = line.slice('HEAD '.length);
    else if (line.startsWith('branch ')) current.ref = line.slice('branch '.length);
    else if (line === 'bare') current.bare = true;
    else if (line === 'detached') current.detached = true;
    else if (line.startsWith('locked')) current.locked = line.slice('locked'.length).trim() || true;
    else if (line.startsWith('prunable')) current.prunable = line.slice('prunable'.length).trim() || true;
  }
  if (current) entries.push(current);
  return entries;
}

// Count a `git status --porcelain -z -uall` stream. Rename/copy records are followed by the original path, which is not a record.
export function countPorcelainStatus(text) {
  const counts = { total: 0, staged: 0, modified: 0, deleted: 0, untracked: 0, conflicted: 0 };
  const parts = String(text || '').split('\0');
  for (let i = 0; i < parts.length; i++) {
    const record = parts[i];
    if (!record) continue;
    const xy = record.slice(0, 2);
    if (xy[0] === 'R' || xy[0] === 'C') i++; // skip the original path
    counts.total++;
    if (xy === '??') { counts.untracked++; continue; }
    if (xy[0] === 'U' || xy === 'AA' || xy === 'DD') { counts.conflicted++; continue; }
    if (xy[0] !== ' ') counts.staged++;
    if (xy[1] !== ' ') counts.modified++;
    if (xy.includes('D')) counts.deleted++;
  }
  return counts;
}

const realOrResolved = (p) => { try { return fs.realpathSync(p); } catch { return path.resolve(p); } };
const inside = (child, parent) => {
  const c = realOrResolved(child), p = realOrResolved(parent);
  return c === p || c.startsWith(p + path.sep);
};

const defaultRun = (args) => spawnSync('git', args, { encoding: 'utf8', maxBuffer: 64 * 1024 * 1024 });

function gitText(run, args) {
  const result = run(args);
  if (result.error) throw result.error;
  if (result.status !== 0) {
    const error = new Error((result.stderr || result.stdout || `git ${args.join(' ')} failed`).trim());
    error.status = result.status;
    throw error;
  }
  return result.stdout;
}

// repo: any worktree or repository path. Returns every worktree git knows about, with a read-only state for each.
export function inventoryWorktrees({ repo = process.cwd(), run = defaultRun } = {}) {
  const repoPath = path.resolve(repo);
  const commonDir = path.resolve(repoPath, gitText(run, ['-C', repoPath, 'rev-parse', '--git-common-dir']).trim());
  const repoRoot = path.dirname(commonDir); // the directory the repository's worktrees normally live in
  const parsed = parseWorktreePorcelain(gitText(run, ['-C', repoPath, 'worktree', 'list', '--porcelain']));

  const worktrees = parsed.map((entry, index) => {
    const branch = entry.ref ? entry.ref.replace(/^refs\/heads\//, '') : null;
    const exists = fs.existsSync(entry.path);
    const worktree = {
      index,
      path: entry.path,
      main: index === 0,
      bare: !!entry.bare,
      detached: !!entry.detached,
      locked: entry.locked || null,
      prunable: entry.prunable || null,
      missing: !exists && !entry.bare && !entry.prunable,
      external: !inside(entry.path, repoRoot),
      head: entry.head || null,
      headShort: entry.head ? entry.head.slice(0, 7) : null,
      ref: entry.ref || null,
      branch,
      issue: entry.ref && !entry.bare ? issueFromBranch(branch) : null,
      status: null,
      state: '',
    };
    if (worktree.bare) worktree.state = 'bare';
    else if (worktree.prunable) worktree.state = 'prunable';
    else if (!exists) worktree.state = 'missing';
    else {
      try {
        worktree.status = countPorcelainStatus(gitText(run, ['--no-optional-locks', '-C', entry.path, 'status', '--porcelain', '-z', '-uall']));
        worktree.state = worktree.locked ? 'locked' : worktree.status.total > 0 ? 'dirty' : 'clean';
      } catch (error) {
        worktree.state = 'unreadable';
        worktree.readError = error.message;
      }
    }
    return worktree;
  });

  const findings = [];
  for (const worktree of worktrees) {
    if (worktree.prunable) findings.push({ kind: 'prunable', path: worktree.path, detail: String(worktree.prunable), advice: 'inspect before any prune: this command never prunes' });
    else if (worktree.missing) findings.push({ kind: 'missing', path: worktree.path, detail: 'git lists the worktree but its directory is gone', advice: 'do not remove the entry blind; confirm with its owner' });
    if (worktree.locked) findings.push({ kind: 'locked', path: worktree.path, detail: String(worktree.locked), advice: 'do not unlock without asking its owner' });
    if (worktree.readError) findings.push({ kind: 'unreadable', path: worktree.path, detail: worktree.readError, advice: 'inspect by hand; the inventory could not read its status' });
  }

  const summary = {
    total: worktrees.length,
    internal: worktrees.filter((w) => !w.external).length,
    external: worktrees.filter((w) => w.external).length,
    prunable: worktrees.filter((w) => w.prunable).length,
    missing: worktrees.filter((w) => w.missing).length,
    locked: worktrees.filter((w) => w.locked).length,
    dirty: worktrees.filter((w) => w.status && w.status.total > 0).length,
    withIssue: worktrees.filter((w) => w.issue).length,
  };
  return { repo: repoPath, commonDir, repoRoot, summary, worktrees, findings, safety: SAFETY };
}

export function formatInventory(report) {
  const s = report.summary;
  const lines = [
    `Repository: ${report.repo}`,
    `Common dir: ${report.commonDir}`,
    `Worktrees: ${s.total} (${s.internal} inside the repository directory, ${s.external} external); ${s.dirty} dirty, ${s.prunable} prunable, ${s.missing} missing, ${s.locked} locked; ${s.withIssue} declare an issue in the branch name`,
    '',
    '  #  STATE     ISSUE   DIRTY  BRANCH                             SCOPE     PATH',
  ];
  for (const w of report.worktrees) {
    const issue = w.issue ? w.issue.nid : '-';
    const dirty = w.status ? String(w.status.total) : '-';
    const branch = w.branch || (w.detached ? '(detached)' : '(none)');
    const scope = w.external ? 'external' : 'internal';
    lines.push(` ${String(w.index).padStart(2)}  ${w.state.padEnd(9)} ${issue.padStart(6)} ${dirty.padStart(6)}  ${branch.padEnd(34)} ${scope.padEnd(9)} ${w.path}`);
  }
  if (report.findings.length) {
    lines.push('', 'Findings (advice only, nothing acted on):');
    for (const f of report.findings) lines.push(`  - ${f.path}: ${f.kind}${f.detail ? ` (${f.detail})` : ''}; ${f.advice}`);
  } else {
    lines.push('', 'Findings: none.');
  }
  lines.push('', `Safety: ${report.safety}.`);
  return lines.join('\n');
}
