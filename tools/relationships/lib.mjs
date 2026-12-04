// Deterministic, read-only cross-issue graph prototype (E0 provenance + E2 file/hunk overlap).
// Pure functions only: no network, no model, no writes. The CLI in scripts/relationships.mjs does the I/O.
//   node --test tests/lab/relationships.test.mjs
import crypto from 'node:crypto';
import { STATUS, PRIORITY, CATEGORY } from '../compare/pack-prepare.mjs';

export const SCHEMA_VERSION = '0.1.0';
export const TOOL_VERSION = '0.2.0';
export const CLOSED_CODES = new Set([2, 3, 5, 6, 7, 17, 18]);

export const ASSERTION_TYPES = new Set([
  'similar_symptom', 'shared_barrier', 'shares_root_cause', 'shares_code_path', 'shares_component',
  'shares_api', 'overlaps_patch', 'compatible_with', 'conflicts_with', 'shares_test', 'depends_on',
  'partially_supersedes', 'supersedes', 'architecturally_coupled', 'historically_related', 'duplicate_of',
  'resolves', 'partially_resolves', 'regresses', 'independent_of',
  'explicitly_linked', 'references', 'parent_of', 'duplicate_status', 'modifies', 'tests', 'reproduces',
]);
export const STATUSES = new Set(['candidate', 'triaged', 'under_verification', 'supported', 'verified', 'contradicted', 'stale', 'retired']);
export const BANDS = new Set(['very_low', 'low', 'medium', 'medium_high', 'high']);
export const SCOPES = new Set(['issue', 'patch', 'code', 'test', 'standard', 'history']);
export const GRADES = new Set(['E0', 'E1', 'E2', 'E3', 'E4', 'E5']);

export const sha256 = (v) => crypto.createHash('sha256').update(Buffer.isBuffer(v) ? v : String(v)).digest('hex');
export const sha8 = (v) => sha256(v).slice(0, 8);
export const num = (v) => {
  const n = Number(v);
  return Number.isFinite(n) ? n : null;
};
export const typeLabel = (t) => String(t).replaceAll('_', ' ');

// Stable JSON for content addresses: object keys sorted, arrays kept in order.
export function canonical(v) {
  const walk = (x) => {
    if (Array.isArray(x)) return x.map(walk);
    if (x && typeof x === 'object') {
      const o = {};
      for (const k of Object.keys(x).sort()) o[k] = walk(x[k]);
      return o;
    }
    return x;
  };
  return JSON.stringify(walk(v));
}

export function makeEvidence(body) {
  const clean = { ...body };
  delete clean.id;
  return { id: `evidence:sha256:${sha256(canonical(clean))}`, ...clean };
}

export function parseDiff(text) {
  const files = new Map();
  let current = null;
  let insertions = 0;
  let deletions = 0;
  for (const line of String(text || '').split('\n')) {
    if (line.startsWith('+++ b/')) {
      const p = line.slice(6).trim();
      current = { path: p, ranges: [], hunks: [], added: 0, removed: 0 };
      files.set(p, current);
      continue;
    }
    if (line.startsWith('+++ ') && line.includes('/dev/null')) { current = null; continue; }
    if (!current) continue;
    const m = line.match(/^@@ -(\d+)(?:,(\d+))? \+(\d+)(?:,(\d+))? @@/);
    if (m) {
      const h = {
        oldStart: Number(m[1]),
        oldLines: m[2] === undefined ? 1 : Number(m[2]),
        newStart: Number(m[3]),
        newLines: m[4] === undefined ? 1 : Number(m[4]),
      };
      current.hunks.push(h);
      const end = h.newStart + Math.max(h.newLines, 1) - 1;
      current.ranges.push([h.newStart, end]);
      continue;
    }
    if (line.startsWith('+') && !line.startsWith('+++')) { current.added += 1; insertions += 1; }
    else if (line.startsWith('-') && !line.startsWith('---')) { current.removed += 1; deletions += 1; }
  }
  return { files: [...files.values()].sort((a, b) => a.path.localeCompare(b.path)), insertions, deletions };
}

export const isTestPath = (p) => /(^|\/)tests?\//i.test(p) || /Test\.php$/.test(p) || /\.test\.(mjs|js)$/.test(p);
export const isTestCodePath = (p) => /(Test\.php|\.test\.(mjs|js))$/i.test(p) || /(^|\/)tests\/src\/.*\.php$/i.test(p);
export const isCodePath = (p) => /\.(php|module|inc|install|theme|profile|engine|js|mjs|twig|css)$/i.test(p);

export function rangesOverlap(a, b) {
  return a[0] <= b[1] && b[0] <= a[1];
}

export function fileOverlap(diffA, diffB) {
  const b = new Map(diffB.files.map((f) => [f.path, f]));
  const source = [];
  const test = [];
  for (const f of diffA.files) {
    const g = b.get(f.path);
    if (!g) continue;
    const overlaps = [];
    for (const ra of f.ranges) {
      for (const rb of g.ranges) if (rangesOverlap(ra, rb)) overlaps.push({ a: ra, b: rb });
    }
    const rec = { path: f.path, ranges_a: f.ranges, ranges_b: g.ranges, overlaps };
    (isTestPath(f.path) ? test : source).push(rec);
  }
  return { source, test };
}

const statusLabel = (code, record) => record?.status || STATUS[code] || (code == null ? 'unknown' : `code ${code}`);
const labelled = (map, v) => {
  if (v == null || v === '') return 'unknown';
  if (map[v]) return map[v];
  return /^\d+$/.test(String(v)) ? `code ${v}` : String(v);
};
const priorityLabel = (v) => labelled(PRIORITY, v);
const categoryLabel = (v) => labelled(CATEGORY, v);

function issueNode(input, now) {
  const s = input.snapshot;
  const st = input.statusRecord;
  const code = num(s.node?.status ?? st?.statusCode);
  const title = st?.title || s.node?.title || `Issue ${input.nid}`;
  const statusMr = num(st?.mr?.iid);
  const snapshotMr = num(s.mr?.iid);
  return {
    id: `issue:${input.nid}`,
    type: 'issue',
    project: 'drupal-core',
    label: `#${input.nid} ${title}`.trim(),
    url: s.url || st?.url || `https://www.drupal.org/project/drupal/issues/${input.nid}`,
    revision: { kind: 'issue-snapshot', id: s.fetchedAt || now, sha256: input.snapshotSha },
    attrs: {
      title,
      status: statusLabel(code, st),
      status_code: code,
      component: st?.component || s.node?.component || null,
      priority: priorityLabel(st?.priority ?? s.node?.priority),
      category: categoryLabel(st?.category ?? s.node?.category),
      tags: Array.isArray(st?.tags) ? st.tags : [],
      version: s.node?.version || st?.version || null,
      comments: Array.isArray(s.comments) ? s.comments.length : 0,
      related_count: Array.isArray(s.related) ? s.related.length : 0,
      duplicate_target_unresolved: code === 3,
      patch_id: input.patchId || null,
      mr_iid: snapshotMr,
      status_mr_iid: statusMr,
      snapshot_mr_iid: snapshotMr,
      mr_mismatch: statusMr != null && snapshotMr != null && statusMr !== snapshotMr,
      snapshot_fetched_at: s.fetchedAt || null,
    },
  };
}

function emptyGraph(now) {
  return { schema_version: SCHEMA_VERSION, project: 'drupal-core', generated_at: now, generated_by: `scripts/relationships.mjs ${TOOL_VERSION}`, nodes: [], assertions: [], evidence: [] };
}


// ---- Lightweight PHP symbol parser (prototype) ---------------------------------
// This is not a full PHP parser. It removes comments and strings, then finds class-like
// declarations, methods and their line ranges. Enough to answer "which method did this
// hunk change?" and "does one patch change a class another patch extends?".

const blank = (s) => s.replace(/[^\n]/g, ' ');

export function sanitizePhp(text) {
  let out = '';
  let i = 0;
  const n = text.length;
  while (i < n) {
    const c = text[i];
    const d = text[i + 1];
    if (c === '/' && d === '/') {
      let j = text.indexOf('\n', i);
      if (j < 0) j = n;
      out += blank(text.slice(i, j));
      i = j;
    } else if (c === '#' && d !== '[') {
      let j = text.indexOf('\n', i);
      if (j < 0) j = n;
      out += blank(text.slice(i, j));
      i = j;
    } else if (c === '/' && d === '*') {
      const j = text.indexOf('*/', i + 2);
      const end = j < 0 ? n : j + 2;
      out += blank(text.slice(i, end));
      i = end;
    } else if (c === '<<<' && /^<<<['"]?[A-Za-z_]\w*['"]?\r?\n/.test(text.slice(i))) {
      const m = text.slice(i).match(/^<<<['"]?([A-Za-z_]\w*)['"]?\r?\n/);
      const close = m ? text.indexOf(`\n${m[1]}`, i) : -1;
      const end = close < 0 ? n : close + m[1].length + 1;
      out += blank(text.slice(i, end));
      i = end;
    } else if (c === "'" || c === '"') {
      let j = i + 1;
      while (j < n) {
        if (text[j] === '\\') j += 2;
        else if (text[j] === c) { j += 1; break; }
        else j += 1;
      }
      out += blank(text.slice(i, j));
      i = j;
    } else {
      out += c;
      i += 1;
    }
  }
  return out;
}

function blockEnd(lines, start) {
  let depth = 0;
  let seen = false;
  for (let i = start; i < lines.length; i += 1) {
    for (const c of lines[i]) {
      if (c === '{') { depth += 1; seen = true; }
      else if (c === '}') {
        depth -= 1;
        if (seen && depth === 0) return i;
      }
    }
    if (!seen && i > start + 3) return start;
  }
  return start;
}

export function parsePhpFile(text) {
  const lines = sanitizePhp(String(text || '')).split('\n');
  let namespace = '';
  const uses = {};
  const classes = [];
  for (let i = 0; i < lines.length; i += 1) {
    const line = lines[i];
    const ns = line.match(/^\s*namespace\s+([\\\w]+)\s*;/);
    if (ns) { namespace = ns[1]; continue; }
    const use = line.match(/^\s*use\s+([\\\w]+)(?:\s+as\s+(\w+))?\s*;/);
    if (use && !/^\s*use\s+(function|const)\b/.test(line)) {
      const fqn = use[1].replace(/^\\/, '');
      uses[use[2] || fqn.split('\\').pop()] = fqn;
      continue;
    }
    const cm = line.match(/^\s*(?:(?:abstract|final|readonly)\s+)*(class|interface|trait|enum)\s+(\w+)(?:\s+extends\s+([\\\w]+))?/);
    if (!cm) continue;
    const end = blockEnd(lines, i);
    const name = cm[2];
    const parent = cm[3] || null;
    const parentFqn = parent
      ? (parent.includes('\\') ? parent.replace(/^\\/, '') : (uses[parent] || (namespace ? `${namespace}\\${parent}` : parent)))
      : null;
    const fqn = namespace ? `${namespace}\\${name}` : name;
    const methods = [];
    for (let j = i; j <= end; j += 1) {
      const mm = lines[j].match(/^\s*(?:(?:public|protected|private|static|abstract|final)\s+)*function\s+&?(\w+)\s*\(/);
      if (!mm) continue;
      methods.push({ name: mm[1], fqn: `${fqn}::${mm[1]}`, start: j + 1, end: blockEnd(lines, j) + 1 });
    }
    classes.push({ kind: cm[1], name, fqn, parent, parent_fqn: parentFqn, start: i + 1, end: end + 1, methods });
    i = end;
  }
  return { namespace, uses, classes };
}

export function symbolAt(parsed, start, end) {
  const candidates = [];
  for (const c of parsed.classes) {
    if (start < c.start || end > c.end) continue;
    for (const m of c.methods) {
      if (start >= m.start && end <= m.end) candidates.push({ span: m.end - m.start, kind: 'method', fqn: m.fqn, label: m.fqn, file: null });
    }
    candidates.push({ span: c.end - c.start, kind: c.kind, fqn: c.fqn, label: c.fqn, file: null });
  }
  candidates.sort((a, b) => a.span - b.span);
  return candidates[0] || null;
}

export function classPath(fqn) {
  if (!fqn || typeof fqn !== 'string') return null;
  const p = fqn.replace(/^\\/, '').split('\\');
  if (p[0] !== 'Drupal' || !p[1]) return null;
  if (p[1] === 'Core') return `core/lib/${p.join('/')}.php`;
  if (p[1] === 'Tests') return `core/tests/${p.join('/')}.php`;
  return `core/modules/${p[1]}/src/${p.slice(2).join('/')}.php`;
}

export function buildGraph(inputs, { now = new Date().toISOString(), readFile = null, symbolSource = null } = {}) {
  const graph = emptyGraph(now);
  const nodes = new Map();
  const evidence = new Map();
  const assertions = new Map();
  const byNid = new Map(inputs.map((x) => [String(x.nid), x]));
  const patches = [];

  const addNode = (n) => { if (!nodes.has(n.id)) nodes.set(n.id, n); };
  const addEvidence = (body) => { const e = makeEvidence(body); evidence.set(e.id, e); return e.id; };
  const addAssertion = (a) => {
    if (!a.subject || !a.object || a.subject === a.object) return;
    let subject = a.subject;
    let object = a.object;
    if (a.direction === 'symmetric' && subject > object) [subject, object] = [object, subject];
    const merge = (old, add) => {
      old.evidence = [...new Set([...old.evidence, ...add.evidence])];
      old.reason_codes = [...new Set([...old.reason_codes, ...add.reason_codes])];
      old.independent_evidence_count = old.evidence.length;
      if (add.confidence > old.confidence) {
        old.status = add.status; old.confidence = add.confidence; old.confidence_band = add.confidence_band;
        old.confidence_basis = add.confidence_basis; old.explanation = add.explanation;
      }
    };
    // A parent link recorded from both sides is one fact, whichever issue was read first.
    if (a.type === 'parent_of') {
      const reverse = assertions.get(`parent_of|${a.object}|${a.subject}|${a.scope}`);
      if (reverse) { merge(reverse, a); return; }
    }
    const key = `${a.type}|${subject}|${object}|${a.scope}`;
    if (assertions.has(key)) { merge(assertions.get(key), a); return; }
    assertions.set(key, {
      id: `rel:${a.type}:${sha256(key).slice(0, 16)}`,
      type: a.type,
      subject,
      object,
      direction: a.direction,
      scope: a.scope,
      status: a.status,
      confidence: a.confidence,
      confidence_band: a.confidence_band,
      confidence_basis: a.confidence_basis,
      reason_codes: [...new Set(a.reason_codes || [])],
      explanation: a.explanation,
      evidence: [...new Set(a.evidence || [])],
      counter_evidence: [],
      missing_evidence: a.missing_evidence || [],
      assumptions: a.assumptions || [],
      independent_evidence_count: new Set(a.evidence || []).size,
      discovery: { method: `relationships-prototype/${TOOL_VERSION}`, at: now, source: 'cached issue snapshots (no network)' },
      validity: {
        valid_from: now,
        last_verified_at: null,
        revalidate_on: a.revalidate_on || ['issue snapshot change', 'patch head change'],
        superseded_by: null,
      },
      review: { status: 'unreviewed', reviewers: [], reviewed_at: null, decision: null, note: null, conflicts: [] },
      derivation: null,
    });
  };

  // First pass: issue nodes, patch nodes, diff evidence and modifies edges.
  for (const input of inputs) {
    const s = input.snapshot;
    const st = input.statusRecord;
    if (!s || !s.node) continue;
    const nid = String(input.nid);
    const code = num(s.node?.status ?? st?.statusCode);
    const issueNodeRec = issueNode({ ...input, nid }, now);
    addNode(issueNodeRec);

    const relatedPayload = (s.related || []).map((r) => ({ nid: String(r.nid), how: Array.isArray(r.how) ? r.how : [] }));
    const metaEvidence = addEvidence({
      grade: 'E0',
      type: 'metadata_link',
      method: 'cached-snapshot/v1',
      produced_at: now,
      producer: { tool: 'scripts/relationships.mjs', version: TOOL_VERSION, operator: 'script' },
      source: { url: issueNodeRec.url, revision: `snapshot ${s.fetchedAt || 'unknown'}`, sha256: input.snapshotSha },
      summary: `Snapshot of #${nid}: status ${issueNodeRec.attrs.status}, component ${issueNodeRec.attrs.component || 'unknown'}, ${relatedPayload.length} related items.`,
      payload: { status_code: code, component: issueNodeRec.attrs.component, related: relatedPayload, comments: (s.comments || []).length },
      limitations: ['Provenance only: a tracker link or a mention does not establish a technical relationship.'],
    });

    const diffText = s.diff?.text || '';
    if (diffText) {
      const parsed = parseDiff(diffText);
      const diffSha = sha256(diffText);
      const mr = s.mr || null;
      const patchId = mr?.iid && mr?.sha
        ? `patch:mr!${mr.iid}@${String(mr.sha).slice(0, 8)}`
        : `patch:issue-${nid}@${diffSha.slice(0, 8)}`;
      const patchLabel = mr?.iid ? `MR !${mr.iid} diff at ${String(mr.sha).slice(0, 8)}` : `Issue #${nid} diff at ${diffSha.slice(0, 8)}`;
      const patchUrl = mr?.url ? `${mr.url}.diff` : issueNodeRec.url;
      addNode({
        id: patchId,
        type: 'patch',
        project: 'drupal-core',
        label: patchLabel,
        url: patchUrl,
        revision: { kind: 'git', id: mr?.sha || diffSha, sha256: diffSha, base: mr?.target_branch || null },
        attrs: { issue: `issue:${nid}`, mr_iid: mr?.iid ?? null, branch: mr?.branch || null, state: mr?.state || null, files_changed: parsed.files.length, insertions: parsed.insertions, deletions: parsed.deletions },
      });
      if (mr?.iid) {
        addNode({
          id: `mr:drupal!${mr.iid}`,
          type: 'mr',
          project: 'drupal-core',
          label: `MR !${mr.iid} (${mr.branch || 'unknown branch'})`,
          url: mr.url || null,
          revision: { kind: 'git', id: mr.sha || null },
          attrs: { iid: mr.iid, state: mr.state || null, branch: mr.branch || null, target_branch: mr.target_branch || null, draft: !!mr.draft },
        });
      }
      const diffEvidence = addEvidence({
        grade: 'E2',
        type: 'code_overlap',
        method: 'diff-parse/v1',
        produced_at: now,
        producer: { tool: 'scripts/relationships.mjs', version: TOOL_VERSION, operator: 'script' },
        source: { url: patchUrl, revision: mr?.sha || diffSha, sha256: diffSha },
        summary: `${patchLabel}: ${parsed.files.length} files, ${parsed.insertions} insertions, ${parsed.deletions} deletions.`,
        payload: { files: parsed.files.map((f) => ({ path: f.path, ranges: f.ranges, hunks: f.hunks, test: isTestPath(f.path), added: f.added, removed: f.removed })), insertions: parsed.insertions, deletions: parsed.deletions },
        limitations: ['Line ranges are from the diff, not resolved against a pinned file blob.'],
      });
      const symbols = new Map();
      const testSymbols = new Set();
      const classes = [];
      for (const f of parsed.files) {
        addNode({
          id: `file:${f.path}`,
          type: 'file',
          project: 'drupal-core',
          label: f.path,
          attrs: { path: f.path, test: isTestPath(f.path), revision_note: 'file content not pinned in this prototype' },
        });
        addAssertion({
          type: 'modifies',
          subject: patchId,
          object: `file:${f.path}`,
          direction: 'subject_to_object',
          scope: 'code',
          status: 'supported',
          confidence: 0.9,
          confidence_band: 'high',
          confidence_basis: 'The diff names the file and its changed line ranges; the file content itself is not pinned.',
          reason_codes: [],
          explanation: `${patchLabel} changes ${f.path} (${f.ranges.length} hunk${f.ranges.length === 1 ? '' : 's'}).`,
          evidence: [diffEvidence],
          missing_evidence: ['file blob revision'],
          revalidate_on: ['patch head change'],
        });
        if (readFile && /\.php$/i.test(f.path)) {
          let parsedPhp = null;
          try { const text = readFile(f.path); if (text) parsedPhp = parsePhpFile(text); } catch { parsedPhp = null; }
          if (parsedPhp) {
            for (const c of parsedPhp.classes) {
              classes.push({ ...c, file: f.path });
              addNode({
                id: `symbol:${c.fqn}`,
                type: 'symbol',
                project: 'drupal-core',
                label: c.fqn,
                attrs: { kind: c.kind, fqn: c.fqn, file: f.path, parent_fqn: c.parent_fqn },
              });
            }
            for (const h of f.hunks) {
              const start = h.newStart;
              const end = start + Math.max(h.newLines, 1) - 1;
              if (start < 1) continue;
              const sym = symbolAt(parsedPhp, start, end);
              if (!sym) continue;
              const rec = { ...sym, file: f.path };
              symbols.set(sym.fqn, rec);
              if (isTestCodePath(f.path)) testSymbols.add(sym.fqn);
            }
          }
        }
      }
      let symbolEvidence = null;
      if (symbols.size) {
        symbolEvidence = addEvidence({
          grade: 'E2',
          type: 'code_structure',
          method: 'php-symbols/v1',
          produced_at: now,
          producer: { tool: 'scripts/relationships.mjs', version: TOOL_VERSION, operator: 'script' },
          source: { url: patchUrl, revision: mr?.sha || diffSha, sha256: diffSha },
          summary: `${patchLabel}: ${symbols.size} changed symbols resolved from ${symbolSource || 'the checkout'}.`,
          payload: {
            symbol_source: symbolSource || null,
            symbols: [...symbols.values()],
            classes: classes.map((c) => ({ fqn: c.fqn, kind: c.kind, parent_fqn: c.parent_fqn, file: c.file })),
          },
          limitations: ['Line ranges are resolved against a baseline checkout, not the exact patch base.', 'A method mapping is not a call-path proof.'],
        });
        for (const sym of symbols.values()) {
          addNode({
            id: `symbol:${sym.fqn}`,
            type: 'symbol',
            project: 'drupal-core',
            label: sym.fqn,
            attrs: { kind: sym.kind, fqn: sym.fqn, file: sym.file, class_fqn: sym.fqn.includes('::') ? sym.fqn.split('::')[0] : null },
          });
          addAssertion({
            type: 'modifies',
            subject: patchId,
            object: `symbol:${sym.fqn}`,
            direction: 'subject_to_object',
            scope: 'code',
            status: 'supported',
            confidence: 0.85,
            confidence_band: 'high',
            confidence_basis: 'The changed line range resolves to this symbol in the baseline checkout.',
            reason_codes: [],
            explanation: `${patchLabel} changes ${sym.fqn}.`,
            evidence: [symbolEvidence],
            missing_evidence: ['patch-base symbol verification'],
            revalidate_on: ['patch head change', 'checkout change'],
          });
        }
      }
      patches.push({ patchId, issue: `issue:${nid}`, label: patchLabel, parsed, diffEvidence, diffSha, url: patchUrl, files: new Set(parsed.files.map((f) => f.path)), symbols, testSymbols, classes, symbolEvidence });
      issueNodeRec.attrs.patch_id = patchId;
      issueNodeRec.attrs.mr_iid = mr?.iid ?? null;
    }

    // Provenance from the tracker's related list.
    for (const r of s.related || []) {
      const other = String(r.nid);
      if (!byNid.has(other)) continue;
      const how = Array.isArray(r.how) ? r.how : [];
      const hasExact = (x) => how.includes(x);
      const hasPrefix = (x) => how.some((h) => h.startsWith(x));
      if (hasExact('parent')) {
        addAssertion({
          type: 'parent_of', subject: `issue:${other}`, object: `issue:${nid}`, direction: 'subject_to_object', scope: 'issue',
          status: 'supported', confidence: 0.95, confidence_band: 'high',
          confidence_basis: `The tracker records #${other} as the parent of #${nid}.`,
          reason_codes: ['explicit_parent'],
          explanation: `The tracker records #${other} as the parent of #${nid}.`,
          evidence: [metaEvidence], missing_evidence: [], revalidate_on: ['issue snapshot change', 'related field change'],
        });
      }
      if (hasPrefix('child (names this issue as its parent)')) {
        addAssertion({
          type: 'parent_of', subject: `issue:${nid}`, object: `issue:${other}`, direction: 'subject_to_object', scope: 'issue',
          status: 'supported', confidence: 0.95, confidence_band: 'high',
          confidence_basis: `#${other} names #${nid} as its parent.`,
          reason_codes: ['explicit_parent'],
          explanation: `#${other} names #${nid} as its parent in the tracker.`,
          evidence: [metaEvidence], missing_evidence: [], revalidate_on: ['issue snapshot change', 'related field change'],
        });
      }
      if (hasExact('related') || hasPrefix('lists this issue as related')) {
        addAssertion({
          type: 'explicitly_linked', subject: `issue:${nid}`, object: `issue:${other}`, direction: 'symmetric', scope: 'issue',
          status: 'supported', confidence: 0.95, confidence_band: 'high',
          confidence_basis: 'The tracker records a related link; it does not type the relationship.',
          reason_codes: ['explicit_related'],
          explanation: `The tracker lists #${nid} and #${other} as related.`,
          evidence: [metaEvidence], missing_evidence: ['technical evidence for any specific relationship type'], revalidate_on: ['issue snapshot change', 'related field change'],
        });
      }
      if (hasPrefix('mentioned')) {
        addAssertion({
          type: 'references', subject: `issue:${nid}`, object: `issue:${other}`, direction: 'subject_to_object', scope: 'issue',
          status: 'supported', confidence: 0.9, confidence_band: 'high',
          confidence_basis: 'The mention is in the tracker text; it is not a technical claim.',
          reason_codes: ['comment_mention'],
          explanation: `The tracker records "${how.filter((h) => h.includes('mentioned')).join('; ')}" for #${other} on #${nid}.`,
          evidence: [metaEvidence], missing_evidence: ['technical evidence for any relationship'], revalidate_on: ['issue snapshot change', 'comment set change'],
        });
      }
    }

    // Comment references (`#123`) are directional and cite the comment.
    for (const [i, c] of (s.comments || []).entries()) {
      const refs = [...new Set([...String(c.text || '').matchAll(/(?:^|[^\w&/])#(\d{4,8})\b/g)].map((m) => m[1]))]
        .filter((x) => byNid.has(x) && x !== nid);
      if (!refs.length) continue;
      const n = c.n ?? (i + 1);
      const commentEvidence = addEvidence({
        grade: 'E0',
        type: 'comment_reference',
        method: 'comment-index/refs',
        produced_at: now,
        producer: { tool: 'scripts/relationships.mjs', version: TOOL_VERSION, operator: 'script' },
        source: { url: issueNodeRec.url, revision: `comment ${n}`, sha256: c.sha8 || sha256(String(c.text || '')) },
        summary: `Comment ${n} of #${nid} references ${refs.map((x) => `#${x}`).join(', ')}.`,
        payload: { comment: n, refs },
        limitations: ['The example records the ordinal comment number, not the drupal.org comment id.', 'A mention does not establish a technical relationship.'],
      });
      for (const ref of refs) {
        addAssertion({
          type: 'references', subject: `issue:${nid}`, object: `issue:${ref}`, direction: 'subject_to_object', scope: 'issue',
          status: 'supported', confidence: 0.9, confidence_band: 'high',
          confidence_basis: `Comment ${n} names #${ref}; this is provenance, not a technical finding.`,
          reason_codes: ['comment_mention'],
          explanation: `Comment ${n} of #${nid} references #${ref}.`,
          evidence: [commentEvidence], missing_evidence: ['technical evidence for any relationship'], revalidate_on: ['comment set change'],
        });
      }
    }
  }

  // Second pass: patch-pair overlap.
  for (let i = 0; i < patches.length; i += 1) {
    for (let j = i + 1; j < patches.length; j += 1) {
      const a = patches[i];
      const b = patches[j];
      const overlap = fileOverlap(a.parsed, b.parsed);
      const sourceRelevant = overlap.source.filter((f) => f.overlaps.length || isCodePath(f.path));
      const testRelevant = overlap.test.filter((f) => isTestCodePath(f.path));
      const aSymbols = [...(a.symbols || new Map()).keys()].filter((x) => !a.testSymbols?.has(x));
      const bSymbols = new Set([...(b.symbols || new Map()).keys()].filter((x) => !b.testSymbols?.has(x)));
      const sharedSymbols = aSymbols.filter((x) => bSymbols.has(x));
      const sharedTests = [...(a.testSymbols || [])].filter((x) => b.testSymbols?.has(x));
      if (!sourceRelevant.length && !testRelevant.length && !sharedSymbols.length && !sharedTests.length) continue;
      const range = sourceRelevant.some((f) => f.overlaps.length);
      const ev = addEvidence({
        grade: 'E2',
        type: 'code_overlap',
        method: 'hunk-overlap/v1',
        produced_at: now,
        producer: { tool: 'scripts/relationships.mjs', version: TOOL_VERSION, operator: 'script' },
        source: { url: a.url, revision: `${a.diffSha} vs ${b.diffSha}`, sha256: sha256(`${a.diffSha}|${b.diffSha}`) },
        summary: range
          ? `Both patches change overlapping lines in ${sourceRelevant.filter((f) => f.overlaps.length).map((f) => f.path).join(', ')}.`
          : `Both patches change ${sourceRelevant.map((f) => f.path).join(', ') || 'the same test file'}, but not the same lines.`,
        payload: { patches: [a.patchId, b.patchId], source: sourceRelevant, test: testRelevant },
        limitations: ['File/hunk overlap is not behavioural compatibility.', 'Line ranges are from each diff, not necessarily the same base commit.', 'Symbol mapping, when present, is reported separately.'],
      });
      let symbolEvidence = null;
      if (sharedSymbols.length || sharedTests.length) {
        symbolEvidence = addEvidence({
          grade: 'E2', type: 'code_structure', method: 'symbol-overlap/v1', produced_at: now,
          producer: { tool: 'scripts/relationships.mjs', version: TOOL_VERSION, operator: 'script' },
          source: { url: a.url, revision: `${a.diffSha} vs ${b.diffSha}`, sha256: sha256(`${a.diffSha}|${b.diffSha}`) },
          summary: sharedSymbols.length
            ? `Both patches change ${sharedSymbols.join(', ')}.`
            : `Both patches change the same test method${sharedTests.length === 1 ? '' : 's'}: ${sharedTests.join(', ')}.`,
          payload: { patches: [a.patchId, b.patchId], shared_symbols: sharedSymbols, shared_test_symbols: sharedTests, symbol_source: symbolSource || null },
          limitations: ['A shared symbol is not a shared cause or a proven behaviour.', 'Symbol line ranges are resolved against a baseline checkout, not necessarily each patch base.'],
        });
      }
      if (sourceRelevant.length) {
        addAssertion({
          type: 'overlaps_patch', subject: a.patchId, object: b.patchId, direction: 'symmetric', scope: 'patch',
          status: range ? 'supported' : 'candidate',
          confidence: range ? 0.55 : 0.3,
          confidence_band: range ? 'medium' : 'low',
          confidence_basis: range
            ? 'The diffs change the same source file and at least one overlapping line range.'
            : 'The diffs change the same source file, but no overlapping line range.',
          reason_codes: range ? ['same_file', 'same_hunk_range'] : ['same_file'],
          explanation: range
            ? `Both patches change overlapping lines in ${sourceRelevant.filter((f) => f.overlaps.length).map((f) => f.path).join(', ')}.`
            : `Both patches change ${sourceRelevant.map((f) => f.path).join(', ')}, but not the same lines.`,
          evidence: [ev],
          missing_evidence: range ? ['combined application', 'combined behavioural run', 'symbol-level confirmation'] : ['same hunk or symbol', 'behavioural run'],
          revalidate_on: ['patch head change', 'core base change'],
        });
      }
      if (testRelevant.length) {
        addAssertion({
          type: 'shares_test', subject: a.patchId, object: b.patchId, direction: 'symmetric', scope: 'test',
          status: 'candidate', confidence: 0.3, confidence_band: 'low',
          confidence_basis: 'Both diffs change the same test file; the methods may differ.',
          reason_codes: ['same_test_file'],
          explanation: `Both patches change ${testRelevant.map((f) => f.path).join(', ')}. A shared test file is not a shared test.`,
          evidence: [ev], missing_evidence: ['same test method', 'shared scenario'], revalidate_on: ['patch head change'],
        });
      }
      if (sharedSymbols.length) {
        addAssertion({
          type: 'overlaps_patch', subject: a.patchId, object: b.patchId, direction: 'symmetric', scope: 'patch',
          status: 'supported', confidence: 0.68, confidence_band: 'medium',
          confidence_basis: 'Both patches change at least one of the same PHP methods/classes.',
          reason_codes: ['same_symbol'],
          explanation: `Both patches change ${sharedSymbols.join(', ')}.`,
          evidence: [symbolEvidence],
          missing_evidence: ['combined application', 'behavioural run'],
          revalidate_on: ['patch head change', 'core base change', 'checkout change'],
        });
      }
      if (sharedTests.length) {
        addAssertion({
          type: 'shares_test', subject: a.patchId, object: b.patchId, direction: 'symmetric', scope: 'test',
          status: 'supported', confidence: 0.6, confidence_band: 'medium',
          confidence_basis: 'Both patches change the same test method.',
          reason_codes: ['same_test_method'],
          explanation: `Both patches change ${sharedTests.join(', ')}.`,
          evidence: [symbolEvidence],
          missing_evidence: ['a shared scenario that asserts the same behaviour'],
          revalidate_on: ['patch head change', 'checkout change'],
        });
      }
    }
  }

  // Architectural coupling: a patch changes a child class another patch's parent.
  for (const a of patches) {
    for (const b of patches) {
      if (a === b) continue;
      for (const c of a.classes || []) {
        if (!c.parent_fqn) continue;
        const parentPath = classPath(c.parent_fqn);
        if (!parentPath) continue;
        const parentChanged = b.files?.has(parentPath) || (b.classes || []).some((x) => x.fqn === c.parent_fqn);
        if (!parentChanged) continue;
        const couplingEvidence = addEvidence({
          grade: 'E2', type: 'code_structure', method: 'inheritance/v1', produced_at: now,
          producer: { tool: 'scripts/relationships.mjs', version: TOOL_VERSION, operator: 'script' },
          source: { url: a.url, revision: a.diffSha, sha256: a.diffSha },
          summary: `${a.label} changes ${c.fqn}, which extends ${c.parent_fqn}; ${b.label} changes the parent.`,
          payload: { child: c.fqn, parent: c.parent_fqn, parent_file: parentPath, child_patch: a.patchId, parent_patch: b.patchId, symbol_source: symbolSource || null },
          limitations: ['Inheritance creates potential coupling, not a proven behaviour change.', 'No call-path or behavioural run.'],
        });
        addAssertion({
          type: 'architecturally_coupled', subject: a.patchId, object: b.patchId, direction: 'symmetric', scope: 'code',
          status: 'supported', confidence: 0.6, confidence_band: 'medium',
          confidence_basis: 'A changed class extends a class/file changed by the other patch.',
          reason_codes: ['shared_inheritance'],
          explanation: `${c.fqn} extends ${c.parent_fqn}; ${b.label} changes the parent.`,
          evidence: [couplingEvidence],
          missing_evidence: ['behavioural run', 'call-path proof'],
          revalidate_on: ['patch head change', 'core base change', 'checkout change'],
        });
      }
    }
  }

  graph.nodes = [...nodes.values()].sort((a, b) => a.id.localeCompare(b.id));
  graph.evidence = [...evidence.values()].sort((a, b) => a.id.localeCompare(b.id));
  graph.assertions = [...assertions.values()].sort((a, b) => a.id.localeCompare(b.id));
  return graph;
}

export function issueBundle(graph, nid) {
  const issueId = `issue:${nid}`;
  const issue = graph.nodes.find((n) => n.id === issueId);
  if (!issue) return null;
  const patchIds = new Set(graph.assertions
    .filter((a) => a.type === 'modifies' && a.subject.startsWith('patch:'))
    .filter((a) => graph.nodes.find((n) => n.id === a.subject)?.attrs?.issue === issueId)
    .map((a) => a.subject));
  const as = graph.assertions.filter((a) => a.subject === issueId || a.object === issueId || patchIds.has(a.subject) || patchIds.has(a.object));
  const ids = new Set([issueId, ...patchIds]);
  for (const a of as) { ids.add(a.subject); ids.add(a.object); }
  const evidenceIds = new Set(as.flatMap((a) => a.evidence));
  return {
    issue,
    nodes: graph.nodes.filter((n) => ids.has(n.id)),
    assertions: as,
    evidence: graph.evidence.filter((e) => evidenceIds.has(e.id)),
    truncated: false,
  };
}

const md = (s) => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/\|/g, '\\|').replace(/\s+/g, ' ').trim();

export function renderIssueReport(graph, nid) {
  const b = issueBundle(graph, nid);
  if (!b) return null;
  const { issue, assertions, evidence } = b;
  const attrs = issue.attrs || {};
  const tracker = assertions.filter((a) => ['explicitly_linked', 'parent_of', 'references'].includes(a.type));
  const code = assertions.filter((a) => ['overlaps_patch', 'shares_test'].includes(a.type));
  const architecture = assertions.filter((a) => a.type === 'architecturally_coupled');
  const symbolMods = assertions.filter((a) => a.type === 'modifies' && a.object.startsWith('symbol:'));
  const files = assertions.filter((a) => a.type === 'modifies' && a.object.startsWith('file:'));
  const L = [];
  L.push(`# Relationships for #${nid}`, '');
  L.push(`**Status:** ${md(attrs.status)} | **Component:** ${md(attrs.component || 'unknown')} | **Priority:** ${md(attrs.priority || 'unknown')}`, '');
  if (attrs.patch_id) L.push(`**Patch:** \`${attrs.patch_id}\``, '');
  L.push(`_Generated ${graph.generated_at} from cached public metadata, diffs and a baseline checkout. Provenance, code structure and inheritance only; no behavioural run, no model._`, '');
  if (attrs.duplicate_target_unresolved) {
    L.push('> **Duplicate status, target unresolved.** The tracker says this issue is a duplicate, but the fetched data does not record the canonical issue. No duplicate edge was created.', '');
  }
  if (attrs.mr_mismatch) {
    L.push(`> **Snapshot/status mismatch.** status.json says MR !${attrs.status_mr_iid}, but this report uses snapshot MR !${attrs.snapshot_mr_iid}. The result is for the snapshot, not the status record.`, '');
  }
  const bandRank = { very_low: 0, low: 1, medium: 2, medium_high: 3, high: 4 };
  const statusRank = { candidate: 0, triaged: 1, under_verification: 2, supported: 3, verified: 4, contradicted: 5, stale: 6, retired: 7 };
  const grouped = (items) => {
    const m = new Map();
    for (const a of items) {
      const own = new Set([`issue:${nid}`, attrs.patch_id].filter(Boolean));
      const otherId = own.has(a.subject) ? a.object : a.subject;
      if (!m.has(otherId)) m.set(otherId, { id: otherId, types: new Set(), why: new Set(), bands: new Set(), statuses: new Set() });
      const g = m.get(otherId);
      g.types.add(a.type); g.why.add(a.explanation); g.bands.add(a.confidence_band); g.statuses.add(a.status);
    }
    return [...m.values()].map((g) => ({
      ...g,
      type: [...g.types].map(typeLabel).join(', '),
      why: [...g.why].map((x) => x.replace(/\.$/, '')).join('; ') + '.',
      band: [...g.bands].sort((x, y) => bandRank[y] - bandRank[x])[0],
      status: [...g.statuses].sort((x, y) => statusRank[y] - statusRank[x])[0],
    }));
  };
  const trackerRows = grouped(tracker);
  const codeRows = grouped(code);
  L.push(`## Tracker links (${trackerRows.length} issue${trackerRows.length === 1 ? '' : 's'})`, '');
  if (!trackerRows.length) L.push('_No parent, related or mention link to an issue in this snapshot set._', '');
  else {
    L.push('| Other issue | Relationship | Why | Evidence | Status |', '|---|---|---|---|---|');
    for (const g of trackerRows) {
      const other = graph.nodes.find((n) => n.id === g.id);
      const label = other ? `[#${g.id.split(':')[1]}](${g.id.split(':')[1]}.md)` : md(g.id);
      L.push(`| ${label} | ${md(g.type)} | ${md(g.why)} | ${md(g.band)} | ${md(g.status)} |`);
    }
    L.push('');
  }
  L.push(`## Code overlap (${codeRows.length} patch${codeRows.length === 1 ? '' : 'es'})`, '');
  if (!codeRows.length) L.push('_No overlapping source file or shared test file with another patch in this snapshot set._', '');
  else {
    L.push('| Other patch | Relationship | Why | Evidence | Status |', '|---|---|---|---|---|');
    for (const g of codeRows) {
      const other = graph.nodes.find((n) => n.id === g.id);
      L.push(`| ${other ? md(other.label) : md(g.id)} | ${md(g.type)} | ${md(g.why)} | ${md(g.band)} | ${md(g.status)} |`);
    }
    L.push('');
  }
  if (architecture.length) {
    L.push(`## Architectural coupling (${architecture.length})`, '');
    L.push('| Other patch | Why | Evidence | Status |', '|---|---|---|---|');
    for (const a of architecture) {
      const otherId = a.subject === attrs.patch_id ? a.object : a.subject;
      const other = graph.nodes.find((n) => n.id === otherId);
      L.push(`| ${other ? md(other.label) : md(otherId)} | ${md(a.explanation)} | ${md(a.confidence_band)} | ${md(a.status)} |`);
    }
    L.push('');
  }
  if (symbolMods.length) {
    L.push('## Symbols changed by this patch', '');
    L.push('| Symbol | Kind | File |', '|---|---|---|');
    for (const a of symbolMods) {
      const n = graph.nodes.find((x) => x.id === a.object);
      L.push(`| \`${md(a.object.replace(/^symbol:/, ''))}\` | ${md(n?.attrs?.kind || 'unknown')} | \`${md(n?.attrs?.file || 'unknown')}\` |`);
    }
    L.push('');
  }
  if (files.length) {
    L.push('## Files changed by this patch', '');
    L.push('| File | Test? |', '|---|---|');
    for (const a of files) L.push(`| \`${md(a.object.replace(/^file:/, ''))}\` | ${a.object.includes('/tests/') || /Test\.php$/.test(a.object) ? 'yes' : 'no'} |`);
    L.push('');
  }
  L.push('## What this report does not know', '');
  L.push('- It does not establish a shared root cause, a duplicate or a supersession.');
  L.push('- It does not test whether one patch fixes another issue; there is no cross-patch run.');
  L.push('- It does not distinguish textual overlap from behavioural compatibility.');
  L.push('- It maps changed lines to PHP methods/classes using a baseline checkout; it does not prove call paths or runtime behaviour.');
  L.push('- It does not confirm that a tracker link is technically meaningful.');
  L.push('- It does not show that a parent-class change actually affects the child.');
  if (attrs.duplicate_target_unresolved) L.push('- It does not know the canonical issue for the duplicate status.');
  L.push('');
  L.push('## Evidence', '');
  if (!evidence.length) L.push('_No evidence records._', '');
  else {
    L.push('| Id | Grade | Summary |', '|---|---|---|');
    for (const e of evidence) L.push(`| \`${e.id}\` | ${md(e.grade)} | ${md(e.summary)} |`);
  }
  L.push('');
  return L.join('\n');
}

export function renderIndex(graph) {
  const counts = new Map();
  for (const n of graph.nodes.filter((x) => x.type === 'issue')) {
    counts.set(n.id, { tracker: new Set(), code: new Set(), tests: new Set(), symbols: new Set(), coupling: new Set() });
  }
  const issueOf = (id) => {
    if (id.startsWith('issue:')) return id;
    const n = graph.nodes.find((x) => x.id === id);
    return n?.attrs?.issue || null;
  };
  for (const a of graph.assertions) {
    if (a.type === 'modifies') continue;
    const sides = [issueOf(a.subject), issueOf(a.object)].filter((x) => x && counts.has(x));
    for (const side of new Set(sides)) {
      const c = counts.get(side);
      const others = new Set(sides.filter((x) => x !== side));
      if (['explicitly_linked', 'parent_of', 'references'].includes(a.type)) for (const o of others) c.tracker.add(o);
      if (a.type === 'overlaps_patch') for (const o of others) c.code.add(o);
      if (a.type === 'overlaps_patch' && a.reason_codes.includes('same_symbol')) for (const o of others) c.symbols.add(o);
      if (a.type === 'shares_test') for (const o of others) c.tests.add(o);
      if (a.type === 'architecturally_coupled') for (const o of others) c.coupling.add(o);
    }
  }
  const L = ['# Relationship prototype index', '', `Generated ${graph.generated_at}. Provenance and file/hunk overlap only.`, ''];
  L.push('| Issue | Status | Component | Patch | Tracker issues | Overlapping patches | Shared-test patches | Symbol overlaps | Coupled patches |', '|---|---|---|---|---|---|---|---|---|');
  for (const n of graph.nodes.filter((x) => x.type === 'issue').sort((a, b) => a.id.localeCompare(b.id))) {
    const c = counts.get(n.id);
    const nid = n.id.split(':')[1];
    L.push(`| [#${nid}](${nid}.md) | ${md(n.attrs.status)} | ${md(n.attrs.component || 'unknown')} | ${n.attrs.patch_id ? `\`${md(n.attrs.patch_id)}\`` : 'none'} | ${c.tracker.size} | ${c.code.size} | ${c.tests.size} | ${c.symbols.size} | ${c.coupling.size} |`);
  }
  L.push('');
  return L.join('\n');
}

export function checkGraph(graph) {
  const problems = [];
  const nodeIds = new Set();
  for (const n of graph.nodes || []) {
    if (!n.id) problems.push('node without id');
    if (!n.type) problems.push(`node ${n.id} without type`);
    if (nodeIds.has(n.id)) problems.push(`duplicate node id ${n.id}`);
    nodeIds.add(n.id);
  }
  const evidenceIds = new Set();
  for (const e of graph.evidence || []) {
    if (!e.id) problems.push('evidence without id');
    if (!GRADES.has(e.grade)) problems.push(`evidence ${e.id} has unknown grade ${e.grade}`);
    if (evidenceIds.has(e.id)) problems.push(`duplicate evidence id ${e.id}`);
    evidenceIds.add(e.id);
  }
  const assertionIds = new Set();
  const parentPairs = new Set();
  for (const a of graph.assertions || []) {
    if (!a.id) problems.push('assertion without id');
    if (assertionIds.has(a.id)) problems.push(`duplicate assertion id ${a.id}`);
    assertionIds.add(a.id);
    if (!ASSERTION_TYPES.has(a.type)) problems.push(`assertion ${a.id} unknown type ${a.type}`);
    if (!STATUSES.has(a.status)) problems.push(`assertion ${a.id} unknown status ${a.status}`);
    if (!BANDS.has(a.confidence_band)) problems.push(`assertion ${a.id} unknown band ${a.confidence_band}`);
    if (!SCOPES.has(a.scope)) problems.push(`assertion ${a.id} unknown scope ${a.scope}`);
    if (!nodeIds.has(a.subject)) problems.push(`assertion ${a.id} subject not a node: ${a.subject}`);
    if (!nodeIds.has(a.object)) problems.push(`assertion ${a.id} object not a node: ${a.object}`);
    if (a.subject === a.object) problems.push(`assertion ${a.id} is a self-edge`);
    if (a.direction === 'symmetric' && a.subject > a.object) problems.push(`assertion ${a.id} symmetric order is not canonical`);
    if (!(a.confidence >= 0 && a.confidence <= 1)) problems.push(`assertion ${a.id} confidence out of range`);
    if (a.type === 'parent_of') {
      const pair = [a.subject, a.object].sort().join('|');
      if (parentPairs.has(pair)) problems.push(`assertion ${a.id} duplicates a parent link in the other direction`);
      parentPairs.add(pair);
    }
    for (const e of a.evidence || []) if (!evidenceIds.has(e)) problems.push(`assertion ${a.id} cites missing evidence ${e}`);
    for (const e of a.counter_evidence || []) if (!evidenceIds.has(e)) problems.push(`assertion ${a.id} cites missing counter-evidence ${e}`);
    if (!a.review || a.review.status !== 'unreviewed') problems.push(`assertion ${a.id} is not unreviewed (prototype must not claim review)`);
  }
  return problems;
}
