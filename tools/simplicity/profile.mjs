// Build a simplicity profile from a patch stack. Deterministic: the same patches and base files produce the same
// profile, with no model call, no network and no site build.
//
// The profile is evidence for a review, not a verdict. It never combines metrics into a score, never imposes a
// maximum line count, and never deletes code. Warnings say "look at this"; a person or an independent reviewer
// decides whether the complexity is justified.
//
//   import { buildProfile, gateRules } from './profile.mjs';
//
// `baseFile(path)` is a synchronous resolver for the unmodified file at the declared base. Return null when the
// file is not available (patch-only mode); the profile then marks affected functions `partial` instead of
// inventing a baseline.

import fs from 'node:fs';
import path from 'node:path';
import { createHash } from 'node:crypto';
import { classifyPath, parsePatch, applyFile, changedLines, patchStats } from './patch.mjs';
import { scanPhp, scanJs, mechanismsOf } from './lang.mjs';

export const GENERATOR_VERSION = '0.3.0';
export const SCHEMA_VERSION = '0.1.0';

export const CATEGORIES = [
  'essential-functionality', 'backward-compatibility', 'regression-prevention', 'error-handling',
  'performance-optimization', 'refactoring', 'speculative-functionality', 'unrelated-cleanup', 'unclassified',
];

/** Top-level Drupal component a path belongs to, for scope warnings. */
export function componentOf(file) {
  const p = String(file || '');
  let m = p.match(/^core\/modules\/([^/]+)/); if (m) return `modules/${m[1]}`;
  m = p.match(/^core\/themes\/([^/]+)/); if (m) return `themes/${m[1]}`;
  m = p.match(/^core\/profiles\/([^/]+)/); if (m) return `profiles/${m[1]}`;
  m = p.match(/^core\/lib\/Drupal\/Core\/([^/]+)/); if (m) return `core/${m[1]}`;
  m = p.match(/^core\/([^/]+)/); if (m) return `core/${m[1]}`;
  return p.split('/').slice(0, 2).join('/');
}

const symbolKey = (s) => `${s.className || ''}::${s.name}`;
const tokenize = (text) => (String(text || '').toLowerCase().match(/[a-z_][a-z0-9_]*|\d+|[^\s]/g) || []);
function shingles(tokens, size = 5) {
  const out = new Set();
  for (let i = 0; i + size <= tokens.length; i++) out.add(tokens.slice(i, i + size).join(' '));
  return out;
}
function jaccard(a, b) {
  if (!a.size || !b.size) return 0;
  let hit = 0;
  for (const x of a) if (b.has(x)) hit++;
  return hit / (a.size + b.size - hit);
}
function similarity(a, b) {
  const ta = tokenize(a), tb = tokenize(b);
  if (ta.length < 20 || tb.length < 20) return 0;
  return jaccard(shingles(ta), shingles(tb));
}

/** Added YAML keys at a given indentation, for services/routes/libraries. */
function addedYamlKeys(file) {
  const keys = new Set();
  for (const hunk of file.hunks) {
    for (const line of hunk.lines) {
      if (line.type !== '+') continue;
      const m = line.text.match(/^(\s{2})([A-Za-z0-9_.:-]+):\s*(?:.*)$/);
      if (m) keys.add(m[2]);
    }
  }
  return [...keys];
}

function jsonManifestDiff(before, after) {
  if (before == null || after == null) return { added: [], removed: [] };
  const read = (text) => { try { return JSON.parse(text || '{}'); } catch { return null; } };
  const a = read(before), b = read(after);
  if (!a || !b) return { added: [], removed: [] };
  const flatten = (o, prefix = '') => Object.entries(o || {}).flatMap(([k, v]) => typeof v === 'object' && v ? flatten(v, `${prefix}${k}.`) : [`${prefix}${k}`]);
  const setA = new Set(flatten(a)), setB = new Set(flatten(b));
  return { added: [...setB].filter((x) => !setA.has(x)), removed: [...setA].filter((x) => !setB.has(x)) };
}

/** Heuristic requirement category. A person still has to confirm or replace it. */
export function guessCategory(symbol, { file } = {}) {
  const body = `${symbol.body || ''}\n${symbol.doc || ''}`;
  if (/@deprecated|backward|backwards compatible|\bBC\b|legacy/i.test(body)) return 'backward-compatibility';
  if (/\bcatch\b|\bthrow\b|isset\(|empty\(|!==\s*NULL|!==\s*null/.test(body)) return 'error-handling';
  if (/\bperformance\b|\bcache\b|CacheBackend|optimis|optimiz/i.test(body)) return 'performance-optimization';
  if (/(^|\/)tests?\//.test(file || '')) return 'regression-prevention';
  if (symbol.kind === 'class' || symbol.kind === 'interface' || symbol.kind === 'trait' || symbol.kind === 'enum') return 'essential-functionality';
  if (symbol.publicApi) return 'essential-functionality';
  return 'unclassified';
}

/**
 * Build the profile.
 *
 * input = {
 *   issue: { nid, title, component, url, summary },
 *   variant, slug, core: { base, ref },
 *   patches: [{ path, text, label }],
 *   baseFile: (path) => string|null,
 *   existingSymbols: [{ name, kind, file, line, signature }] (optional, from `git grep`),
 *   issueDir: absolute path (optional, for evidence discovery),
 *   now: ISO string (optional),
 * }
 */
export function buildProfile(input) {
  const now = input.now || new Date().toISOString();
  const patches = (input.patches || []).map((p) => ({ ...p, parsed: parsePatch(p.text, { label: p.label || p.path }), sha256: null }));
  const parseProblems = [];
  const files = new Map(); // path -> { before, after, applied, reason, classification }
  for (const patch of patches) patch.sha256 = createHash('sha256').update(patch.text || '').digest('hex');

  for (const patch of patches) {
    for (const file of patch.parsed) {
      const p = file.path;
      if (!p) continue;
      const known = files.get(p);
      let before = known ? known.before : null;
      if (!known) {
        const base = file.status === 'added' ? '' : (typeof input.baseFile === 'function' ? input.baseFile(file.oldPath || p) : null);
        before = base;
      }
      const current = known ? (known.applied ? known.after : known.before) : before;
      if (current == null) {
        // Patch-only mode: keep the post-image (context and added lines) so added functions can still be counted.
        // It is a snippet, not the full candidate; callers mark it partial and never claim a full baseline.
        const snippet = file.hunks.flatMap((h) => h.lines.filter((l) => l.type !== '\\').map((l) => l.text)).join('\n');
        parseProblems.push({ path: p, reason: 'base file unavailable: measured on the patch post-image only', patch: patch.path });
        files.set(p, { before: null, after: snippet, applied: false, reason: 'base file unavailable', classification: classifyPath(p), patches: [...(known?.patches || []), patch.path] });
        continue;
      }
      const result = applyFile(current, file);
      if (!result.applied) {
        parseProblems.push({ path: p, reason: result.reason || 'not applied', patch: patch.path });
        // Keep the patch's post-image so a drifted file still contributes lines, symbols and a requirement row.
        // It is a snippet, not the full candidate; `applied: false` and `problems[]` say so.
        const snippet = file.hunks.flatMap((h) => h.lines.filter((l) => l.type !== '\\').map((l) => l.text)).join('\n');
        files.set(p, { before, after: snippet, applied: false, reason: result.reason, classification: classifyPath(p), patches: [...(known?.patches || []), patch.path] });
        continue;
      }
      files.set(p, { before, after: result.text, applied: true, reason: null, classification: classifyPath(p), patches: [...(known?.patches || []), patch.path] });
    }
  }

  const parsedFiles = patches.flatMap((p) => p.parsed);
  for (const patch of patches) for (const file of patch.parsed) if (file.warnings?.length) parseProblems.push({ path: file.path, reason: file.warnings.join('; '), patch: patch.path });
  const stats = patchStats(parsedFiles);
  const productionFiles = [...files.entries()].filter(([p, f]) => f.classification.role === 'production' && (f.before !== f.after));
  const productionByType = {};
  for (const [p, f] of productionFiles) {
    const t = f.classification.type;
    productionByType[t] = productionByType[t] || { added: 0, removed: 0, files: 0 };
    productionByType[t].files++;
  }
  for (const pf of parsedFiles) if (pf.classification.role === 'production') {
    const t = pf.classification.type;
    productionByType[t] = productionByType[t] || { added: 0, removed: 0, files: 0 };
    productionByType[t].added += pf.added; productionByType[t].removed += pf.removed;
  }
  const testFiles = [...files.entries()].filter(([p, f]) => f.classification.role === 'test' && (f.before !== f.after));
  const configFiles = [...files.entries()].filter(([p, f]) => f.classification.role === 'config' && (f.before !== f.after));
  const assetFiles = [...files.entries()].filter(([p, f]) => f.classification.role === 'asset' && (f.before !== f.after));

  const symbols = { added: [], changed: [], removed: [] };
  const classChanges = { added: [], removed: [] };
  const propertiesAdded = [], propertiesRemoved = [], importsAdded = [];
  const perFile = [];
  const partial = [];

  for (const [p, f] of files) {
    if (f.classification.role !== 'production') continue;
    if (f.before === f.after) continue;
    const type = f.classification.type;
    if (!['php', 'js'].includes(type)) {
      if (type === 'twig') {
        perFile.push({ path: p, type, beforeLines: f.before ? f.before.split('\n').length : 0, afterLines: f.after ? f.after.split('\n').length : 0, applied: f.applied });
      }
      continue;
    }
    const scan = type === 'php' ? scanPhp : scanJs;
    const before = f.before == null ? null : scan(f.before, { file: p });
    const after = scan(f.after, { file: p });
    if (before === null) partial.push({ path: p, reason: 'base file unavailable: complexity changes are measured on the candidate only' });
    const beforeByKey = new Map((before?.symbols || []).map((s) => [symbolKey(s), s]));
    const afterByKey = new Map((after?.symbols || []).map((s) => [symbolKey(s), s]));
    for (const s of after.symbols) {
      if (['class', 'interface', 'trait', 'enum'].includes(s.kind)) continue;
      const base = beforeByKey.get(symbolKey(s));
      if (!base) symbols.added.push({ ...publicSymbol(s), file: p, type });
      else if (base.body !== s.body) {
        const delta = {
          cyclomatic: s.complexity.cyclomatic - base.complexity.cyclomatic,
          cognitive: s.complexity.cognitive - base.complexity.cognitive,
          nesting: s.complexity.nesting - base.complexity.nesting,
          lines: s.lines - base.lines,
        };
        symbols.changed.push({ ...publicSymbol(s), file: p, type, baseline: publicSymbol(base), delta });
      }
    }
    for (const s of before?.symbols || []) if (!afterByKey.has(symbolKey(s))) symbols.removed.push({ ...publicSymbol(s), file: p, type });
    if (before) {
      const beforeClasses = new Set(before.classes.map((c) => `${c.kind}::${c.name}`));
      const afterClasses = new Set(after.classes.map((c) => `${c.kind}::${c.name}`));
      for (const c of after.classes) if (!beforeClasses.has(`${c.kind}::${c.name}`)) classChanges.added.push({ ...c, file: p });
      for (const c of before.classes) if (!afterClasses.has(`${c.kind}::${c.name}`)) classChanges.removed.push({ ...c, file: p });
      const bp = new Set(before.properties.map((x) => `${x.className || ''}:${x.visibility}:${x.static}:${x.name}`));
      const ap = new Set(after.properties.map((x) => `${x.className || ''}:${x.visibility}:${x.static}:${x.name}`));
      for (const x of after.properties) if (!bp.has(`${x.className || ''}:${x.visibility}:${x.static}:${x.name}`)) propertiesAdded.push({ ...x, file: p });
      for (const x of before.properties) if (!ap.has(`${x.className || ''}:${x.visibility}:${x.static}:${x.name}`)) propertiesRemoved.push({ ...x, file: p });
      const bi = new Set(before.imports);
      for (const i of after.imports) if (!bi.has(i)) importsAdded.push({ import: i, file: p });
    }
    perFile.push({ path: p, type, beforeLines: f.before ? f.before.split('\n').length : 0, afterLines: f.after ? f.after.split('\n').length : 0, applied: f.applied });
  }

  // New render-array keys and Twig variables are public contracts even when no class or function changes.
  // Standard render keys are not new contracts: a patch that uses #markup or #prefix in a new place is not
  // introducing an API. The list is deliberately conservative and can be extended.
  const STANDARD_RENDER_KEYS = new Set(['#type', '#markup', '#prefix', '#suffix', '#attributes', '#wrapper_attributes', '#id', '#name', '#title', '#description', '#value', '#default_value', '#required', '#weight', '#tree', '#parents', '#array_parents', '#printed', '#cache', '#attached', '#theme', '#theme_wrappers', '#pre_render', '#post_render', '#process', '#element_validate', '#access', '#states', '#ajax', '#validated', '#errors', '#label', '#field_prefix', '#field_suffix', '#options', '#empty_option', '#empty_value', '#multiple', '#size', '#maxlength', '#placeholder', '#disabled', '#button_type', '#submit', '#executes_submit_callback', '#limit_validation_errors', '#input', '#return_value', '#after_build', '#value_callback', '#defaults_loaded', '#sorted', '#children', '#render_children', '#lazy_builder', '#create_placeholder', '#cache_properties', '#group', '#label_attributes', '#description_attributes', '#title_display', '#label_for', '#form_id', '#build_id', '#token', '#action', '#method', '#attributes', '#ajax_response', '#title_display']);
  let renderProperties = [], templateVariables = [], twigMacros = [];
  const seenRender = new Set(), seenTemplate = new Set(), seenMacro = new Set();
  for (const pf of parsedFiles) {
    if (pf.classification.role !== 'production') continue;
    const owner = files.get(pf.path);
    const before = owner?.before == null ? '' : owner.before;
    for (const line of changedLines(pf).added) {
      for (const m of line.text.matchAll(/['"]#([a-z][a-z0-9_]*)['"]\s*=>|\['#([a-z][a-z0-9_]*)'\]\s*=/g)) {
        const key = m[1] || m[2];
        const name = `#${key}`;
        if (before.includes(`'${name}'`) || before.includes(`"${name}"`)) continue;
        if (STANDARD_RENDER_KEYS.has(name) || seenRender.has(`${pf.path}:${name}`)) continue;
        seenRender.add(`${pf.path}:${name}`);
        renderProperties.push({ name, file: pf.path, line: line.line });
      }
      if (pf.classification.type === 'twig') {
        for (const m of line.text.matchAll(/\{%-?\s*set\s+([A-Za-z_][\w]*)/g)) {
          if (seenTemplate.has(`${pf.path}:${m[1]}`)) continue;
          seenTemplate.add(`${pf.path}:${m[1]}`);
          templateVariables.push({ name: m[1], file: pf.path, line: line.line });
        }
        for (const m of line.text.matchAll(/\{%-?\s*macro\s+([A-Za-z_][\w]*)/g)) {
          if (seenMacro.has(`${pf.path}:${m[1]}`)) continue;
          seenMacro.add(`${pf.path}:${m[1]}`);
          twigMacros.push({ name: m[1], file: pf.path, line: line.line });
        }
      }
    }
  }

  const dedupeByName = (items) => {
    const out = [];
    for (const item of items) {
      const existing = out.find((x) => x.name === item.name);
      if (existing) existing.files = [...new Set([...(existing.files || [existing.file]), item.file])];
      else out.push({ ...item, files: [item.file] });
    }
    return out;
  };
  renderProperties = dedupeByName(renderProperties);
  templateVariables = dedupeByName(templateVariables);
  twigMacros = dedupeByName(twigMacros);

  // Config additions: services, routes, libraries, module dependencies, Composer/npm dependencies.
  const services = [], routes = [], libraries = [], moduleDependencies = [], dependencies = { composer: [], npm: [], libraries: [] };
  for (const [p, f] of configFiles) {
    const base = path.basename(p);
    if (/\.services\.yml$/.test(base)) services.push(...addedYamlKeys(parsedFiles.find((x) => x.path === p) || { hunks: [] }).map((name) => ({ name, file: p })));
    else if (/\.routing\.yml$/.test(base)) routes.push(...addedYamlKeys(parsedFiles.find((x) => x.path === p) || { hunks: [] }).map((name) => ({ name, file: p })));
    else if (/\.libraries\.yml$/.test(base)) libraries.push(...addedYamlKeys(parsedFiles.find((x) => x.path === p) || { hunks: [] }).map((name) => ({ name, file: p })));
    else if (/\.info\.yml$/.test(base)) {
      for (const hunk of (parsedFiles.find((x) => x.path === p)?.hunks || [])) for (const line of hunk.lines) {
        if (line.type === '+' && /^\s*-\s+\S+/.test(line.text)) moduleDependencies.push({ module: line.text.trim().replace(/^-\s+/, ''), file: p });
      }
    }
    if (base === 'composer.json') { const d = jsonManifestDiff(f.before, f.after); dependencies.composer.push(...d.added.map((name) => ({ name, file: p }))); }
    if (base === 'package.json') { const d = jsonManifestDiff(f.before, f.after); dependencies.npm.push(...d.added.map((name) => ({ name, file: p }))); }
  }
  // A changed library definition adds a dependency even when the file name is not *.libraries.yml.
  for (const file of parsedFiles) {
    if (file.classification.role !== 'config') continue;
    for (const hunk of file.hunks) for (const line of hunk.lines) {
      if (line.type === '+' && /^\s*-\s+['"]?[\w./-]+['"]?\s*$/.test(line.text) && /libraries\.yml$/.test(file.path)) {
        const name = line.text.trim().replace(/^-\s+/, '').replace(/^['"]|['"]$/g, '');
        if (!dependencies.libraries.some((x) => x.name === name)) dependencies.libraries.push({ name, file: file.path });
      }
    }
  }

  // New public API and architectural mechanisms.
  const addedClasses = classChanges.added;
  const newPublicMethods = symbols.added.filter((s) => s.type === 'php' && s.kind === 'method' && s.publicApi && !s.constructor);
  const newFunctions = symbols.added.filter((s) => s.kind === 'function' || s.kind === 'arrow');
  const newHooks = newFunctions.filter((s) => s.type === 'php' && (s.hook || /^hook_/.test(s.name)));
  const newBehaviours = symbols.added.filter((s) => s.behaviour || (s.type === 'js' && s.kind === 'behavior'));
  const newInterfaces = addedClasses.filter((c) => c.kind === 'interface');
  const newState = propertiesAdded.map((x) => ({ kind: x.static ? 'static-property' : 'property', name: x.name, file: x.file, visibility: x.visibility }));
  const stateMechanisms = [];
  const seenMech = new Set();
  const addMech = (mech, extra) => {
    const key = `${mech.kind}|${mech.selector || mech.match || ''}|${extra.file}|${extra.symbol || ''}`;
    if (seenMech.has(key)) return;
    seenMech.add(key);
    stateMechanisms.push({ ...mech, ...extra });
  };
  for (const s of symbols.added) for (const mech of mechanismsOf(s.body, s.type)) addMech(mech, { symbol: s.name, file: s.file });
  for (const s of symbols.changed) for (const mech of mechanismsOf(s.body, s.type)) addMech(mech, { symbol: s.name, file: s.file });
  // Module-level and template-level code has no symbol body: scan the added lines of every production file so a
  // WeakMap, observer or listener outside a function is not invisible.
  for (const pf of parsedFiles) {
    if (pf.classification.role !== 'production' || !['php', 'js'].includes(pf.classification.type)) continue;
    const added = changedLines(pf).added.map((x) => x.text).join('\n');
    if (!added.trim()) continue;
    for (const mech of mechanismsOf(added, pf.classification.type)) addMech(mech, { symbol: null, file: pf.path, source: 'added-lines' });
  }
  const stateKinds = new Set(['mutation-observer', 'event-listener', 'weakmap', 'weakset', 'collection', 'timer', 'storage', 'global-state', 'cache', 'state', 'static-state']);
  const architectureMechanisms = stateMechanisms.filter((m) => stateKinds.has(m.kind));
  const domQueries = stateMechanisms.filter((m) => m.kind === 'dom-query');
  const selectorCounts = new Map();
  for (const q of domQueries) selectorCounts.set(q.selector, (selectorCounts.get(q.selector) || 0) + 1);
  const repeatedSelectors = [...selectorCounts.entries()].filter(([, n]) => n > 1).map(([selector, count]) => ({ selector, count }));

  // Recursion: new recursive functions, and functions that became recursive.
  const newRecursion = [
    ...symbols.added.filter((s) => s.recursive).map((s) => ({ name: s.name, file: s.file, status: 'added' })),
    ...symbols.changed.filter((s) => s.recursive && !s.baseline?.recursive).map((s) => ({ name: s.name, file: s.file, status: 'became-recursive' })),
  ];

  // Duplicated logic inside the patch.
  const comparable = symbols.added.filter((s) => tokenize(s.body).length >= 20);
  const internalDuplicates = [];
  for (let i = 0; i < comparable.length; i++) for (let j = i + 1; j < comparable.length; j++) {
    const score = similarity(comparable[i].body, comparable[j].body);
    if (score >= 0.6) internalDuplicates.push({ a: `${comparable[i].file}:${comparable[i].name}`, b: `${comparable[j].file}:${comparable[j].name}`, score: Number(score.toFixed(2)) });
  }

  // Existing Core symbols with the same name: a candidate for reuse, an override, or a duplicate. Not proof.
  const existing = [];
  const seen = new Set();
  const GENERIC = new Set(['__construct', '__destruct', '__toString', '__get', '__set', '__isset', '__unset', '__clone', '__sleep', '__wakeup', '__invoke', '__call', '__callStatic', 'create', 'build', 'render', 'getInfo', 'attach', 'process', 'validate', 'submit', 'alter', 'access', 'update', 'delete', 'insert', 'load', 'save', 'get', 'set', 'has', 'add', 'remove', 'find', 'init', 'run', 'execute', 'apply', 'preprocess', 'getFormId', 'submitForm', 'validateForm', 'buildForm', 'getElement', 'getElements']);
  let existingCapped = 0;
  for (const s of symbols.added) {
    if (!/^[A-Za-z_][A-Za-z0-9_]{5,}$/.test(s.name) || GENERIC.has(s.name)) continue;
    if (seen.has(s.name) || existingCapped >= 20) continue;
    seen.add(s.name);
    let perName = 0;
    for (const hit of (input.existingSymbols || []).filter((x) => x.name === s.name)) {
      if (hit.file === s.file || perName >= 3) continue;
      perName++; existingCapped++;
      existing.push({
        added: s.name, file: s.file, existingFile: hit.file, existingLine: hit.line,
        existingKind: hit.kind, existingSignature: hit.signature || '', score: hit.kind === 'function' ? 0.9 : 0.7,
        reason: hit.kind === 'function' ? 'same function name already exists in Core' : 'same method name already exists in Core; check for an override or a reusable helper',
      });
    }
  }

  // Calls made by new or changed code that match an existing Core name: evidence of reuse, not proof.
  const calledReuse = [];
  if ((input.existingSymbols || []).length) {
    const byName = new Map();
    for (const hit of input.existingSymbols) { if (!byName.has(hit.name)) byName.set(hit.name, []); byName.get(hit.name).push(hit); }
    const calls = new Set([...symbols.added, ...symbols.changed].flatMap((s) => s.calls || []));
    let cap = 0;
    for (const name of calls) {
      if (cap >= 10 || name.length < 8 || GENERIC.has(name)) continue;
      const hits = (byName.get(name) || []).filter((h) => h.file !== '');
      if (!hits.length) continue;
      const hit = hits[0];
      calledReuse.push({ mechanism: `call ${name}()`, existing: `${hit.file}:${hit.line} ${hit.signature}`, evidence: 'the added or changed code calls a name that already exists in Core', confirmed: false });
      cap++;
    }
  }

  // Asset sizes: raw text bytes, and compiled CSS when both sides are available.
  const assets = [];
  const byteFiles = [...files.entries()].filter(([p, f]) => (f.classification.role === 'production' || f.classification.role === 'asset') && ['js', 'css', 'pcss', 'svg', 'image', 'font'].includes(f.classification.type) && (f.before !== f.after));
  for (const [p, f] of byteFiles) {
    const bytesBefore = f.before == null ? null : Buffer.byteLength(f.before);
    const bytesAfter = f.after == null ? null : Buffer.byteLength(f.after);
    const entry = { path: p, type: f.classification.type, beforeBytes: bytesBefore, afterBytes: bytesAfter, deltaBytes: bytesBefore == null || bytesAfter == null ? null : bytesAfter - bytesBefore, optimized: { state: 'not-measured', reason: 'aggregation depends on site configuration' } };
    if (f.classification.type === 'pcss') {
      const compiled = p.replace(/\.pcss\.css$/, '.css');
      const cb = typeof input.baseFile === 'function' ? input.baseFile(compiled) : null;
      const ca = files.get(compiled)?.after ?? null;
      if (typeof cb === 'string' && typeof ca === 'string') entry.optimized = { state: 'measured', path: compiled, beforeBytes: Buffer.byteLength(cb), afterBytes: Buffer.byteLength(ca), deltaBytes: Buffer.byteLength(ca) - Buffer.byteLength(cb) };
      else entry.optimized = { state: 'unavailable', reason: 'compiled CSS not available on both sides' };
    }
    assets.push(entry);
  }
  const assetTotals = assets.reduce((t, a) => { t.beforeBytes += a.beforeBytes || 0; t.afterBytes += a.afterBytes || 0; t.known = t.known && a.beforeBytes != null && a.afterBytes != null; return t; }, { beforeBytes: 0, afterBytes: 0, known: assets.length > 0 });
  assetTotals.deltaBytes = assetTotals.known ? assetTotals.afterBytes - assetTotals.beforeBytes : null;
  assetTotals.percent = assetTotals.known && assetTotals.beforeBytes ? Math.round((assetTotals.deltaBytes / assetTotals.beforeBytes) * 1000) / 10 : null;
  assetTotals.files = assets.length;

  // Line counts by role, from the patch hunks (the source of truth for what changed).
  const roleLines = (role) => stats.byRole[role] || { added: 0, removed: 0, files: 0 };
  const lines = {
    production: { ...roleLines('production'), files: productionFiles.length, byType: productionByType },
    tests: { ...roleLines('test'), files: testFiles.length },
    docs: { ...roleLines('docs') },
    config: { ...roleLines('config'), files: configFiles.length },
    assets: { ...roleLines('asset'), files: assetFiles.length },
    generated: { ...roleLines('generated') },
  };

  const complexity = {
    added: symbols.added.map((s) => ({ file: s.file, name: s.name, className: s.className, kind: s.kind, type: s.type, lines: s.lines, cyclomatic: s.complexity.cyclomatic, cognitive: s.complexity.cognitive, nesting: s.complexity.nesting, publicApi: s.publicApi })),
    changed: symbols.changed.map((s) => ({ file: s.file, name: s.name, className: s.className, kind: s.kind, type: s.type, lines: s.lines, cyclomatic: s.complexity.cyclomatic, cognitive: s.complexity.cognitive, nesting: s.complexity.nesting, baseline: s.baseline.complexity, delta: s.delta })),
    totals: {
      addedCyclomatic: symbols.added.reduce((n, s) => n + s.complexity.cyclomatic, 0),
      addedCognitive: symbols.added.reduce((n, s) => n + s.complexity.cognitive, 0),
      changedCyclomaticDelta: symbols.changed.reduce((n, s) => n + s.delta.cyclomatic, 0),
      changedCognitiveDelta: symbols.changed.reduce((n, s) => n + s.delta.cognitive, 0),
      maxNesting: Math.max(0, ...symbols.added.map((s) => s.complexity.nesting), ...symbols.changed.map((s) => s.complexity.nesting)),
    },
    approximate: true,
  };

  // Requirements-to-code mapping: one row per significant production change. A person fills purpose/necessity.
  const significant = [
    ...symbols.added.filter((s) => s.publicApi || s.lines >= 5 || ['class', 'interface', 'trait', 'enum', 'behavior'].includes(s.kind)),
    ...symbols.changed.filter((s) => Math.abs(s.delta.lines) >= 5 || s.delta.cyclomatic || s.delta.cognitive),
  ];
  const requirements = significant.map((s, i) => ({
    id: `R${String(i + 1).padStart(2, '0')}`,
    change: `${s.kind} ${s.className ? `${s.className}::` : ''}${s.name}`,
    file: s.file,
    symbol: s.name,
    className: s.className || null,
    lines: s.lines,
    category: guessCategory(s, { file: s.file }),
    purpose: '',
    evidence: '',
    necessary: null,
    mapped: false,
    notes: '',
    publicApi: !!s.publicApi,
    status: s.baseline ? 'changed' : 'added',
  }));
  // Significant markup and configuration changes have no function symbol. They still need a requirement row.
  {
    const covered = new Set(requirements.map((r) => r.file));
    const byPath = new Map();
    for (const pf of parsedFiles) {
      const prev = byPath.get(pf.path) || { added: 0, removed: 0 };
      byPath.set(pf.path, { added: prev.added + pf.added, removed: prev.removed + pf.removed });
    }
    for (const [p, f] of [...productionFiles, ...configFiles]) {
      if (covered.has(p)) continue;
      const counts = byPath.get(p) || { added: 0, removed: 0 };
      if (counts.added + counts.removed < 1) continue;
      const phase = f.classification.role === 'config' ? 'configuration' : (f.classification.type === 'twig' ? 'markup' : 'file-level code');
      requirements.push({
        id: `R${String(requirements.length + 1).padStart(2, '0')}`,
        change: `${phase} ${p}`, file: p, symbol: path.basename(p), className: null,
        lines: counts.added + counts.removed, category: 'unclassified', purpose: '', evidence: '', necessary: null,
        mapped: false, notes: 'No function or class was added or changed; classify the markup or configuration change itself.',
        publicApi: false, status: 'changed',
      });
    }
  }

  {
    const covered = new Set(requirements.map((r) => r.file));
    for (const x of renderProperties) {
      requirements.push({ id: `R${String(requirements.length + 1).padStart(2, '0')}`, change: `render property ${x.name}`, file: x.file, symbol: x.name, className: null, lines: 1, category: 'essential-functionality', purpose: '', evidence: '', necessary: null, mapped: false, notes: 'A new render-array key is a contract; map it to the requirement and its test.', publicApi: true, status: 'added' });
      covered.add(x.file);
    }
    for (const x of templateVariables) {
      requirements.push({ id: `R${String(requirements.length + 1).padStart(2, '0')}`, change: `template variable ${x.name}`, file: x.file, symbol: x.name, className: null, lines: 1, category: 'essential-functionality', purpose: '', evidence: '', necessary: null, mapped: false, notes: 'A new template variable is theme-facing API; map it to the requirement and its test.', publicApi: true, status: 'added' });
      covered.add(x.file);
    }
  }

  {
    const covered = new Set(requirements.map((r) => r.file));
    const smallMarkup = productionFiles.filter(([p, f]) => f.classification.type === 'twig' && !covered.has(p))
      .map(([p]) => ({ path: p, counts: (() => { let added = 0, removed = 0; for (const pf of parsedFiles) if (pf.path === p) { added += pf.added; removed += pf.removed; } return { added, removed }; })() })).filter((x) => x.counts.added + x.counts.removed > 0);
    if (smallMarkup.length) {
      const total = smallMarkup.reduce((n, x) => n + x.counts.added + x.counts.removed, 0);
      requirements.push({
        id: `R${String(requirements.length + 1).padStart(2, '0')}`,
        change: `markup templates (${smallMarkup.length} file${smallMarkup.length === 1 ? '' : 's'})`,
        file: smallMarkup.map((x) => x.path).join(', '), symbol: 'templates', className: null,
        lines: total, category: 'unclassified', purpose: '', evidence: '', necessary: null,
        mapped: false, notes: 'Small template changes were grouped so theme overrides are not invisible; classify them together or split them.',
        publicApi: false, status: 'changed',
      });
    }
  }

  const abstractions = [
    ...addedClasses.map((c) => ({ kind: c.kind, name: c.name, file: c.file, lines: 0, justification: '', simplerAlternative: '', verdict: 'unreviewed' })),
    ...newPublicMethods.map((s) => ({ kind: 'public-method', name: `${s.className || ''}::${s.name}`, file: s.file, lines: s.lines, justification: '', simplerAlternative: '', verdict: 'unreviewed' })),
    ...newHooks.map((s) => ({ kind: 'hook', name: s.name, file: s.file, lines: s.lines, justification: '', simplerAlternative: '', verdict: 'unreviewed' })),
    ...newBehaviours.map((s) => ({ kind: 'js-behavior', name: s.name, file: s.file, lines: s.lines, justification: '', simplerAlternative: '', verdict: 'unreviewed' })),
    ...symbols.added.filter((s) => s.type === 'js' && ['function', 'arrow', 'method'].includes(s.kind) && s.lines >= 10).map((s) => ({ kind: 'js-function', name: s.name, file: s.file, lines: s.lines, justification: '', simplerAlternative: '', verdict: 'unreviewed' })),
    ...services.map((s) => ({ kind: 'service', name: s.name, file: s.file, lines: 0, justification: '', simplerAlternative: '', verdict: 'unreviewed' })),
    ...routes.map((s) => ({ kind: 'route', name: s.name, file: s.file, lines: 0, justification: '', simplerAlternative: '', verdict: 'unreviewed' })),
    ...libraries.map((s) => ({ kind: 'library', name: s.name, file: s.file, lines: 0, justification: '', simplerAlternative: '', verdict: 'unreviewed' })),
    ...architectureMechanisms.filter((m) => ['mutation-observer', 'event-listener', 'weakmap', 'weakset', 'cache', 'static-state'].includes(m.kind)).map((m) => ({ kind: m.kind, name: m.symbol || m.match, file: m.file, lines: 0, justification: '', simplerAlternative: '', verdict: 'unreviewed' })),
    ...newRecursion.map((r) => ({ kind: 'recursion', name: r.name, file: r.file, lines: 0, justification: '', simplerAlternative: '', verdict: 'unreviewed' })),
    ...renderProperties.map((x) => ({ kind: 'render-property', name: x.name, file: x.file, lines: 0, justification: '', simplerAlternative: '', verdict: 'unreviewed' })),
    ...templateVariables.map((x) => ({ kind: 'template-variable', name: x.name, file: x.file, lines: 0, justification: '', simplerAlternative: '', verdict: 'unreviewed' })),
    ...twigMacros.map((x) => ({ kind: 'twig-macro', name: x.name, file: x.file, lines: 0, justification: '', simplerAlternative: '', verdict: 'unreviewed' })),
  ];

  // Gates: deterministic review triggers. None of them is a rejection.
  const gates = gateRules({
    issue: input.issue || {}, lines, files: { production: productionFiles.map(([p]) => p), tests: testFiles.map(([p]) => p) },
    symbols, classChanges, newPublicMethods, newHooks, newBehaviours, newInterfaces, services, routes, libraries,
    stateMechanisms, architectureMechanisms, newRecursion, internalDuplicates, existing, repeatedSelectors, domQueries,
    assets, assetTotals, requirements, dependencies, propertiesAdded, moduleDependencies, patches, partial, renderProperties, templateVariables, twigMacros,
  });

  const platforms = new Set(productionFiles.map(([p]) => componentOf(p)));
  return {
    schema_version: SCHEMA_VERSION,
    generated_at: now,
    generator: { name: 'scripts/simplicity.mjs', version: GENERATOR_VERSION, deterministic: true },
    subject: {
      issue: input.issue || null,
      slug: input.slug || null,
      variant: input.variant || null,
      core: input.core || null,
      patches: patches.map((p) => ({ path: p.path, sha256: p.sha256, files: p.parsed.length })),
      reproduce: input.reproduce || null,
      base_available: !partial.length && !parseProblems.length,
      components: [...platforms].sort(),
    },
    baseline: { tested: null, commit: input.core?.base || null, source: input.baseSource || 'patch base files' },
    candidate: { tested: null, commit: input.core?.head || null, source: 'patch applied in memory' },
    metrics: {
      lines,
      files: {
        production: productionFiles.length, tests: testFiles.length, config: configFiles.length,
        assets: assetFiles.length, docs: [...files.values()].filter((f) => f.classification.role === 'docs').length,
        changed: [...files.values()].filter((f) => f.before !== f.after).length,
      },
      symbols: {
        functions_added: newFunctions.length,
        methods_added: symbols.added.filter((s) => s.kind === 'method').length,
        classes_added: addedClasses.filter((c) => c.kind === 'class').length,
        interfaces_added: newInterfaces.length,
        traits_added: addedClasses.filter((c) => c.kind === 'trait').length,
        enums_added: addedClasses.filter((c) => c.kind === 'enum').length,
        public_methods_added: newPublicMethods.length,
        hooks_added: newHooks.length,
        services_added: services.length,
        routes_added: routes.length,
        libraries_added: libraries.length,
        js_behaviours_added: newBehaviours.length,
        behaviours_added: newBehaviours.length,
        properties_added: propertiesAdded.length,
        render_properties_added: renderProperties.length,
        template_variables_added: templateVariables.length,
        twig_macros_added: twigMacros.length,
        symbols_removed: symbols.removed.length,
      },
      complexity,
      dependencies: { ...dependencies, module_dependencies: moduleDependencies, imports: importsAdded.map((x) => x.import) },
      contracts: { render_properties: renderProperties, template_variables: templateVariables, twig_macros: twigMacros },
      state: {
        properties: propertiesAdded,
        mechanisms: stateMechanisms,
        architecture: architectureMechanisms,
        removed_properties: propertiesRemoved,
      },
      traversal: {
        recursive_functions: newRecursion,
        dom_queries: { total: domQueries.length, repeated_selectors: repeatedSelectors, samples: domQueries.slice(0, 20) },
      },
      duplication: { internal: internalDuplicates, existing_symbols: existing, repeated_selectors: repeatedSelectors },
      assets: { ...assetTotals, files: assets, file_count: assetTotals.files },
      resource: input.resource || { measured: false, reason: 'no resource evidence supplied; reuse scripts/measure-resources.mjs' },
    },
    requirements,
    abstractions,
    reuse: (input.reuse || []).concat(calledReuse, existing.map((x) => ({ mechanism: x.added, existing: `${x.existingFile}:${x.existingLine} ${x.existingSignature}`, evidence: x.reason, confirmed: false }))),
    alternatives: input.alternatives || [],
    subtractive: input.subtractive || { baseline_tests: [], candidates: [], attempts: [] },
    review: input.review || { status: 'not-run', reviewer: null, at: null, findings: [], simplest_alternative: null, verdict: null },
    gates: { summary: gateSummary(gates), items: gates },
    evidence: input.evidence || { tests: [], lint: [], resources: [], links: [] },
    unknowns: [
      ...(partial.length ? ['Some base files were unavailable, so those functions have candidate metrics only.'] : []),
      ...(parseProblems.length ? ['Some hunks did not replay exactly; line counts come from the patch, not from a full file.'] : []),
      'Complexity is an approximation from masked source: not a PHPStan, PHPCS or SonarQube result.',
      ...(assets.some((a) => a.optimized.state !== 'measured') ? ['Optimized asset sizes were not measured for every changed asset.'] : []),
      ...(input.issue?.nid ? ['Requirements mapping, alternatives and review decisions are filled by a reviewer, not inferred here.'] : []),
    ],
    limitations: [
      'No score is calculated: metrics are compared, not combined.',
      'A passing gate is not approval; a warning is not rejection.',
      'No code is removed, no branch is pushed and no upstream review is posted by this tool.',
    ],
    problems: parseProblems,
  };
}

function publicSymbol(s) {
  return {
    name: s.name, className: s.className || null, kind: s.kind, line: s.line, endLine: s.endLine,
    visibility: s.visibility, static: !!s.static, abstract: !!s.abstract, publicApi: !!s.publicApi,
    constructor: !!s.constructor, hook: !!s.hook, behaviour: !!s.behaviour, lines: s.lines,
    complexity: s.complexity, recursive: !!s.recursive, calls: s.calls, doc: s.doc || '',
    body: s.body,
  };
}

export function gateSummary(gates) {
  const by = { info: 0, warning: 0 };
  for (const g of gates) by[g.severity] = (by[g.severity] || 0) + 1;
  return { total: gates.length, ...by, review_required: gates.length > 0, not_a_verdict: true };
}

/**
 * Deterministic review gates. Each returns { id, severity, title, detail, trigger, review_required: true }.
 * Thresholds are triggers, never maximums: they name a relative shape that deserves a review.
 */
export function gateRules(input) {
  const p = {
    ...input,
    lines: { production: {}, tests: {}, ...(input.lines || {}) },
    files: { production: [], tests: [], ...(input.files || {}) },
    symbols: input.symbols || { added: [] },
    classChanges: input.classChanges || { added: [], removed: [] },
    newPublicMethods: input.newPublicMethods || [], newHooks: input.newHooks || [], newBehaviours: input.newBehaviours || [], newInterfaces: input.newInterfaces || [],
    services: input.services || [], routes: input.routes || [], libraries: input.libraries || [],
    stateMechanisms: input.stateMechanisms || [], architectureMechanisms: input.architectureMechanisms || [],
    newRecursion: input.newRecursion || [], internalDuplicates: input.internalDuplicates || [], existing: input.existing || [],
    repeatedSelectors: input.repeatedSelectors || [], domQueries: input.domQueries || [], assets: input.assets || [],
    assetTotals: { known: false, files: 0, ...(input.assetTotals || {}) }, requirements: input.requirements || [],
    dependencies: { composer: [], npm: [], libraries: [], module_dependencies: [], ...(input.dependencies || {}) },
    propertiesAdded: input.propertiesAdded || [], moduleDependencies: input.moduleDependencies || [], patches: input.patches || [],
    partial: input.partial || [], renderProperties: input.renderProperties || [], templateVariables: input.templateVariables || [], twigMacros: input.twigMacros || [],
  };
  const out = [];
  const add = (id, severity, title, detail, trigger) => out.push({ id, severity, title, detail, trigger, review_required: true, not_a_verdict: true });
  const prodAdded = p.lines.production.added || 0;
  const testAdded = p.lines.tests.added || 0;
  const twigAdded = (p.lines.production.byType?.twig?.added) || 0;
  const jsAdded = (p.lines.production.byType?.js?.added) || 0;
  const newPublicApi = p.newPublicMethods.length + p.newHooks.length + p.services.length + p.routes.length + p.libraries.length + p.newBehaviours.length;

  if (twigAdded > 0 && twigAdded <= 15 && jsAdded >= 60) {
    add('markup-defect-large-js', 'warning', 'A small markup change comes with a large JavaScript implementation',
      `${twigAdded} added Twig line(s) and ${jsAdded} added JavaScript line(s). Check whether existing markup, an existing behavior or a server-side fix solves the demonstrated problem.`,
      'twig production additions <= 15 AND js production additions >= 60');
  }
  if (p.files.production.length <= 3 && newPublicApi > 0) {
    add('local-fix-new-public-api', 'warning', 'A local fix introduces a new public API',
      `${p.files.production.length} production file(s) changed but ${newPublicApi} new public API item(s) were added. Confirm that an existing Core API cannot serve the same requirement.`,
      'production files <= 3 AND new public API items > 0');
  }
  if (p.existing.length) {
    add('duplicate-helper-candidate', 'warning', 'New helpers have names that already exist in Core',
      `${p.existing.length} added symbol(s) share a name with an existing Core symbol: ${p.existing.slice(0, 6).map((x) => `${x.added} (${x.existingFile}:${x.existingLine})`).join(', ')}. Check for an override, an existing helper, or a genuine duplicate.`,
      'an added function or method name matches a Core symbol in another file');
  }
  if (p.internalDuplicates.length) {
    add('internal-duplication', 'warning', 'Two added functions are similar to each other',
      `${p.internalDuplicates.length} pair(s) reach token similarity >= 0.60: ${p.internalDuplicates.slice(0, 4).map((x) => `${x.a} / ${x.b} (${x.score})`).join('; ')}.`,
      'token-shingle Jaccard >= 0.60 on two added bodies of at least 20 tokens');
  }
  const jsMethods = p.symbols.added.filter((s) => s.type === 'js' && ['function', 'arrow', 'method'].includes(s.kind)).length;
  if (jsAdded >= 80 && jsMethods >= 2) {
    add('new-js-implementation', 'warning', 'A large JavaScript implementation is added',
      `${jsAdded} added JavaScript line(s) and ${jsMethods} new JavaScript function(s)/helper(s). Check whether existing markup, an existing Core API or a smaller behaviour solves the demonstrated problem, and whether the lifecycle and state are necessary.`,
      'js production additions >= 80 AND new js functions/arrows/methods >= 2');
  }
  if (p.domQueries.length >= 3) {
    add('new-dom-traversal', 'warning', 'The change adds several DOM queries',
      `${p.domQueries.length} added DOM query call(s)${p.repeatedSelectors.length ? `, including repeated selector(s): ${p.repeatedSelectors.map((x) => `${x.selector} x${x.count}`).join(', ')}` : ''}. Check whether one traversal can serve the same requirement.`,
      'added DOM query calls >= 3');
  } else if (p.repeatedSelectors.length) {
    add('repeated-dom-query', 'info', 'The same selector is queried more than once',
      p.repeatedSelectors.map((x) => `\`${x.selector}\` x${x.count}`).join(', '), 'the same added selector appears in more than one query');
  }
  if (p.assetTotals.known && p.assetTotals.deltaBytes != null && (p.assetTotals.deltaBytes >= 10240 || (p.assetTotals.percent || 0) >= 25)) {
    add('asset-size-increase', 'warning', 'Changed assets grow substantially',
      `Raw asset bytes ${p.assetTotals.deltaBytes >= 0 ? '+' : ''}${p.assetTotals.deltaBytes} (${p.assetTotals.percent}%) across ${p.assetTotals.files} file(s). Check whether the same result is possible without the growth, and whether an optimized size was measured.`,
      'known raw asset delta >= 10 KiB OR >= 25%');
  }
  if (p.assetTotals.files && !p.assets.some((a) => a.optimized.state === 'measured')) {
    add('optimized-asset-unmeasured', 'info', 'Optimized asset size was not measured',
      'Raw bytes are known, but the shipped/aggregated size is not. Measure it with the existing resource or CSS tooling before quoting a performance effect.',
      'no changed asset has a measured optimized size');
  }
  const components = new Set(p.files.production.map((f) => componentOf(f)));
  if (components.size >= 3) {
    add('unrelated-components', 'warning', 'Several components change together',
      `Production changes touch ${components.size} components: ${[...components].sort().join(', ')}. Check that each is required by the demonstrated problem and not unrelated cleanup.`,
      'production changes touch >= 3 top-level components');
  }
  const stateMech = p.architectureMechanisms.filter((m) => ['mutation-observer', 'event-listener', 'weakmap', 'weakset', 'cache', 'static-state'].includes(m.kind));
  if (stateMech.length) {
    add('new-state-mechanism', 'warning', 'The change introduces an architectural mechanism',
      `${stateMech.length} occurrence(s): ${[...new Set(stateMech.map((m) => m.kind))].join(', ')}. These are not inherently wrong; explain why the simpler existing mechanism is insufficient.`,
      'a new event listener, mutation observer, WeakMap/WeakSet, cache or static state appears in added or changed code');
  }
  if (p.propertiesAdded.length) {
    add('additional-state', 'info', 'New object state is stored',
      `${p.propertiesAdded.length} new propert(ies): ${p.propertiesAdded.slice(0, 8).map((x) => x.name).join(', ')}. Check whether the value can be derived or passed.`,
      'a new class property is declared');
  }
  if (p.newRecursion.length) {
    add('new-recursion', 'warning', 'The change introduces or extends recursion',
      `${p.newRecursion.map((r) => `${r.name} (${r.status})`).join(', ')}. Check the termination argument, depth limits and whether an existing traversal already does this.`,
      'an added function calls itself, or a changed function becomes recursive');
  }
  if (prodAdded >= 20 && testAdded === 0) {
    add('production-without-tests', 'warning', 'Production code grows without a regression test change',
      `${prodAdded} production line(s) added and ${testAdded} test line(s) added. Existing tests may cover it; say which, or add a test.`,
      'production additions >= 20 AND test additions == 0');
  }
  if (p.requirements.some((r) => r.category === 'error-handling') && testAdded === 0) {
    add('defensive-code-unproven', 'info', 'Defensive code is added without a test change',
      'Error handling or a defensive branch was added. Confirm whether the guarded case is part of the supported API contract and whether a test records it.',
      'a significant change is classed as error-handling AND no test lines are added');
  }
  if (p.requirements.length && p.requirements.every((r) => !r.mapped)) {
    add('requirements-unmapped', 'warning', 'No production change is mapped to a requirement yet',
      `${p.requirements.length} significant production change(s) have no stated purpose. Complete the requirements table before accepting the implementation.`,
      'every significant production change has mapped=false');
  }
  const patchPaths = p.patches.flatMap((x) => (x.parsed?.files || []).map((f) => f.path)).filter(Boolean);
  if (patchPaths.some((x) => /\.pcss\.css$/.test(x))) {
    const css = patchPaths.filter((x) => /\.css$/.test(x) && !/\.pcss\.css$/.test(x));
    if (!css.length) add('generated-css-missing', 'warning', 'A CSS source changed without its compiled file',
      'A .pcss.css file changed and no .css companion is in the patch. Core CI fails a merge request whose compiled CSS does not match its source.',
      'a .pcss.css path is in the patch AND no .css path is');
  }
  if (p.dependencies.composer.length || p.dependencies.npm.length || p.moduleDependencies.length || p.dependencies.libraries.length) {
    add('dependency-added', 'warning', 'The change adds a dependency',
      `${p.dependencies.composer.length} Composer, ${p.dependencies.npm.length} npm, ${p.moduleDependencies.length} module and ${p.dependencies.libraries.length} library addition(s). Each is a maintenance obligation.`,
      'a dependency manifest or module dependency gains an entry');
  }
  if (p.services.length || p.routes.length || p.libraries.length || p.newBehaviours.length) {
    add('new-public-surface', 'info', 'The change adds public surface',
      `${p.services.length} service(s), ${p.routes.length} route(s), ${p.libraries.length} library(ies), ${p.newBehaviours.length} behavior(s). Confirm each has a demonstrated consumer and a test.`,
      'a new service, route, library or JavaScript behavior is added');
  }
  if (p.renderProperties.length || p.templateVariables.length || p.twigMacros.length) {
    add('new-render-contract', 'warning', 'The change adds a render-array or template contract',
      `${p.renderProperties.length} render propert(ies), ${p.templateVariables.length} template variable(s), ${p.twigMacros.length} macro(s). A render key or template variable is relied on by themes and other modules; state its consumer, default and test.`,
      'a new # render key, Twig set variable or macro is added');
  }
  if (p.lines.production.removed >= 20 && testAdded === 0) {
    add('removal-without-test', 'info', 'A substantial removal has no test change',
      `${p.lines.production.removed} production line(s) removed. Check that existing tests cover the removed behaviour, or that the removal is intentional and recorded.`,
      'production removals >= 20 AND test additions == 0');
  }
  return out;
}
