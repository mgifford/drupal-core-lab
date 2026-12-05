// Finish a shared-checkout reconciliation safely: classify every dirty path by content against the target branch, move aside
// only the paths whose bytes already equal the target (git refuses to merge over them even then), and verify after the merge.
//
//   node scripts/reconcile-checkout.mjs                              read-only report against origin/main
//   node scripts/reconcile-checkout.mjs --list differs-from-target    also list the paths of one class (repeatable)
//   node scripts/reconcile-checkout.mjs --move-aside <dir>            show what would move (dry run)
//   node scripts/reconcile-checkout.mjs --move-aside <dir> --yes      move them; <dir> must be outside the repository
//   (the person runs: git merge --no-edit <target>)
//   node scripts/reconcile-checkout.mjs --verify-aside <dir>          after the merge: each moved file has the same bytes back
//
// It never fetches: run `git fetch origin main` first. It never merges, resets, cleans, stashes, switches or deletes; the
// backup directory is left for a person to remove. See docs/WORKSPACE-HYGIENE.md ("Finishing a reconciliation").
import { labRoot } from '../tools/compare/lib.mjs';
import { CLASSES, classify, formatReport, moveAside, verifyAside } from '../tools/compare/reconcile-checkout.mjs';

const USAGE = `usage: node scripts/reconcile-checkout.mjs [--repo <dir>] [--target <ref>] [--json] [--list <class>]...
       node scripts/reconcile-checkout.mjs --move-aside <dir> [--yes]
       node scripts/reconcile-checkout.mjs --verify-aside <dir>

Classes for --list: ${Object.keys(CLASSES).join(', ')}, branch-only, committed-conflicts.
Read-only unless --move-aside ... --yes. Never fetches, merges, resets, cleans, stashes, switches, deletes or pushes.
Exit 0 report; 1 the merge needs a person's decisions (needs-owner or busy); 2 usage or git error; 3 refused.`;

const args = process.argv.slice(2);
if (args.includes('--help') || args.includes('-h')) { console.log(USAGE); process.exit(0); }
const value = (flag) => { const i = args.indexOf(flag); if (i < 0) return undefined; const v = args[i + 1]; if (!v || v.startsWith('--')) { console.error(USAGE); process.exit(2); } return v; };
const repo = value('--repo') || labRoot;
const target = value('--target') || 'origin/main';
const list = args.flatMap((a, i) => (a === '--list' ? [args[i + 1]] : []));
for (const what of list) {
  if (!what || !(what in CLASSES || what === 'branch-only' || what === 'committed-conflicts')) { console.error(USAGE); process.exit(2); }
}

try {
  const verifyFrom = value('--verify-aside');
  if (verifyFrom) {
    const v = verifyAside({ repo: value('--repo'), from: verifyFrom });
    console.log(`Backup ${v.from}: ${v.total} file(s); ${v.identical} identical in ${v.repo}, ${v.differ.length} differ, ${v.missing.length} missing.`);
    for (const p of v.differ) console.log(`  differs: ${p}`);
    for (const p of v.missing) console.log(`  missing: ${p}`);
    if (v.differ.length || v.missing.length) {
      console.log('Keep the backup: restore or compare these by hand before removing it.');
      process.exit(1);
    }
    console.log('Every moved file is back with the same bytes. A person may remove the backup directory; this command never does.');
    process.exit(0);
  }

  const report = classify({ repo, target });
  const moveTo = value('--move-aside');
  if (moveTo) {
    const yes = args.includes('--yes');
    const r = moveAside({ report, to: moveTo, dryRun: !yes });
    if (!yes) {
      console.log(`Dry run: ${r.moved.length} path(s) with ${report.target}'s exact bytes would move to ${r.to}.`);
      console.log(`Verdict now: ${report.verdict}. Add --yes to move them. Nothing was changed.`);
      process.exit(0);
    }
    console.log(`Moved ${r.moved.length} path(s) to ${r.to} (MANIFEST.json lists each with its blob id); ${r.skipped.length} skipped.`);
    for (const s of r.skipped) console.log(`  skipped ${s.path}: ${s.reason}`);
    const after = classify({ repo, target });
    console.log(`\nVerdict after the move: ${after.verdict}; ${after.blocking} path(s) still block the merge.`);
    if (after.verdict === 'ready-to-merge') {
      console.log(`Next, by a person, in a quiet window: git -C ${after.repo} merge --no-edit ${target}`);
      console.log(`Then: node scripts/reconcile-checkout.mjs --verify-aside ${r.to}`);
    }
    process.exit(0);
  }

  if (args.includes('--json')) console.log(JSON.stringify(report, null, 2));
  else console.log(formatReport(report, { list }));
  process.exit(report.verdict === 'needs-owner' || report.verdict === 'busy' ? 1 : 0);
} catch (error) {
  const refused = /must be outside|not empty|in progress|index has staged/.test(error.message);
  console.error(`reconcile-checkout: ${error.message}\nNothing was merged, reset, cleaned or deleted.`);
  process.exit(refused ? 3 : 2);
}
