#!/usr/bin/env node
// Measures the rendered accessibility roles of the standalone fixture in real Firefox through Marionette
// and Gecko's accessibility API (W3C Get Computed Role / Get Computed Label). This is Firefox's own
// accessibility mapping, not a DOM-derived role guess.
//
// Firefox must run with MOZ_REMOTE_ALLOW_SYSTEM_ACCESS=1 (needed for Marionette system access) and with its
// content sandbox disabled here, because the harness sandbox forbids sandbox_init(). Those are test-harness
// settings; they do not change the accessibility mapping.
//
// Usage: node reports/issues/3566687/fixtures/standalone/measure-firefox.mjs [--out=<dir>]
import fs from 'node:fs';
import net from 'node:net';
import os from 'node:os';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const outRoot = path.resolve(process.argv.find((a) => a.startsWith('--out='))?.slice(6) || path.join(here, '..', '..', 'browser', 'raw'));
const EDITIONS = ['baseline', 'mr', 'col-only', 'narrow-row'];
const FF = '/Applications/Firefox.app/Contents/MacOS/firefox';
const PORT = Number(process.env.FF_PORT || 2845);

// --- Marionette client ---------------------------------------------------------------------------
function connect(port, timeout = 45000) {
  return new Promise((res, rej) => {
    const t0 = Date.now();
    const tryc = () => {
      const s = net.connect(port, '127.0.0.1');
      s.once('connect', () => res(s));
      s.once('error', () => { if (Date.now() - t0 > timeout) rej(new Error('connect timeout')); else setTimeout(tryc, 250); });
    };
    tryc();
  });
}

function marionette(sock) {
  let buf = Buffer.alloc(0);
  const pending = new Map();
  let id = 0;
  sock.on('data', (d) => {
    buf = Buffer.concat([buf, d]);
    while (true) {
      const colon = buf.indexOf(58);
      if (colon < 0) return;
      const len = parseInt(buf.slice(0, colon).toString(), 10);
      if (buf.length < colon + 1 + len) return;
      const payload = JSON.parse(buf.slice(colon + 1, colon + 1 + len).toString());
      buf = buf.slice(colon + 1 + len);
      if (payload[0] === 1) {
        const p = pending.get(payload[1]);
        if (p) { pending.delete(payload[1]); payload[2] !== null ? p.rej(new Error(JSON.stringify(payload[2]))) : p.res(payload[3]); }
      }
    }
  });
  return (name, params = {}) => {
    const myid = ++id;
    const msg = JSON.stringify([0, myid, name, params]);
    return new Promise((res, rej) => { pending.set(myid, { res, rej }); sock.write(Buffer.byteLength(msg) + ':' + msg); });
  };
}

function launch() {
  const prof = fs.mkdtempSync('/tmp/ff3566687-');
  fs.writeFileSync(path.join(prof, 'user.js'), [
    `user_pref("marionette.port", ${PORT});`,
    'user_pref("marionette.enabled", true);',
    'user_pref("security.sandbox.content.level", 0);',
    'user_pref("accessibility.force_disabled", 0);',
    'user_pref("fission.autostart", false);',
    'user_pref("browser.tabs.remote.autostart", false);',
    'user_pref("browser.shell.checkDefaultBrowser", false);',
    'user_pref("browser.startup.homepage_override.mstone", "ignore");',
    'user_pref("toolkit.telemetry.reportingpolicy.firstRun", false);',
  ].join('\n'));
  const env = { ...process.env, MOZ_DISABLE_CONTENT_SANDBOX: '1', MOZ_DISABLE_GPU_SANDBOX: '1', MOZ_HEADLESS: '1', MOZ_REMOTE_ALLOW_SYSTEM_ACCESS: '1' };
  const proc = spawn(FF, ['--headless', '--no-remote', '--marionette', '--profile', prof, 'about:blank'], { env, stdio: ['ignore', 'ignore', 'pipe'], detached: true });
  let err = '';
  proc.stderr.on('data', (d) => { err += String(d); });
  return { proc, err: () => err, prof };
}

fs.mkdirSync(outRoot, { recursive: true });
const launched = launch();
let sock;
try {
  sock = await connect(PORT);
} catch (e) {
  console.error('Firefox did not open the Marionette port.', e.message);
  console.error(launched.err().split('\n').filter((l) => /error|Error|profile|sandbox_init/.test(l)).slice(0, 10).join('\n'));
  try { process.kill(-launched.proc.pid, 'SIGKILL'); } catch {}
  process.exit(2);
}
const send = marionette(sock);
await new Promise((r) => setTimeout(r, 800));
const session = await send('WebDriver:NewSession', { capabilities: { alwaysMatch: { browserName: 'firefox' } } });
const version = session.capabilities.browserVersion;
const all = { browser: 'Firefox (real application)', version, os: `${os.type()} ${os.release()} (${os.arch()})`, measuredAt: new Date().toISOString(), note: 'Roles and names from Gecko accessibility API via W3C Get Computed Role/Label (Marionette). Row/column position and header-cell relations are not exposed by this interface.', editions: {} };

for (const edition of EDITIONS) {
  const file = path.join(here, `${edition}.html`);
  await send('WebDriver:Navigate', { url: 'file://' + file });
  await new Promise((r) => setTimeout(r, 700));
  const els = await send('WebDriver:FindElements', { using: 'css selector', value: '[data-cell]' });
  const keys = await send('WebDriver:ExecuteScript', {
    script: 'return [...document.querySelectorAll("[data-cell]")].map(e => e.getAttribute("data-cell"));',
    args: [],
  });
  const cells = [];
  for (let i = 0; i < els.length; i++) {
    const uuid = Object.values(els[i])[0];
    const key = keys[i];
    const val = (r) => (r && typeof r === 'object' && 'value' in r ? r.value : r);
    let role = null; let name = null; let props = null;
    try { role = val(await send('WebDriver:GetComputedRole', { id: uuid })); } catch (e) { role = 'ERR:' + e.message.slice(0, 60); }
    try { name = val(await send('WebDriver:GetComputedLabel', { id: uuid })); } catch (e) { name = 'ERR:' + e.message.slice(0, 60); }
    try { props = val(await send('Marionette:GetAccessibilityPropertiesForElement', { id: uuid })); } catch (e) { props = null; }
    const dom = val(await send('WebDriver:GetElementAttribute', { id: uuid, name: 'data-cell' }));
    const scope = val(await send('WebDriver:GetElementAttribute', { id: uuid, name: 'scope' }));
    cells.push({ key: dom ?? key, tag: null, scope: scope ?? null, ax: { role, name, properties: props ? { role: props.role, label: props.label, parent: props.parent, childCount: props.children?.length } : null } });
  }
  all.editions[edition] = { edition, file: path.relative(process.cwd(), file), cells };
  console.log(`${edition}: ${cells.length} cells measured`);
}

fs.writeFileSync(path.join(outRoot, 'firefox-all.json'), JSON.stringify(all, null, 2) + '\n');
console.log(`\nFirefox ${version} on ${all.os}`);
try { await send('WebDriver:DeleteSession'); } catch {}
try { process.kill(-launched.proc.pid, 'SIGKILL'); } catch {}
process.exit(0);
