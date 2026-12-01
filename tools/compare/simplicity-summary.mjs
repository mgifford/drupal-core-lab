// Build the small, sanitised simplicity summary the viewer shows. Pure file reads; no server, no network, no model.
//
// Keeping this out of serve.mjs makes it testable without DDEV and limits what the endpoint can return: only the
// reviewed metrics, capped gate list and review status, never the full profile or patch text.
import fs from 'node:fs';
import path from 'node:path';
import { labRoot } from './lib.mjs';

export const MAX_GATES = 50;
export const MAX_DETAIL = 500;

/** The reports directory for a variant, relative to the lab root. */
export function reportsRel(v) {
  return v?.reports || path.join('reports/issues', String(v?.issue || ''));
}

/**
 * @param {object} v A registered variant ({slug, issue, reports}).
 * @param {{root?: string}} options
 * @returns {object} {found, command, reason?, file?, report?, subject?, metrics?, requirements?, gates?, review?, generated_at?}
 */
export function latestSimplicity(v, { root = labRoot } = {}) {
  const command = `node scripts/simplicity.mjs profile ${v?.slug || '<slug>'} --write`;
  if (!v) return { found: false, command, reason: 'No comparison is selected.' };
  const rel = reportsRel(v);
  const dir = path.join(root, rel, 'simplicity');
  const file = path.join(dir, 'profile.json');
  if (!fs.existsSync(file)) return { found: false, command, reason: 'No simplicity profile has been generated for this comparison.' };
  try { if (fs.statSync(file).size > 5 * 1024 * 1024) return { found: false, command, reason: 'The profile is larger than 5 MiB; refusing to read it in the viewer.' }; }
  catch (error) { return { found: false, command, reason: `The profile could not be stat-ed: ${String(error.message).split('\n')[0].slice(0, 200)}` }; }
  let p;
  try { p = JSON.parse(fs.readFileSync(file, 'utf8')); }
  catch (error) { return { found: false, command, reason: `The profile could not be read: ${String(error.message).split('\n')[0].slice(0, 300)}` }; }
  if (!p || typeof p !== 'object') return { found: false, command, reason: 'The profile is not a JSON object.' };
  const m = p.metrics && typeof p.metrics === 'object' ? p.metrics : {};
  const allGates = Array.isArray(p.gates?.items) ? p.gates.items : [];
  const gates = allGates.slice(0, MAX_GATES);
  const reportFile = path.join(root, rel, 'SIMPLICITY.md');
  return {
    found: true,
    command,
    file: path.relative(root, file),
    report: fs.existsSync(reportFile) ? path.relative(root, reportFile) : null,
    subject: {
      issue: p.subject?.issue?.nid || null,
      slug: p.subject?.slug || v.slug,
      base: p.subject?.core?.base || null,
      base_available: !!p.subject?.base_available,
    },
    metrics: {
      production: m.lines?.production || {},
      tests: m.lines?.tests || {},
      files: m.files || {},
      symbols: m.symbols || {},
      complexity: m.complexity?.totals || {},
      assets: { deltaBytes: m.assets?.deltaBytes ?? null, percent: m.assets?.percent ?? null, fileCount: Array.isArray(m.assets?.files) ? m.assets.files.length : 0 },
    },
    requirements: {
      total: Array.isArray(p.requirements) ? p.requirements.length : 0,
      mapped: Array.isArray(p.requirements) ? p.requirements.filter((r) => r?.mapped).length : 0,
    },
    gate_total: allGates.length,
    gate_warnings: allGates.filter((g) => g?.severity === 'warning').length,
    gates: gates.map((g) => ({
      id: String(g?.id || 'unknown').slice(0, 120),
      severity: g?.severity === 'warning' ? 'warning' : 'info',
      title: String(g?.title || '').slice(0, 200),
      detail: String(g?.detail || '').slice(0, MAX_DETAIL),
    })),
    review: {
      status: p.review?.status || 'not-run',
      verdict: p.review?.verdict || null,
      simplest_alternative: p.review?.simplest_alternative || null,
    },
    generated_at: p.generated_at || null,
  };
}
