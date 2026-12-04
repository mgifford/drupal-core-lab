# Relationship prototype (read-only)

**Status:** unreviewed prototype v0.2.0, 2026-12-01. It implements the deterministic E0/E2 slice of the
[cross-issue methodology](../../docs/cross-issue/README.md), including a lightweight PHP symbol and inheritance
pass. It does not use a model, does not use the network, and does not write outside its output directory.

## What it does

Reads the Lab's cached public data and, optionally, a baseline checkout for symbol line ranges:

| Input | Use |
|---|---|
| `.lab-cache/sources/<nid>/snapshot.json` | Issue identity, status, component, related links, comments, MR and diff |
| `reports/issues/<nid>/status.json` | Status label, priority, category, tags (when present) |
| `envs/baseline-main` (read-only, optional) | PHP class/method line ranges for changed hunks; inheritance |

It emits:

- `graph.json` — the full graph envelope;
- `nodes.jsonl`, `assertions.jsonl`, `evidence.jsonl` — canonical line-oriented records;
- `INDEX.md` — one row per issue;
- `issues/<nid>.md` — the reviewer-facing report for one issue;
- `issues/<nid>.json` — the bounded ego network for that issue.

Default output is `.lab-cache/relationships/` (git-ignored). Use `--out` to write somewhere else. The checkout is
only read; nothing in `envs/` is modified.

## What it claims

| Assertion | What it means | Status |
|---|---|---|
| `parent_of` | The tracker records a parent/child link | supported, high |
| `explicitly_linked` | The tracker records a related link; the link is untyped | supported, high |
| `references` | A summary, comment or related note mentions the other issue | supported, high |
| `modifies` | The patch diff changes a file or a resolved PHP method/class | supported, high |
| `overlaps_patch` | Two patches change the same source file, overlapping lines, or the same PHP symbol | supported/medium or candidate/low |
| `shares_test` | Two patches change the same test file, or the same test method | supported/medium or candidate/low |
| `architecturally_coupled` | A changed class extends a class/file another patch changes | supported, medium |

Every record is `review.status: unreviewed`. Nothing is marked verified.

## What it does **not** claim

- No root cause, duplicate or supersession.
- No call-path or runtime proof; inheritance is potential coupling, not a proven behaviour change.
- No combined patch application and no behavioural run.
- No cross-patch fix claim ("A fixes B").
- No claim that a tracker link is technically meaningful.
- No canonical target for a `Closed (duplicate)` issue.
- No JavaScript/Twig symbol analysis; PHP only.

The per-issue report repeats these limits under "What this report does not know".

## Usage

```bash
node scripts/relationships.mjs build --now 2026-12-01T13:40:00Z
node scripts/relationships.mjs show 3557245
node scripts/relationships.mjs show 3557245 --json
node scripts/relationships.mjs check
```

Options:

- `--checkout <dir>`: baseline checkout for PHP symbols (default `envs/baseline-main`).
- `--no-symbols`: skip symbol and inheritance analysis.
- `--now <iso>`: fixed generated timestamp for reproducible output.
- `--out <dir>`: output directory.
- `--nid <nid>`: one issue only.

`check` validates node/evidence references, enums, confidence ranges, canonical symmetric ordering, self-edges and
duplicate parent links.

## Current output (26 snapshots, 2026-12-01T13:40Z)

```text
26 issues, 20 patches: 367 nodes, 309 assertions, 85 evidence records
architecturally_coupled 3, explicitly_linked 3, modifies 277,
overlaps_patch 7, parent_of 1, references 9, shares_test 9
Symbols: 17 patches mapped from envs/baseline-main
```

The shape matters more than the counts:

- **#3557245 and #3589057** both change `FormErrorHandler::displayErrorMessages()`; the symbol layer upgrades the
  hunk overlap to a named method.
- **#17981** also changes that method, finding a proposal outside the original four.
- **#3635418** has no code overlap with #3557245/#3589057; only mentions. That is the "similar symptom, different
  code" case.
- **#3083103** changes the core parent class; the inline `FormErrorHandler` extends it, so the graph now records
  `architecturally_coupled` with the three inline proposals. File overlap alone missed this.
- **#2951317/#3642299** is one parent link, correctly directed.
- **Snapshot/status mismatch:** the #3083103 cache was refreshed during development and now contains MR !7080,
  while `status.json` still says !15692. The report states the mismatch and uses the snapshot. This is why
  snapshots are hashed and why a status record is not a revision.

Counts change when snapshots or patches move. Rebuild and compare `graph.json` before using a report.

## Tests

```bash
node --test tests/lab/relationships.test.mjs
```

The tests cover diff parsing, range overlap, provenance, parent direction, shared-test filtering, string status
labels, PHP class/method/alias parsing, symbol overlap, inheritance coupling, snapshot/status mismatch, deterministic
output and the report's unknowns. `scripts/selftest.mjs` picks up `tests/lab/*.test.mjs` automatically.

## Known limits and next steps

| Limit | Next step |
|---|---|
| Symbol line ranges come from `envs/baseline-main`, not each patch's base | Resolve against the exact patch base, or record the base mismatch per file |
| No call-path proof | Add caller/callee evidence from `scripts/code-map.mjs` or a tree-sitter pass |
| No JavaScript/Twig symbols | Extend the parser or use tree-sitter |
| No combined apply | Reuse `try-tests.mjs` and the Lab variants to build patch-A-on-B-baseline |
| No scenario catalogue | Import `BUG.feature` scenarios and add a `scenario` node |
| No SQLite build | Load the JSONL into the schema in `docs/cross-issue/examples/schema.sql` |
| No UI | Generate build-time HTML from `issues/<nid>.json`, tables first |
| Duplicate target unknown | Resolve the canonical issue before creating a `duplicate_of` assertion |
| Snapshot-only | 19 `status.json` issues have no full snapshot; fetch them before extending the frame |

## Safety

- Read-only upstream: no POST, no comment, no label, no merge.
- No tokens or credentials.
- No model calls.
- No writes outside `--out`; the checkout is read-only.
- Reports stay in the cache until a person reviews them; they are not committed automatically.
