// Read-only requests to git.drupalcode.org with the lab's stored token (scripts/gitlab-auth.mjs).
//   node scripts/gitlab-api.mjs get /projects/drupal%2Fdrupal/merge_requests/17981
//   node scripts/gitlab-api.mjs get /projects/drupal%2Fdrupal/merge_requests/17981/discussions --out discussions.json
//   node scripts/gitlab-api.mjs diff drupal/drupal 17981 --out 17981.diff
// The token is read in this process and never becomes an argument, so it does not appear in ps or the shell history.
import { writeFileSync } from 'node:fs';
import { GITLAB_HOST, resolveToken } from './gitlab-auth.mjs';

function usage() {
  console.error('Usage:\n  node scripts/gitlab-api.mjs get <api-path> [--out <file>]\n  node scripts/gitlab-api.mjs diff <project> <iid> [--out <file>]');
  process.exit(2);
}

const args = process.argv.slice(2);
const command = args.shift();
const outAt = args.indexOf('--out');
let out = null;
if (outAt !== -1) {
  out = args[outAt + 1];
  args.splice(outAt, 2);
}
if (!command) usage();

let url;
if (command === 'get') {
  if (!args[0]) usage();
  const path = args[0].startsWith('/') ? args[0] : `/${args[0]}`;
  url = path.startsWith('/api/v4') ? `${GITLAB_HOST}${path}` : `${GITLAB_HOST}/api/v4${path}`;
}
else if (command === 'diff') {
  if (!args[0] || !args[1]) usage();
  url = `${GITLAB_HOST}/${args[0]}/-/merge_requests/${args[1]}.diff`;
}
else usage();

let token;
try { token = resolveToken(); }
catch (error) { console.error(error.message); process.exit(2); }

const response = await fetch(url, { headers: { 'PRIVATE-TOKEN': token } });
const text = await response.text();
if (!response.ok) {
  console.error(`HTTP ${response.status} ${response.statusText}\n${text.slice(0, 500)}`);
  process.exit(1);
}
if (out) {
  writeFileSync(out, text);
  console.log(`wrote ${out} (${Buffer.byteLength(text)} bytes)`);
}
else {
  process.stdout.write(text.endsWith('\n') ? text : `${text}\n`);
}
