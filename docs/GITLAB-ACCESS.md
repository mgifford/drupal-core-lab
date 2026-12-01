# GitLab access (read-only)

Merge-request metadata, review discussions and pipeline jobs for `git.drupalcode.org` are only reliably
available through the GitLab API. This page records where that credential lives, how a script reads it and
how to rotate it. **It never records the token itself.**

## What the token is

A personal access token owned by the repository owner, with **`read_api` and nothing else**. It cannot push,
comment, merge or change anything. It has an expiry (verified 2026-11-30: active, expires 2027-01-03); create a
replacement rather than extending it indefinitely.

## Why it is not exported in `.zshrc`

The agent harness is launched from the Dock, not from a login shell, so `.zshrc` exports never reach it. An
export would also be inherited by every child process. The token is therefore looked up **at use time**, by a
process that needs it, and never stored in the environment by default.

## Lookup order

1. `$GITLAB_TOKEN` — for a one-off shell only, never a stored default.
2. macOS Keychain: account `drupal-core-lab`, service `gitlab-readonly`.
3. `$GITLAB_TOKEN_FILE`, else `~/.config/drupal-core-lab/gitlab.token`, which must not be group- or
   world-readable.

`scripts/gitlab-auth.mjs` implements this and refuses a file whose mode allows group or other reads.

## Setup on macOS (once)

    security add-generic-password -U -a drupal-core-lab -s gitlab-readonly -w

`security` prompts with echo off, so nothing goes to the shell history or the process list. Approve the
Keychain dialog for `/usr/bin/security` with **Always Allow**; otherwise every read waits for a click.

## Setup on Linux or DDEV Coder

    mkdir -p "$HOME/.config/drupal-core-lab"
    chmod 700 "$HOME/.config/drupal-core-lab"
    printf 'Paste read-only token then press Return: '
    IFS= read -rs tok
    printf '%s' "$tok" > "$HOME/.config/drupal-core-lab/gitlab.token"
    unset tok
    chmod 600 "$HOME/.config/drupal-core-lab/gitlab.token"

## Verify

    node scripts/gitlab-auth.mjs check

Prints the token's name, scopes, expiry and account — never the token. Exit 2 when nothing is stored, exit 1
when GitLab rejects it, exit 3 when the token has any scope besides `read_api`.

## Use

    node scripts/gitlab-api.mjs get /projects/drupal%2Fdrupal/merge_requests/17981
    node scripts/gitlab-api.mjs get /projects/drupal%2Fdrupal/merge_requests/17981/discussions --out discussions.json
    node scripts/gitlab-api.mjs get /projects/drupal%2Fdrupal/merge_requests/17981/pipelines --out pipelines.json
    node scripts/gitlab-api.mjs diff drupal/drupal 17981 --out 17981.diff

Scripts that need the token in-process import `resolveToken()` from `scripts/gitlab-auth.mjs`. They must not
print it, log it, write it to a file, or pass it to a child process as an argument.

## Rotate or revoke

1. Create the replacement with the same `read_api` scope and a new expiry.
2. `security add-generic-password -U -a drupal-core-lab -s gitlab-readonly -w` replaces the stored item.
3. Revoke the old token in GitLab.
4. `node scripts/gitlab-auth.mjs check` confirms the new one.

Remove local access with `security delete-generic-password -a drupal-core-lab -s gitlab-readonly`, and
delete the file on Linux.

## Limits

Read-only means read-only: the token cannot post a comment, push a branch or change an issue. `AGENTS.md`
rule 4 still applies — nothing outward-facing happens without the owner's explicit approval.

A 401 or 403 is reported as **could not read**, never as **nothing to read**. An unread discussion or an
unavailable pipeline is not evidence that there are no outstanding concerns.
