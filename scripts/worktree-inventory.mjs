// Read-only inventory of this repository's git worktrees. It answers "which worktrees exist, what is each on, which issue does
// its branch name declare, and is it dirty?" and it never prunes, removes, locks or cleans anything. A prunable, missing or
// locked worktree is reported for a person to inspect.
//
//   node scripts/worktree-inventory.mjs                 # the lab checkout's worktrees (main + /private/tmp + envs/)
//   node scripts/worktree-inventory.mjs --repo envs/core.git   # the shared shallow core repository's worktrees
//   node scripts/worktree-inventory.mjs --json          # machine-readable report
//
// The issue association comes from the branch name only (for example 3642299-radio-group-environment); a directory name is
// never used, and a detached worktree declares no issue. See docs/GIT-HISTORY-AND-PUBLICATION.md ("Worktree inventory").
import { labRoot } from '../tools/compare/lib.mjs';
import { inventoryWorktrees, formatInventory } from '../tools/compare/worktree-inventory.mjs';

const args = process.argv.slice(2);
if (args.includes('--help') || args.includes('-h')) {
  console.log('usage: node scripts/worktree-inventory.mjs [--repo <dir>] [--json]\n\nRead-only: lists git worktrees, their branch, commit, declared issue (branch name only) and dirty counts.\nNever prunes, removes, locks or cleans. Exit 0 (warnings are advice, not failures); exit 2 when git cannot be read.');
  process.exit(0);
}
const repoAt = args.indexOf('--repo');
const repo = repoAt >= 0 ? args[repoAt + 1] : labRoot;
if (!repo || repo.startsWith('--')) { console.error('usage: node scripts/worktree-inventory.mjs [--repo <dir>] [--json]'); process.exit(2); }

try {
  const report = inventoryWorktrees({ repo });
  if (args.includes('--json')) console.log(JSON.stringify(report, null, 2));
  else console.log(formatInventory(report));
} catch (error) {
  console.error(`worktree-inventory: ${error.message}\nThe inventory is read-only; nothing was changed.`);
  process.exit(2);
}
