#!/usr/bin/env node
// Read-only host and Docker memory sampler. It keeps process names and measurements in stdout only.
//
//   node scripts/memory-watch.mjs [--samples=1] [--interval=15] [--top=10]
//
// One sample is a point-in-time report. Multiple samples show host, process and container growth while a Lab task runs.
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { measureHost } from '../tools/compare/preflight.mjs';
import { formatBytes, parsePair } from '../tools/resource/units.mjs';

const args = process.argv.slice(2);
const option = (name, fallback) => {
  const entry = args.find((arg) => arg.startsWith(`--${name}=`));
  return entry ? entry.slice(name.length + 3) : fallback;
};
const numberOption = (name, fallback, min, max) => {
  const value = Number(option(name, String(fallback)));
  if (!Number.isInteger(value) || value < min || value > max) {
    console.error(`--${name} must be an integer from ${min} to ${max}`);
    process.exit(2);
  }
  return value;
};

if (args.includes('--help')) {
  console.log('Usage: node scripts/memory-watch.mjs [--samples=1] [--interval=15] [--top=10]');
  console.log('Samples host memory, top process RSS, and Docker container memory. Read-only; output stays in this terminal.');
  process.exit(0);
}
const samples = numberOption('samples', 1, 1, 240);
const interval = numberOption('interval', 15, 1, 3600);
const top = numberOption('top', 10, 1, 50);
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
const mib = 1024 ** 2;
const roundMiB = (bytes) => Math.round(bytes / mib);

function processRows() {
  const flags = process.platform === 'darwin' ? ['-axo', 'pid=,ppid=,rss=,comm='] : ['-eo', 'pid=,ppid=,rss=,comm='];
  const result = spawnSync('ps', flags, { encoding: 'utf8', timeout: 5000, maxBuffer: 4 * 1024 * 1024 });
  if (result.status !== 0) return { rows: [], error: (result.stderr || 'ps could not read the process list').trim() };
  const rows = (result.stdout || '').split('\n').map((line) => {
    const match = line.trim().match(/^(\d+)\s+(\d+)\s+(\d+)\s+(.+)$/);
    if (!match) return null;
    return { pid: Number(match[1]), ppid: Number(match[2]), rssBytes: Number(match[3]) * 1024, name: path.basename(match[4].trim()) };
  }).filter(Boolean).sort((a, b) => b.rssBytes - a.rssBytes);
  return { rows };
}

const ownerCache = new Map();
function processOwner(pid) {
  if (process.platform !== 'darwin') return null;
  if (ownerCache.has(pid)) return ownerCache.get(pid);
  const result = spawnSync('launchctl', ['procinfo', String(pid)], { encoding: 'utf8', timeout: 3000, maxBuffer: 1024 * 1024 });
  const output = `${result.stdout || ''}\n${result.stderr || ''}`;
  const responsible = output.match(/^\s*responsible path\s*=\s*(.+)$/m)?.[1]?.trim();
  const app = responsible?.match(/\/([^/]+\.app)(?:\/|$)/)?.[1];
  const owner = app || (responsible ? path.basename(responsible) : null);
  ownerCache.set(pid, owner);
  return owner;
}

function containerRows() {
  const result = spawnSync('docker', ['stats', '--no-stream', '--format', '{{json .}}'], {
    encoding: 'utf8', timeout: 6000, maxBuffer: 4 * 1024 * 1024,
  });
  if (result.status !== 0) return { rows: [], error: (result.stderr || 'Docker is unavailable').trim() };
  const rows = (result.stdout || '').split('\n').filter(Boolean).flatMap((line) => {
    try {
      const raw = JSON.parse(line);
      const memory = parsePair(raw.MemUsage);
      return memory ? [{ name: raw.Name || raw.Container || 'container', memoryBytes: memory[0], limitBytes: memory[1], cpu: raw.CPUPerc || null }] : [];
    } catch { return []; }
  }).sort((a, b) => b.memoryBytes - a.memoryBytes);
  return { rows };
}

function sample() {
  let host;
  try { host = measureHost().memory; } catch { host = {}; }
  const processes = processRows();
  const containers = containerRows();
  const processTotals = new Map();
  for (const row of processes.rows) processTotals.set(row.name, (processTotals.get(row.name) || 0) + row.rssBytes);
  return { at: new Date().toISOString(), host, processes: processes.rows, processError: processes.error, processTotals, containers: containers.rows, containerError: containers.error };
}

function hostText(host) {
  const free = host.freePercent == null ? 'unknown free' : `${host.freePercent}% free`;
  const swap = host.swapTotalBytes ? `${formatBytes(host.swapUsedBytes)} / ${formatBytes(host.swapTotalBytes)} swap` : 'swap unavailable';
  return `${free}; ${swap}`;
}

function printSample(current, index) {
  console.log(`\n${current.at} | sample ${index}/${samples} | ${hostText(current.host)}`);
  if (current.processes.length) {
    console.log('Top processes by RSS (shared pages can appear in more than one process):');
    for (const row of current.processes.slice(0, top)) {
      const owner = /Virtualization/i.test(row.name) ? `; owner ${processOwner(row.pid) || 'unknown'}` : '';
      console.log(`  ${String(row.pid).padStart(6)}  ${String(roundMiB(row.rssBytes)).padStart(5)} MiB  ${row.name}${owner}`);
    }
  } else console.log(`Processes unavailable: ${current.processError || 'no rows returned'}`);
  if (current.containers.length) {
    console.log('Running Docker containers by memory:');
    for (const row of current.containers.slice(0, top)) console.log(`  ${String(roundMiB(row.memoryBytes)).padStart(5)} MiB / ${formatBytes(row.limitBytes)}  ${row.name}  CPU ${row.cpu || '—'}`);
  } else console.log(`Docker containers: ${current.containerError ? 'unavailable' : 'none running'}`);
}

function growthRows(first, all, key, value, label) {
  const baseline = new Map(first.map((row) => [row[key], row[value]]));
  const peak = new Map();
  for (const row of all) peak.set(row[key], Math.max(peak.get(row[key]) || 0, row[value]));
  return [...peak].map(([name, bytes]) => ({ name, delta: bytes - (baseline.get(name) || 0) }))
    .filter((row) => row.delta >= 1024 ** 2).sort((a, b) => b.delta - a.delta).slice(0, 8)
    .map((row) => `  +${formatBytes(row.delta)} peak ${label}: ${row.name}`);
}

const history = [];
for (let i = 1; i <= samples; i++) {
  const current = sample();
  history.push(current);
  printSample(current, i);
  if (i < samples) await sleep(interval * 1000);
}

if (history.length > 1) {
  const first = history[0];
  const minFree = history.map((row) => row.host.freePercent).filter(Number.isFinite);
  const swap = history.map((row) => row.host.swapUsedBytes).filter(Number.isFinite);
  console.log('\nGrowth since first sample (peak during this watch):');
  if (minFree.length) console.log(`  Host free memory: ${Math.min(...minFree)}% minimum; started at ${first.host.freePercent ?? 'unknown'}%`);
  if (swap.length) console.log(`  Swap: peak change +${formatBytes(Math.max(0, Math.max(...swap) - swap[0]))}`);
  const proc = growthRows([...first.processTotals].map(([name, bytes]) => ({ name, bytes })), history.map((row) => [...row.processTotals].map(([name, bytes]) => ({ name, bytes }))).flat(), 'name', 'bytes', 'process RSS');
  const containers = growthRows(first.containers.map((row) => ({ name: row.name, bytes: row.memoryBytes })), history.map((row) => row.containers.map((container) => ({ name: container.name, bytes: container.memoryBytes }))).flat(), 'name', 'bytes', 'container memory');
  for (const line of [...proc, ...containers]) console.log(line);
  if (!proc.length && !containers.length && !minFree.length && !swap.length) console.log('  No trend data available.');
}
