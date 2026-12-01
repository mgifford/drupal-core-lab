// Tests for the simplicity profiler: pure modules, no DDEV, no network, no model.
//   node --test tests/lab/simplicity.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { parsePatch, applyFile, changedLines, classifyPath, patchStats } from '../../tools/simplicity/patch.mjs';
import { scanPhp, scanJs, complexityOf, mechanismsOf } from '../../tools/simplicity/lang.mjs';
import { buildProfile, gateRules, guessCategory, componentOf } from '../../tools/simplicity/profile.mjs';
import { renderMarkdown, renderPacket, renderSubtractPlan, renderCrossIssue } from '../../tools/simplicity/report.mjs';
import { loadSchema, validate, profileProblems, schemaProblems } from '../../tools/simplicity/schema.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const phpPatch = `diff --git a/core/lib/Drupal/Core/Example.php b/core/lib/Drupal/Core/Example.php
index 1111111..2222222 100644
--- a/core/lib/Drupal/Core/Example.php
+++ b/core/lib/Drupal/Core/Example.php
@@ -1,6 +1,13 @@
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
const beforePhp = '<?php\nclass Example {\n  public function keep($a) {\n    return $a;\n  }\n}\n';
const jsPatch = `diff --git a/core/misc/example.js b/core/misc/example.js
index 1111111..2222222 100644
--- a/core/misc/example.js
+++ b/core/misc/example.js
@@ -1,2 +1,8 @@
 (function (Drupal) {
+  const first = (context) => {
+    const a = context.querySelectorAll('.item');
+    const b = context.querySelectorAll('.item');
+    if (a.length && b.length) { return a[0]; }
+    return null;
+  };
+  Drupal.behaviors.example = { attach(context) { first(context); } };
 }(Drupal));
`;
const twigPatch = `diff --git a/core/modules/system/templates/page.html.twig b/core/modules/system/templates/page.html.twig
index 1111111..2222222 100644
--- a/core/modules/system/templates/page.html.twig
+++ b/core/modules/system/templates/page.html.twig
@@ -1,2 +1,5 @@
 <div>
+  <span class="new">{{ label }}</span>
+  <span class="new2">{{ label }}</span>
+  <span class="new3">{{ label }}</span>
+  <span class="new4">{{ label }}</span>
+  <span class="new5">{{ label }}</span>
+  <span class="new6">{{ label }}</span>
 </div>
`;

test('classifies production, tests, docs, config and generated files', () => {
  assert.deepEqual(classifyPath('core/lib/Drupal/Core/Form/FormErrorHandler.php').role, 'production');
  assert.deepEqual(classifyPath('core/modules/system/tests/src/Functional/XTest.php').role, 'test');
  assert.deepEqual(classifyPath('core/misc/message.js').type, 'js');
  assert.deepEqual(classifyPath('core/themes/claro/css/x.pcss.css').role, 'asset');
  assert.deepEqual(classifyPath('core/core.services.yml').role, 'config');
  assert.deepEqual(classifyPath('core/assets/vendor/x.js').role, 'generated');
  assert.deepEqual(classifyPath('docs/readme.md').role, 'docs');
});

test('parses a unified diff and counts added/removed lines', () => {
  const files = parsePatch(phpPatch);
  assert.equal(files.length, 1);
  assert.equal(files[0].added, 8);
  assert.equal(files[0].removed, 1);
  assert.equal(files[0].classification.role, 'production');
  assert.equal(changedLines(files[0]).added.length, 8);
});

test('replays a patch in memory, keeps context, and reports a mismatch', () => {
  const file = parsePatch(phpPatch)[0];
  const applied = applyFile(beforePhp, file);
  assert.equal(applied.applied, true);
  assert.match(applied.text, /public function added/);
  const wrong = applyFile('<?php\n// different\n', file);
  assert.equal(wrong.applied, false);
  assert.match(wrong.reason, /does not match/);
});

test('handles new, deleted, binary, CRLF and no-final-newline patches', () => {
  const add = parsePatch(`diff --git a/core/new.php b/core/new.php
new file mode 100644
--- /dev/null
+++ b/core/new.php
@@ -0,0 +1,2 @@
+<?php
+echo 1;
`);
  assert.equal(add[0].status, 'added');
  assert.equal(add[0].classification.role, 'production');
  assert.equal(applyFile('', add[0]).text, '<?php\necho 1;\n');

  const del = parsePatch(`diff --git a/core/old.php b/core/old.php
deleted file mode 100644
--- a/core/old.php
+++ /dev/null
@@ -1,2 +0,0 @@
-<?php
-echo 1;
`);
  assert.equal(del[0].status, 'deleted');
  assert.equal(applyFile('<?php\necho 1;\n', del[0]).text, '');

  const bin = parsePatch('diff --git a/core/x.png b/core/x.png\nBinary files a/core/x.png and b/core/x.png differ\n');
  assert.equal(bin[0].binary, true);
  assert.equal(applyFile('old', bin[0]).applied, false);

  const crlf = '<?php\r\n$a = 1;\r\n';
  const noNl = parsePatch(`diff --git a/core/x.php b/core/x.php
--- a/core/x.php
+++ b/core/x.php
@@ -1,2 +1,2 @@
 <?php
-$a = 1;
+$a = 2;
\\ No newline at end of file
`);
  assert.equal(applyFile(crlf, noNl[0]).text, '<?php\n$a = 2;');
});

test('reports a malformed hunk count without throwing', () => {
  const files = parsePatch(`diff --git a/core/x.php b/core/x.php
--- a/core/x.php
+++ b/core/x.php
@@ -1,9 +1,9 @@
 <?php
-$a = 1;
+$a = 2;
`);
  assert.equal(files.length, 1);
  assert.ok(files[0].warnings.length >= 1);
});

test('applies a hunk at a small offset instead of corrupting the file', () => {
  const file = parsePatch(`diff --git a/core/x.php b/core/x.php
--- a/core/x.php
+++ b/core/x.php
@@ -5,2 +5,2 @@
-a
+b
 c
`)[0];
  const base = 'zero\n<?php\na\nc\ntail\n';
  const applied = applyFile(base, file, { fuzz: 5 });
  assert.equal(applied.applied, true);
  assert.match(applied.text, /b/);
  assert.match(applied.text, /tail/);
  assert.ok(!applied.text.includes('zero\nb'));
});

test('counts cyclomatic and cognitive complexity deterministically', () => {
  const c = complexityOf('if ($a && $b) { foreach ($x as $y) { if ($y) { return 1; } } }');
  assert.equal(c.cyclomatic, 5);
  assert.ok(c.cognitive >= 6);
  assert.ok(c.nesting >= 2);
});

test('finds PHP methods and a new public API', () => {
  const scan = scanPhp(beforePhp + '');
  assert.ok(scan.symbols.some((s) => s.name === 'keep'));
  const after = scanPhp(applyFile(beforePhp, parsePatch(phpPatch)[0]).text);
  const added = after.symbols.find((s) => s.name === 'added');
  assert.ok(added);
  assert.equal(added.publicApi, true);
  assert.ok(added.complexity.cyclomatic >= 3);
});

test('JS method boundaries survive template literals with interpolation', () => {
  const scan = scanJs(`class Message {
  select(id) {
    return this.wrapper.querySelector(\`[data-id^="\${id}"]\`);
  }
  remove(id) {
    return this.wrapper.removeChild(this.select(id));
  }
}`);
  const names = scan.symbols.map((s) => s.name);
  assert.ok(names.includes('select'));
  assert.ok(names.includes('remove'));
  const select = scan.symbols.find((s) => s.name === 'select');
  assert.ok(select.lines <= 4, `select body should not swallow the next method (got ${select.lines} lines)`);
});

test('PHP heredocs and JS regex literals do not unbalance the scanners', () => {
  const php = scanPhp(`<?php
$sql = <<<SQL
if (x) { broken }
SQL;
function after() { if (1) { return 2; } }
`);
  const after = php.symbols.find((s) => s.name === 'after');
  assert.ok(after);
  assert.ok(after.lines <= 3, `function body should not swallow the heredoc (got ${after.lines})`);

  const js = scanJs(`const re = /}/;
function after(x) { if (x) { return /a{2}/.test(x); } }
`);
  const fn = js.symbols.find((s) => s.name === 'after');
  assert.ok(fn);
  assert.ok(fn.lines <= 3, `function body should not swallow the regex (got ${fn.lines})`);
});

test('detects a new render-array key assigned with bracket syntax', () => {
  const patch = `diff --git a/core/lib/Drupal/Core/Form/Example.php b/core/lib/Drupal/Core/Form/Example.php
--- a/core/lib/Drupal/Core/Form/Example.php
+++ b/core/lib/Drupal/Core/Form/Example.php
@@ -1,3 +1,4 @@
 <?php
 $element['#error_id'] = 'x';
+$element['#new_contract'] = 'y';
`;
  const profile = buildProfile({ issue: { nid: '0' }, patches: [{ path: 'r.patch', text: patch }], baseFile: () => null, existingSymbols: [] });
  assert.ok(profile.metrics.contracts.render_properties.some((x) => x.name === '#new_contract'));
  assert.ok(profile.gates.items.some((g) => g.id === 'new-render-contract'));
});

test('finds a JS behaviour, a helper and repeated DOM queries', () => {
  const scan = scanJs(`Drupal.behaviors.example = { attach(context) {
    const first = (c) => { const a = c.querySelectorAll('.item'); return a; };
    const b = context.querySelectorAll('.item');
    return first(context) && b;
  } };`);
  assert.ok(scan.symbols.some((s) => s.behaviour));
  const mech = mechanismsOf(scan.symbols.map((s) => s.body).join('\n'));
  assert.ok(mech.filter((m) => m.kind === 'dom-query' && m.selector === '.item').length >= 2);
});

test('builds a profile with requirements, gates and no score', () => {
  const profile = buildProfile({
    issue: { nid: '0', title: 'fixture' },
    patches: [
      { path: 'php.patch', text: phpPatch },
      { path: 'twig.patch', text: twigPatch },
    ],
    baseFile: (p) => (p.endsWith('Example.php') ? beforePhp : null),
    existingSymbols: [],
  });
  assert.ok(profile.requirements.length >= 2);
  assert.ok(profile.requirements.some((r) => r.change.includes('added')));
  assert.ok(profile.requirements.some((r) => r.change.startsWith('markup')));
  assert.ok(profile.gates.items.length >= 1);
  assert.ok(profile.gates.items.every((g) => g.not_a_verdict === true && g.review_required === true));
  assert.equal(Object.hasOwn(profile, 'score'), false);
  assert.equal(profile.generator.deterministic, true);
  assert.ok(profile.unknowns.some((u) => /approximation/i.test(u)));
});

test('gates are relative review triggers, not rejections', () => {
  const gates = gateRules({
    issue: {}, lines: { production: { added: 70, removed: 0, byType: { twig: { added: 2 }, js: { added: 68 } } }, tests: { added: 0, removed: 0 } },
    files: { production: ['a'], tests: [] }, symbols: { added: [] }, classChanges: { added: [] },
    newPublicMethods: [], newHooks: [], newBehaviours: [], newInterfaces: [], services: [], routes: [], libraries: [],
    stateMechanisms: [], architectureMechanisms: [], newRecursion: [], internalDuplicates: [], existing: [], repeatedSelectors: [], domQueries: [],
    assets: [], assetTotals: { known: false, files: 0 }, requirements: [], dependencies: { composer: [], npm: [], libraries: [], module_dependencies: [] },
    propertiesAdded: [], moduleDependencies: [], patches: [], partial: [], renderProperties: [], templateVariables: [], twigMacros: [],
  });
  const ids = gates.map((g) => g.id);
  assert.ok(ids.includes('markup-defect-large-js'));
  assert.ok(ids.includes('production-without-tests'));
  assert.ok(gates.every((g) => g.review_required === true && g.not_a_verdict === true));
});

test('reports are DRAFT, contain no score, and include the review sections', () => {
  const profile = buildProfile({
    issue: { nid: '0', title: 'fixture' }, patches: [{ path: 'php.patch', text: phpPatch }],
    baseFile: () => beforePhp, existingSymbols: [],
  });
  const md = renderMarkdown(profile);
  assert.match(md, /DRAFT/);
  assert.match(md, /No score is calculated/);
  assert.match(md, /Requirements-to-code mapping/);
  assert.match(md, /Subtractive testing/);
  assert.match(md, /Review gates/);
  assert.equal(/quality score:\s*\d/i.test(md), false);
  const packet = renderPacket(profile, { issueText: 'Requirement', relatedText: 'Related', prompt: 'Prompt', patchText: 'diff' });
  assert.match(packet, /independent/i);
  assert.match(packet, /Prompt/);
  assert.match(packet, /review JSON/i);
});

test('subtractive plan is non-destructive and names tests', () => {
  const profile = buildProfile({
    issue: { nid: '0' }, patches: [{ path: 'php.patch', text: phpPatch }], baseFile: () => beforePhp, existingSymbols: [],
  });
  const plan = renderSubtractPlan(profile, { testRefs: {} });
  assert.match(plan, /Nothing is deleted/);
  assert.match(plan, /Do not delete code merely because tests pass/);
  assert.match(plan, /Bounded workflow/);
});

test('cross-issue report is a candidate list, not a duplicate decision', () => {
  const md = renderCrossIssue({ generated_at: 'now', patches_scanned: 2, issues_scanned: 2, groups: [{ kind: 'symbol', name: 'helper', issues: ['1', '2'], patches: ['a.patch'], note: 'check' }], state_groups: [] });
  assert.match(md, /DRAFT/);
  assert.match(md, /not proof/);
  assert.match(md, /maintainer/);
  const skipped = renderCrossIssue({ generated_at: 'now', patches_scanned: 1, issues_scanned: 1, groups: [], state_groups: [], skipped: [{ path: 'x.patch', reason: 'larger than 3 MiB' }] });
  assert.match(skipped, /Skipped patch files/);
  assert.match(skipped, /larger than 3 MiB/);
});

test('the profile validates against its JSON Schema and has no consistency problem', () => {
  const schema = loadSchema(path.join(root, 'schemas/simplicity-profile.schema.json'));
  assert.deepEqual(schemaProblems(schema), []);
  const profile = buildProfile({ issue: { nid: '0' }, patches: [{ path: 'php.patch', text: phpPatch }], baseFile: () => beforePhp, existingSymbols: [] });
  assert.deepEqual(validate(profile, schema), []);
  assert.deepEqual(profileProblems(profile), []);
  const withScore = { ...profile, score: 42 };
  assert.ok(profileProblems(withScore).some((p) => /score/.test(p)));
  assert.ok(profileProblems({ ...profile, schema_version: '9.9.9' }, { schemaVersion: '0.1.0' }).some((p) => /schema_version/.test(p)));
  const missing = { ...profile }; delete missing.metrics;
  assert.ok(validate(missing, schema).some((e) => /missing required property metrics/.test(e.message)));
});

test('an empty patch stack produces a valid, empty profile rather than a crash', () => {
  const profile = buildProfile({ issue: { nid: '0' }, patches: [], baseFile: () => null, existingSymbols: [] });
  const schema = loadSchema(path.join(root, 'schemas/simplicity-profile.schema.json'));
  assert.deepEqual(validate(profile, schema), []);
  assert.deepEqual(profileProblems(profile), []);
  assert.equal(profile.requirements.length, 0);
  assert.equal(profile.metrics.lines.production.added, 0);
});

test('deterministic fuzz: malformed diffs and source snippets never throw', () => {
  let seed = 123456789;
  const rnd = () => { seed = (1103515245 * seed + 12345) % 2147483648; return seed / 2147483648; };
  const chars = 'abc{}()[]<>/\\\'"` \n\t+-@:#$';
  for (let n = 0; n < 300; n++) {
    let text = '';
    const len = 1 + Math.floor(rnd() * 300);
    for (let i = 0; i < len; i++) text += chars[Math.floor(rnd() * chars.length)];
    assert.doesNotThrow(() => parsePatch(text));
    assert.doesNotThrow(() => scanPhp(text));
    assert.doesNotThrow(() => scanJs(text));
    assert.doesNotThrow(() => complexityOf(text));
  }
});

test('the JSON Schema names the profile contract', () => {
  const schema = JSON.parse(fs.readFileSync(path.join(root, 'schemas/simplicity-profile.schema.json'), 'utf8'));
  const profile = buildProfile({ issue: { nid: '0' }, patches: [{ path: 'php.patch', text: phpPatch }], baseFile: () => beforePhp, existingSymbols: [] });
  for (const key of schema.required) assert.ok(Object.hasOwn(profile, key), `schema requires ${key}`);
  assert.equal(schema.$defs.gate.properties.not_a_verdict.const, true);
  assert.equal(schema.properties.metrics.$ref, '#/$defs/metrics');
});

test('componentOf groups Drupal paths for scope warnings', () => {
  assert.equal(componentOf('core/lib/Drupal/Core/Form/FormErrorHandler.php'), 'core/Form');
  assert.equal(componentOf('core/modules/system/templates/page.html.twig'), 'modules/system');
  assert.equal(componentOf('core/themes/claro/templates/page.html.twig'), 'themes/claro');
});
