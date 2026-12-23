// Standalone viewer regression: no DDEV, Drupal, or external HTTP requests.
// node tools/playwright/viewer-layout.mjs [--chromium=/path/to/chrome]
// Uses the real viewer and its controls, with identical local frame fixtures.
import fs from 'node:fs';
import http from 'node:http';
import assert from 'node:assert/strict';
import { chromium } from '@playwright/test';
import { handoffHash } from '../compare/browser-handoff.mjs';
import { PNG } from 'pngjs';

const viewerPath = process.argv.find(a => a.startsWith('--viewer='))?.slice('--viewer='.length);
const html = fs.readFileSync(viewerPath || new URL('../compare/index.html', import.meta.url), 'utf8');
const executablePath = process.argv.find(a => a.startsWith('--chromium='))?.slice('--chromium='.length);
const fixture = '<!doctype html><html><head><style>html,body{margin:0;background:white}#sample{width:100px;height:100px;background:rgb(180,40,80)}</style></head><body><div id="sample"></div></body></html>';
const server = http.createServer((req, res) => {
  const url = new URL(req.url, 'http://localhost');
  if (url.pathname === '/') { res.setHeader('content-type', 'text/html'); res.end(html); return; }
  if (url.pathname === '/browser-handoff.mjs') { res.setHeader('content-type', 'text/javascript'); res.end(fs.readFileSync(new URL('../compare/browser-handoff.mjs', import.meta.url))); return; }
  if (url.pathname === '/media-preferences.mjs') { res.setHeader('content-type', 'text/javascript'); res.end(fs.readFileSync(new URL('../compare/media-preferences.mjs', import.meta.url))); return; }
  if (/^\/(before|after)\//.test(url.pathname)) { res.setHeader('content-type', 'text/html'); res.end(fixture); return; }
  res.setHeader('content-type', 'application/json');
  if (url.pathname === '/variants.json') {
    const origin = `http://127.0.0.1:${server.address().port}`;
    res.end(JSON.stringify({ origins: { before: origin + '/before', after: origin + '/after' }, state: { slug: 'layout', theme: 'auto', darkos: false }, variants: [{ slug: 'layout', label: 'Layout fixture', description: 'Identical pages', pages: ['/sample'], demo: { start: '/sample' }, steps: [], checks: [], observe: [] }] }));
  }
  else if (url.pathname === '/api/health') res.end(JSON.stringify({ before: { ok: true }, after: { ok: true } }));
  else res.end('{}');
});
await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
let browser;
let combinations = 0;
try {
  browser = await chromium.launch(executablePath ? { executablePath } : {});
  const viewports = [{ width: 1500, height: 1000 }, { width: 760, height: 900 }];
  const cases = viewports.flatMap(viewport => [{ viewport, mobile: '320px' }, { viewport, mobile: '375px' }]);
  for (const { viewport, mobile } of cases) {
    const page = await browser.newPage({ viewport });
    // Exercise the previous mobile width through a saved comparison.
    const hash = mobile === '375px' ? handoffHash({
      version: 1, slug: 'layout', paths: { before: '/sample', after: '/sample' }, controls: { width: mobile },
    }) : '';
    await page.goto(`http://127.0.0.1:${server.address().port}/${hash}`);
    await page.waitForFunction(() => document.querySelector('#fa').src.includes('/sample'));
    await page.frameLocator('#fa').locator('#sample').waitFor();
    assert.deepEqual(await page.locator('input[name=width]').evaluateAll(inputs => inputs.map(i => i.value)), [mobile, '768px', 'half']);
    if (hash) assert.equal(await page.locator('input[name=width]:checked').inputValue(), mobile);
    for (const colors of [{ colorScheme: 'light', forcedColors: 'none' }, { colorScheme: 'dark', forcedColors: 'none' }, { colorScheme: 'light', forcedColors: 'active' }]) {
      await page.emulateMedia(colors);
      for (const width of (hash ? [mobile] : [mobile, '768px', 'half'])) {
        await page.locator(`input[name=width][value="${width}"]`).check();
        for (const mode of ['onion', 'slider', 'diff', 'side', 'diff', 'onion']) {
          await page.locator(`input[name=view][value="${mode}"]`).check();
          await page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))));
          const geometry = await page.evaluate(() => ['fb', 'fa'].map(id => {
            const f = document.getElementById(id), p = f.parentElement, b = f.getBoundingClientRect(), s = getComputedStyle(p);
            return { x: b.x, y: b.y, width: b.width, height: b.height, availableWidth: p.clientWidth, availableHeight: p.clientHeight, heading: p.querySelector('h2').getBoundingClientRect().height, background: s.backgroundColor, viewportWidth: f.contentWindow.innerWidth };
          }));
          for (const g of geometry) {
            const expectedWidth = width === 'half' ? g.availableWidth : Number.parseInt(width, 10);
            assert(Math.abs(g.width - expectedWidth) < 2, `${mode}/${width}: width ${g.width}, expected ${expectedWidth}`);
            assert(Math.abs(g.viewportWidth - expectedWidth) < 2, `${mode}/${width}: embedded viewport differs`);
            if (mode !== 'side') {
              assert(Math.abs(g.height - g.availableHeight) < 2, `${mode}/${width}: unused vertical space (${g.height}/${g.availableHeight})`);
              assert.equal(g.heading, 0);
              assert(/rgba\([^)]*,\s*0\)$/.test(g.background), `Overlay wrapper is opaque: ${g.background}`);
            }
          }
          if (mode === 'slider') {
            const range = page.getByRole('slider', { name: 'Before width' });
            const line = page.locator('#divider');
            const frame = geometry[1];
            const mid = await line.boundingBox();
            assert(Math.abs(mid.x + mid.width / 2 - frame.x - frame.width / 2) < 1);
            const hit = () => page.evaluate(() => {
              const { x, y, width } = document.querySelector('#fa').getBoundingClientRect();
              return [0.25, 0.75].map(part => document.elementFromPoint(x + width * part, y + 40).id);
            });
            assert.deepEqual(await hit(), ['fb', 'fa']);
            await range.press('Home');
            assert.deepEqual(await hit(), ['fa', 'fa']);
            await range.press('End');
            assert.deepEqual(await hit(), ['fb', 'fb']);
            await range.press('ArrowLeft');
            assert.equal(await range.inputValue(), '99');
            await range.evaluate(element => {
              element.value = '50';
              element.dispatchEvent(new Event('input', { bubbles: true }));
            });
            const handle = await line.boundingBox();
            await page.mouse.move(handle.x + handle.width / 2, handle.y + 40);
            await page.mouse.down();
            await page.mouse.move(frame.x + frame.width * 0.35, frame.y + 40, { steps: 3 });
            assert.equal(await range.inputValue(), '35', `${viewport.width}/${colors.forcedColors}/${mode}/${width}`);
            await page.mouse.move(frame.x + frame.width / 2, frame.y + 40);
            await page.mouse.up();
            assert.equal(await range.inputValue(), '50');
          }
          if (mode !== 'side') {
            assert(Math.abs(geometry[0].x - geometry[1].x) < 1 && Math.abs(geometry[0].y - geometry[1].y) < 1, 'Frames are misaligned');
            assert.equal(await page.locator('#syncscroll').isDisabled(), true);
            if (mode === 'diff' && colors.forcedColors === 'none') {
              const box = await page.frameLocator('#fa').locator('#sample').boundingBox();
              const image = PNG.sync.read(await page.screenshot({ clip: { x: box.x + 20, y: box.y + 20, width: 1, height: 1 } }));
              assert(image.data[0] < 5 && image.data[1] < 5 && image.data[2] < 5, `Identical pixels must be black, got ${[...image.data]}`);
            }
          }
          else assert.equal(await page.locator('#syncscroll').isDisabled(), false);
          combinations++;
        }
      }
    }
    await page.close();
  }
  console.log(`PASS: ${combinations} layout combinations; fixed device widths, full desktop width/overlay height, frame alignment, difference pixels, and scroll controls. Chromium ${browser.version()}.`);
}
finally { if (browser) await browser.close(); await new Promise(resolve => server.close(resolve)); }
