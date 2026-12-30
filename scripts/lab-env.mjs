// Start, stop and inspect the lab's DDEV environments by variant name. Two sites at a time is the normal state:
// a core, and the same core with an issue's patch.
//   node scripts/lab-env.mjs status                 what exists, what is running, which variant uses it
//   node scripts/lab-env.mjs resources [--json]    read-only: containers, Chrome, Mutagen, memory/CPU and task association
//   node scripts/lab-env.mjs chrome <slug> start|stop  start or stop only the pair's Chrome services (Drupal keeps running)
//   node scripts/lab-env.mjs capacity [--kind=test] [--json]  observe-only advice from active leases, wrapped operations and Docker memory
//   node scripts/lab-env.mjs start <slug> [--browser] [--chrome]  start both environments AND the side-by-side viewer (retries DDEV's router flake);
//                                                   Selenium Chrome is stopped unless --chrome (try-tests.mjs starts it when a browser test needs it);
//                                                   --browser also opens the viewer in the lab browser (forced-colours switch built in, own profile in .lab-browser)
//   node scripts/lab-env.mjs browser [--reset]      open the viewer in the lab browser (needs the viewer running); --reset deletes its saved profile
//   node scripts/lab-env.mjs stop <slug|all>        stop the viewer and both environments (data is kept; start brings them back)
//   Viewer: https://drupal-compare.ddev.site (needs `ddev start` once in tools/compare/site) or http://localhost:8100. Log: .lab-viewer.log; pid: .lab-viewer.pid (both gitignored).
//   node scripts/lab-env.mjs delete <slug> --yes    DELETE both environments and their worktrees (rebuild with setup.mjs)
//   node scripts/lab-env.mjs retire <slug> --yes    delete, but only once the issue's evidence is safe: refuses while reports/issues/<nid>/ has
//                                                   uncommitted or unpushed changes, or while the baseline has undeclared edits (--force overrides)
//   node scripts/lab-env.mjs reset <slug> --yes     reset both SITES (database and files) to the variant's starting state: minutes, almost no disk, keeps checkout and patches
//   node scripts/lab-env.mjs trim <slug|all> [--deep]  free regenerable disk space (test output, snapshots); --deep also removes core/node_modules (about 400 MB each)
//   node scripts/lab-env.mjs disk                   free space, what each environment uses, and what is safe to remove
//   node scripts/lab-env.mjs deps [--json]          read-only: node_modules/vendor sizes and lockfile keys per environment
//   node scripts/lab-env.mjs reconcile [--apply] [--grace=30] [--json]  show running lab projects, their lease/session and whether they are safe to stop; --apply stops only the safe ones (data is kept)
//   node scripts/lab-env.mjs release-deps <slug|all> [--yes] [--vendor]  dry-run by default: remove regenerable dependencies from STOPPED, unleased environments; --vendor also removes composer vendor (restored on start)
// `stop all` stops every lab environment but leaves the small drupal-compare address project running.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import http from 'node:http';
import { spawnSync, execFileSync, spawn } from 'node:child_process';
import { labRoot, variants, envDir, reportsDir, ddevName } from '../tools/compare/lib.mjs';
import { identity, headOf } from '../tools/compare/env-state.mjs';
import { sideState } from '../tools/compare/contrib-state.mjs';
import { prereqProblems, prereqMessage } from '../tools/compare/prereqs.mjs';
import { claimLease, releaseLease, leaseRows, protectionMessage } from '../tools/compare/leases.mjs';
import { dockerContainers } from '../tools/resource/adapters/docker.mjs';
import { parsePair } from '../tools/resource/units.mjs';
import { loadTasks } from '../tools/resource/tasks.mjs';
import { readRunning, loadBudgets } from '../tools/resource/budgets.mjs';
import { capacityDecision } from '../tools/compare/scheduler.mjs';
import { decideEnvironment, findSessionActivity } from '../tools/compare/reconcile.mjs';
import { leaseFileFor } from '../tools/compare/lease-path.mjs';
import { readLabConfig } from '../tools/compare/lab-config.mjs';
import { retentionSettings, planRetention, evidenceProblems, trackedDirty, lastActivityMs } from '../tools/compare/retention.mjs';
import { dependencyKeys, releasePlan, formatReleased } from '../tools/compare/deps.mjs';

const [cmd, target, action] = process.argv.slice(2).filter((a) => !a.startsWith('--'));
const yes = process.argv.includes('--yes');
const wantBrowser = process.argv.includes('--browser');
const keepChrome = process.argv.includes('--chrome');
const LEASE_FILE = leaseFileFor(labRoot);
const force = process.argv.includes('--force');
const viewerApi = (body) => new Promise((resolve, reject) => { const q = http.request({ host: 'localhost', port: 8100, path: '/api/emulation', method: 'POST', timeout: 60000 }, (r) => { let b = ''; r.on('data', (c) => (b += c)); r.on('end', () => { if (r.statusCode === 200) resolve(b); else { const e = new Error(b || `HTTP ${r.statusCode}`); e.http = true; reject(e); } }); }); q.on('error', reject); q.on('timeout', () => q.destroy(new Error('timed out'))); q.end(JSON.stringify(body)); });
async function openLabBrowser() { for (let i = 0; i < 30; i++) { try { await viewerApi({ open: true, mode: 'normal' }); console.log('Opened the viewer in the lab browser (Browser colour emulation switch is on the page).'); return; } catch (e) { if (e.http) { console.error('Could not open the lab browser: ' + e.message); return; } await new Promise((r) => setTimeout(r, 1000)); } } console.error('The viewer did not answer; start it first.'); }
const vs = variants();
const envsDir = path.join(labRoot, 'envs');
const allEnvs = fs.existsSync(envsDir) ? fs.readdirSync(envsDir).filter((d) => fs.existsSync(path.join(envsDir, d, '.ddev/config.yaml'))) : [];
// Environments live in envs/ of the checkout they were built in. A git worktree of this repository (for example
// .claude/worktrees/<name>) has none, so a command run there used to skip every environment and exit 0 without a word.
const noEnvsHere = () => {
  let main = '';
  try { main = path.dirname(path.resolve(labRoot, execFileSync('git', ['rev-parse', '--git-common-dir'], { cwd: labRoot, encoding: 'utf8' }).trim())); } catch { /* not a git checkout */ }
  return `No lab environments in ${envsDir}.${main && main !== labRoot ? ` This is a git worktree; the environments are probably in the main checkout. Run it there:\n  cd ${main} && node scripts/lab-env.mjs ${process.argv.slice(2).join(' ')}` : ''}`;
};
// The environments of a command that exist here; stops with an error when there are none, instead of doing nothing.
const present = (list) => { const found = list.filter((e) => fs.existsSync(envDir(e))); if (!found.length) { console.error(`${list.length ? `${list.join(' and ')}: not found. ` : ''}${noEnvsHere()}`); process.exit(1); } return found; };
const envsOf = (slug) => { const v = vs.find((x) => x.slug === slug); if (!v) { console.error(`unknown variant: ${slug}. Variants: ${vs.map((x) => x.slug).join(', ')}`); process.exit(1); } return [v.before.env, v.after.env]; };
const ddev = (dir, args, opts = {}) => spawnSync('ddev', args, { cwd: dir, stdio: 'inherit', ...opts });
const pidFile = path.join(labRoot, '.lab-viewer.pid'), logFile = path.join(labRoot, '.lab-viewer.log');
function stopViewer() {
  try { const pid = Number(fs.readFileSync(pidFile, 'utf8')); if (pid) process.kill(pid); } catch { /* not running */ }
  spawnSync('pkill', ['-f', 'tools/compare/serve.mjs']); fs.rmSync(pidFile, { force: true });
}
function startViewer(slug) {
  stopViewer();
  // the address project (drupal-compare.ddev.site) forwards to the viewer; start it if present
  const site = path.join(labRoot, 'tools/compare/site');
  let ddevAddr = false;
  if (fs.existsSync(path.join(site, '.ddev/config.yaml'))) ddevAddr = ddev(site, ['start'], { stdio: 'ignore' }).status === 0;
  const out = fs.openSync(logFile, 'w');
  const child = spawn('node', ['tools/compare/serve.mjs', ...(ddevAddr ? ['--ddev'] : []), slug], { cwd: labRoot, detached: true, stdio: ['ignore', out, out] });
  child.unref(); fs.writeFileSync(pidFile, String(child.pid));
  return ddevAddr ? 'https://drupal-compare.ddev.site' : 'http://localhost:8100';
}
const state = () => { try { const raw = JSON.parse(execFileSync('ddev', ['list', '-j'], { encoding: 'utf8' })).raw; return Object.fromEntries(raw.filter((p) => p.approot).map((p) => [p.approot, p])); } catch { return {}; } };
const dirKb = (p) => { try { return Number(execFileSync('du', ['-sk', p], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).split('\t')[0]); } catch { return 0; } };

// Read-only resource view. It never starts or stops anything and classifies an environment as unknown when it cannot tell.
const dockerAvailable = () => { try { execFileSync('docker', ['info'], { stdio: 'ignore', timeout: 15000 }); return true; } catch { return false; } };
const dockerMemory = () => { try { const out = execFileSync('docker', ['info', '--format', '{{.MemTotal}}|{{.NCPU}}'], { encoding: 'utf8', timeout: 15000 }).trim().split('|'); return { total: Number(out[0]) || null, cpus: Number(out[1]) || null }; } catch { return { total: null, cpus: null }; } };
function dockerDisk() { try { return execFileSync('docker', ['system', 'df', '--format', '{{json .}}'], { encoding: 'utf8', timeout: 30000 }).split('\n').filter(Boolean).map((l) => { try { return JSON.parse(l); } catch { return null; } }).filter(Boolean); } catch { return null; } }
function containerStats(containers) {
  const out = {};
  if (!containers.length) return out;
  try {
    const text = execFileSync('docker', ['stats', '--no-stream', '--format', '{{json .}}', ...containers.map((c) => c.name)], { encoding: 'utf8', timeout: 60000, maxBuffer: 8 * 1024 * 1024 });
    for (const line of text.split('\n').filter(Boolean)) {
      try {
        const r = JSON.parse(line), mem = parsePair(r.MemUsage);
        out[r.Name] = { cpu: Number.parseFloat(String(r.CPUPerc || '').replace('%', '')), memory: mem ? mem[0] : null };
      } catch { /* skip a malformed stats row */ }
    }
  } catch { /* Docker stats are optional; the rest of the view still works */ }
  return out;
}
function mutagenOf(dir) {
  const r = spawnSync('ddev', ['mutagen', 'status', '-l'], { cwd: dir, encoding: 'utf8', timeout: 20000 });
  if (r.status !== 0) return null;
  const text = r.stdout || '';
  const files = text.match(/^\s*([\d,]+) files \(([^)]+)\)/m);
  let config = '';
  try { config = fs.readdirSync(path.join(dir, '.ddev')).filter((f) => /^config(\..+)?\.yaml$/.test(f)).map((f) => fs.readFileSync(path.join(dir, '.ddev', f), 'utf8')).join('\n'); } catch { /* no config */ }
  return {
    status: (text.match(/^Status:\s*(.+)$/m) || [])[1] || null,
    files: files ? Number(files[1].replace(/,/g, '')) : null,
    size: files ? files[2] : null,
    node_modules_excluded: /core\/node_modules/.test(config),
  };
}
function chromeLifecycle() {
  if (!target || !['start', 'stop'].includes(action)) {
    console.error('usage: node scripts/lab-env.mjs chrome <slug> start|stop');
    process.exit(2);
  }
  if (action === 'stop') {
    const blocked = protectionMessage(LEASE_FILE, [target], { force, action: 'stop Chrome' });
    if (blocked) { console.error(blocked); process.exit(1); }
  }
  const envs = present(envsOf(target));
  if (!envs.length) { console.error(`No built environment for ${target}.`); process.exit(1); }
  let failed = false;
  for (const e of envs) {
    const name = `ddev-${ddevName(e)}-chrome`;
    const exists = spawnSync('docker', ['inspect', name], { stdio: 'ignore' }).status === 0;
    if (!exists) { console.error(`No Chrome container for ${e} (${name}). Start the environment first.`); failed = true; continue; }
    const r = spawnSync('docker', [action, name], { stdio: 'inherit' });
    if (r.status !== 0) { console.error(`Could not ${action} ${name}.`); failed = true; continue; }
    // docker start/stop return before the container has settled. Wait so the command's report is true.
    let running = null;
    for (let i = 0; i < 30; i++) {
      running = spawnSync('docker', ['inspect', '--format', '{{.State.Running}}', name], { encoding: 'utf8' }).stdout?.trim() === 'true';
      if ((action === 'start' && running) || (action === 'stop' && !running)) break;
      spawnSync('sleep', ['1']);
    }
    if (action === 'start' && running) {
      let ready = false;
      for (let i = 0; i < 20; i++) {
        const probe = spawnSync('docker', ['exec', name, 'sh', '-c', 'curl -sf http://localhost:4444/status >/dev/null 2>&1'], { stdio: 'ignore' });
        if (probe.status === 0) { ready = true; break; }
        spawnSync('sleep', ['1']);
      }
      console.log(`Started ${name}${ready ? '; Selenium ready' : '; container running, Selenium not ready yet (check `docker logs ' + name + '`)'}.`);
    } else if (action === 'stop' && !running) console.log(`Stopped ${name}.`);
    else { console.error(`${name} did not become ${action === 'start' ? 'running' : 'stopped'} within 30 s.`); failed = true; }
  }
  if (failed) process.exit(1);
  if (action === 'stop') console.log('Chrome is off; Drupal stays up. Browser tests (ddev phpunit FunctionalJavascript, ddev nightwatch) need it: run chrome <slug> start first.');
  else console.log('Chrome is available to this pair only; browser preferences and sessions stay isolated in its container.');
}

function claim() {
  if (!target) { console.error('usage: node scripts/lab-env.mjs claim <slug> [--task=<id>] [--operation=<name>] [--minutes=60] [--force]'); process.exit(2); }
  present(envsOf(target));
  const minutes = Number(process.argv.find((a) => a.startsWith('--minutes='))?.slice('--minutes='.length) || 60);
  const task = process.argv.find((a) => a.startsWith('--task='))?.slice('--task='.length) || null;
  const operation = process.argv.find((a) => a.startsWith('--operation='))?.slice('--operation='.length) || 'manual';
  try { const lease = claimLease(LEASE_FILE, { slug: target, task, operation, minutes, force }); console.log(`Lease ${lease.slug}: ${lease.operation}${lease.task ? ` (task ${lease.task})` : ''}, pid ${lease.pid}, expires ${lease.expires_at}. Release with: node scripts/lab-env.mjs release ${lease.slug}`); }
  catch (e) { console.error(e.message); process.exit(1); }
}
function release() {
  if (!target) { console.error('usage: node scripts/lab-env.mjs release <slug> [--force]'); process.exit(2); }
  const r = releaseLease(LEASE_FILE, { slug: target, force });
  if (!r.released) { console.error(r.reason); process.exit(1); }
  console.log(`Released lease on ${target} (${r.lease.operation}${r.lease.task ? `, task ${r.lease.task}` : ''}).`);
}
function leases() {
  const rows = leaseRows(LEASE_FILE);
  if (!rows.length) { console.log('No leases. Activity is unknown, not idle.'); return; }
  for (const l of rows) console.log(`${l.slug}	${l.status}	${l.operation}	${l.task || '—'}	pid ${l.pid}	expires ${l.expires_at}`);
}
function capacity() {
  const kind = (process.argv.find((a) => a.startsWith('--kind='))?.slice('--kind='.length)) || 'test';
  const budgets = loadBudgets();
  const running = readRunning();
  const leases = leaseRows(LEASE_FILE);
  const containers = dockerContainers();
  const stats = containerStats(containers);
  const mem = dockerMemory();
  const labMemory = containers.reduce((n, c) => n + (stats[c.name]?.memory || 0), 0);
  const memoryPercent = mem.total && labMemory ? Math.round((1000 * labMemory) / mem.total) / 10 : null;
  const decision = capacityDecision({ running, leases, kind, mode: budgets.config.mode, limit: budgets.config.limits.max_concurrent_cpu_jobs, memoryPercent });
  if (process.argv.includes('--json')) { console.log(JSON.stringify(decision, null, 2)); return; }
  console.log(`Capacity advice (${decision.mode}, not enforced here): ${decision.action} for kind=${kind}`);
  console.log(`Heavy work: ${decision.active_count}/${decision.limit || '—'} (${decision.active.map((a) => `${a.source}:${a.activity}${a.task ? `/${a.task}` : ''}`).join(', ') || 'none'}).`);
  if (memoryPercent != null) console.log(`Docker memory: ${memoryPercent}% of the VM (${Math.round(labMemory / 1048576)} MiB lab containers).`);
  for (const r of decision.reasons) console.log(`  ${r}`);
  console.log('This is advice only; no operation was started, stopped or refused. Leases and resource-run operations are the only work it can see.');
}

function resources() {
  const json = process.argv.includes('--json');
  const dockerOk = dockerAvailable();
  const containers = dockerContainers();
  const stats = containerStats(containers);
  const memInfo = dockerMemory();
  const disk = dockerDisk();
  const st = state();
  const ops = readRunning();
  const tasks = loadTasks();
  const leases = leaseRows(LEASE_FILE);
  const leaseForEnv = (e) => leases.find((l) => { const v = vs.find((x) => x.slug === l.slug); return v && [v.before.env, v.after.env].includes(e); });
  const sum = (xs) => { const v = xs.filter((x) => typeof x === 'number' && Number.isFinite(x)); return v.length ? v.reduce((a, b) => a + b, 0) : null; };
  const envRows = allEnvs.map((e) => {
    const p = st[envDir(e)] || {};
    const mine = containers.filter((c) => c.env === e);
    const by = (role) => mine.find((c) => c.role === role);
    const used = vs.filter((v) => v.before.env === e || v.after.env === e).map((v) => v.slug);
    const mem = sum(mine.map((c) => stats[c.name]?.memory));
    const cpu = sum(mine.map((c) => stats[c.name]?.cpu));
    return {
      env: e, state: p.status || 'unknown', core: headOf(envDir(e)).slice(0, 11) || null, variants: used,
      web: by('web')?.name || null, chrome: by('chrome')?.name || null, otel: by('otel-collector')?.name || null,
      memory_bytes: mem, cpu_percent: cpu, mutagen: p.status === 'running' ? mutagenOf(envDir(e)) : null,
      task: (() => { const t = tasks.find((x) => x.issue && used.some((s) => s.startsWith(`${x.issue}-`))); return t ? { id: t.task_id, state: t.state, sessions: (t.sessions || []).length } : null; })(),
      lease: leaseForEnv(e) || null,
      activity: (() => { const l = leaseForEnv(e); return !l ? 'unknown (no lease)' : l.status === 'active' ? `active (${l.operation}${l.task ? `, ${l.task}` : ''})` : `unknown (${l.status} lease)`; })(),
    };
  });
  const shared = containers.filter((c) => ['viewer', 'router', 'ssh-agent'].includes(c.role)).map((c) => ({ role: c.role, name: c.name, site: c.site || null, ...stats[c.name] }));
  const out = {
    generated_at: new Date().toISOString(), docker: { available: dockerOk, cpus: memInfo.cpus, memory_total_bytes: memInfo.total },
    host: { cpus: os.cpus().length, load_1m: os.loadavg()[0], memory_total_bytes: os.totalmem() },
    environments: envRows, leases, shared, running_operations: ops, declared_tasks: tasks.map((t) => ({ task_id: t.task_id, issue: t.issue, state: t.state })), disk,
    lab_memory_bytes: sum(containers.map((c) => stats[c.name]?.memory)), lab_cpu_percent: sum(containers.map((c) => stats[c.name]?.cpu)),
    unregistered: dockerOk ? allEnvs.filter((e) => !st[envDir(e)]) : [],
    note: 'Read-only. No environment is started or stopped. Activity is unknown without a task lease; do not treat it as idle.',
  };
  if (json) { console.log(JSON.stringify(out, null, 2)); return; }
  const mb = (n) => (n == null ? '—' : `${Math.round(n / 1048576)} MiB`);
  const pct = (n) => (n == null ? '—' : `${n.toFixed(1)}%`);
  console.log('Lab resources (read-only; nothing is started or stopped)');
  console.log(`Host: ${out.host.cpus} CPU, load ${out.host.load_1m.toFixed(2)}, ${mb(out.host.memory_total_bytes)} RAM`);
  console.log(`Docker: ${dockerOk ? `${memInfo.cpus ?? '?'} CPU / ${mb(memInfo.total)}` : 'unavailable'}${out.lab_memory_bytes != null ? `, lab containers ${mb(out.lab_memory_bytes)}` : ''}`);
  if (disk) for (const d of disk) console.log(`  ${d.Type}: ${d.Size}${d.Reclaimable ? ` (${d.Reclaimable} reclaimable)` : ''}`);
  console.log('\nEnvironments');
  console.log('Environment                    State     Core         Variants                         Web   Chrome       OTel        Mutagen                         Mem     CPU     Declared task');
  for (const r of envRows) {
    const mut = r.mutagen ? `${r.mutagen.files ?? '?'} files / ${r.mutagen.size || '?'} (${r.mutagen.status || '?'})` : '—';
    const cm = r.chrome ? stats[r.chrome]?.memory : null;
    const om = r.otel ? stats[r.otel]?.memory : null;
    const task = r.task ? `${r.task.id} (${r.task.state}${r.task.sessions ? '' : ', no session'})` : 'none declared';
    console.log(`${r.env.padEnd(30)} ${r.state.padEnd(9)} ${(r.core || '—').padEnd(12)} ${(r.variants.join(', ') || '—').padEnd(33)} ${(r.web ? 'yes' : '—').padEnd(5)} ${(r.chrome ? `yes ${mb(cm)}` : '—').padEnd(12)} ${(r.otel ? `yes ${mb(om)}` : '—').padEnd(11)} ${mut.padEnd(31)} ${mb(r.memory_bytes).padEnd(7)} ${pct(r.cpu_percent).padEnd(7)} ${task}`);
  }
  const unfixed = envRows.filter((r) => r.mutagen && !r.mutagen.node_modules_excluded && fs.existsSync(path.join(envDir(r.env), 'core/node_modules')));
  if (unfixed.length) console.log(`\nMutagen warning: core/node_modules is not excluded in ${unfixed.map((r) => r.env).join(', ')}. New builds get the lab override; an existing environment needs a deliberate restart/reset to apply it.`);
  if (leases.length) {
    console.log('\nLeases');
    console.log('Slug                           Status     Operation            Task                     PID      Expires');
    for (const l of leases) console.log(`${l.slug.padEnd(30)} ${l.status.padEnd(10)} ${String(l.operation || '—').padEnd(20)} ${String(l.task || '—').padEnd(24)} ${String(l.pid).padEnd(8)} ${l.expires_at}`);
    console.log('A lease is runtime protection, not a task record; activity is still unknown when no lease is active.');
  }
  if (shared.length) {
    console.log('\nShared services');
    console.log('Role          Container                    Site                 CPU     Mem');
    for (const s of shared) console.log(`${s.role.padEnd(13)} ${s.name.padEnd(28)} ${(s.site || '—').padEnd(20)} ${pct(s.cpu).padEnd(7)} ${mb(s.memory)}`);
  }
  if (ops.length) { console.log('\nRunning wrapped operations'); for (const o of ops) console.log(`  pid ${o.pid} ${o.activity} task=${o.task} since ${o.started_at}`); }
  else console.log('\nRunning wrapped operations: none recorded.');
  console.log(`\nDeclared tasks: ${tasks.length ? tasks.map((t) => `${t.task_id} (${t.state})`).join(', ') : 'none'}.`);
  console.log('Activity: unknown for every environment; there is no task lease. The declared task is matched by issue only, not proof of current work. Review before stopping anything.');
  if (out.unregistered.length) console.log(`Environments not in ddev list: ${out.unregistered.join(', ')}`);
  const pressure = memInfo.total && out.lab_memory_bytes != null && out.lab_memory_bytes / memInfo.total >= 0.75;
  if (pressure) console.log(`WARNING: lab containers use ${Math.round(100 * out.lab_memory_bytes / memInfo.total)}% of the Docker VM memory.`);
}

function status() {
  const st = state(); const usedBy = {};
  for (const v of vs) for (const e of [v.before.env, v.after.env]) (usedBy[e] ||= []).push(v.slug);
  // the commit each checkout stands on, and the shared core ref its variant follows when that has moved on
  const bare = path.join(envsDir, 'core.git'), refTip = (v) => (fs.existsSync(bare) ? execFileSync('git', [`--git-dir=${bare}`, 'rev-parse', '--verify', '--quiet', '--short=11', `refs/lab/${v.core && v.core.commit ? String(v.core.commit).slice(0, 12) : (v.core && v.core.ref) || 'main'}`], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trim() : '');
  const safeTip = (v) => { try { return refTip(v); } catch { return ''; } };
  const coreOf = (e) => { const h = headOf(envDir(e)).slice(0, 11); const v = vs.find((x) => x.before.env === e || x.after.env === e); const t = v ? safeTip(v) : ''; return h ? (t && t !== h ? `${h} (ref ${t})` : h) : '-'; };
  console.log('Environment                    State     Core                       Project / URL                                     Used by');
  for (const e of allEnvs) { const p = st[envDir(e)] || {}; console.log(`${e.padEnd(30)} ${(p.status || 'unknown').padEnd(9)} ${coreOf(e).padEnd(26)} ${(p.name ? p.name + ' ' + (p.httpsurl || '') : '').padEnd(49).slice(0, 49)} ${(usedBy[e] || ['(no variant)']).join(', ')}`); }
  const bad = vs.map((v) => identity(v, { labRoot, envDir })).filter((id) => id.problems.length);
  const sideOf = (v, side) => (fs.existsSync(envDir(v[side].env)) ? sideState(envDir(v[side].env), labRoot, v[side].patches || [], { modules: v.contrib || [], patches: v[side].contribPatches || [] }) : null);
  const dirty = vs.map((v) => ({ v, st: sideOf(v, 'before') })).filter((x) => x.st && x.st.outside.length);
  const patchBad = vs.flatMap((v) => ['before', 'after'].map((side) => ({ v, side, st: sideOf(v, side) }))).filter((x) => x.st && ['mismatch', 'fresh'].includes(x.st.state));
  if (bad.length) { console.log('\nNot in the state the variant asks for (a run or setup stops on these):'); for (const id of bad) for (const p of id.problems) console.log(`  ${id.slug}: ${p.text}`); }
  if (patchBad.length) { console.log('\nPatches or contrib modules that do not match what is in the checkout (a run stops on these; setup.mjs <slug> --refresh-patches):'); for (const x of patchBad) console.log(`  ${x.v.slug} ${x.side}: ${x.st.reasons.length ? x.st.reasons.join('; ') : 'the patches are not applied'}`); }
  if (dirty.length) { console.log('\nBaselines with tracked changes their variant does not declare (setup warns, a run refuses until they are reverted):'); for (const x of dirty) console.log(`  ${x.v.slug}: ${x.v.before.env}: ${x.st.outside.slice(0, 6).join(', ')}${x.st.outside.length > 6 ? ', ...' : ''}`); }
  const running = allEnvs.filter((e) => (st[envDir(e)] || {}).status === 'running').length;
  if (!allEnvs.length) console.log(noEnvsHere());
  console.log(`\n${running} lab environment(s) running. Normal state: 2 (a core and the same core with an issue's patch).`);
}

// Read-only by default. `--apply` retires the plan's safe environments: DDEV project, database and git worktree removed; evidence
// under reports/ untouched; rebuild with tools/compare/setup.mjs (10-20 min). --json for machines, --max/--idle-days override config.
function gc() {
  const settings = retentionSettings(readLabConfig(labRoot).config.environments || {});
  const numArg = (name, fallback) => { const raw = process.argv.find((a) => a.startsWith(`--${name}=`)); const n = raw ? Number(raw.slice(name.length + 3)) : NaN; return Number.isFinite(n) ? n : fallback; };
  const max = numArg('max', settings.max), idleDays = numArg('idle-days', settings.idleDays), apply = process.argv.includes('--apply');
  // Count every directory under envs/, not only fully built DDEV projects: a leftover checkout-only directory uses disk too.
  const envNames = fs.existsSync(envsDir) ? fs.readdirSync(envsDir, { withFileTypes: true })
    .filter((e) => e.isDirectory() && e.name !== 'core.git' && !e.name.startsWith('.')).map((e) => e.name) : [];
  if (!envNames.length) {
    if (process.argv.includes('--json')) console.log(JSON.stringify({ total: 0, cap: max, capOn: max > 0, idleDays, projected: 0, blocked: false, overCap: 0, retire: [], keep: [], environments: [] }, null, 2));
    else console.log(`No lab environments in ${envsDir}. Nothing to do.`);
    return;
  }
  const leases = leaseRows(LEASE_FILE);
  const running = new Set(dockerContainers().map((c) => c.env).filter(Boolean));
  const environments = envNames.map((env) => {
    const usedBy = vs.filter((v) => v.before.env === env || v.after.env === env);
    const mine = usedBy.map((v) => leases.find((l) => l.slug === v.slug)).filter(Boolean);
    const problems = usedBy.flatMap((v) => evidenceProblems({ labRoot, rel: reportsDir(v) }).map((p) => `${v.slug}: ${p}`));
    // A checkout with tracked changes is kept unless its variant declares a Before patch (which legitimately edits it). An
    // environment that no variant names at all gets the same protection: it may hold uncommitted review work.
    const dirty = !!trackedDirty(envDir(env));
    const baselineDirty = usedBy.length === 0 ? dirty : usedBy.some((v) => v.before.env === env && !(v.before.patches || []).length) && dirty;
    return {
      env, variants: usedBy.map((v) => v.slug), running: running.has(env),
      lease: mine.some((l) => l.status === 'active') ? 'active' : (mine[0]?.status || null),
      evidenceSafe: problems.length === 0, evidenceReason: problems.slice(0, 2).join('; '),
      baselineDirty,
      lastActivityMs: lastActivityMs({ labRoot, envDir: envDir(env), reportDirs: usedBy.map((v) => reportsDir(v)), leaseTimes: mine.flatMap((l) => [Date.parse(l.heartbeat_at), Date.parse(l.expires_at)]).filter(Number.isFinite) }),
    };
  });
  const plan = planRetention({ environments, pairs: vs.map((v) => [v.before.env, v.after.env]), max, idleDays, keep: settings.keep });
  if (process.argv.includes('--json')) {
    const applied = apply ? retireEnvironments(plan) : null;
    console.log(JSON.stringify(applied ? { ...plan, applied } : plan, null, 2));
    return;
  }
  const ago = (ms) => (ms == null ? 'unknown' : `${Math.floor((Date.now() - ms) / 86400000)}d ago`);
  console.log(`Lab environments: ${plan.total} of at most ${plan.capOn ? plan.cap : 'unlimited'}; idle retirement after ${plan.idleDays} days.`);
  console.log('ENVIRONMENT                    STATE     LAST USED  VERDICT  VARIANTS                          WHY');
  for (const row of plan.environments) {
    const env = environments.find((e) => e.env === row.env) || {};
    const state = env.running ? 'running' : env.lease === 'active' ? 'leased' : 'stopped';
    console.log(`${row.env.padEnd(30)} ${String(state).padEnd(9)} ${ago(row.lastActivityMs).padEnd(10)} ${row.verdict.padEnd(8)} ${(row.variants.join(', ') || '(no variant)').padEnd(33)} ${row.reason}`);
  }
  const kb = plan.retire.reduce((n, r) => n + dirKb(envDir(r.env)), 0);
  if (plan.retire.length) console.log(`\nWould retire ${plan.retire.length} environment(s), about ${kb >= 1048576 ? `${(kb / 1048576).toFixed(1)} GB` : `${Math.round(kb / 1024)} MB`}: ${plan.retire.map((r) => r.env).join(', ')}`);
  else console.log('\nNothing is a safe retirement candidate.');
  for (const r of plan.keep) if (!/used \d+ days ago|no recorded activity/.test(r.reason)) console.log(`  protected ${r.env}: ${r.reason}`);
  if (plan.blocked) console.log(`\nStill over the cap after every safe retirement (${plan.overCap} more): protected environments must be released or deleted deliberately.`);
  if (!apply) { console.log('\nDry run. Nothing was deleted. Retire with: node scripts/lab-env.mjs gc --apply'); return; }
  const result = retireEnvironments(plan);
  for (const line of result.lines) console.log(line);
  if (result.failed.length) { console.error(`\nRetired ${result.retired.length}; not removed: ${result.failed.join(' | ')}`); process.exit(1); }
  console.log(`\nRetired ${result.retired.length} environment(s). Evidence stays in reports/; rebuild with node tools/compare/setup.mjs <slug>.`);
}

// The only place gc deletes. Re-checks the live state and the evidence directly before each removal; never uses --force.
function retireEnvironments(plan) {
  const retired = [], failed = [], lines = [];
  for (const row of plan.retire) {
    const dir = envDir(row.env);
    if (!fs.existsSync(dir)) { failed.push(`${row.env}: directory is gone`); continue; }
    const active = leaseRows(LEASE_FILE).filter((l) => row.variants.includes(l.slug) && l.status === 'active');
    if (active.length) { failed.push(`${row.env}: active lease on ${active[0].slug}`); continue; }
    if (dockerContainers().some((c) => c.env === row.env)) { failed.push(`${row.env}: running`); continue; }
    const usedBy = vs.filter((v) => v.before.env === row.env || v.after.env === row.env);
    const problems = usedBy.flatMap((v) => evidenceProblems({ labRoot, rel: reportsDir(v) }));
    if (problems.length) { failed.push(`${row.env}: ${problems[0]}`); continue; }
    const d = ddev(dir, ['delete', '--omit-snapshot', '--yes'], { stdio: 'ignore' });
    spawnSync('git', ['-C', path.join(envsDir, 'core.git'), 'worktree', 'remove', '--force', dir], { stdio: 'ignore' });
    if (fs.existsSync(dir)) failed.push(`${row.env}: ddev delete ${d.status === 0 ? 'succeeded' : `exited ${d.status}`} but the directory was not removed`);
    else { retired.push(row.env); lines.push(`retired ${row.env} (${row.reason})`); }
  }
  return { retired, failed, lines };
}

switch (cmd) {
  case 'status': case undefined: status(); break;
  case 'resources': resources(); break;
  case 'capacity': capacity(); break;
  case 'claim': claim(); break;
  case 'release': release(); break;
  case 'leases': leases(); break;
  case 'gc': gc(); break;
  case 'chrome': chromeLifecycle(); break;
  case 'start': {
    if (!target) { console.error('usage: start <slug>'); process.exit(2); }
    const targetEnvs = envsOf(target);   // validate the slug before writing a lease
    // Before the lease and the first `ddev start`: with Docker stopped, each start used to fail three times, 20 s apart, with a hint about DDEV's router.
    { const problems = prereqProblems(['ddev', 'docker']); if (problems.length) { console.error(prereqMessage(`start ${target}`, problems, target)); process.exit(1); } }
    try {
      claimLease(LEASE_FILE, { slug: target, operation: 'run', session: process.env.DSH_SESSION_ID || null, minutes: 120 });
    } catch (e) {
      console.error(`Cannot start ${target}: ${e.message}`);
      process.exit(3);
    }
    const fail = (msg) => { releaseLease(LEASE_FILE, { slug: target, force: true }); console.error(msg); process.exit(1); };
    for (const e of targetEnvs) {
      if (!fs.existsSync(path.join(envDir(e), '.ddev/config.yaml'))) fail(`${e} does not exist yet. Build it: node tools/compare/setup.mjs ${target}`);
      let ok = false; for (let i = 1; i <= 3 && !ok; i++) { ok = ddev(envDir(e), ['start']).status === 0; if (!ok) { console.log('Failed; DDEV\'s router sometimes times out and recovers. Waiting 20 s and retrying.'); spawnSync('sleep', ['20']); } }
      if (!ok) fail(`could not start ${e}`);
      // A released vendor is restored before the site is used. ddev start works without it; composer needs the container.
      if (!fs.existsSync(path.join(envDir(e), 'vendor/autoload.php'))) {
        console.log(`${e}: vendor is missing (released); restoring it with ddev composer install.`);
        if (ddev(envDir(e), ['composer', 'install', '--no-interaction']).status !== 0) fail(`could not restore vendor in ${e}`);
      }
    }
    // The add-on's Selenium Chrome (about 285 MiB each, reports/resources/BASELINE.md) is only for browser tests, and
    // try-tests.mjs starts it when a test needs it, so it is stopped here unless --chrome asks to keep it.
    if (!keepChrome) {
      for (const e of targetEnvs) spawnSync('docker', ['stop', `ddev-${ddevName(e)}-chrome`], { stdio: 'ignore' });
      console.log(`Selenium Chrome is off for ${target}; browser tests start it, or: node scripts/lab-env.mjs chrome ${target} start`);
    }
    const url = startViewer(target);
    if (wantBrowser) await openLabBrowser();
    console.log(`\nStarted both environments of ${target} and the viewer: ${url}\nThe lease ${process.env.DSH_SESSION_ID ? `names session ${process.env.DSH_SESSION_ID}` : 'has no session (terminal)'} and expires in 120 minutes. Stop everything: node scripts/lab-env.mjs stop ${target}`); break; }
  case 'browser': {
    if (process.argv.includes('--reset')) { try { await viewerApi({ close: true }); } catch { /* viewer not running */ } fs.rmSync(path.join(labRoot, '.lab-browser'), { recursive: true, force: true }); console.log('Deleted the lab browser profile (saved choices, ticks and notes).'); break; }
    await openLabBrowser(); break; }
  case 'reset': {
    if (!target) { console.error('usage: reset <slug> --yes [--force]'); process.exit(2); }
    const blocked = protectionMessage(LEASE_FILE, [target], { force, action: 'reset' });
    if (blocked) { console.error(blocked); process.exit(1); }
    if (!yes) { console.error(`This RESETS the sites of ${envsOf(target).join(' and ')}: all content and settings made in them are lost (the Drupal checkout, vendor and patches stay). Re-run with --yes.`); process.exit(2); }
    const r = spawnSync('node', [path.join(labRoot, 'tools/compare/setup.mjs'), target, '--reinstall'], { cwd: labRoot, stdio: 'inherit' });
    process.exit(r.status ?? 1); }
  case 'trim': {
    if (!target) { console.error('usage: trim <slug|all> [--deep]'); process.exit(2); }
    const deep = process.argv.includes('--deep'); const dirs = present(target === 'all' ? allEnvs : envsOf(target)).map(envDir);
    const kb = (p) => { try { return Number(execFileSync('du', ['-sk', p], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).split('\t')[0]); } catch { return 0; } };
    let freed = 0;
    for (const d of dirs) {
      const targets = [path.join(d, 'sites/simpletest/browser_output'), path.join(d, 'core/phpunit-results'), ...(deep ? [path.join(d, 'core/node_modules')] : [])];
      for (const t of targets) { if (!fs.existsSync(t)) continue; const k = kb(t); fs.rmSync(t, { recursive: true, force: true }); if (t.endsWith('browser_output')) fs.mkdirSync(t, { recursive: true }); freed += k; }
      spawnSync('ddev', ['snapshot', '--cleanup', '--yes'], { cwd: d, stdio: 'ignore' });
      console.log(`${path.basename(d)}: trimmed${deep ? ' (including node_modules)' : ''}`);
    }
    console.log(`\nFreed about ${(freed / 1024).toFixed(0)} MB.${deep ? ' To use CSS builds or lint again: cd envs/<name>/core && yarn install (needs network).' : ' --deep also removes core/node_modules (about 400 MB each).'}`); break; }
  case 'deps': {
    const st = state();
    const active = leaseRows(LEASE_FILE).filter((l) => l.status === 'active');
    const leased = new Map();
    for (const l of active) { const v = vs.find((x) => x.slug === l.slug); if (v) for (const e of [v.before.env, v.after.env]) leased.set(e, l.slug); }
    const rows = allEnvs.map((e) => {
      const d = envDir(e), k = dependencyKeys(d);
      return { env: e, state: (st[d] || {}).status || 'unknown', node_mb: Math.round(dirKb(path.join(d, 'core/node_modules')) / 1024), vendor_mb: Math.round(dirKb(path.join(d, 'vendor')) / 1024), composer: k.composer, yarn: k.yarn, lease: leased.get(e) || null };
    });
    if (process.argv.includes('--json')) console.log(JSON.stringify(rows, null, 2));
    else {
      console.log(`${'Environment'.padEnd(30)} ${'State'.padEnd(9)} ${'Node MB'.padStart(7)} ${'Vendor MB'.padStart(9)} ${'Composer'.padEnd(14)} ${'Yarn'.padEnd(14)} Lease`);
      for (const r of rows) console.log(`${r.env.padEnd(30)} ${r.state.padEnd(9)} ${String(r.node_mb).padStart(7)} ${String(r.vendor_mb).padStart(9)} ${String(r.composer || '—').padEnd(14)} ${String(r.yarn || '—').padEnd(14)} ${r.lease || ''}`);
    }
    break; }
  case 'release-deps': {
    if (!target) { console.error('usage: release-deps <slug|all> [--yes] [--vendor]'); process.exit(2); }
    const vendor = process.argv.includes('--vendor');
    const envs = target === 'all' ? allEnvs : present(envsOf(target));
    const st = state();
    const states = Object.fromEntries(envs.map((e) => [e, (st[envDir(e)] || {}).status || 'unknown']));
    const active = leaseRows(LEASE_FILE).filter((l) => l.status === 'active');
    const protectedEnvs = new Set(active.flatMap((l) => { const v = vs.find((x) => x.slug === l.slug); return v ? [v.before.env, v.after.env] : []; }));
    const plan = releasePlan({ envs, states, protectedEnvs, vendor });
    let freed = 0;
    for (const p of plan) {
      if (p.action !== 'remove') { console.log(`skip ${p.env}: ${p.reason}`); continue; }
      const dir = envDir(p.env), parts = [];
      for (const rel of p.paths) {
        const full = path.join(dir, rel), kb = dirKb(full);
        if (!kb && !fs.existsSync(full)) continue;
        if (yes) fs.rmSync(full, { recursive: true, force: true });
        freed += kb;
        parts.push(`${rel} (${Math.round(kb / 1024)} MB)`);
      }
      if (parts.length) console.log(`${yes ? 'removed' : 'would remove'} ${p.env}: ${parts.join(', ')}`);
    }
    if (yes) console.log(`\nFreed about ${formatReleased(freed)}.${vendor ? ' Vendor restores automatically on the next lab-env start (ddev composer install).' : ''} Node modules reinstall on demand: cd envs/<env>/core && yarn install --immutable`);
    else console.log(`\nDry run (${plan.filter((p) => p.action === 'remove').length} environment(s) would lose ${vendor ? 'core/node_modules and vendor' : 'core/node_modules'}). Re-run with --yes${vendor ? ' (vendor is restored on the next start)' : ''}.`);
    break; }
  case 'reconcile': {
    const apply = process.argv.includes('--apply');
    const graceArg = process.argv.find((a) => a.startsWith('--grace='));
    const grace = Number(graceArg ? graceArg.slice('--grace='.length) : 30);
    if (!Number.isFinite(grace) || grace < 0) { console.error('reconcile: --grace must be 0 or a positive number of minutes'); process.exit(2); }
    const web = dockerContainers().filter((c) => c.role === 'web' && c.site && c.site.startsWith('repro-'));
    const envs = [...new Set(web.map((c) => c.env))].filter(Boolean).sort();
    if (!envs.length) { console.log('No running lab environments.'); break; }
    const leases = leaseRows(LEASE_FILE);
    const proc = spawnSync('pgrep', ['-fl', 'node'], { encoding: 'utf8' });
    const procLines = proc.status === 0 ? proc.stdout.split('\n').filter((l) => /setup\.mjs|evaluate-|try-tests|lab-run/.test(l)).join('\n') : '';
    const rows = envs.map((env) => {
      const site = web.find((c) => c.env === env).site;
      const mine = vs.filter((v) => v.before.env === env || v.after.env === env);
      const candidates = leases.filter((l) => mine.some((v) => v.slug === l.slug));
      const lease = candidates.find((l) => l.status === 'active') || candidates[0] || null;
      const session = lease?.session ? findSessionActivity(lease.session) : null;
      let evidenceAge = null;
      for (const v of mine) {
        try {
          const dir = reportsDir(v);
          const times = ['EVIDENCE.md', 'SUMMARY.md', 'REVIEW.md'].map((f) => { try { return fs.statSync(path.join(dir, f)).mtimeMs; } catch { return 0; } });
          times.push(fs.statSync(dir).mtimeMs);
          const age = (Date.now() - Math.max(...times)) / 60000;
          evidenceAge = evidenceAge == null ? age : Math.min(evidenceAge, age);
        } catch { /* no report folder */ }
      }
      let projectAge = null;
      const started = spawnSync('docker', ['inspect', '--format', '{{.State.StartedAt}}', `ddev-${site}-web`], { encoding: 'utf8' });
      if (started.status === 0) { const at = Date.parse(started.stdout.trim()); if (Number.isFinite(at)) projectAge = (Date.now() - at) / 60000; }
      const processActive = mine.some((v) => procLines.includes(v.slug)) || procLines.includes(env);
      const decision = decideEnvironment({ lease, sessionAgeMinutes: session?.ageMinutes ?? null, processActive, recentEvidence: evidenceAge != null && evidenceAge < grace, projectAgeMinutes: projectAge, graceMinutes: grace });
      return { env, slugs: mine.map((v) => v.slug).join(','), lease: lease?.slug || '', session: lease?.session || '', session_age: session ? Math.round(session.ageMinutes) : null, project_age: projectAge == null ? null : Math.round(projectAge), action: decision.action, reason: decision.reason };
    });
    if (process.argv.includes('--json')) console.log(JSON.stringify(rows, null, 2));
    else {
      console.log(`${'Environment'.padEnd(30)} ${'Lease'.padEnd(28)} ${'Session'.padEnd(30)} ${'Age'.padStart(5)} ${'Decision'.padEnd(8)} Reason`);
      for (const r of rows) console.log(`${r.env.padEnd(30)} ${String(r.lease || '—').padEnd(28)} ${String(r.session || '—').padEnd(30)} ${String(r.project_age ?? '?').padStart(5)} ${r.action.padEnd(8)} ${r.reason}`);
    }
    if (!apply) { console.log(`\nDry run. Re-run with --apply to stop the ${rows.filter((r) => r.action === 'stop').length} environment(s) marked stop. Data is kept.`); break; }
    let failed = 0;
    for (const r of rows.filter((x) => x.action === 'stop')) {
      const stopped = ddev(envDir(r.env), ['stop']).status === 0;
      if (stopped) { for (const slug of r.slugs.split(',')) releaseLease(LEASE_FILE, { slug, force: true }); console.log(`stopped ${r.env}`); }
      else { failed++; console.error(`could not stop ${r.env}`); }
    }
    if (failed) process.exit(1);
    break; }
  case 'disk': {
    const df = spawnSync('df', ['-k', labRoot], { encoding: 'utf8' }).stdout.trim().split('\n').pop().split(/\s+/);
    console.log(`Free disk: ${(Number(df[3]) / 1048576).toFixed(1)} GB\n`);
    const kb = (p) => { try { return Number(execFileSync('du', ['-sk', p], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).split('\t')[0]); } catch { return 0; } };
    const st = state();
    for (const e of allEnvs) { const d = envDir(e); console.log(`${e.padEnd(30)} ${String(Math.round(kb(d) / 1024)).padStart(5)} MB  (node_modules ${String(Math.round(kb(path.join(d, 'core/node_modules')) / 1024)).padStart(4)} MB, site files ${String(Math.round(kb(path.join(d, 'sites/default/files')) / 1024)).padStart(3)} MB)  ${(st[d] || {}).status || 'unknown'}`); }
    console.log(`${'envs/core.git (shared clone)'.padEnd(30)} ${String(Math.round(kb(path.join(envsDir, 'core.git')) / 1024)).padStart(5)} MB`);
    const dk = spawnSync('docker', ['system', 'df'], { encoding: 'utf8' }); if (dk.status === 0) console.log(`\nDocker:\n${dk.stdout.trim()}`);
    console.log(`\nSafe things to free, smallest effort first:
  node scripts/lab-env.mjs trim all            test output and snapshots
  node scripts/lab-env.mjs trim all --deep     also core/node_modules (about 400 MB per environment, reinstallable)
  node scripts/lab-env.mjs gc [--apply]        hard cap on envs/ (lab.config.yml environments); safe idle retirement, dry run by default
  node scripts/lab-env.mjs delete <slug> --yes an unused pair (about 0.6 GB each; rebuild with setup.mjs, 10-20 min)
  docker builder prune -af                     unused build cache
  npm cache clean --force                      npm's cache (reinstalls on demand)`); break; }
  case 'stop': {
    if (!target) { console.error('usage: stop <slug|all> [--force]'); process.exit(2); }
    const slugs = target === 'all' ? vs.map((v) => v.slug) : [target];
    const session = process.env.DSH_SESSION_ID || null;
    const active = leaseRows(LEASE_FILE).filter((l) => slugs.includes(l.slug) && l.status === 'active');
    // A TTL lease from this session (or a terminal start with no session) is ours to release. A lease held by
    // another DSH session, or by a live wrapped process, still protects the environment.
    const foreign = active.filter((l) => l.pid != null || (l.session && l.session !== session));
    if (foreign.length && !force) {
      console.error(`Refusing to stop: active lease on ${foreign.map((l) => `${l.slug} (${l.session || `pid ${l.pid}`})`).join(', ')}. Release it or use --force only after that work has ended.`);
      process.exit(1);
    }
    const list = present(target === 'all' ? allEnvs : envsOf(target));   // before stopViewer: it stops every viewer on the machine
    stopViewer();
    for (const e of list) { process.stdout.write(`${e}: `); ddev(envDir(e), ['stop']); }
    for (const slug of slugs) releaseLease(LEASE_FILE, { slug, force: true });
    break; }
  case 'retire': {
    if (!target) { console.error('usage: retire <slug> --yes [--force]'); process.exit(2); }
    const blocked = protectionMessage(LEASE_FILE, [target], { force, action: 'retire' });
    if (blocked) { console.error(blocked); process.exit(1); }
    const v = vs.find((x) => x.slug === target); const list = present(envsOf(target));
    const rel = reportsDir(v);
    const why = evidenceProblems({ labRoot, rel });
    if (!(v.before.patches || []).length && fs.existsSync(envDir(v.before.env))) {
      const t = spawnSync('git', ['-C', envDir(v.before.env), 'status', '--porcelain', '--untracked-files=no'], { encoding: 'utf8' }).stdout.trimEnd();
      if (t) why.push(`the baseline ${v.before.env} has tracked changes that the variant does not declare (rule 1); find out why before deleting it:\n${t.split('\n').map((l) => '    ' + l).join('\n')}`);
    }
    if (why.length && !process.argv.includes('--force')) { console.error(`Not retiring ${target}:\n- ${why.join('\n- ')}\nCommit and push the evidence (or use --force to delete anyway).`); process.exit(1); }
    if (!yes) { console.error(`Evidence for ${v.issue ? `#${v.issue}` : rel} is safe${why.length ? ' (checks overridden with --force)' : ''}. This DELETES ${list.join(' and ') || 'nothing (not built)'}. Re-run with --yes.`); process.exit(2); }
    // DDEV and Git are two separate removals. Report either failure instead of printing success when a directory
    // (for example an independent clone, not a worktree of envs/core.git) is left behind.
    const failed = [];
    for (const e of list) {
      const dir = envDir(e);
      const del = ddev(dir, ['delete', '--omit-snapshot', '--yes']);
      if (del.status !== 0) failed.push(`${e}: ddev delete exited ${del.status}`);
      const wt = spawnSync('git', [`--git-dir=${path.join(envsDir, 'core.git')}`, 'worktree', 'remove', '--force', dir], { stdio: 'inherit' });
      if (wt.status !== 0 || fs.existsSync(dir)) failed.push(`${e}: directory not removed${wt.status !== 0 ? ` (git worktree remove exited ${wt.status})` : ''}`);
    }
    if (failed.length) {
      console.error(`DDEV project(s) for ${target} were deleted, but these environments were not fully removed:\n- ${failed.join('\n- ')}\nA directory here may be an independent clone rather than a worktree of envs/core.git. Inspect it, confirm it holds no unique work, then remove it explicitly. Evidence stays in ${rel}/.`);
      process.exit(1);
    }
    console.log(`Retired ${target}. Evidence stays in ${rel}/; rebuild with node tools/compare/setup.mjs ${target}`);
    break; }
  case 'delete': {
    if (!target) { console.error('usage: delete <slug> --yes [--force]'); process.exit(2); }
    const blocked = protectionMessage(LEASE_FILE, [target], { force, action: 'delete' });
    if (blocked) { console.error(blocked); process.exit(1); }
    const list = present(envsOf(target)); if (!yes) { console.error(`This DELETES ${list.join(' and ')} (containers, database and worktree). Evidence in reports/ is kept. Re-run with --yes.`); process.exit(2); }
    for (const e of list) { ddev(envDir(e), ['delete', '--omit-snapshot', '--yes']); spawnSync('git', [`--git-dir=${path.join(envsDir, 'core.git')}`, 'worktree', 'remove', '--force', envDir(e)], { stdio: 'inherit' }); }
    break; }
  default: console.error('usage: lab-env.mjs status | resources [--json] | deps [--json] | reconcile [--apply] [--grace=30] [--json] | release-deps <slug|all> [--yes] [--vendor] | chrome <slug> start|stop | disk | start <slug> [--browser] | browser [--reset] | stop <slug|all> | reset <slug> --yes | trim <slug|all> [--deep] | delete <slug> --yes | retire <slug> --yes [--force] | gc [--apply] [--json] [--max=N] [--idle-days=N]'); process.exit(2);
}
