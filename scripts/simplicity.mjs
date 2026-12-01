#!/usr/bin/env node
// Simplicity review for a merge request or a local change.
//
//   node scripts/simplicity.mjs profile <slug|nid> [--write] [--json] [--base-commit=<ref>] [--include-support] [--review=<file>]
//   node scripts/simplicity.mjs profile --patch=<file> [--patch=<file> ...] [--issue=<nid>] [--write] [--json]
//   node scripts/simplicity.mjs packet <slug|nid> [--write]
//   node scripts/simplicity.mjs subtract-plan <slug|nid> [--write]
//   node scripts/simplicity.mjs cross-issue [--write] [--json] [--since-days=<n>]
//   node scripts/simplicity.mjs check <slug|nid> [--strict] [--json]
//   node scripts/simplicity.mjs self-test
//
// One deterministic profile, no model call and no site build. It reuses the Lab's existing patch extraction
// (scripts/capture-patch.mjs), variants (tools/compare/lib.mjs), lint and test evidence, and resource accounting
// (scripts/measure-resources.mjs) instead of creating a second review system.
//
// Exit codes: 0 ok; 1 check found a stale profile (or --strict found unmapped requirements); 2 usage; 3 environment.
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { labRoot, variants, resolveVariant, envDir } from '../tools/compare/lib.mjs';
import { buildProfile, CATEGORIES, GENERATOR_VERSION, SCHEMA_VERSION, gateSummary } from '../tools/simplicity/profile.mjs';
import { loadSchema, validate, profileProblems, schemaProblems } from '../tools/simplicity/schema.mjs';
import { parsePatch, applyFile, changedLines } from '../tools/simplicity/patch.mjs';
import { scanPhp, scanJs, mechanismsOf } from '../tools/simplicity/lang.mjs';
import { renderMarkdown, renderPacket, renderSubtractPlan, renderCrossIssue } from '../tools/simplicity/report.mjs';

const argv = process.argv.slice(2);
const USAGE = `usage:
  node scripts/simplicity.mjs profile <slug|nid> [--write] [--json] [--base-commit=<ref>] [--include-support] [--review=<file>]
  node scripts/simplicity.mjs profile --patch=<file> [--patch=<file> ...] [--issue=<nid>] [--write] [--json]
  node scripts/simplicity.mjs packet <slug|nid> [--write]
  node scripts/simplicity.mjs subtract-plan <slug|nid> [--write]
  node scripts/simplicity.mjs cross-issue [--write] [--json] [--since-days=<n>]
  node scripts/simplicity.mjs check <slug|nid> [--strict] [--json]
  node scripts/simplicity.mjs self-test`;

const opt = { patch: [] };
const pos = [];
for (let i = 0; i < argv.length; i++) {
  const a = argv[i];
  if (!a.startsWith('--')) { pos.push(a); continue; }
  const [key, inline] = a.slice(2).split(/=(.*)/s);
  if (key === 'patch') { opt.patch.push(inline ?? argv[++i]); continue; }
  if (['write', 'json', 'strict', 'include-support', 'timing', 'no-reuse', 'no-validate'].includes(key)) { opt[key] = true; continue; }
  if (['base-commit', 'review', 'issue', 'out', 'since-days'].includes(key)) {
    const value = inline ?? argv[++i];
    if (!value || value.startsWith('--')) die(`${a} needs a value\n${USAGE}`, 2);
    opt[key] = value; continue;
  }
  die(`unknown option ${a}\n${USAGE}`, 2);
}
const command = pos[0];
if (!command || command === 'help' || command === '--help') { console.log(USAGE); process.exit(command ? 0 : 2); }
const started = Date.now();
const timing = () => { if (opt.timing) console.error(`[simplicity] ${Date.now() - started} ms, RSS ${Math.round(process.memoryUsage().rss / 1048576)} MB`); };

function die(message, code = 3) { console.error(message); process.exit(code); }
const rel = (p) => path.relative(labRoot, p);
const sha = (text) => createHash('sha256').update(text).digest('hex');

function writeAtomic(file, content) {
  fs.mkdirSync(path.dirname(file), { recursive: true });
  const tmp = `${file}.tmp-${process.pid}-${Date.now()}`;
  try { fs.writeFileSync(tmp, content); fs.renameSync(tmp, file); }
  catch (error) { try { fs.rmSync(tmp, { force: true }); } catch { /* best effort */ } die(`Could not write ${rel(file)}: ${error.message}`, 3); }
}

function assertValidProfile(profile) {
  if (opt['no-validate']) return;
  const schemaFile = path.join(labRoot, 'schemas/simplicity-profile.schema.json');
  if (!fs.existsSync(schemaFile)) die(`Schema missing: ${rel(schemaFile)}`, 3);
  const schema = loadSchema(schemaFile);
  const unknowns = schemaProblems(schema);
  if (unknowns.length) die(`The schema uses keywords this validator does not implement:\n${unknowns.slice(0, 10).join('\n')}`, 3);
  const errors = validate(profile, schema);
  const consistency = profileProblems(profile, { schemaVersion: SCHEMA_VERSION });
  if (errors.length || consistency.length) {
    console.error('The generated profile is not valid:');
    for (const e of errors.slice(0, 20)) console.error(`  schema ${e.path}: ${e.message}`);
    for (const e of consistency.slice(0, 20)) console.error(`  consistency: ${e}`);
    die('Refusing to write or print an invalid profile. Fix the generator or use --no-validate to inspect it.', 3);
  }
}
const read = (p) => { try { return fs.readFileSync(path.resolve(labRoot, p), 'utf8'); } catch { return null; } };

function subjectOf(arg) {
  if (!arg) die(`Name a variant or an issue number.\n${USAGE}`, 2);
  const r = resolveVariant(arg);
  if (r.error) die(r.error, 2);
  if (r.note) console.error(r.note);
  return r.v;
}

function issueData(nid) {
  const dir = path.join(labRoot, 'reports/issues', String(nid));
  let status = {};
  try { status = JSON.parse(fs.readFileSync(path.join(dir, 'status.json'), 'utf8')); } catch { /* older issue */ }
  const summary = read(`reports/issues/${nid}/intake/BRIEF.md`) || read(`reports/issues/${nid}/SUMMARY.md`) || '';
  const briefTitle = (summary.match(/^# Issue brief: #\d+\s+(.+)$/m) || [])[1] || null;
  const issueCell = (summary.match(/^\| Issue \| (.+)$/m) || [])[1] || '';
  const briefComponent = (issueCell.match(/category \d+,\s*([^,]+),/) || [])[1] || null;
  return {
    issue: {
      nid: String(nid), title: status.title || briefTitle || null, url: status.url || `https://www.drupal.org/project/drupal/issues/${nid}`,
      component: status.component || briefComponent || null, status: status.status || null, tags: status.tags || [], category: status.category || null,
    },
    dir,
    summary,
  };
}

/** The identity and issue-summary sections of an intake brief; comments belong in the brief, not the packet. */
function issueTextOf(summary) {
  const identity = (summary.match(/^## Identity\s*\n([\s\S]*?)(?=^## )/m) || [])[1] || '';
  const requirement = (summary.match(/^## Issue summary[^\n]*\n([\s\S]*?)(?=^## |\Z)/m) || [])[1] || '';
  const combined = [identity ? `## Identity\n${identity}` : '', requirement ? `## Issue summary\n${requirement}` : ''].filter(Boolean).join('\n\n');
  return combined || summary.slice(0, 8000);
}

/** Related-issue table from an intake brief, if present. */
function relatedTextOf(summary) {
  const m = summary.match(/^## Related issues\s*\n([\s\S]*?)(?=^## |\Z)/m);
  return m ? m[1].trim() : '';
}

function issueEvidence(dir, { prefix = '' } = {}) {
  const out = { tests: [], lint: [], resources: [], links: [] };
  if (!fs.existsSync(dir)) return out;
  const newest = (d) => {
    if (!fs.existsSync(d)) return [];
    return fs.readdirSync(d).filter((f) => !f.startsWith('.')).map((f) => ({ f, t: fs.statSync(path.join(d, f)).mtimeMs })).sort((a, b) => b.t - a.t).map((x) => x.f);
  };
  for (const f of newest(path.join(dir, 'lint')).slice(0, 4)) if (f.endsWith('.md')) out.lint.push({ label: `lint ${f.replace(/\.md$/, '')}`, path: `${prefix}lint/${f}` });
  for (const f of newest(path.join(dir, 'playwright')).slice(0, 6)) {
    const p = path.join(dir, 'playwright', f);
    if (fs.statSync(p).isDirectory() && fs.existsSync(path.join(p, 'results.json'))) out.tests.push({ label: `playwright ${f}`, path: `${prefix}playwright/${f}/results.json` });
  }
  for (const f of newest(path.join(dir, 'resources')).slice(0, 3)) if (f.endsWith('.json')) out.resources.push({ label: `resource measurement ${f}`, path: `${prefix}resources/${f}` });
  for (const f of ['EVIDENCE.md', 'COVERAGE.md', 'SOURCE-REVIEW.md', 'ACCEPTANCE-TEST.md', 'CONSOLIDATED-2026-12-01.md', 'RESOURCE.md']) {
    if (fs.existsSync(path.join(dir, f))) out.links.push({ label: f.replace(/\.md$/, ''), path: `${prefix}${f}` });
  }
  return out;
}

/** Latest resource measurement, read-only. Reuse it; never re-run an expensive evaluation in a review. */
function resourceOf(dir) {
  const d = path.join(dir, 'resources');
  if (!fs.existsSync(d)) return { measured: false, reason: fs.existsSync(path.join(dir, 'RESOURCE.md')) ? 'no resources/*.json; the issue has a prose RESOURCE.md (linked below)' : 'no reports/issues/<nid>/resources/ measurement found; reuse scripts/measure-resources.mjs' };
  const files = fs.readdirSync(d).filter((f) => f.endsWith('.json')).map((f) => ({ f, t: fs.statSync(path.join(d, f)).mtimeMs })).sort((a, b) => b.t - a.t);
  if (!files.length) return { measured: false, reason: 'no resource JSON in reports/issues/<nid>/resources/' };
  try {
    const data = JSON.parse(fs.readFileSync(path.join(d, files[0].f), 'utf8'));
    return { measured: true, measured_at: data.measuredAt || null, path: `resources/${files[0].f}`, page: data.page || null, summary: data.summaries || [] };
  } catch { return { measured: false, reason: `could not parse resources/${files[0].f}` }; }
}

function baseResolverFor(commit, beforeEnv) {
  const coreGit = path.join(labRoot, 'envs/core.git');
  const checkout = beforeEnv ? envDir(beforeEnv) : null;
  const cache = new Map();
  return (file) => {
    if (cache.has(file)) return cache.get(file);
    let text = null;
    if (commit && fs.existsSync(coreGit)) {
      try { text = execFileSync('git', ['--git-dir', coreGit, 'show', `${commit}:${file}`], { encoding: 'utf8', maxBuffer: 64 * 1024 * 1024 }); } catch { /* not at that commit */ }
    }
    if (text == null && checkout && fs.existsSync(path.join(checkout, '.git'))) {
      try { text = execFileSync('git', ['-C', checkout, 'show', `HEAD:${file}`], { encoding: 'utf8', maxBuffer: 64 * 1024 * 1024 }); } catch { /* not in that tree */ }
    }
    cache.set(file, text);
    return text;
  };
}

/** Core function/method/class name index for reuse and duplication candidates. Cached; names only. */
function symbolIndex(commit) {
  if (!commit) return [];
  const cacheDir = path.join(labRoot, '.lab-cache/simplicity');
  const cacheFile = path.join(cacheDir, `symbols-${sha(String(commit)).slice(0, 16)}.json`);
  if (fs.existsSync(cacheFile)) { try { return JSON.parse(fs.readFileSync(cacheFile, 'utf8')); } catch { /* rebuild */ } }
  const coreGit = path.join(labRoot, 'envs/core.git');
  if (!fs.existsSync(coreGit)) return [];
  let text = '';
  try {
    text = execFileSync('git', ['--git-dir', coreGit, 'grep', '-n', '-I', '-E',
      'function[[:space:]]+&?[A-Za-z_][A-Za-z0-9_]*[[:space:]]*\\(|(class|interface|trait|enum)[[:space:]]+[A-Za-z_][A-Za-z0-9_]*',
      commit, '--', '*.php', '*.module', '*.inc', '*.install', '*.theme', '*.profile', ':(exclude)core/assets/vendor/**', ':(exclude)vendor/**', ':(exclude)core/node_modules/**'],
    { encoding: 'utf8', maxBuffer: 256 * 1024 * 1024 });
  } catch (e) { return []; }
  const symbols = [];
  for (const line of text.split('\n')) {
    const m = line.match(/^[^:]+:([^:]+):(\d+):(.*)$/);
    if (!m) continue;
    const file = m[1], number = Number(m[2]), code = m[3];
    const fn = code.match(/function\s+&?([A-Za-z_][A-Za-z0-9_]*)\s*\(/);
    if (fn) { symbols.push({ name: fn[1], kind: 'function', file, line: number, signature: code.trim().slice(0, 180) }); continue; }
    const cl = code.match(/\b(class|interface|trait|enum)\s+([A-Za-z_][A-Za-z0-9_]*)/);
    if (cl) symbols.push({ name: cl[2], kind: cl[1], file, line: number, signature: code.trim().slice(0, 180) });
  }
  fs.mkdirSync(cacheDir, { recursive: true });
  fs.writeFileSync(cacheFile, JSON.stringify(symbols));
  return symbols;
}

function mergeReview(profile, review) {
  if (!review || typeof review !== 'object') die('review must be a JSON object', 2);
  if (review.requirements != null && !Array.isArray(review.requirements)) die('review.requirements must be an array', 2);
  if (review.alternatives != null && !Array.isArray(review.alternatives)) die('review.alternatives must be an array', 2);
  if (review.reuse != null && !Array.isArray(review.reuse)) die('review.reuse must be an array', 2);
  if (review.review?.status && !['not-run', 'requested', 'done'].includes(review.review.status)) die(`review.status must be not-run, requested or done (got ${review.review.status})`, 2);
  if (review.review?.verdict && !['justified', 'simpler-viable', 'insufficient-evidence'].includes(review.review.verdict)) die(`review.verdict is not documented: ${review.review.verdict}`, 2);
  for (const f of review.review?.findings || []) if (!['info', 'warning', 'blocking'].includes(f.severity)) die(`finding severity must be info, warning or blocking (got ${f.severity})`, 2);
  const unknown = [];
  for (const r of review.requirements || []) {
    const target = profile.requirements.find((x) => x.id === r.id);
    if (!target) { unknown.push(r.id); continue; }
    if (r.category && !CATEGORIES.includes(r.category)) die(`review: unknown category ${r.category}. One of: ${CATEGORIES.join(', ')}`, 2);
    if (r.category) target.category = r.category;
    if (r.purpose != null) target.purpose = r.purpose;
    if (r.evidence != null) target.evidence = r.evidence;
    if (Object.hasOwn(r, 'necessary')) target.necessary = r.necessary;
    if (r.notes != null) target.notes = r.notes;
    target.mapped = Boolean(target.purpose && target.necessary !== null);
  }
  if (unknown.length) die(`review names requirement id(s) that are not in this profile: ${unknown.join(', ')}. Re-run \`profile\` first, or fix the review file.`, 2);
  if (Array.isArray(review.alternatives)) profile.alternatives = review.alternatives;
  if (Array.isArray(review.reuse)) profile.reuse = review.reuse;
  for (const a of review.abstractions || []) {
    const target = profile.abstractions.find((x) => x.kind === a.kind && x.name === a.name);
    if (target) Object.assign(target, a);
    else profile.abstractions.push(a);
  }
  if (review.review) profile.review = { ...profile.review, ...review.review };
  if (review.subtractive) profile.subtractive = { ...profile.subtractive, ...review.subtractive };
  // The mapping gate is about the workflow, not the code: once every requirement is mapped, it has done its job.
  if ((profile.requirements || []).length && profile.requirements.every((r) => r.mapped)) {
    profile.gates.items = (profile.gates.items || []).filter((g) => g.id !== 'requirements-unmapped');
    profile.gates.summary = gateSummary(profile.gates.items);
  }
  return profile;
}

function buildFrom({ v, patches, issue, baseCommit, slug, includeSymbols = true, reproduce = null }) {
  const texts = patches.map((p) => ({ path: p, text: read(p) }));
  const missing = texts.filter((x) => x.text == null).map((x) => x.path);
  if (missing.length) die(`Patch file(s) missing or unreadable:\n  ${missing.join('\n  ')}`, 2);
  if (!texts.length) die('No patch file was named.', 2);
  if (texts.some((x) => !x.text.trim())) die(`Patch file(s) are empty: ${texts.filter((x) => !x.text.trim()).map((x) => x.path).join(', ')}`, 2);
  const base = baseCommit ?? v?.core?.commit ?? null;
  const beforeEnv = v?.before?.env || null;
  const prof = buildProfile({
    issue: issue.issue,
    slug: slug || v?.slug || null,
    variant: v?.slug || null,
    core: { base, head: null, ref: v?.core?.ref || null },
    patches: texts,
    baseFile: baseResolverFor(base, beforeEnv),
    existingSymbols: includeSymbols ? symbolIndex(base) : [],
    baseSource: base ? `core ${String(base).slice(0, 12)}` : 'patch-only',
    issueDir: issue.dir,
    resource: resourceOf(issue.dir),
    evidence: issueEvidence(issue.dir),
    reproduce,
  });
  // Packet/report file table: one row per changed file.
  const seen = new Set();
  prof.files = [];
  for (const t of texts) for (const f of parsePatch(t.text, { label: t.path })) {
    const key = f.path || `${t.path}:${prof.files.length}`;
    if (seen.has(key)) continue;
    seen.add(key);
    prof.files.push({ path: f.path, role: f.classification.role, type: f.classification.type, added: f.added, removed: f.removed });
  }
  return prof;
}

function outDir(profile) {
  const nid = profile.subject.issue?.nid;
  return path.join(labRoot, nid ? `reports/issues/${nid}/simplicity` : `reports/simplicity/${profile.subject.slug || 'unfiled'}`);
}

function loadOrBuild(v, issue) {
  const dir = outDir({ subject: { issue: { nid: issue.issue.nid }, slug: v.slug } });
  const file = path.join(dir, 'profile.json');
  const support = new Set(v.before?.patches || []);
  const patches = (v.after?.patches || []).filter((p) => opt['include-support'] || !support.has(p));
  if (!patches.length) die(`${v.slug} has no After patch to profile (or all of them are support patches; pass --include-support).`, 3);
  if (fs.existsSync(file)) {
    let existing;
    try { existing = JSON.parse(fs.readFileSync(file, 'utf8')); }
    catch (error) { console.error(`[simplicity] the saved profile for ${v.slug} is not valid JSON (${error.message}); rebuilding.`); existing = null; }
    if (!existing) return buildFrom({ v, patches, issue });
    const saved = (existing.subject?.patches || []).map((p) => p.sha256);
    const current = patches.map((p) => { const text = read(p); return text == null ? null : sha(text); });
    if (existing.generator?.version === GENERATOR_VERSION && existing.subject?.slug === v.slug && saved.length === current.length && saved.every((h, i) => h === current[i])) return existing;
    console.error(`[simplicity] the saved profile for ${v.slug} is stale for the current patches; rebuilding.`);
  }
  return buildFrom({ v, patches, issue });
}

/** Resolve the subject for profile, packet and subtract-plan: a variant or a standalone patch stack. */
function subjectProfile() {
  if (opt.patch.length) {
    const nid = opt.issue || null;
    const issue = nid ? issueData(nid) : { issue: { nid: null, title: null, url: null, component: null }, dir: path.join(labRoot, 'reports/simplicity/unfiled'), summary: '' };
    const slug = issue.issue.nid ? `${issue.issue.nid}-patch` : 'patch';
    // Reuse the reviewed profile when the patch hashes still match; do not silently drop a merged review.
    if (!opt.out) {
      const existingFile = path.join(outDir({ subject: { issue: { nid }, slug } }), 'profile.json');
      if (fs.existsSync(existingFile)) {
        try {
          const existing = JSON.parse(fs.readFileSync(existingFile, 'utf8'));
          const saved = (existing.subject?.patches || []).map((x) => x.sha256);
          const current = opt.patch.map((x) => { const text = read(x); return text == null ? null : sha(text); });
          if (existing.generator?.version === GENERATOR_VERSION && saved.length === current.length && saved.every((h, i) => h === current[i])) return { prof: existing, v: null, issue };
        } catch { /* rebuild below */ }
      }
    }
    const reproduce = [`node scripts/simplicity.mjs profile ${opt.patch.map((p) => `--patch=${p}`).join(' ')}${issue.issue.nid ? ` --issue=${issue.issue.nid}` : ''}${opt['base-commit'] ? ` --base-commit=${opt['base-commit']}` : ''} --write`];
    const prof = buildFrom({ v: null, patches: opt.patch, issue, baseCommit: opt['base-commit'], slug, reproduce });
    return { prof, v: null, issue };
  }
  const v = subjectOf(pos[1]);
  const issue = issueData(v.issue || v.slug.split('-')[0]);
  let prof = loadOrBuild(v, issue);
  if (opt['base-commit']) {
    const support = new Set(v.before?.patches || []);
    prof = buildFrom({ v, patches: (v.after?.patches || []).filter((p) => opt['include-support'] || !support.has(p)), issue, baseCommit: opt['base-commit'], reproduce: [`node scripts/simplicity.mjs profile ${v.slug} --write`] });
  }
  return { prof, v, issue };
}

/** Build a profile for a variant (or standalone patches), with the review merged when asked. */
function profileCommand() {
  let { prof, issue } = subjectProfile();
  if (opt.review) {
    const file = path.resolve(opt.review);
    if (!fs.existsSync(file)) die(`review file not found: ${opt.review}`, 2);
    let review; try { review = JSON.parse(fs.readFileSync(file, 'utf8')); } catch (e) { die(`review file is not JSON: ${e.message}`, 2); }
    prof = mergeReview(prof, review);
  }
  assertValidProfile(prof);
  const dir = opt.out ? path.resolve(opt.out) : outDir(prof);
  if (opt.write) {
    fs.mkdirSync(dir, { recursive: true });
    writeAtomic(path.join(dir, 'profile.json'), JSON.stringify(prof, null, 2) + '\n');
    // The canonical report sits at the issue root; a named comparison keeps its own report beside its profile.
    const target = prof.subject.issue?.nid && !opt.out ? path.join(labRoot, `reports/issues/${prof.subject.issue.nid}/SIMPLICITY.md`) : path.join(dir, 'SIMPLICITY.md');
    writeAtomic(target, renderMarkdown(prof));
    console.log(`profile: ${rel(path.join(dir, 'profile.json'))}`);
    console.log(`report:  ${rel(target)}`);
  } else if (!opt.json) {
    console.log(renderMarkdown(prof));
  }
  if (opt.json) console.log(JSON.stringify(prof, null, 2));
  timing();
}

function packetCommand() {
  const { prof, v, issue } = subjectProfile();
  assertValidProfile(prof);
  const patchPaths = opt.patch.length ? opt.patch : (v?.after?.patches || []);
  const patchText = patchPaths.filter((p) => fs.existsSync(path.join(labRoot, p))).map((p) => `### ${p}\n\n${read(p) || ''}`).join('\n\n');
  const prompt = read('prompts/simplicity-review.md') || '';
  const packet = renderPacket(prof, {
    issueText: issueTextOf(issue.summary), relatedText: relatedTextOf(issue.summary), prompt, patchText,
    evidence: issueEvidence(issue.dir), linkPrefix: '../',
  });
  const dir = opt.out ? path.resolve(opt.out) : outDir(prof);
  if (opt.write || opt.out) {
    fs.mkdirSync(dir, { recursive: true });
    const target = path.join(dir, 'review-packet.md');
    writeAtomic(target, packet);
    console.log(`review packet: ${rel(target)}`);
  } else console.log(packet);
  timing();
}

function testReferences(prof, commit) {
  const refs = {};
  // The changed tests usually live only in the patch, not in the workspace: read their added lines, not a base
  // checkout file that predates the change.
  const addedByFile = new Map();
  for (const p of prof.subject?.patches || []) {
    const text = read(p.path);
    if (!text) continue;
    for (const pf of parsePatch(text, { label: p.path })) {
      if (pf.classification.role !== 'test') continue;
      const added = changedLines(pf).added.map((x) => x.text).join('\n');
      addedByFile.set(pf.path, (addedByFile.get(pf.path) || '') + '\n' + added);
    }
  }
  for (const r of prof.requirements || []) {
    const found = new Set();
    const needle = r.symbol;
    if (!needle || needle === 'templates' || needle.endsWith('.php') || needle.endsWith('.twig')) { refs[r.id] = []; continue; }
    const escaped = needle.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    for (const [file, text] of addedByFile) if (new RegExp(`\\b${escaped}\\b`).test(text)) found.add(`${file} (added line)`);
    if (!found.size && commit && fs.existsSync(path.join(labRoot, 'envs/core.git'))) {
      try {
        const out = execFileSync('git', ['--git-dir', path.join(labRoot, 'envs/core.git'), 'grep', '-l', '-F', needle, commit, '--', '*Test.php'], { encoding: 'utf8', maxBuffer: 16 * 1024 * 1024 });
        for (const line of out.split('\n').filter(Boolean)) found.add(line.replace(/^[^:]+:/, ''));
      } catch { /* no existing test names it */ }
    }
    refs[r.id] = [...found];
  }
  return refs;
}

function subtractCommand() {
  const { prof } = subjectProfile();
  assertValidProfile(prof);
  const plan = renderSubtractPlan(prof, { testRefs: testReferences(prof, prof.subject.core?.base) });
  const dir = opt.out ? path.resolve(opt.out) : outDir(prof);
  if (opt.write || opt.out) {
    fs.mkdirSync(dir, { recursive: true });
    const target = path.join(dir, 'subtract-plan.md');
    writeAtomic(target, plan);
    console.log(`subtractive plan: ${rel(target)}`);
  } else console.log(plan);
  timing();
}

function crossIssueCommand() {
  const since = opt['since-days'] ? Date.now() - Number(opt['since-days']) * 86400000 : null;
  const issuesDir = path.join(labRoot, 'reports/issues');
  const groups = new Map();
  const stateCounts = new Map();
  const skipped = [];
  let patchesScanned = 0;
  const issues = fs.existsSync(issuesDir) ? fs.readdirSync(issuesDir).filter((d) => /^\d+$/.test(d)).sort() : [];
  const STOP = new Set(['__construct', 'attach', 'build', 'render', 'validate', 'submit', 'create', 'update', 'delete', 'alter', 'preprocess', 'access', 'form', 'submitForm', 'validateForm', 'buildForm', 'getFormId', 'getInfo', 'process', 'elementInfo', 'setDefault', 'getDefault', 'toString']);
  for (const nid of issues) {
    const bdir = path.join(issuesDir, nid, 'branches');
    if (!fs.existsSync(bdir)) continue;
    for (const f of fs.readdirSync(bdir).filter((x) => x.endsWith('.patch') && !/fixture|interdiff/i.test(x))) {
      const relPath = `reports/issues/${nid}/branches/${f}`;
      let stat;
      try { stat = fs.statSync(path.join(bdir, f)); } catch (error) { skipped.push({ path: relPath, reason: `stat failed: ${error.message}` }); continue; }
      if (!stat.isFile()) continue;
      if (since && stat.mtimeMs < since) continue;
      if (stat.size > 3 * 1024 * 1024) { skipped.push({ path: relPath, reason: 'larger than 3 MiB' }); continue; }
      let text;
      try { text = fs.readFileSync(path.join(bdir, f), 'utf8'); }
      catch (error) { skipped.push({ path: relPath, reason: `unreadable: ${error.message}` }); continue; }
      patchesScanned++;
      let files;
      try { files = parsePatch(text, { label: relPath }); }
      catch (error) { skipped.push({ path: relPath, reason: `not a parseable diff: ${error.message}` }); continue; }
      for (const pf of files) {
        if (!['php', 'js'].includes(pf.classification.type) || pf.classification.role !== 'production') continue;
        const added = pf.hunks.flatMap((h) => h.lines.filter((l) => l.type === '+').map((l) => l.text)).join('\n');
        if (!added.trim()) continue;
        let scan;
        try { scan = pf.classification.type === 'php' ? scanPhp(added, { file: pf.path }) : scanJs(added, { file: pf.path }); }
        catch (error) { skipped.push({ path: relPath, reason: `scanner failed on ${pf.path}: ${error.message}` }); continue; }
        for (const sym of scan.symbols) {
          if (!sym.name || sym.name.length < 6 || STOP.has(sym.name)) continue;
          const key = `symbol:${sym.name}`;
          const g = groups.get(key) || { kind: 'symbol', name: sym.name, issues: new Set(), patches: new Set(), note: 'check whether one helper, or an existing Core helper, can serve all of these' };
          g.issues.add(nid); g.patches.add(relPath); groups.set(key, g);
        }
        for (const mech of mechanismsOf(added, pf.classification.type === 'php' ? 'php' : 'js')) {
          if (mech.kind === 'dom-query' && mech.selector) {
            const key = `selector:${mech.selector}`;
            const g = groups.get(key) || { kind: 'selector', name: mech.selector, issues: new Set(), patches: new Set(), note: 'check for overlapping traversals and whether one query can serve both' };
            g.issues.add(nid); g.patches.add(relPath); groups.set(key, g);
          }
          if (['mutation-observer', 'event-listener', 'weakmap', 'weakset', 'cache'].includes(mech.kind)) {
            const key = `${nid}|${relPath}|${mech.kind}`;
            const prev = stateCounts.get(key) || { issue: nid, patch: relPath, kind: mech.kind, count: 0 };
            prev.count++;
            stateCounts.set(key, prev);
          }
        }
      }
    }
  }
  const merged = [];
  for (const g of groups.values()) {
    if (g.issues.size < 2) continue;
    merged.push({ kind: g.kind, name: g.name, issues: [...g.issues].sort(), patches: [...g.patches].sort(), note: g.note });
  }
  merged.sort((a, b) => b.issues.length - a.issues.length || a.name.localeCompare(b.name));
  const stateGroups = [...stateCounts.values()].sort((a, b) => a.issue.localeCompare(b.issue) || a.patch.localeCompare(b.patch) || a.kind.localeCompare(b.kind));
  const data = { schema_version: '0.1.0', generated_at: new Date().toISOString(), patches_scanned: patchesScanned, issues_scanned: issues.length, groups: merged.slice(0, 100), state_groups: stateGroups.slice(0, 200), skipped: skipped.slice(0, 100) };
  const dir = path.join(labRoot, 'reports/simplicity');
  if (opt.write) {
    writeAtomic(path.join(dir, 'cross-issue.json'), JSON.stringify(data, null, 2) + '\n');
    writeAtomic(path.join(dir, 'CROSS-ISSUE.md'), renderCrossIssue(data));
    console.log(`cross-issue: ${rel(path.join(dir, 'CROSS-ISSUE.md'))} (${merged.length} group(s) across ${issues.length} issue folders, ${patchesScanned} patch files${skipped.length ? `, ${skipped.length} skipped` : ''})`);
  } else if (opt.json) console.log(JSON.stringify(data, null, 2));
  else console.log(renderCrossIssue(data));
  timing();
}

function checkCommand() {
  const patchMode = opt.patch.length > 0;
  const v = patchMode ? null : subjectOf(pos[1]);
  const nid = patchMode ? (opt.issue || null) : (v.issue || v.slug.split('-')[0]);
  if (!nid) die('check --patch needs --issue=<nid> so the saved profile can be found.', 2);
  const issue = issueData(nid);
  const dir = outDir({ subject: { issue: { nid }, slug: v?.slug || null } });
  const file = path.join(dir, 'profile.json');
  if (!fs.existsSync(file)) die(`No profile at ${rel(file)}. Run: node scripts/simplicity.mjs profile ${v?.slug || `--patch=${opt.patch[0]} --issue=${nid}`} --write`, 1);
  let prof;
  try { prof = JSON.parse(fs.readFileSync(file, 'utf8')); }
  catch (error) { die(`The saved profile is not valid JSON: ${error.message}`, 3); }
  const stale = [];
  if (!opt['no-validate']) {
    const schema = loadSchema(path.join(labRoot, 'schemas/simplicity-profile.schema.json'));
    const errors = validate(prof, schema);
    const consistency = profileProblems(prof, { schemaVersion: SCHEMA_VERSION });
    if (errors.length || consistency.length) {
      console.error('The saved profile is invalid:');
      for (const e of errors.slice(0, 10)) console.error(`  schema ${e.path}: ${e.message}`);
      for (const e of consistency.slice(0, 10)) console.error(`  consistency: ${e}`);
      stale.push('the saved profile does not satisfy the schema or consistency checks');
    }
  }
  if (prof.generator?.version && prof.generator.version !== GENERATOR_VERSION) stale.push(`the saved profile was generated by ${prof.generator.version}; current is ${GENERATOR_VERSION}`);
  if (!patchMode && prof.subject?.slug && prof.subject.slug !== v.slug) stale.push(`the saved profile is for ${prof.subject.slug}, not ${v.slug}`);
  if (patchMode) {
    const saved = new Set((prof.subject.patches || []).map((p) => p.sha256));
    for (const p of opt.patch) {
      const text = read(p);
      if (text == null) { stale.push(`${p} is missing`); continue; }
      if (!saved.has(sha(text))) stale.push(`${p} is not one of the patches in the saved profile`);
    }
  }
  for (const p of prof.subject.patches || []) {
    const text = read(p.path);
    if (text == null) { stale.push(`${p.path} is missing`); continue; }
    if (sha(text) !== p.sha256) stale.push(`${p.path} changed since the profile`);
  }
  const unmapped = (prof.requirements || []).filter((r) => !r.mapped).length;
  const warnings = (prof.gates.items || []).filter((g) => g.severity === 'warning').length;
  const result = { slug: v?.slug || `${nid}-patch`, stale, unmapped, warnings, review: prof.review?.status || 'not-run', fresh: stale.length === 0 };
  if (opt.json) console.log(JSON.stringify(result, null, 2));
  else {
    console.log(`${result.slug}: ${stale.length ? 'STALE' : 'fresh'}; ${warnings} warning gate(s); ${unmapped} unmapped requirement(s); review ${result.review}`);
    for (const s of stale) console.log(`  stale: ${s}`);
  }
  if (stale.length) process.exitCode = 1;
  else if (opt.strict && (unmapped || result.review === 'not-run')) process.exitCode = 1;
  timing();
}

/** Deterministic checks on the parser and metrics. No disk, no network. */
function selfTest() {
  const failures = [];
  const check = (name, ok, detail = '') => { console.log(`${ok ? 'ok  ' : 'FAIL'}  ${name}${detail ? `: ${detail}` : ''}`); if (!ok) failures.push(name); };
  const patch = `diff --git a/core/lib/Drupal/Core/Example.php b/core/lib/Drupal/Core/Example.php
index 1111111..2222222 100644
--- a/core/lib/Drupal/Core/Example.php
+++ b/core/lib/Drupal/Core/Example.php
@@ -1,6 +1,12 @@
 <?php
 class Example {
   public function keep($a) {
-    return $a;
+    if ($a && $a > 1) {
+      return $a + 1;
+    }
+    return $a;
   }
+  public function added($list) {
+    foreach ($list as $item) { if ($item) { return $item; } }
+    return NULL;
+  }
 }
`;
  const files = parsePatch(patch);
  check('parses one file', files.length === 1, `${files.length}`);
  check('counts added and removed lines', files[0].added === 8 && files[0].removed === 1, `${files[0].added}/${files[0].removed}`);
  check('classifies PHP production', files[0].classification.role === 'production' && files[0].classification.type === 'php');
  const before = '<?php\nclass Example {\n  public function keep($a) {\n    return $a;\n  }\n}\n';
  const applied = applyFile(before, files[0]);
  check('applies the patch in memory', applied.applied === true, applied.reason || '');
  const scan = scanPhp(applied.text, { file: files[0].path });
  const added = scan.symbols.find((s) => s.name === 'added');
  check('finds the added method', !!added);
  check('counts a decision point', added && added.complexity.cyclomatic >= 3, added ? String(added.complexity.cyclomatic) : 'missing');
  const changed = scan.symbols.find((s) => s.name === 'keep');
  check('measures the changed method', changed && changed.complexity.cyclomatic >= 2, changed ? String(changed.complexity.cyclomatic) : 'missing');
  const js = scanJs('Drupal.behaviors.x = { attach(context) { const a = context.querySelectorAll(".a"); const b = context.querySelectorAll(".a"); if (a && b) { return; } } };');
  check('finds a JS behaviour', js.symbols.some((s) => s.behaviour));
  check('finds repeated selectors', mechanismsOf(js.symbols[0]?.body || '').filter((m) => m.kind === 'dom-query' && m.selector === '.a').length === 2);
  const prof = buildProfile({ issue: { nid: '0' }, patches: [{ path: 'fixture.patch', text: patch }], baseFile: () => before });
  check('builds a profile with no score', prof.metrics && prof.gates && !Object.hasOwn(prof, 'score'));
  check('maps at least one significant change', prof.requirements.length >= 1, String(prof.requirements.length));
  check('never rejects automatically', prof.gates.items.every((g) => g.not_a_verdict === true));
  const schema = loadSchema(path.join(labRoot, 'schemas/simplicity-profile.schema.json'));
  check('schema has no unsupported keywords', schemaProblems(schema).length === 0, schemaProblems(schema).slice(0, 3).join('; '));
  const schemaErrors = validate(prof, schema);
  check('profile validates against its schema', schemaErrors.length === 0, schemaErrors.slice(0, 3).map((e) => `${e.path}: ${e.message}`).join('; '));
  check('profile has no consistency problem', profileProblems(prof).length === 0, profileProblems(prof).slice(0, 3).join('; '));
  let junk = [];
  try { junk = parsePatch('this is not a diff\n'); } catch (error) { check('junk diff does not throw', false, error.message); }
  check('junk diff is empty', junk.length === 0);
  if (failures.length) { console.error(`\nself-test: FAIL (${failures.join(', ')})`); process.exit(1); }
  console.log('\nself-test: PASS');
}

if (command === 'profile') profileCommand();
else if (command === 'packet') packetCommand();
else if (command === 'subtract-plan') subtractCommand();
else if (command === 'cross-issue') crossIssueCommand();
else if (command === 'check') checkCommand();
else if (command === 'self-test') selfTest();
else die(`unknown command: ${command}\n${USAGE}`, 2);
