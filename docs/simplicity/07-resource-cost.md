# Resource cost of the methodology

**Status:** DRAFT. Measurements below are from this checkout on 2026-12-01; they are order-of-magnitude, not a
benchmark claim.

The point of this page is not to celebrate a fast tool. It is to decide whether the review is cheap enough to run
routinely, and whether the code it produces is cheap enough for the sites that will ship it.

## 1. What the tooling itself costs

Measured with `node scripts/simplicity.mjs ... --timing` (wall time and process RSS) and `/usr/bin/time -l` for the
self-test.

| Command | Wall | Peak RSS | Network / model / Docker |
|---|---:|---:|---|
| `profile` (first run, builds the Core symbol index) | ~3.1 s | ~171 MB | none |
| `profile` (cached symbol index, 3083103 candidate) | 0.35 s | 120 MB | none |
| `packet` (same profile, 63 KB packet) | 0.27 s | 121 MB | none |
| `cross-issue` (120 patches, 56 issue folders) | 0.41 s | 83 MB | none |
| `self-test` | 0.20 s | 50 MB | none |
| `check` (stale detection) | < 0.2 s | < 80 MB | none |

The first `profile` run pays for one `git grep` over Core's PHP functions (≈45k lines) and caches the index at
`.lab-cache/simplicity/symbols-<hash>.json`. Later runs reuse it. Base files are read with
`git --git-dir=envs/core.git show <commit>:<path>`; patches are replayed in memory.

**No model call and no network request are made by the profiler.** The review itself may use a model; that cost is
separate.

## 2. What a review costs

A review packet is 42–64 KB of Markdown (issue, related issues, diff, tests, metrics, prompt). The reusable prompt
is 12.8 KB. A model review that reads the packet plus the named source and tests is roughly:

- **input:** 30k–50k tokens (packet ~11k–16k, source/tests ~15k–30k, prompt ~3k);
- **output:** 2k–5k tokens for findings and JSON.

That is an **estimate**, not provider-reported usage. No token usage was captured in this pilot. A real evaluation
should wrap the review with the Lab's ledger (`scripts/resource-run.mjs`, `scripts/resource-task.mjs`,
`scripts/resource.mjs`) and record the provider's numbers, not infer them.

Cheap ways to keep it proportionate:

- Review **one issue at a time**, not the whole queue.
- Reuse the deterministic profile; do not ask a model to calculate line counts.
- Send the packet, not the whole comment thread; the packet already contains the identity, summary and related
  issues. The reviewer can read the brief for the rest.
- Cache the profile until a patch hash changes (`check` detects staleness).
- Do not re-run browser, PHPUnit or `measure-resources.mjs` inside a simplicity review. Read the existing evidence.

## 3. CI cost

A changed-patches-only CI job is cheap:

- checkout + Node + `git grep` index: a few seconds;
- `profile` for one patch stack: under 2 seconds after the cache is warm, a few seconds cold;
- no Docker, no browser, no site build, no test suite.

The expensive parts (Drupal build, PHPUnit, Playwright, resource sampling) already exist in the Lab and should not
be duplicated. The recommended CI scope and a sample workflow are in [03-gates.md](03-gates.md).

## 4. What the shipped code costs

The methodology exists because the code ships to every Drupal site that uses the feature. Two pilot examples:

| Issue | Production | Tests | Raw asset change | Maintenance consequence |
|---|---:|---:|---:|---|
| #2942404 consolidated v2 | 184 lines (160 JS) | 231 lines | JS +4,869 B (+57.8%) on `message.js` | Three JS helpers, a `WeakMap`, a `WeakSet`, 3 DOM queries, 5 performance-budget YAML updates, 9 test files. |
| #2942404 region-only | 18 lines (Twig) | 0 | none | Three template changes. |
| #3083103 candidate | 172 lines (PHP) | 532 lines | none | New public static helper, `#error_id` state, 4 test files. |
| #2279111 MR !16464 | 41 lines | 83 lines | none | One render key, one template variable, 7 production files, 4 test files. |

The raw JS delta is **not** the network delta: aggregation, compression and the pages that load `message.js`
determine the shipped cost. Optimised sizes are recorded as `not-measured` until a real measurement exists. Do not
quote the raw number as a payload increase.

The long-term cost includes:

- every page load that executes the extra JS or PHP;
- every future change that must update the extra tests and performance budgets;
- the reviewer time to understand the extra state;
- the risk of a lifecycle bug in an AJAX/BigPipe path.

That cost is why a 4.9 KB JS lifecycle for a landmark needs a requirement, even when the patch is well tested.

## 5. Caching and avoiding repeated evaluations

- **Profile cache:** the saved `profile.json` is valid until a patch hash changes. `check` reports staleness.
- **Symbol index:** `.lab-cache/simplicity/symbols-<hash>.json`; safe to delete, rebuilt on demand.
- **Base files:** read from the shared `envs/core.git`; no checkout copy.
- **Resource evidence:** read the latest `resources/*.json`; do not re-measure while it is valid.
- **Review evidence:** reuse `playwright/*/results.json` and run folders; do not re-run a browser pass to fill a
  report.

## 6. What was not measured

- Provider-reported model tokens and cost for the pilot reviews.
- The optimised/aggregated asset size for the changed JS.
- The runtime effect of the proposals under a real cache/AJAX workload (the Lab has separate resource tooling for
  that).
- CI runner cost, because the workflow is not enabled.

These gaps are stated rather than filled with estimates presented as measurements.
