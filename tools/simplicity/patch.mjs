// Parse and apply unified diffs without git, a checkout or a network.
//
// The Lab already has patch extraction (scripts/capture-patch.mjs), source comparison (tools/compare/diff.mjs) and
// test execution (scripts/try-tests.mjs). This module is the small, shared piece the simplicity profiler needs:
// turn a patch file into per-file hunks that can be counted, classified and replayed in memory so a changed
// function can be measured before and after. It does not replace git: when a hunk does not apply exactly, the
// caller is told and can fall back to counting the added lines only.
//
//   import { parsePatch, applyFile, classifyPath, patchStats } from './patch.mjs';
//
// Everything here is pure: no disk, no network, no environment variables.

const DEV_NULL = /^\/dev\/null$/;

/** Classify a repository path into a lab role and a language. */
export function classifyPath(file) {
  const path = String(file || '').replace(/^[ab]\//, '').replace(/\\/g, '/');
  const base = path.split('/').pop() || path;
  const lower = base.toLowerCase();
  const test = /(^|\/)tests?\//.test(path) || /(^|\/)test_modules\//.test(path) || /Test\.php$/.test(base)
    || /\.test\.(?:js|ts|mjs|cjs)$/.test(base) || /(^|\/)tests\/src\//.test(path);
  const docs = /\.(?:md|txt|rst|adoc)$/i.test(base) || /^docs\//.test(path) || /^CHANGELOG/.test(base);
  const generated = /\.min\.(?:js|css)$/i.test(base) || /(^|\/)(?:vendor|node_modules)\//.test(path)
    || /(^|\/)assets\/vendor\//.test(path) || /\.map$/.test(base);
  let type = 'other';
  if (/\.php$/.test(lower)) type = 'php';
  else if (/\.(?:module|inc|install|theme|profile|engine)$/.test(lower)) type = 'php';
  else if (/\.(?:js|mjs|cjs|ts)$/.test(lower)) type = 'js';
  else if (/\.twig$/.test(lower)) type = 'twig';
  else if (/\.pcss\.css$/.test(lower)) type = 'pcss';
  else if (/\.css$/.test(lower)) type = 'css';
  else if (/\.(?:yml|yaml)$/.test(lower)) type = 'yaml';
  else if (/\.json$/.test(lower)) type = 'json';
  else if (/\.(?:svg|png|jpe?g|gif|webp|avif|ico)$/.test(lower)) type = 'image';
  else if (/\.(?:woff2?|ttf|otf|eot)$/.test(lower)) type = 'font';
  else if (/\.(?:md|txt|rst)$/.test(lower)) type = 'text';
  let role = 'production';
  if (test) role = 'test';
  else if (docs) role = 'docs';
  else if (generated) role = 'generated';
  else if (['yaml', 'json'].includes(type)) role = 'config';
  else if (['css', 'pcss', 'image', 'font'].includes(type)) role = 'asset';
  return { path, base, type, role, test, docs, generated };
}

/** Is this path documentation, generated output or vendored code the profiler should never count as production? */
export function isProduction(path) {
  const { role } = classifyPath(path);
  return role === 'production';
}
export function isTest(path) { return classifyPath(path).role === 'test'; }

const HUNK = /^@@ -(\d+)(?:,(\d+))? \+(\d+)(?:,(\d+))? @@/;

/**
 * Parse a unified diff. Accepts `git diff` output and plain `diff -u` output.
 * Returns one record per file, with hunks in order and counted lines.
 * Binary, mode-only and rename-only entries are kept with their status and no hunks.
 */
export function parsePatch(text, { label = '' } = {}) {
  const lines = String(text || '').replace(/\r\n?/g, '\n').split('\n');
  const files = [];
  let current = null;
  let hunk = null;
  const finish = () => {
    if (!current) return;
    current.added = current.hunks.reduce((n, h) => n + h.lines.filter((l) => l.type === '+').length, 0);
    current.removed = current.hunks.reduce((n, h) => n + h.lines.filter((l) => l.type === '-').length, 0);
    current.context = current.hunks.reduce((n, h) => n + h.lines.filter((l) => l.type === ' ').length, 0);
    for (const h of current.hunks) {
      const oldCount = h.lines.filter((l) => l.type === ' ' || l.type === '-').length;
      const newCount = h.lines.filter((l) => l.type === ' ' || l.type === '+').length;
      if (oldCount !== h.oldLines || newCount !== h.newLines) current.warnings.push(`hunk @@ -${h.oldStart},${h.oldLines} +${h.newStart},${h.newLines} declares ${oldCount}/${newCount} lines`);
    }
    files.push(current);
    current = null; hunk = null;
  };
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    const git = line.match(/^diff --git a\/(.+?) b\/(.+)$/);
    if (git) {
      finish();
      current = { oldPath: git[1], newPath: git[2], status: 'modified', hunks: [], binary: false, label, warnings: [] };
      continue;
    }
    if (/^GIT binary patch$/.test(line) || /^Binary files .* differ$/.test(line)) {
      if (!current) current = { oldPath: '', newPath: '', status: 'modified', hunks: [], label };
      current.binary = true;
      continue;
    }
    if (/^rename from (.+)$/.test(line)) { if (!current) current = emptyFile(label); current.oldPath = RegExp.$1; current.status = 'renamed'; continue; }
    if (/^rename to (.+)$/.test(line)) { if (!current) current = emptyFile(label); current.newPath = RegExp.$1; current.status = 'renamed'; continue; }
    if (/^new file mode /i.test(line)) { if (!current) current = emptyFile(label); current.status = 'added'; continue; }
    if (/^deleted file mode /i.test(line)) { if (!current) current = emptyFile(label); current.status = 'deleted'; continue; }
    if (/^--- (?:a\/)?(.+?)(?:\t.*)?$/.test(line) && !/^--- \/dev\/null$/.test(line)) {
      if (!current) current = emptyFile(label);
      current.oldPath = RegExp.$1;
      continue;
    }
    if (/^--- \/dev\/null$/.test(line)) { if (!current) current = emptyFile(label); current.oldPath = '/dev/null'; current.status = 'added'; continue; }
    if (/^\+\+\+ (?:b\/)?(.+?)(?:\t.*)?$/.test(line) && !/^\+\+\+ \/dev\/null$/.test(line)) {
      if (!current) current = emptyFile(label);
      current.newPath = RegExp.$1;
      continue;
    }
    if (/^\+\+\+ \/dev\/null$/.test(line)) { if (!current) current = emptyFile(label); current.newPath = '/dev/null'; current.status = 'deleted'; continue; }
    const m = line.match(HUNK);
    if (m) {
      if (!current) current = emptyFile(label);
      hunk = {
        oldStart: Number(m[1]), oldLines: m[2] === undefined ? 1 : Number(m[2]),
        newStart: Number(m[3]), newLines: m[4] === undefined ? 1 : Number(m[4]),
        header: line, lines: [],
      };
      current.hunks.push(hunk);
      continue;
    }
    if (!hunk) continue;
    if (line.startsWith('\\')) { hunk.lines.push({ type: '\\', text: line.slice(1) }); continue; }
    if (line === '' && hunk.lines.length >= hunk.oldLines + hunk.newLines) continue;
    const type = line[0];
    if (type === '+' || type === '-' || type === ' ') hunk.lines.push({ type, text: line.slice(1) });
  }
  finish();
  for (const file of files) {
    if (file.oldPath === '/dev/null') file.status = 'added';
    if (file.newPath === '/dev/null') file.status = 'deleted';
    if (!file.hunks.length && file.status === 'modified' && !file.binary) file.status = 'metadata';
    file.path = file.status === 'deleted' ? file.oldPath : file.newPath;
    file.classification = classifyPath(file.path);
  }
  return files;
}

function emptyFile(label) {
  return { oldPath: '', newPath: '', status: 'modified', hunks: [], binary: false, label, warnings: [] };
}

/** All added/removed text lines from one parsed file, with their source line numbers. */
export function changedLines(file) {
  const added = [], removed = [];
  for (const hunk of file.hunks) {
    let oldLine = hunk.oldStart, newLine = hunk.newStart;
    for (const line of hunk.lines) {
      if (line.type === '+') { added.push({ line: newLine, text: line.text }); newLine++; }
      else if (line.type === '-') { removed.push({ line: oldLine, text: line.text }); oldLine++; }
      else if (line.type === ' ') { oldLine++; newLine++; }
    }
  }
  return { added, removed };
}

/** Count lines by role/type. */
export function patchStats(files) {
  const stats = { files: files.length, added: 0, removed: 0, byRole: {}, byType: {}, changedFiles: {} };
  for (const file of files) {
    stats.added += file.added; stats.removed += file.removed;
    const role = file.classification.role, type = file.classification.type;
    stats.byRole[role] = stats.byRole[role] || { added: 0, removed: 0, files: 0 };
    stats.byRole[role].added += file.added; stats.byRole[role].removed += file.removed; stats.byRole[role].files++;
    stats.byType[type] = stats.byType[type] || { added: 0, removed: 0, files: 0 };
    stats.byType[type].added += file.added; stats.byType[type].removed += file.removed; stats.byType[type].files++;
    stats.changedFiles[role] = (stats.changedFiles[role] || 0) + (file.added || file.removed ? 1 : 0);
  }
  return stats;
}

/**
 * Replay one parsed file against its base text.
 * Returns { text, applied, reason, hunks }. A hunk that does not match at its declared start is searched for
 * within a small window (git's default fuzz) and, if still not found, the replay stops and `applied` is false.
 * Callers must not treat a partial replay as the full candidate.
 */
export function applyFile(baseText, file, { fuzz = 20 } = {}) {
  if (file.status === 'deleted') return { text: '', applied: true, reason: null, hunks: file.hunks.length };
  if (file.status === 'added') return { text: file.hunks.flatMap((h) => h.lines.filter((l) => l.type === '+').map((l) => l.text)).join('\n') + (file.hunks.length ? '\n' : ''), applied: true, reason: null, hunks: file.hunks.length };
  if (file.binary) return { text: baseText, applied: false, reason: 'binary patch: no text to replay', hunks: 0 };
  const rawBase = String(baseText ?? '');
  const base = rawBase.replace(/\r\n?/g, '\n').split('\n');
  if (base.length && base[base.length - 1] === '') base.pop();
  const out = [];
  let noFinalNewline = false;
  let cursor = 0; // index in base
  let appliedHunks = 0;
  for (const hunk of file.hunks) {
    const want = Math.max(0, hunk.oldStart - 1);
    const body = hunk.lines.filter((l) => l.type !== '\\');
    const before = body.filter((l) => l.type !== '+').map((l) => l.text);
    const markerAt = hunk.lines.findIndex((l) => l.type === '\\' && /no newline/i.test(l.text));
    if (hunk === file.hunks[file.hunks.length - 1] && markerAt === hunk.lines.length - 1 && markerAt > 0 && hunk.lines[markerAt - 1]?.type !== '-') noFinalNewline = true;
    let at = Math.max(want, cursor);
    if (!matches(base, at, before)) {
      at = -1;
      for (let delta = 1; delta <= fuzz && at < 0; delta++) {
        for (const sign of [1, -1]) {
          const candidate = Math.max(want, cursor) + sign * delta;
          if (candidate >= cursor && matches(base, candidate, before)) { at = candidate; break; }
        }
      }
      if (at < 0) return { text: null, applied: false, reason: `hunk @@ -${hunk.oldStart},${hunk.oldLines} does not match the base at or near line ${hunk.oldStart}`, hunks: appliedHunks };
    }
    for (let i = cursor; i < at; i++) out.push(base[i]);
    let oldIndex = at;
    for (let li = 0; li < body.length; li++) {
      const line = body[li];
      if (line.type === ' ') { out.push(base[oldIndex]); oldIndex++; }
      else if (line.type === '-') { oldIndex++; }
      else if (line.type === '+') { out.push(line.text); }
    }
    cursor = oldIndex;
    appliedHunks++;
  }
  for (let i = cursor; i < base.length; i++) out.push(base[i]);
  const text = out.join('\n') + (out.length && !noFinalNewline ? '\n' : '');
  return { text, applied: true, reason: null, hunks: appliedHunks };
}

function matches(base, at, wanted) {
  if (at < 0 || at + wanted.length > base.length) return false;
  for (let i = 0; i < wanted.length; i++) if (base[at + i] !== wanted[i]) return false;
  return true;
}

/** Apply a stack of parsed patches to a map of path -> text. Missing base files are reported, not invented. */
export function applyStack(filesByPath, patches) {
  const problems = [];
  for (const parsed of patches) {
    for (const file of parsed.files) {
      const base = filesByPath.has(file.oldPath) ? filesByPath.get(file.oldPath) : null;
      if (base === null && file.status !== 'added' && file.status !== 'deleted') {
        problems.push({ path: file.path, reason: 'base file not available' });
        continue;
      }
      const result = applyFile(base ?? '', file);
      if (!result.applied) { problems.push({ path: file.path, reason: result.reason }); continue; }
      if (file.status === 'deleted') filesByPath.delete(file.path);
      else filesByPath.set(file.path, result.text);
    }
  }
  return problems;
}
