// The Guidepup virtual screen reader (@guidepup/virtual-screen-reader) in lab runs: what a screen reader would read for one part
// of a page, Before and After. Synthetic: names, roles, states, values and descriptions computed from the DOM. It is not VoiceOver
// or NVDA: no speech, no browser or screen-reader quirks, no layout.
//
// How: the live page is copied whole (so <label for>, aria-labelledby and aria-describedby that point outside the part still
// resolve), with what the browser knows and the markup does not say written into the copy: elements the page's CSS hides get
// `hidden` (display: none) or an inline visibility, and form fields carry their current value and checked or selected state
// (never a password). The copy is read in jsdom from the first item in the part to the last, as the "next item" key would.
// The live page is not touched: the reader run inside the page would move real focus (it calls focus() and blur()) and could
// close what is under test, such as a CKEditor balloon.
//
// The same copy also gives the announcement for the element that has focus (the reader started on that element alone).
// With no selector, the part read is the dialog, form or landmark around the focus, else <main>, else <body>.
//
// Not covered: shadow DOM and iframes (not copied), CSS generated content (::before, ::after), and live-region announcements (the
// copy does not change while it is read; lab-run.mjs records those separately).
// srDiff, srParts, srSummary and srMarkdown need no dependency, so unit tests and scripts/coverage.mjs run without npm install.
import { createRequire } from 'node:module';

const MAX_STEPS = 400;

// Runs in the page: the copy, or null when the selector matches nothing.
const COPY = (selector) => {
  const active = document.activeElement && document.activeElement !== document.body && document.activeElement !== document.documentElement ? document.activeElement : null;
  const AROUND = '[role=dialog],[role=alertdialog],dialog,.ck-balloon-panel,form,main,[role=main]';
  const root = selector ? document.querySelector(selector) : (active && active.closest(AROUND)) || document.querySelector('main,[role=main]') || document.body;
  if (!root) return null;
  // A stable name for the part (tag, role, first class; no id, since ids such as CKEditor's change on every load)
  const name = (el) => `${el.tagName.toLowerCase()}${el.getAttribute('role') ? `[role=${el.getAttribute('role')}]` : ''}${el.classList[0] ? `.${el.classList[0]}` : ''}`;
  const html = document.documentElement;
  const src = [html, ...html.querySelectorAll('*')];
  const copy = html.cloneNode(true);
  const dst = [copy, ...copy.querySelectorAll('*')];   // a deep clone has the same elements in the same order
  for (let i = 0; i < src.length; i++) {
    const el = src[i], c = dst[i], cs = getComputedStyle(el);
    if (el === root) c.setAttribute('data-lab-sr-root', '');
    if (el === active) c.setAttribute('data-lab-sr-focus', '');
    if (cs.display === 'none') c.setAttribute('hidden', '');
    const parentVisibility = el.parentElement ? getComputedStyle(el.parentElement).visibility : 'visible';
    if (cs.visibility !== parentVisibility) c.style.visibility = cs.visibility;
    if (el instanceof HTMLInputElement) {
      if (el.type === 'checkbox' || el.type === 'radio') c.toggleAttribute('checked', el.checked);
      else if (el.type === 'password') c.removeAttribute('value');
      else if (el.type !== 'file') c.setAttribute('value', el.value);
    } else if (el instanceof HTMLTextAreaElement) c.textContent = el.value;
    else if (el instanceof HTMLOptionElement) c.toggleAttribute('selected', el.selected);
  }
  for (const n of copy.querySelectorAll('script, style, link, noscript, template')) n.remove();
  return { html: `<!DOCTYPE html>${copy.outerHTML}`, path: location.pathname, region: selector || `${name(root)} (around the focus)` };
};

export function srVersion() {
  try { return createRequire(import.meta.url)('@guidepup/virtual-screen-reader/package.json').version; } catch { return null; }
}

// Read the marked part of a copied document, and the focused element's announcement (null when nothing has focus).
// complete is false when it stopped at maxSteps before coming back to the start.
export async function srRead(html, { maxSteps = MAX_STEPS } = {}) {
  const [{ JSDOM }, { virtual }] = await Promise.all([import('jsdom'), import('@guidepup/virtual-screen-reader')]);
  const dom = new JSDOM(html, { pretendToBeVisual: true });
  const w = dom.window;
  // The reader looks some of these up as globals; put back whatever was there before.
  // Element must be jsdom's: without it the reader's roles fall back and a checkbox is announced as "textbox" (README.md).
  const keys = ['window', 'document', 'Node', 'Element', 'getComputedStyle'];
  const saved = keys.map((k) => [k, Object.getOwnPropertyDescriptor(globalThis, k)]);
  Object.assign(globalThis, { window: w, document: w.document, Node: w.Node, Element: w.Element, getComputedStyle: w.getComputedStyle.bind(w) });
  try {
    await virtual.start({ container: w.document.querySelector('[data-lab-sr-root]') });
    const first = virtual.activeNode; let steps = 0, complete = false;
    while (steps < maxSteps) { await virtual.next(); steps++; if (virtual.activeNode === first) { complete = true; break; } }
    const log = await virtual.spokenPhraseLog();
    await virtual.stop();
    const focused = w.document.querySelector('[data-lab-sr-focus]');
    let focus = null;
    if (focused) { await virtual.start({ container: focused }); focus = await virtual.lastSpokenPhrase(); await virtual.stop(); }
    return { phrases: complete ? log.slice(0, -1) : log, complete, focus };   // on wrapping, the last phrase is the first one again
  } finally {
    for (const [k, d] of saved) { if (d) Object.defineProperty(globalThis, k, d); else delete globalThis[k]; }
    w.close();
  }
}

export const READER = () => `@guidepup/virtual-screen-reader ${srVersion() || '(version unknown)'}`;

// What the reader reads for `selector` (or the part around the focus) in a Playwright page, now.
export async function srSnapshot(page, selector, { label = selector || 'around the focus', maxSteps } = {}) {
  const copy = await page.evaluate(COPY, selector || null);
  const base = { label, selector: selector || null, reader: READER(), when: new Date().toISOString() };
  if (!copy) return { ...base, region: selector, found: false, phrases: [], complete: false, focus: null };
  return { ...base, found: true, path: copy.path, region: copy.region, ...(await srRead(copy.html, { maxSteps })) };
}

// ---- pure helpers (no dependency)

// Before and after phrases aligned by their longest common sequence: rows of { op: 'same' | 'before' | 'after', before, after }.
export function srDiff(a = [], b = []) {
  const n = a.length, m = b.length;
  const L = Array.from({ length: n + 1 }, () => new Array(m + 1).fill(0));
  for (let i = n - 1; i >= 0; i--) for (let j = m - 1; j >= 0; j--) L[i][j] = a[i] === b[j] ? L[i + 1][j + 1] + 1 : Math.max(L[i + 1][j], L[i][j + 1]);
  const rows = []; let i = 0, j = 0;
  while (i < n && j < m) {
    if (a[i] === b[j]) { rows.push({ op: 'same', before: a[i++], after: b[j++] }); }
    else if (L[i + 1][j] >= L[i][j + 1]) rows.push({ op: 'before', before: a[i++] });
    else rows.push({ op: 'after', after: b[j++] });
  }
  while (i < n) rows.push({ op: 'before', before: a[i++] });
  while (j < m) rows.push({ op: 'after', after: b[j++] });
  return rows;
}

// One entry per part read (by label), with whether Before and After read the same.
export function srParts(before = [], after = []) {
  const labels = [...new Set([...before, ...after].map((s) => s.label))];
  return labels.map((label) => {
    const b = before.find((s) => s.label === label), a = after.find((s) => s.label === label);
    const same = !!(b && a && b.found && a.found && srDiff(b.phrases, a.phrases).every((r) => r.op === 'same'));
    return { label, selector: (b || a).selector, before: b || null, after: a || null, same };
  });
}

const cell = (s) => String(s ?? '').replace(/\s+/g, ' ').replace(/\|/g, '\\|').slice(0, 300);
const count = (s) => (!s ? 'not read on this side' : !s.found ? 'selector matched nothing' : `${s.phrases.length} item${s.phrases.length === 1 ? '' : 's'}${s.complete ? '' : ' (stopped early)'}`);

// The run summary's section. Changed rows pair a Before-only item with the After-only item that took its place.
export function srMarkdown(before = [], after = []) {
  const parts = srParts(before, after);
  const reader = [...before, ...after].map((s) => s.reader).find(Boolean) || '@guidepup/virtual-screen-reader';
  let md = `## What the virtual screen reader reads\n\n`;
  if (!parts.length) return md + `No snapshot was taken in this run.\n\n`;
  md += `${reader}, reading a copy of the page taken at that moment, from the first item in the part to the last (as the "next item" key would). `;
  md += `It reports names, roles, states, values and descriptions. It is **not** VoiceOver or NVDA: no speech, no browser or screen-reader quirks, and no live announcements (those are under "What could be announced").\n\n`;
  md += `| Part read | Selector | Before | After | Result |\n|---|---|---|---|---|\n`;
  for (const p of parts) md += `| ${cell(p.label)} | \`${cell(p.selector)}\` | ${count(p.before)} | ${count(p.after)} | ${p.same ? 'Same' : '**Differs**'} |\n`;
  for (const p of parts) {
    md += `\n### ${cell(p.label)}\n\n`;
    if (!p.before?.found || !p.after?.found) { md += `Not compared: Before ${count(p.before)}, After ${count(p.after)}.\n`; continue; }
    md += `| Before | After | Change |\n|---|---|---|\n`;
    const rows = srDiff(p.before.phrases, p.after.phrases);
    for (let i = 0; i < rows.length;) {
      if (rows[i].op === 'same') { md += `| ${cell(rows[i].before)} | ${cell(rows[i].after)} | same |\n`; i++; continue; }
      const gone = [], added = [];
      while (i < rows.length && rows[i].op !== 'same') (rows[i].op === 'before' ? gone : added).push(rows[i++]);
      for (let k = 0; k < Math.max(gone.length, added.length); k++) {
        const g = gone[k], a = added[k];
        md += `| ${g ? cell(g.before) : ''} | ${a ? cell(a.after) : ''} | **${g && a ? 'changed' : g ? 'Before only' : 'After only'}** |\n`;
      }
    }
  }
  return md + '\n';
}
