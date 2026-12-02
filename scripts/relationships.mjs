// Read-only cross-issue graph prototype: E0 provenance + E2 file/hunk overlap.
//   node scripts/relationships.mjs build [--out <dir>] [--nid <nid>] [--now <iso>] [--checkout <dir>] [--no-symbols]
//   node scripts/relationships.mjs show <nid> [--out <dir>] [--json]
//   node scripts/relationships.mjs check [--out <dir>]
// Reads only .lab-cache/sources/<nid>/snapshot.json and reports/issues/<nid>/status.json.
// Writes only the output directory (default .lab-cache/relationships). No network, no model, no upstream writes.
import fs from 'node:fs';
import path from 'node:path';
import { labRoot } from '../tools/compare/lib.mjs';
import { buildGraph, checkGraph, issueBundle, renderIndex, renderIssueReport, sha256, SCHEMA_VERSION, TOOL_VERSION } from '../tools/relationships/lib.mjs';

const USAGE = `usage:
  node scripts/relationships.mjs build [--out <dir>] [--nid <nid>] [--now <iso>] [--checkout <dir>] [--no-symbols]
  node scripts/relationships.mjs show <nid> [--out <dir>] [--json]
  node scripts/relationships.mjs check [--out <dir>]`;
const args = process.argv.slice(2);
const cmd = args[0];
const val = (name, fallback = null) => {
  const i = args.indexOf(`--${name}`);
  return i >= 0 && args[i + 1] && !args[i + 1].startsWith('--') ? args[i + 1] : fallback;
};
const has = (name) => args.includes(`--${name}`);
const outDir = path.resolve(labRoot, val('out', '.lab-cache/relationships'));
const die = (msg, code = 2) => { console.error(msg); process.exit(code); };
const readJson = (f) => JSON.parse(fs.readFileSync(f, 'utf8'));
const write = (f, text) => {
  fs.mkdirSync(path.dirname(f), { recursive: true });
  const tmp = `${f}.${process.pid}.tmp`;
  fs.writeFileSync(tmp, text);
  fs.renameSync(tmp, f);
};

function inputs() {
  const dir = path.join(labRoot, '.lab-cache/sources');
  if (!fs.existsSync(dir)) die(`No snapshot cache at ${path.relative(labRoot, dir)}. Fetch issues first.`, 3);
  const only = val('nid');
  const rows = [];
  for (const nid of fs.readdirSync(dir).sort()) {
    if (!/^\d{5,8}$/.test(nid)) continue;
    if (only && nid !== only) continue;
    const file = path.join(dir, nid, 'snapshot.json');
    if (!fs.existsSync(file)) continue;
    const raw = fs.readFileSync(file);
    let snapshot;
    try { snapshot = JSON.parse(raw.toString('utf8')); } catch { console.error(`skip ${nid}: snapshot.json is not JSON`); continue; }
    if (!snapshot?.node) { console.error(`skip ${nid}: snapshot has no node`); continue; }
    const statusFile = path.join(labRoot, 'reports/issues', nid, 'status.json');
    const statusRecord = fs.existsSync(statusFile) ? (() => { try { return readJson(statusFile); } catch { return null; } })() : null;
    rows.push({ nid, snapshot, snapshotSha: sha256(raw), statusRecord });
  }
  if (!rows.length) die(only ? `No snapshot for #${only}.` : 'No cached snapshots found.', 3);
  return rows;
}

if (cmd === 'build') {
  const checkoutRel = val('checkout', 'envs/baseline-main');
  const checkout = path.resolve(labRoot, checkoutRel);
  const readFile = !has('no-symbols') && fs.existsSync(checkout)
    ? (rel) => { const p = path.join(checkout, rel); return fs.existsSync(p) ? fs.readFileSync(p, 'utf8') : null; }
    : null;
  if (!readFile && !has('no-symbols')) console.error(`[relationships] symbol layer skipped: no checkout at ${checkoutRel}`);
  const graph = buildGraph(inputs(), { now: val('now', new Date().toISOString()), readFile, symbolSource: readFile ? checkoutRel : null });
  const problems = checkGraph(graph);
  if (problems.length) {
    console.error(`Refusing to write an invalid graph (${problems.length} problem(s)):\n  ${problems.slice(0, 20).join('\n  ')}`);
    process.exit(1);
  }
  write(path.join(outDir, 'graph.json'), JSON.stringify(graph, null, 2) + '\n');
  write(path.join(outDir, 'nodes.jsonl'), graph.nodes.map((x) => JSON.stringify(x)).join('\n') + '\n');
  write(path.join(outDir, 'assertions.jsonl'), graph.assertions.map((x) => JSON.stringify(x)).join('\n') + '\n');
  write(path.join(outDir, 'evidence.jsonl'), graph.evidence.map((x) => JSON.stringify(x)).join('\n') + '\n');
  write(path.join(outDir, 'INDEX.md'), renderIndex(graph));
  for (const n of graph.nodes.filter((x) => x.type === 'issue')) {
    const nid = n.id.split(':')[1];
    write(path.join(outDir, 'issues', `${nid}.md`), renderIssueReport(graph, nid));
    write(path.join(outDir, 'issues', `${nid}.json`), JSON.stringify(issueBundle(graph, nid), null, 2) + '\n');
  }
  const byType = {};
  for (const a of graph.assertions) byType[a.type] = (byType[a.type] || 0) + 1;
  console.log(`Built ${graph.nodes.filter((x) => x.type === 'issue').length} issues, ${graph.nodes.filter((x) => x.type === 'patch').length} patches: ${graph.nodes.length} nodes, ${graph.assertions.length} assertions, ${graph.evidence.length} evidence records.`);
  console.log(`Output: ${path.relative(labRoot, outDir) || '.'}`);
  console.log(`Assertions: ${Object.entries(byType).sort().map(([k, v]) => `${k} ${v}`).join(', ')}`);
  const symbolPatches = graph.evidence.filter((e) => e.method === 'php-symbols/v1').length;
  console.log(`Symbols: ${symbolPatches ? `${symbolPatches} patch(es) mapped from ${readFile ? checkoutRel : 'checkout'}` : 'skipped (no checkout or --no-symbols)'}`);
  console.log(`Unreviewed: ${graph.assertions.filter((a) => a.review.status === 'unreviewed').length}; no network or model used.`);
} else if (cmd === 'show') {
  const nid = args[1];
  if (!/^\d{5,8}$/.test(nid || '')) die(USAGE);
  const file = path.join(outDir, 'graph.json');
  if (!fs.existsSync(file)) die(`No graph at ${path.relative(labRoot, file)}. Run: node scripts/relationships.mjs build`, 3);
  const graph = readJson(file);
  if (has('json')) {
    const b = issueBundle(graph, nid);
    if (!b) die(`#${nid} is not in the graph.`, 3);
    process.stdout.write(JSON.stringify(b, null, 2) + '\n');
  } else {
    const report = renderIssueReport(graph, nid);
    if (!report) die(`#${nid} is not in the graph.`, 3);
    process.stdout.write(report);
  }
} else if (cmd === 'check') {
  const file = path.join(outDir, 'graph.json');
  if (!fs.existsSync(file)) die(`No graph at ${path.relative(labRoot, file)}. Run: node scripts/relationships.mjs build`, 3);
  const graph = readJson(file);
  const problems = checkGraph(graph);
  if (problems.length) {
    console.error(`${problems.length} problem(s):\n  ${problems.join('\n  ')}`);
    process.exit(1);
  }
  console.log(`OK: ${graph.nodes.length} nodes, ${graph.assertions.length} assertions, ${graph.evidence.length} evidence records; schema ${SCHEMA_VERSION}, tool ${TOOL_VERSION}.`);
} else {
  console.error(USAGE);
  process.exit(2);
}
