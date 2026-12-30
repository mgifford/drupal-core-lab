// Can this machine run what a command needs? Checked by setup.mjs and lab-env.mjs start before they do anything, so a missing program,
// or Docker installed but not running, is named at once. Until 2026-12, setup.mjs ran `<tool> --version` only, which passes with Docker
// stopped: a first build then fetched core and created both checkouts, and failed at `ddev start` three times with a hint about DDEV's
// router. scripts/doctor.mjs reports the same checks and more (disk, memory, environments, the viewer).
import { spawnSync } from 'node:child_process';

const TIMEOUT_MS = 20000;   // as scripts/doctor.mjs: `docker info` can hang while Docker Desktop is still starting
const INSTALL = {
  git: 'Install git.',
  ddev: 'Install DDEV: https://ddev.com/get-started/',
  docker: 'Install a Docker provider (Docker Desktop, OrbStack or Colima): https://ddev.com/get-started/',
};

// One line per problem, in the order checked; empty when all is well. `run` is spawnSync, injected by the tests.
export function prereqProblems(tools, { run = spawnSync } = {}) {
  const problems = [];
  for (const tool of tools) {
    if (run(tool, ['--version'], { stdio: 'ignore', timeout: TIMEOUT_MS }).status !== 0) problems.push(`${tool} is not installed (or not on PATH). ${INSTALL[tool]}`);
  }
  // Installed is not running: only the Docker daemon answering `docker info` means `ddev start` can work.
  if (tools.includes('docker') && !problems.some((p) => p.startsWith('docker '))) {
    const r = run('docker', ['info', '--format', '{{.ServerVersion}}'], { encoding: 'utf8', timeout: TIMEOUT_MS });
    if (r.status !== 0) {
      problems.push(`Docker is installed but not running${r.error && r.error.code === 'ETIMEDOUT' ? ` (\`docker info\` did not answer in ${TIMEOUT_MS / 1000} s)` : ''}. ` +
        'Start Docker Desktop (or OrbStack, or Colima with `colima start`), wait until it says it is running, then run this command again.');
    }
  }
  return problems;
}

// The message a command prints before it stops, with the problems as a list.
export const prereqMessage = (what, problems, slug = '') =>
  `Not ready to ${what}. Nothing has been changed.\n${problems.map((p) => `  - ${p}`).join('\n')}\nTo check everything the lab needs: node scripts/doctor.mjs${slug ? ` ${slug}` : ''}`;
