// Tiny, deterministic readers for the two languages core changes most: PHP and JavaScript.
//
// These are not parsers and do not pretend to be. They mask comments and strings, find named declarations by
// brace matching, and count decision points inside each body. That is enough to compare a changed function with
// its previous version and to trigger a review; it is not a substitute for PHPStan, PHPCS or a person reading
// the code. Known limits are listed in docs/simplicity/02-metrics.md.
//
//   import { scanPhp, scanJs, complexityOf } from './lang.mjs';

/** Replace comments and string contents with spaces, keeping newlines and length. */
export function mask(source, language = 'php') {
  const src = String(source || '');
  const out = src.split('');
  let i = 0, state = 'code', quote = '';
  const blank = (from, to) => { for (let k = from; k < to && k < out.length; k++) if (out[k] !== '\n') out[k] = ' '; };
  while (i < src.length) {
    const c = src[i], next = src[i + 1];
    if (state === 'code') {
      if (language === 'php' && c === '#' && next === '[') { i += 2; continue; } // PHP attribute, not a comment
      // Heredoc/nowdoc: mask the whole body, including braces that are not PHP control flow.
      if (language === 'php' && c === '<' && next === '<' && src[i + 2] === '<') {
        const m = src.slice(i).match(/^<<<[ \t]*['"]?([A-Za-z_][A-Za-z0-9_]*)['"]?[ \t]*\r?\n/);
        if (m) {
          const rest = src.slice(i + m[0].length);
          const end = rest.search(new RegExp(`^[ \\t]*${m[1]};?[ \\t]*$`, 'm'));
          const stop = end < 0 ? src.length : i + m[0].length + end + (rest.slice(end).match(/^[^\n]*/) || [''])[0].length;
          blank(i, stop); i = stop; continue;
        }
      }
      // JS regex literal: `const r = /}/;` must not unbalance the brace scan. Only after a token that can start an
      // expression; a division after an identifier is left alone.
      if (language === 'js' && c === '/' && next !== '/' && next !== '*') {
        const prev = src.slice(0, i);
        const allowed = /(?:^|[=(:,[!&|?{};>~*%^]|\b(?:return|case|typeof|delete|void|in|instanceof|new|do|else|yield|await))\s*$/.test(prev);
        if (allowed) {
          let j = i + 1, inClass = false;
          for (; j < src.length; j++) {
            if (src[j] === '\\') { j++; continue; }
            if (src[j] === '[') inClass = true;
            else if (src[j] === ']') inClass = false;
            else if (src[j] === '/' && !inClass) break;
            else if (src[j] === '\n') break;
          }
          if (j < src.length && src[j] === '/') { blank(i, j + 1); i = j + 1; continue; }
        }
      }
      if (c === '/' && next === '/') { state = 'line'; blank(i, i + 2); i += 2; continue; }
      if (language === 'php' && c === '#') { state = 'line'; blank(i, i + 1); i++; continue; }
      if (c === '/' && next === '*') { state = 'block'; blank(i, i + 2); i += 2; continue; }
      if (c === "'" || c === '"' || (language === 'js' && c === '`')) { state = 'string'; quote = c; blank(i, i + 1); i++; continue; }
      i++; continue;
    }
    if (state === 'line') { if (c === '\n') { state = 'code'; i++; } else { blank(i, i + 1); i++; } continue; }
    if (state === 'block') {
      if (c === '*' && next === '/') { blank(i, i + 2); state = 'code'; i += 2; continue; }
      blank(i, i + 1); i++; continue;
    }
    // string
    if (c === '\\') { blank(i, i + 2); i += 2; continue; }
    if (c === quote) { blank(i, i + 1); state = 'code'; i++; continue; }
    blank(i, i + 1); i++;
  }
  return out.join('');
}

const lineAt = (src, index) => src.slice(0, index).split('\n').length;

/** The matching closing brace for the `{` at or after `from`. Operates on masked text, so braces in strings are gone. */
function blockEnd(masked, from) {
  let i = masked.indexOf('{', from);
  if (i < 0) return { open: -1, close: -1 };
  let depth = 0;
  for (; i < masked.length; i++) {
    if (masked[i] === '{') depth++;
    else if (masked[i] === '}') { depth--; if (depth === 0) return { open: i, close: i }; }
  }
  return { open: -1, close: -1 };
}
function bodyAfter(masked, from) {
  const open = masked.indexOf('{', from);
  if (open < 0) return null;
  let depth = 0;
  for (let i = open; i < masked.length; i++) {
    if (masked[i] === '{') depth++;
    else if (masked[i] === '}') { depth--; if (depth === 0) return { start: open + 1, end: i, open, close: i }; }
  }
  return null;
}

const CONTROL = /\b(?:if|elseif|else\s+if|else|for|foreach|while|do|switch|case|catch)\b/g;
const LOGICAL = /&&|\|\||\?\?|(?:\band\b)|(?:\bor\b)/g;

/**
 * Approximate cyclomatic and cognitive complexity, and maximum nesting, for one body.
 * Cyclomatic = 1 + decision points. Cognitive = sum of (1 + nesting) for control structures, plus one per
 * logical operator. Nesting is brace depth relative to the body. Both are documented approximations, not a
 * SonarQube or PHPStan result.
 */
export function complexityOf(maskedBody) {
  const body = String(maskedBody || '');
  let cyclomatic = 1, cognitive = 0, maxNesting = 0;
  const decisions = [];
  // Control structures, with their brace depth (array and closure braces included: a known approximation).
  let depth = 0;
  const events = [];
  for (let i = 0; i < body.length; i++) {
    const c = body[i];
    if (c === '{') depth++;
    else if (c === '}') depth = Math.max(0, depth - 1);
    else if (/[A-Za-z_]/.test(c) && (i === 0 || !/[A-Za-z0-9_$]/.test(body[i - 1]))) {
      const m = body.slice(i).match(/^(if|elseif|else|for|foreach|while|do|switch|case|catch)\b/);
      if (m) {
        const keyword = m[1];
        // `else if` counts once, through the `if`: do not add a second point for `else`.
        if (keyword !== 'else') { cyclomatic++; events.push({ keyword, depth }); }
        else events.push({ keyword, depth });
        i += keyword.length - 1;
      }
    }
  }
  for (const e of events) {
    const nest = Math.min(e.depth, 10);
    maxNesting = Math.max(maxNesting, nest);
    cognitive += 1 + nest;
    decisions.push({ kind: e.keyword, nesting: nest });
  }
  // `else if` is masked as two words; the `if` above already counted it. `elseif` is one word: counted once.
  for (const m of body.matchAll(LOGICAL)) { cyclomatic++; cognitive++; decisions.push({ kind: m[0], nesting: 0 }); }
  // Ternary `?` that is not `??`, `?->` or a nullable type (`?Foo`).
  for (let i = 0; i < body.length; i++) {
    if (body[i] !== '?') continue;
    if (body[i + 1] === '?' || body[i + 1] === '-' || body[i + 1] === '>') continue;
    if (/[A-Za-z_\\]/.test(body[i + 1] || '')) continue; // ?Type
    cyclomatic++; cognitive++; decisions.push({ kind: 'ternary', nesting: 0 });
  }
  return { cyclomatic, cognitive, nesting: maxNesting, decisions };
}

const PHP_KEYWORDS = /\b(?:if|elseif|else|for|foreach|while|do|switch|case|default|catch|try|return|throw|new|function|class|interface|trait|enum|public|protected|private|static|abstract|final|readonly|const|use|namespace|echo|print|yield|match)\b/;

/** Parse PHP declarations. Returns named classes and functions/methods with approximate metrics. */
export function scanPhp(source, { file = '' } = {}) {
  const src = String(source || '');
  const masked = mask(src, 'php');
  const symbols = [];
  const classes = [];
  const classRe = /(?:^|\n)\s*(?:(?:abstract|final|readonly)\s+)*(class|interface|trait|enum)\s+(\w+)/g;
  let m;
  while ((m = classRe.exec(masked))) {
    const name = m[2];
    const block = bodyAfter(masked, m.index + m[0].length);
    if (!block) continue;
    classes.push({ name, kind: m[1], start: m.index, open: block.open, close: block.close });
    symbols.push({
      name, className: null, kind: m[1], file, line: lineAt(src, m.index), endLine: lineAt(src, block.close),
      visibility: 'public', static: false, publicApi: m[1] !== 'enum', lines: lineAt(src, block.close) - lineAt(src, m.index) + 1,
      body: src.slice(block.open + 1, block.close),
    });
  }
  const fnRe = /(?:^|\n)([ \t]*)((?:(?:public|protected|private)\s+)?(?:(?:static|abstract|final)\s+)*)function\s+&?(\w+)\s*\(/g;
  while ((m = fnRe.exec(masked))) {
    const indent = m[1] || '';
    const modifiers = m[2] || '';
    const name = m[3];
    const before = src.slice(Math.max(0, m.index - 1200), m.index);
    const docMatch = before.match(/\/\*\*(?:(?!\*\/)[\s\S])*\*\/\s*$/);
    const doc = docMatch ? docMatch[0] : '';
    const block = bodyAfter(masked, m.index + m[0].length);
    const end = block ? block.close : masked.indexOf(';', m.index);
    const owner = classes.filter((c) => m.index > c.open && m.index < c.close).sort((a, b) => b.open - a.open)[0] || null;
    const isAbstract = /\babstract\b/.test(modifiers) || (!block && /interface/.test(owner?.kind || ''));
    const visibility = (modifiers.match(/\b(public|protected|private)\b/) || [, /interface/.test(owner?.kind || '') ? 'public' : 'public'])[1];
    const body = block ? src.slice(block.open + 1, block.close) : '';
    const maskedBody = block ? masked.slice(block.open + 1, block.close) : '';
    const complexity = complexityOf(maskedBody);
    const recursive = !!block && new RegExp(`(?:->|::|\\b)${name}\\s*\\(`).test(maskedBody);
    const calls = callsIn(maskedBody);
    symbols.push({
      name, className: owner ? owner.name : null, kind: owner ? 'method' : 'function', file,
      line: lineAt(src, m.index), endLine: lineAt(src, end ?? m.index),
      visibility, static: /\bstatic\b/.test(modifiers), abstract: isAbstract,
      publicApi: !owner ? true : visibility === 'public' && !isAbstract && !/^__/.test(name),
      constructor: name === '__construct',
      hook: !owner && /@see\s+hook_|@defgroup\s+hook_|@}.*hook_/.test(doc),
      doc: doc.replace(/\s+/g, ' ').slice(0, 240),
      lines: Math.max(1, lineAt(src, end ?? m.index) - lineAt(src, m.index) + 1),
      body, complexity, recursive, calls,
    });
  }
  const properties = [];
  // Declared class properties only: PHP requires a visibility modifier or `var`. Local variables and array keys are
  // not state, and must not be reported as new properties.
  const propRe = /(?:^|\n)[ \t]*(?:(public|protected|private)\s+|var\s+)(?:(static)\s+)?(?:readonly\s+)?(?:[?\w\\|&\[\]]+\s+)?\$(\w+)\s*(?:=|;)/g;
  while ((m = propRe.exec(masked))) {
    const owner = classes.filter((c) => m.index > c.open && m.index < c.close).sort((a, b) => b.open - a.open)[0] || null;
    if (!owner) continue;
    properties.push({ name: m[3], visibility: m[1] || 'public', static: !!m[2], className: owner.name, line: lineAt(src, m.index) });
  }
  const imports = [...masked.matchAll(/^\s*use\s+([\w\\]+)(?:\s+as\s+\w+)?\s*;/gm)].map((x) => x[1]);
  return { language: 'php', symbols, classes, properties, imports, lines: src ? src.split('\n').length : 0 };
}

function callsIn(maskedBody) {
  const calls = new Set();
  for (const m of maskedBody.matchAll(/(?:->|::)(\w+)\s*\(/g)) calls.add(m[1]);
  for (const m of maskedBody.matchAll(/(?:^|[^A-Za-z0-9_>$:])([A-Za-z_]\w*)\s*\(/g)) if (!PHP_KEYWORDS.test(m[1])) calls.add(m[1]);
  return [...calls];
}

/** Parse JavaScript declarations. Behaviours, functions, arrows, classes and object methods. */
export function scanJs(source, { file = '' } = {}) {
  const src = String(source || '');
  const masked = mask(src, 'js');
  const symbols = [];
  const add = (name, kind, index, block, extra = {}) => {
    const body = block ? src.slice(block.open + 1, block.close) : '';
    const maskedBody = block ? masked.slice(block.open + 1, block.close) : '';
    const complexity = complexityOf(maskedBody);
    symbols.push({
      name, className: null, kind, file, line: lineAt(src, index), endLine: lineAt(src, block ? block.close : index),
      visibility: 'public', static: false, publicApi: !!extra.behaviour, lines: Math.max(1, lineAt(src, block ? block.close : index) - lineAt(src, index) + 1),
      body, complexity, recursive: !!block && new RegExp(`\\b${escapeRe(name)}\\s*\\(`).test(maskedBody),
      calls: callsInJs(maskedBody), ...extra,
    });
  };
  const classes = [];
  const classRe = /(?:^|\n)\s*(?:export\s+)?(?:default\s+)?class\s+([A-Za-z_$][\w$]*)/g;
  let m;
  while ((m = classRe.exec(masked))) { const b = bodyAfter(masked, m.index + m[0].length); if (b) { classes.push({ name: m[1], kind: 'class', start: m.index, open: b.open, close: b.close }); add(m[1], 'class', m.index, b); } }
  const fnRe = /(?:^|\n)\s*(?:export\s+)?(?:async\s+)?function\s+([A-Za-z_$][\w$]*)\s*\(/g;
  while ((m = fnRe.exec(masked))) { const b = bodyAfter(masked, m.index + m[0].length); if (b) add(m[1], 'function', m.index, b); }
  const arrowRe = /(?:^|\n)\s*(?:const|let|var)\s+([A-Za-z_$][\w$]*)\s*=\s*(?:async\s*)?(?:\([^)]*\)|[A-Za-z_$][\w$]*)\s*=>\s*\{/g;
  while ((m = arrowRe.exec(masked))) { const b = bodyAfter(masked, m.index + m[0].length - 1); if (b) add(m[1], 'arrow', m.index, b); }
  const behaviourRe = /Drupal\.behaviors\.([A-Za-z_$][\w$]*)\s*=\s*\{/g;
  while ((m = behaviourRe.exec(masked))) { const b = bodyAfter(masked, m.index + m[0].length - 1); if (b) add(m[1], 'behavior', m.index, b, { behaviour: true }); }
  const methodRe = /(?:^|\n)[ \t]{2,}(?:async\s+)?([A-Za-z_$][\w$]*)\s*\([^)]*\)\s*\{/g;
  while ((m = methodRe.exec(masked))) {
    if (['if', 'for', 'while', 'switch', 'catch', 'function'].includes(m[1])) continue;
    const b = bodyAfter(masked, m.index + m[0].length - 1);
    // m.index is the leading newline; the method name starts after it. Using the newline's line number would
    // attribute the first method of a class to the class line and skip it.
    const at = m.index + m[0].indexOf(m[1]);
    if (b && !symbols.some((s) => s.line === lineAt(src, at))) add(m[1], 'method', at, b);
  }
  const imports = [...masked.matchAll(/^\s*import\s+[^;]+?from\s+['"]([^'"]+)['"]/gm)].map((x) => x[1]);
  const properties = [];
  return { language: 'js', symbols, classes, properties, imports, lines: src ? src.split('\n').length : 0 };
}

function callsInJs(maskedBody) {
  const calls = new Set();
  for (const m of maskedBody.matchAll(/(?:^|[^A-Za-z0-9_$.])([A-Za-z_$][\w$]*)\s*\(/g)) {
    if (!['if', 'for', 'while', 'switch', 'catch', 'function', 'return', 'typeof', 'new', 'delete'].includes(m[1])) calls.add(m[1]);
  }
  return [...calls];
}

const escapeRe = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

/** DOM and state mechanisms mentioned in a body or a set of added lines. */
export function mechanismsOf(text, language = 'js') {
  const t = String(text || '');
  const found = [];
  const add = (kind, match) => { if (match) found.push({ kind, match: String(match[0]).slice(0, 120) }); };
  for (const m of t.matchAll(/\.querySelectorAll?\s*\(\s*(['"`])((?:\\.|(?!\1).)*)\1/g)) found.push({ kind: 'dom-query', selector: m[2], match: m[0].slice(0, 120) });
  for (const m of t.matchAll(/\.getElementById\s*\(\s*(['"`])([^'"`]+)\1/g)) found.push({ kind: 'dom-query', selector: `#${m[2]}`, match: m[0].slice(0, 120) });
  for (const m of t.matchAll(/\.getElementsBy(?:ClassName|TagName|Name)\s*\(\s*(['"`])([^'"`]+)\1/g)) found.push({ kind: 'dom-query', selector: m[2], match: m[0].slice(0, 120) });
  if (/\bnew\s+MutationObserver\b/.test(t)) add('mutation-observer', t.match(/\bnew\s+MutationObserver\b/));
  if (/\baddEventListener\s*\(/.test(t)) add('event-listener', t.match(/\baddEventListener\s*\(/));
  if (/\bWeakMap\b/.test(t)) add('weakmap', t.match(/\bWeakMap\b/));
  if (/\bWeakSet\b/.test(t)) add('weakset', t.match(/\bWeakSet\b/));
  if (/\bnew\s+(?:Map|Set)\b/.test(t)) add('collection', t.match(/\bnew\s+(?:Map|Set)\b/));
  if (/\bsetInterval\s*\(/.test(t)) add('timer', t.match(/\bsetInterval\s*\(/));
  if (/\blocalStorage\b/.test(t)) add('storage', t.match(/\blocalStorage\b/));
  if (/\bsessionStorage\b/.test(t)) add('storage', t.match(/\bsessionStorage\b/));
  if (/\bdrupalSettings\b/.test(t)) add('global-state', t.match(/\bdrupalSettings\b/));
  if (/\bDrupal\.announce\s*\(/.test(t)) add('announcement', t.match(/\bDrupal\.announce\s*\(/));
  if (language === 'php') {
    if (/\bstatic\s+\$/.test(t)) add('static-state', t.match(/\bstatic\s+\$\w+/));
    if (/\bcache\(\)|CacheBackendInterface|->getCache\b/.test(t)) add('cache', t.match(/\bcache\(\)|CacheBackendInterface|->getCache\b/));
    if (/\b(?:StateInterface|->getState\s*\()/.test(t)) add('state', t.match(/\b(?:StateInterface|->getState\s*\()/));
    if (/\b(?:array_walk_recursive|iterator_to_array)\b/.test(t)) add('traversal', t.match(/\b(?:array_walk_recursive|iterator_to_array)\b/));
  }
  return found;
}
