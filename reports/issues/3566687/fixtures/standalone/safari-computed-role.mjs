#!/usr/bin/env node
// Measures genuine Safari/WebKit computed roles for the fixture using safaridriver and the W3C
// "Get Computed Role" / "Get Computed Label" commands (which Safari implements from WebKit's
// accessibility layer). This is the missing Safari evidence for #3566687.
//
// It needs Safari's "Allow Remote Automation" switch on:
//   Safari > Settings > Advanced > Show features for web developers,
//   then Develop > Allow Remote Automation (or: sudo safaridriver --enable).
// The lab does not change that setting by itself.
//
// Usage:
//   node reports/issues/3566687/fixtures/standalone/safari-computed-role.mjs
//   node reports/issues/3566687/fixtures/standalone/safari-computed-role.mjs --url=https://repro-baseline-3566687.ddev.site/repro-3566687
//   node reports/issues/3566687/fixtures/standalone/safari-computed-role.mjs --port=4455   (use an already-running safaridriver)
//
// Writes reports/issues/3566687/browser/raw/safari-<edition|url>.json and prints a roles summary.
// When no session can be created it prints the exact reason and exits 3; nothing is retried silently.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const issueDir = path.resolve(here, '..', '..');
const outRoot = path.join(issueDir, 'browser', 'raw');
const arg = (name, def) => process.argv.find((a) => a.startsWith(`--${name}=`))?.slice(name.length + 3) ?? def;
const EDITIONS = ['baseline', 'mr', 'col-only', 'narrow-row'];
const givenUrl = arg('url', '');
const port = Number(arg('port', '4455'));
const base = `http://127.0.0.1:${port}`;
const timeout = (ms) => AbortSignal.timeout(ms);

async function http(method, url, body) {
  const r = await fetch(base + url, {
    method,
    headers: { 'Content-Type': 'application/json' },
    body: body === undefined ? undefined : JSON.stringify(body),
    signal: timeout(20000),
  });
  const j = await r.json().catch(() => ({}));
  return { status: r.status, json: j };
}

async function ensureDriver() {
  try {
    const s = await http('GET', '/status');
    if (s.json?.value?.ready) return null;
  } catch { /* not running */ }
  const proc = spawn('safaridriver', ['-p', String(port)], { stdio: ['ignore', 'ignore', 'ignore'], detached: true });
  for (let i = 0; i < 40; i++) {
    await new Promise((r) => setTimeout(r, 250));
    try {
      const s = await http('GET', '/status');
      if (s.json?.value?.ready) return proc;
    } catch { /* keep waiting */ }
  }
  return proc;
}

const driver = await ensureDriver();
const created = await http('POST', '/session', {
  capabilities: { alwaysMatch: { browserName: 'safari', 'safari:automaticInspection': false } },
});
if (created.status !== 200) {
  console.log('Safari session could not be created.');
  console.log(JSON.stringify(created.json, null, 2));
  console.log('\nEnable Safari > Settings > Advanced > Show features for web developers, then');
  console.log('Develop > Allow Remote Automation (or run: sudo safaridriver --enable), and retry.');
  console.log('This is the one manual step that turns the Safari row of BROWSER-MATRIX.md from "outstanding" to measured.');
  try { process.kill(-driver.pid, 'SIGKILL'); } catch { /* gone */ }
  process.exit(3);
}
const sid = created.json.value.sessionId;
const version = created.json.value.capabilities?.browserVersion ?? 'Safari';
const evidence = { browser: 'Safari (real application, safaridriver)', version, os: `${os.type()} ${os.release()} (${os.arch()})`, measuredAt: new Date().toISOString(), source: 'W3C Get Computed Role / Get Computed Label', editions: {} };

const targets = givenUrl
  ? [{ id: 'url', url: givenUrl }]
  : EDITIONS.map((e) => ({ id: e, url: 'file://' + path.join(here, `${e}.html`) }));

for (const target of targets) {
  const nav = await http('POST', `/session/${sid}/url`, { url: target.url });
  if (nav.status !== 200) { console.log('navigate failed', target.url, JSON.stringify(nav.json)); continue; }
  await new Promise((r) => setTimeout(r, 500));
  const found = await http('POST', `/session/${sid}/elements`, { using: 'css selector', value: '[data-cell]' });
  const refs = Object.values(found.json.value || {}).flat();
  const cells = [];
  for (const ref of refs) {
    const eid = ref['element-6066-11e4-a52e-4f735466cecf'] ?? ref.ELEMENT;
    if (!eid) continue;
    const keyResp = await http('GET', `/session/${sid}/element/${eid}/attribute/data-cell`);
    const scopeResp = await http('GET', `/session/${sid}/element/${eid}/attribute/scope`);
    const roleResp = await http('GET', `/session/${sid}/element/${eid}/computedrole`);
    const labelResp = await http('GET', `/session/${sid}/element/${eid}/computedlabel`);
    cells.push({
      key: keyResp.json?.value,
      scope: scopeResp.json?.value ?? null,
      ax: {
        role: roleResp.status === 200 ? roleResp.json?.value : `UNSUPPORTED(${roleResp.status})`,
        name: labelResp.status === 200 ? labelResp.json?.value : `UNSUPPORTED(${labelResp.status})`,
      },
    });
  }
  evidence.editions[target.id] = { target: target.id, url: target.url, cells };
  console.log(`${target.id}: ${cells.length} cells; roles: ${[...new Set(cells.map((c) => c.ax.role))].join(', ')}`);
}

fs.mkdirSync(outRoot, { recursive: true });
const file = path.join(outRoot, `safari-${givenUrl ? 'url' : 'all'}.json`);
fs.writeFileSync(file, JSON.stringify(evidence, null, 2) + '\n');
console.log(`\nSafari ${version} on ${evidence.os}`);
console.log(`wrote ${path.relative(process.cwd(), file)}`);
await http('DELETE', `/session/${sid}`).catch(() => {});
try { if (driver) process.kill(-driver.pid, 'SIGKILL'); } catch { /* gone */ }
process.exit(0);
