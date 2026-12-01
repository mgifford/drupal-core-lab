// Read-only GitLab access for git.drupalcode.org without putting the token anywhere it can leak.
//   node scripts/gitlab-auth.mjs check    token name, scopes, expiry and account (never the token itself)
// Lookup order: $GITLAB_TOKEN, then the macOS Keychain item, then a mode-600 file. See docs/GITLAB-ACCESS.md.
// Scripts that need the token in-process import resolveToken(); they must not print it or pass it to a child.
import { execFileSync } from 'node:child_process';
import { readFileSync, statSync } from 'node:fs';
import { homedir } from 'node:os';
import { join } from 'node:path';

export const GITLAB_HOST = 'https://git.drupalcode.org';

const KEYCHAIN_ACCOUNT = 'drupal-core-lab';
const KEYCHAIN_SERVICE = 'gitlab-readonly';

export function tokenFile() {
  return process.env.GITLAB_TOKEN_FILE || join(homedir(), '.config', 'drupal-core-lab', 'gitlab.token');
}

function fromKeychain() {
  try {
    const value = execFileSync(
      'security',
      ['find-generic-password', '-a', KEYCHAIN_ACCOUNT, '-s', KEYCHAIN_SERVICE, '-w'],
      { encoding: 'utf8', timeout: 15000, stdio: ['ignore', 'pipe', 'ignore'] },
    ).trim();
    return value || null;
  }
  catch (error) {
    if (error.code === 'ENOENT') return null;
    if (error.killed || error.signal) {
      throw new Error('Keychain read timed out: approve the dialog for /usr/bin/security (Always Allow), or set GITLAB_TOKEN_FILE.');
    }
    return null;
  }
}

function fromFile() {
  const file = tokenFile();
  let stat;
  try { stat = statSync(file); }
  catch { return null; }
  if ((stat.mode & 0o077) !== 0) {
    throw new Error(`${file} is readable by group or others (mode ${(stat.mode & 0o777).toString(8)}); run: chmod 600 ${file}`);
  }
  const value = readFileSync(file, 'utf8').trim();
  return value || null;
}

export function resolveToken() {
  const fromEnv = process.env.GITLAB_TOKEN?.trim();
  if (fromEnv) return fromEnv;
  const keychain = fromKeychain();
  if (keychain) return keychain;
  const file = fromFile();
  if (file) return file;
  throw new Error(`No GitLab token. Set GITLAB_TOKEN, add the Keychain item "${KEYCHAIN_SERVICE}" (account ${KEYCHAIN_ACCOUNT}), or write ${tokenFile()}. See docs/GITLAB-ACCESS.md.`);
}

async function get(path, token) {
  return fetch(`${GITLAB_HOST}/api/v4${path}`, {
    headers: { 'PRIVATE-TOKEN': token, Accept: 'application/json' },
  });
}

async function check() {
  let token;
  try { token = resolveToken(); }
  catch (error) { console.error(error.message); process.exit(2); }
  const self = await get('/personal_access_tokens/self', token);
  if (!self.ok) {
    console.error(`Token rejected: HTTP ${self.status} ${(await self.text()).slice(0, 300)}`);
    process.exit(1);
  }
  const info = await self.json();
  const user = await get('/user', token);
  const who = user.ok ? await user.json() : null;
  console.log(`token: ${info.name}`);
  console.log(`scopes: ${info.scopes.join(', ')}`);
  console.log(`expires: ${info.expires_at || 'never'}`);
  console.log(`active: ${info.active}`);
  if (who) console.log(`user: ${who.username} (id ${who.id})`);
  // The lab only reads. A token that can also write (api, write_repository, ...) is more than it needs if it leaks.
  const extra = info.scopes.filter((scope) => scope !== 'read_api');
  if (extra.length) {
    console.error(`This token has more than read_api (${extra.join(', ')}). Replace it with a read_api-only token: docs/GITLAB-ACCESS.md.`);
    process.exit(3);
  }
}

const invoked = process.argv[1] && process.argv[1].endsWith('gitlab-auth.mjs');
if (invoked) {
  const command = process.argv[2] || 'check';
  if (command !== 'check') {
    console.error('Usage: node scripts/gitlab-auth.mjs check');
    process.exit(2);
  }
  await check();
}
