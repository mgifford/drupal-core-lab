// The Playwright MCP hook (tools/playwright/lib/a11y/mcp-hook.mjs) attaches to every tab, whatever site the tab will show.
// Only a Lab page may use its bindings: a recorder report or an engines() call from any other origin is refused.
// No browser: a stand-in page keeps what the hook registers, and each call names the frame URL it came from.
// Run: node --test tests/lab/a11y-mcp-origin.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { initMCPPage, _internals } from '../../tools/playwright/lib/a11y/mcp-hook.mjs';
import { isLabUrl } from '../../tools/playwright/lib/a11y/context.mjs';

function standInPage(mainUrl) {
  const main = { url: () => mainUrl };
  const bindings = {};
  return {
    main,
    bindings,
    exposeBinding: async (name, fn) => { bindings[name] = fn; },
    addInitScript: async () => {},
    on: () => {},
    url: () => main.url(),
    mainFrame: () => main,
  };
}
const from = (url) => ({ frame: { url: () => url } });

test('isLabUrl: loopback fixtures and registered hosts pass; other sites, protocols and junk do not', () => {
  const hosts = new Map([['lab-before.ddev.site', 'baseline-x']]);
  assert.equal(isLabUrl('http://127.0.0.1:9000/x', hosts), true);
  assert.equal(isLabUrl('http://localhost/x', hosts), true);
  assert.equal(isLabUrl('https://LAB-before.ddev.site/node/1', hosts), true);
  assert.equal(isLabUrl('https://www.drupal.org/project/drupal', hosts), false);
  assert.equal(isLabUrl('https://lab-before.ddev.site.example.com/', hosts), false);
  assert.equal(isLabUrl('file:///etc/hosts', hosts), false);
  assert.equal(isLabUrl('not a url', hosts), false);
});

test('__labReport keeps reports from a Lab page and drops reports from any other site', async () => {
  const page = standInPage('https://www.drupal.org/');
  await initMCPPage({ page });
  const report = page.bindings.__labReport;
  const ps = _internals.state.pages.get(page);

  report(from('https://www.drupal.org/'), { planted: 'outside page' });
  report(from('about:blank'), { planted: 'blank frame on an outside page' });
  assert.deepEqual(ps.speechChanges || [], []);

  page.main.url = () => 'http://127.0.0.1:8123/fixture';   // the same tab moves on to a loopback fixture
  report(from('http://127.0.0.1:8123/fixture'), { kept: 1 });
  report(from('about:srcdoc'), { kept: 2 });   // a frame without its own URL runs with its page's origin
  report(from('https://ads.example.com/frame'), { planted: 'cross-origin frame on a Lab page' });
  assert.deepEqual(ps.speechChanges.map((r) => r.kept), [1, 2]);
});

test('engines() is refused on a page outside the Lab', async () => {
  const page = standInPage('https://www.drupal.org/');
  await initMCPPage({ page });
  const answer = await page.bindings.__labA11yBridge(from('https://www.drupal.org/'), { action: 'engines' });
  assert.equal(answer.ok, false);
  assert.equal(answer.error.code, 'origin-not-allowed');
});
