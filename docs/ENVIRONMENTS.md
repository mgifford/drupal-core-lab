# Environments: baseline and patched, side by side

Moved out of `AGENTS.md` on 2026-10-15 so that file, which every session loads, stays short (AI-usage option C: scope the starting context). The text is unchanged except where noted.


Never switch one checkout between "before" and "after". One worktree per variant, each its own DDEV project:

    envs/core.git/                one shared (shallow) clone of upstream core; setup.mjs creates it
    envs/baseline-<...>/          worktree at the core commit. NEVER EDITED.
    envs/issue-<...>/             the same core plus the issue's patches

Both run the same PHP, theme and modules, so the only difference is the code under test. Keep two or three DDEV projects running at
most (`ddev stop` the rest). Sites use `admin` / `admin`, so keep them private: local, or an owner-only Coder workspace.

The normal state is **two sites running: a core, and the same core with an issue's patch.** Each issue has a `-latest` variant (current
core `main` when built: the day-to-day pair) and a `-pinned` one (an exact commit, for reproducing the original result). Build and run only
the pair you need; see `envs/README.md`. `node scripts/lab-env.mjs status` shows what exists and what is running.

| Variant | Environments | Core |
|---|---|---|
| `3619127-pinned` | `baseline-main`, `issue-3619127-vanilla` | `d29add7ebc1` (2026-09-30), stopped |
| `3619127-latest` | `baseline-latest`, `issue-3619127-latest` | `073a7d3` (2026-10-01), stopped |
| `3604037-pinned` | `baseline-3604037`, `issue-3604037` | `c321043bb82d` (not built yet) |
| `3604037-latest` | `baseline-3604037-latest`, `issue-3604037-latest` | current `main` when built (`8cd44d4`, 2026-10-01); running |
| viewer address (optional) | `tools/compare/site` | https://drupal-compare.ddev.site |

Short hostnames are added with `ddev config --additional-hostnames=<name>`. Host ports change after a restart; use `ddev describe`.

## How an environment is made (what `setup.mjs` does)
The DDEV add-on [`justafish/ddev-drupal-core-dev`](https://github.com/justafish/ddev-drupal-core-dev) (Apache-2.0; trial notes in
`docs/ADDON-TRIAL-2026-10-01.md`) gives `ddev drupal install | login | cache | module:install | lint:*`, `ddev phpunit`, `ddev nightwatch`
and a headless Chrome, with no Drush and SQLite instead of MariaDB. Roughly:

    git worktree add (from envs/core.git at the pinned commit or latest main), then git apply each patch (After only)
    ddev config --project-type=drupal12 --omit-containers=db --disable-settings-management
    ddev start && ddev composer install --no-interaction
    ddev add-on get justafish/ddev-drupal-core-dev --version v1.2.5 && ddev restart   # version pinned in tools/compare/ddev-build-failure.mjs
    # setup also writes .ddev/config.lab.yaml: upload_dirs .ddev/tmp + core/node_modules
    cp .ddev/core-dev/.env core/.env                  # `ddev phpunit` sources it; without it every run errors before its first assertion
    ddev drupal install standard --password=admin
    scripts/lab-site.sh apply <env>                   # the variant's recipe, aggregation off, one site name for both sites

`scripts/lab-site.sh reset <env>` reinstalls a site from scratch (snapshots first). Useful commands inside an environment:

`core/node_modules` is needed only for CSS/JS builds and lint, so `setup.mjs` writes a lab-owned `.ddev/config.lab.yaml`
with `upload_dirs: [.ddev/tmp, core/node_modules]`. DDEV merges it after the add-on file; the effective config was checked
with `ddev utility configyaml`. This removes ~43,000 files from Mutagen per environment. Existing environments are **not**
rewritten; `node scripts/lab-env.mjs resources` warns when `core/node_modules` is still synced, and applying the change needs a
deliberate restart/reset (do it only when that environment is not needed for current work).

    ddev drupal cache | ddev drupal login | ddev phpunit <path-to-test> | ddev exec php core/scripts/dr cache:rebuild

Active work can be protected with a local lease: `node scripts/lab-env.mjs claim <slug> --task=<id> --operation=review
--minutes=120`. A lease is runtime coordination (it may name an existing `resource-task` id), not a second task tracker. While it is
active, `stop`, `reset`, `delete`, `retire` and `chrome stop` refuse unless `--force`; a TTL-only lease must be released or expires.
`node scripts/lab-env.mjs leases` lists them, and `resources` shows each environment as active, unknown or stale. Heavy commands can be started through `node scripts/lab-run.mjs <slug> --kind=test -- <command...>`; it checks capacity, claims the lease and registers the operation, then cleans both up. A missing or expired
lease is **unknown**, never proof of idle.

The add-on also starts a Selenium Chrome container for each environment. The lab's Playwright scripts use the host browser, but
`ddev phpunit` FunctionalJavascript tests and `ddev nightwatch` need this container. It holds about 285 MiB each while idle
(`reports/resources/BASELINE.md`), so `lab-env.mjs start` stops it after starting the pair; `start <slug> --chrome` keeps it. `node scripts/lab-env.mjs chrome <slug>
stop` stops only the pair's Chrome containers (Drupal stays up); `chrome <slug> start` waits for Selenium before it reports
success. `scripts/try-tests.mjs` detects FunctionalJavascript tests and starts Chrome on both sides; `ddev nightwatch` still needs an explicit `chrome <slug> start`.

Never add Drush or other dependencies to a core checkout, and never commit `composer.lock` changes there.

## Fallback: manual setup (verified 2026-10-01, MariaDB)
Use only if `setup.mjs` is not usable. `core/scripts/dr install` is SQLite-only; for MariaDB use `scripts/site-install.php`
(Drupal's installer API; creates `admin`/`admin`): copy it into the environment's `.agents/scripts/` and run
`SITE_NAME="<label>" ddev exec php .agents/scripts/site-install.php`. To reset: snapshot, drop and recreate the `db` database, remove
`sites/default/files` and `sites/default/settings.php`, `ddev restart`, install again.


## Teardown

    cd envs/<name> && ddev delete --omit-snapshot --yes
    git -C envs/core.git worktree remove --force ../<name>

The evidence stays in `reports/`. Prefer `node scripts/lab-env.mjs gc` (see below): it applies the retention rules and
re-checks every protection immediately before deleting.

## Keeping the number of environments bounded

`envs/` reached 30 environments (13 GB) by 2026-12-01 because nothing deleted an environment after close-out, which only
stopped it. The lab now has a retention policy in `lab.config.yml`:

    environments:
      max: 6          # hard cap on envs/ directories; a pair is two, so three pairs
      idle_days: 14   # retire an environment with no activity for this long
      keep: ''        # comma-separated environment names never retired automatically

- `node scripts/lab-env.mjs gc` is read-only. It prints every environment with its variants, state, last use, verdict and
  why, plus the disk a retirement would free; `--json` gives the same report to a machine.
- `node scripts/lab-env.mjs gc --apply` retires the safe candidates: it deletes the DDEV project, its database and the git
  worktree, never anything under `reports/`. Rebuild with `tools/compare/setup.mjs` (10–20 min). It refuses an environment
  that is running, has an active lease, is listed in `keep`, has issue evidence with uncommitted changes or commits not on
  any remote branch, or is a baseline whose tracked changes the variant does not declare. A pair is retired together, so a
  half pair is never left behind.
- `tools/compare/setup.mjs` refuses to build over the cap (`--allow-over-cap` is the deliberate override), so the backlog
  cannot silently grow again.
- `scripts/doctor.mjs` warns when the count is over the cap; `close-out.mjs` prints the reclaim command, or runs it with
  `--gc`.
- Activity is the newest of the environment's own files, the issue's evidence folder (files and last commit), and any lease
  timestamp. `--max=N` and `--idle-days=N` override the file for one run.

`envs/core.git` is shared infrastructure, not an environment: `gc` never touches it. Do not delete environments by hand to
get under the cap; `gc` re-checks every protection immediately before each deletion.
