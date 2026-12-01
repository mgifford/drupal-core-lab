// Generates the static demonstrations for the form-error-association investigation.
// Plain HTML/CSS + a little vanilla JS. No build step beyond this file.
//   node reports/investigations/form-error-association/demos/build.mjs
//
// The demos illustrate RENDERED HTML. They do not reproduce Drupal's server-side
// validation, element lookup or theme pipeline. Every page says so.

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));

const style = `
  :root { color-scheme: light dark; }
  body { font: 1rem/1.6 system-ui, sans-serif; max-width: 60rem; margin: 0 auto; padding: 1rem; }
  h1 { font-size: 1.6rem; } h2 { font-size: 1.25rem; margin-top: 2rem; }
  code, .frag { font-family: ui-monospace, monospace; }
  .pair { display: flex; flex-wrap: wrap; gap: 1rem; }
  .card { flex: 1 1 18rem; border: 1px solid CanvasText; border-radius: .4rem; padding: 1rem; }
  .card.bad { border-width: 3px; }
  .card.good { border-width: 3px; }
  .label { font-weight: 700; }
  .missing { outline: 3px dashed currentColor; padding: .5rem; }
  .status { margin-top: 1rem; min-height: 1.5rem; }
  a:focus-visible, input:focus-visible, textarea:focus-visible { outline: 3px solid currentColor; outline-offset: 2px; }
  .note { border-left: 4px solid currentColor; padding-left: .75rem; }
  table { border-collapse: collapse; } th, td { text-align: left; padding: .25rem .5rem; border-bottom: 1px solid; }
`;

const script = `
  const status = document.getElementById('status');
  document.querySelectorAll('a[data-demo]').forEach((a) => {
    a.addEventListener('click', () => {
      const id = decodeURIComponent(a.getAttribute('href').slice(1));
      const target = document.getElementById(id);
      status.textContent = target
        ? 'The fragment resolved to <' + target.tagName.toLowerCase() + ' id="' + id + '">.'
        : 'The fragment ' + a.getAttribute('href') + ' matches no element on this page. Nothing moves.';
    });
  });
`;

function page({ slug, title, issue, intro, before, after, control, why, table }) {
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${title} — Drupal core lab demonstration</title>
<style>${style}</style>
</head>
<body>
<a href="#main">Skip to the demonstration</a>
<main id="main">
<h1>${title}</h1>
<p><strong>Issue:</strong> <a href="https://www.drupal.org/project/drupal/issues/${issue}">#${issue}</a>.
<strong>Status:</strong> a rendered-HTML illustration from the Lab, not a Drupal site.</p>
<p class="note">This page shows the HTML a Drupal form produces. It does <em>not</em> reproduce
Drupal's server-side validation, its element lookup, or its theme pipeline. The fragments below are
the ones the Lab measured; activating a broken link here has the same visible effect as in Drupal —
nothing — but for illustration only.</p>
<p>${intro}</p>

<div class="pair">
  <section class="card bad" aria-labelledby="${slug}-before">
    <h2 id="${slug}-before">Before — what is rendered today</h2>
    ${before}
  </section>
  <section class="card good" aria-labelledby="${slug}-after">
    <h2 id="${slug}-after">After — the intended target</h2>
    ${after}
  </section>
</div>

<h2>The control under test (rendered once)</h2>
${control}
<p id="status" class="status" role="status" aria-live="polite"></p>

<h2>Why the two differ</h2>
<p>${why}</p>
${table ? table : ''}
<p><a href="index.html">All demonstrations</a></p>
</main>
<script>${script}</script>
</body>
</html>
`;
}

const demos = [
  {
    slug: '3635418',
    file: '3635418.html',
    title: 'A summary link that points at a widget container',
    issue: '3635418',
    intro: 'A required <code>text_long</code> field with two deltas. Validation fails on the second delta, so the summary links to it.',
    before: `<p class="frag">Fragment: <code>#edit-field-tags-1</code></p>
<p><a href="#edit-field-tags-1" data-demo>Tags</a></p>
<p>Matches nothing: the widget item container's id is never printed.</p>`,
    after: `<p class="frag">Fragment: <code>#edit-field-tags-1-value</code></p>
<p><a href="#edit-field-tags-1-value" data-demo>Tags</a></p>
<p>Matches the textarea below.</p>`,
    control: `<label for="edit-field-tags-1-value">Tags, delta 2</label>
<textarea id="edit-field-tags-1-value" name="field_tags[1][value]" rows="2"></textarea>`,
    why: 'The widget\'s <code>errorElement()</code> returns the item container rather than its <code>value</code> child. The container\'s <code>#id</code> is never printed, so the fragment has no target. Returning <code>$element[&apos;value&apos;]</code> gives the textarea\'s own id.',
    table: `<table><caption>Measured on core 0387fb948f7 and with MR !17698</caption>
<thead><tr><th>Shape</th><th>Pristine fragment</th><th>Matches</th><th>With !17698</th></tr></thead>
<tbody>
<tr><td>text_long, delta 2</td><td><code>#edit-field-lab-textarea-1</code></td><td>0 elements</td><td>PASS</td></tr>
<tr><td>text, delta 2</td><td><code>#edit-field-lab-textfield-1</code></td><td>0 elements</td><td>PASS</td></tr>
</tbody></table>`,
  },
  {
    slug: '3557245',
    file: '3557245.html',
    title: 'A logical id that is not the rendered id',
    issue: '3557245',
    intro: 'An element declares both <code>#id</code> and <code>#attributes[&apos;id&apos;]</code>, and the two differ. Drupal renders the attribute id.',
    before: `<p class="frag">Fragment: <code>#lab-fapi-id</code> — built from <code>#id</code></p>
<p><a href="#lab-fapi-id" data-demo>Custom ID</a></p>
<p>Matches nothing: the element renders <code>lab-rendered-id</code>.</p>`,
    after: `<p class="frag">Fragment: <code>#lab-rendered-id</code> — built from <code>#attributes[&apos;id&apos;]</code></p>
<p><a href="#lab-rendered-id" data-demo>Custom ID</a></p>
<p>Matches the input below.</p>`,
    control: `<label for="lab-rendered-id">Custom ID</label>
<input id="lab-rendered-id" name="custom" aria-describedby="lab-help">
<p id="lab-help">Author-supplied help.</p>`,
    why: 'Form preprocessing seeds the template attribute <code>id</code> from <code>#id</code>; <code>ThemeManager::render()</code> then merges the element\'s <code>#attributes</code> over it, so <code>#attributes[&apos;id&apos;]</code> wins in the HTML. Preferring it fixes this shape — but not the image widget, where the owning element has no such attribute and the control is <code>…-0-upload</code>.',
    table: `<table><caption>The identifier guard measured at MR !16520 head 4627ee349194</caption>
<thead><tr><th><code>#id</code></th><th>Usable fragment?</th><th>Pristine</th><th>!16520</th></tr></thead>
<tbody>
<tr><td>absent</td><td>no</td><td>no link</td><td>link with empty fragment</td></tr>
<tr><td><code>''</code></td><td>no</td><td>no link</td><td>link with empty fragment</td></tr>
<tr><td><code>0</code></td><td>no</td><td>no link</td><td>no link</td></tr>
<tr><td><code>'0'</code></td><td>yes</td><td>no link</td><td>link</td></tr>
</tbody></table>`,
  },
  {
    slug: '3589057',
    file: '3589057.html',
    title: 'An error owned by an element that is never printed',
    issue: '3589057',
    intro: 'A field widget owns the error. The logical name resolves to it correctly; its id is simply not in the page.',
    before: `<p class="frag">Fragment: <code>#edit-field-myfield</code> — the widget container</p>
<p><a href="#edit-field-myfield" data-demo>My field</a></p>
<p>Matches nothing. Only the wrapper and the control are printed.</p>`,
    after: `<p class="frag">Fragment: <code>#edit-field-myfield-0-value</code> — the control</p>
<p><a href="#edit-field-myfield-0-value" data-demo>My field</a></p>
<p>Matches the input below.</p>`,
    control: `<div id="edit-field-myfield-wrapper">
  <label for="edit-field-myfield-0-value">My field</label>
  <input id="edit-field-myfield-0-value" name="field_myfield[0][value]">
</div>`,
    why: '<code>setErrorByName()</code> stores a string and performs no lookup; <code>FormElementHelper::getElementByName()</code> matched the intended element by <code>#parents</code>. The failure is that the element\'s <code>#id</code> is not printed. Walking to the parent wrapper does not fix it either — measured: the wrapper id is also absent for image and file widgets, and the file widget regresses.',
    table: `<table><caption>Measured with a lab port of MR !16017 on core 0387fb948f7</caption>
<thead><tr><th>Scenario</th><th>Pristine</th><th>!16017 (port)</th></tr></thead>
<tbody>
<tr><td>image widget</td><td>FAIL <code>#edit-field-lab-image-0</code></td><td>FAIL <code>#edit-field-lab-image</code></td></tr>
<tr><td>file widget</td><td>PASS</td><td>FAIL <code>#edit-field-lab-file</code></td></tr>
<tr><td>nested container</td><td>FAIL</td><td>FAIL</td></tr>
</tbody></table>`,
  },
  {
    slug: '3083103',
    file: '3083103.html',
    title: 'An error message with no identity to reference',
    issue: '3083103',
    intro: 'Two identical invalid controls. Only one is programmatically associated with its error text, because only one error container has an id.',
    before: `<p>Error containers rendered by the default admin theme carry no <code>id</code>:</p>
<div class="missing">
  <p><label for="name-a">Name</label>
  <input id="name-a" name="name_a" aria-invalid="true"></p>
  <div class="error-message">Name field is required.</div>
</div>
<p>The control has <code>aria-invalid="true"</code> and nothing else: there is no element to point
<code>aria-describedby</code> at. This is the measured default-theme result (16 of 16 error
containers with <code>id: null</code>).</p>`,
    after: `<p>The error content carries the id, so the control can reference it:</p>
<p><label for="name-b">Name</label>
<input id="name-b" name="name_b" aria-invalid="true" aria-describedby="name-help name-b--error-message">
<p id="name-help">Your full name.</p></p>
<div id="name-b--error-message" class="error-message">Name field is required.</div>
<p><a href="#name-b--error-message" data-demo>Check that the referenced error exists</a></p>`,
    control: `<p>Not applicable: this demonstration deliberately shows two controls, one without and one with an association.</p>`,
    why: 'The id has to travel with the rendered error content. Both recorded proposals made it a template variable, which a theme can omit — and the default admin theme does. Carrying it with the content is what the Lab proof of concept does. Its open limitation: an app-supplied duplicate <code>#id</code> produces a duplicated derived id, so the two-instance case fails.',
    table: `<table><caption>Bounded execution of the recursion report</caption>
<thead><tr><th>Variant</th><th>Grouped form</th><th>Ungrouped form</th></tr></thead>
<tbody>
<tr><td>Pristine</td><td>PASS 6.6 s</td><td>—</td></tr>
<tr><td>August 6 patch</td><td><strong>no completion at 180 s</strong></td><td>PASS 27.4 s</td></tr>
<tr><td>Lab proof of concept</td><td>PASS 17.5 s</td><td>—</td></tr>
</tbody></table>`,
  },
];

for (const d of demos) {
  fs.writeFileSync(path.join(here, d.file), page(d));
}

const index = `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Form error association and navigation — demonstrations</title>
<style>${style}</style>
</head>
<body>
<main id="main">
<h1>Form error association and navigation: demonstrations</h1>
<p class="note">These pages illustrate the rendered HTML measured by the Lab. They do not
reproduce Drupal's server-side logic.</p>
<p>Four issues, three of which produce the same visible symptom by different routes:</p>
<ul>
${demos.map((d) => `<li><a href="${d.file}">#${d.issue} — ${d.title}</a></li>`).join('\n')}
</ul>
<h2>The relationships in one table</h2>
<table>
<caption>Which stage each issue fails at</caption>
<thead><tr><th>Issue</th><th>Fails at</th><th>Fixed by</th></tr></thead>
<tbody>
<tr><td>#3635418</td><td>Which element owns the error</td><td>MR !17698 (two lines)</td></tr>
<tr><td>#3557245</td><td>Which id the link uses</td><td>MR !16520, partly</td></tr>
<tr><td>#3589057</td><td>Whether the owning element's id is printed</td><td>No proposal yet</td></tr>
<tr><td>#3083103</td><td>Whether the error text has an id to reference</td><td>Lab proof of concept, not ready</td></tr>
</tbody>
</table>
<p>Read the analysis: <a href="../RELATIONSHIPS.md">RELATIONSHIPS.md</a>,
<a href="../ARCHITECTURE.md">ARCHITECTURE.md</a>, <a href="../COMPATIBILITY.md">COMPATIBILITY.md</a>.</p>
</main>
</body>
</html>
`;
fs.writeFileSync(path.join(here, 'index.html'), index);
console.log(`wrote ${demos.length + 1} pages to ${here}`);
