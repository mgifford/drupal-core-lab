# Complexity measurement: what the profile counts and what it does not

**Schema:** [`schemas/simplicity-profile.schema.json`](../../schemas/simplicity-profile.schema.json)
**Implementation:** `tools/simplicity/{patch,lang,profile}.mjs`, `scripts/simplicity.mjs`
**Status:** DRAFT; approximations are labelled in every report.

## 1. Model

The profile has one **subject** (a patch stack applied to a declared base) and two sides: **baseline** (the base
files) and **candidate** (the patch replayed in memory). It is revision-bound:

- every patch has a SHA-256;
- the base commit is recorded;
- `base_available` says whether every changed file could be read at that commit;
- `problems[]` names each hunk or file that could not be replayed.

A profile is **stale** when a patch hash changes, or when the profile was produced by a different generator
version (the analysis itself changed). `node scripts/simplicity.mjs check <slug>` detects both. The current generator
version is recorded in `generator.version`.

## 2. Files and lines

Every changed path is classified by role and language.

| Role | Examples | Counts as |
|---|---|---|
| `production` | `core/lib/**.php`, `core/modules/*/**.php`, `.module`, `.theme`, `.js`, `.twig` | production lines/ files |
| `test` | anything under `tests/`, `test_modules/`, `*Test.php`, `*.test.js` | test lines/files |
| `docs` | `docs/`, `*.md`, `*.txt`, `*.rst`, `CHANGELOG*` | documentation only |
| `config` | `*.yml`, `*.json` (unless documented otherwise) | configuration |
| `asset` | `.css`, `.pcss.css`, images, fonts | assets |
| `generated` | `*.min.*`, `vendor/`, `node_modules/`, `assets/vendor/`, `*.map` | excluded from production |

Line counts come from the unified diff (`+` and `-` lines), not from a reformatted file. A moved block counts as
both added and removed, as Git does. Generated and vendored files are never counted as production, even when a
patch touches them.

**Limitation:** a patch that only changes line endings or reindents will look larger. The review must notice that;
the profiler does not normalise it.

## 3. Symbols and complexity

`scanPhp()` and `scanJs()` mask comments and strings, find named declarations by brace matching, and count decision
points in each body. There is no full parser, type checker or control-flow graph.

### Cyclomatic complexity

`1 + decision points`, where a decision point is:

- `if`, `elseif`, `for`, `foreach`, `while`, `do`, `case`, `catch`, `switch`;
- `&&`, `||`, `and`, `or`, `??`;
- a ternary `?` (excluding `??`, `?->` and nullable `?Type`).

`else` does not add a cyclomatic point. A `switch` counts once for the statement and once per `case`.

### Cognitive complexity (approximation)

For each control structure: `1 + nesting`, where nesting is the brace depth relative to the function body, capped
at 10. Each logical operator adds 1. This follows the shape of Sonar's cognitive complexity but is **not** Sonar's
algorithm: `else`, `break`/`continue` labels, recursion and logical sequences are not weighted exactly as Sonar
does. Do not compare these numbers with a SonarQube report.

### Nesting depth

The maximum brace depth at a control structure within the function body. Array literals, closures and match
expressions can inflate it; it is a reading aid, not a precise control-flow depth.

### Limits

- A function whose closing brace cannot be found is reported with the lines that could be seen; it is not silently
  dropped.
- Anonymous closures and arrow functions without a name are not separate symbols; a named arrow assignment is.
- PHP attributes (`#[...]`) are not comments; heredocs/nowdocs are not fully masked.
- JS template literals are masked as a whole, including `${...}`; interpolation is not parsed, which keeps brace matching correct.
- Twig is not parsed for complexity; its added/removed lines are counted and new `set`/`macro` variables are
  detected.
- A changed function is matched by `class::name`. A rename appears as one removal and one addition.
- Complexity is **not comparable across languages**. A PHP `foreach` and a JS `.forEach()` are different work.

The self-test covers a known PHP function, an added method, a JS behaviour and repeated selectors. Extend it when
the scanner changes.

## 4. Public surface, state and contracts

| Field | Detection | What it means |
|---|---|---|
| `symbols.public_methods_added` | new PHP `public function` (not `__construct`, not abstract) | A new method other code can call. |
| `symbols.functions_added` | new named PHP/JS function or arrow | A new callable unit. |
| `symbols.hooks_added` | new `.module` function with `@see hook_`, `hook_` prefix or hook docblock | A new hook implementation. |
| `symbols.services_added` | new 2-space key in `*.services.yml` | A new service id. |
| `symbols.routes_added` | new 2-space key in `*.routing.yml` | A new route. |
| `symbols.libraries_added` | new 2-space key in `*.libraries.yml` | A new library. |
| `symbols.js_behaviours_added` | new `Drupal.behaviors.<name>` | A new behaviour. |
| `contracts.render_properties` | new non-standard `'#key' =>` or `['#key'] =` in changed PHP | A render-array contract. Standard keys (`#markup`, `#prefix`, …) are excluded. |
| `contracts.template_variables` | new `{% set name %}` in changed Twig | A theme-facing variable. |
| `contracts.twig_macros` | new `{% macro name %}` | A theme-facing macro. |
| `state.properties` | new declared PHP property (`public|protected|private`/`var`) | Object state. |
| `state.mechanisms` | `WeakMap`, `WeakSet`, `MutationObserver`, `addEventListener`, cache/state, storage, timers, DOM queries | Architectural mechanisms worth a justification. |
| `duplication.existing_symbols` | an added name matches a Core symbol in another file | A candidate for reuse, an override, or a duplicate. Not proof. |
| `duplication.internal` | token-shingle similarity ≥ 0.60 between two added bodies ≥ 20 tokens | Two new helpers may be one. |
| `traversal.dom_queries` | added `querySelector(All)`, `getElementById`, etc. | Traversal count; repeated selectors are listed. |
| `traversal.recursive_functions` | an added function calls itself, or a changed one becomes recursive | A termination argument is required. |

**Why these are candidates, not findings.** A name match can be a legitimate override, a trait method or a
different concept with a popular name. A repeated selector can be necessary because the DOM changed in between.
The review verifies the interesting ones in source.

## 5. Dependencies and assets

- `dependencies.composer` / `.npm` — added keys in `composer.json` / `package.json`, compared as flattened JSON.
- `dependencies.module_dependencies` — added list items in `*.info.yml`.
- `dependencies.libraries` — added `- library` entries in `*.libraries.yml`.
- `dependencies.imports` — added PHP `use` statements.

Assets record **raw bytes** for changed JS, CSS, `.pcss.css`, images and fonts. For `.pcss.css`, the compiled
`.css` is measured when both sides are available. Otherwise:

- `optimized.state: "not-measured"` — aggregation depends on site configuration (JS aggregates, CSS aggregates,
  compression, HTTP/2);
- `optimized.state: "unavailable"` — the compiled file or one side is missing.

A raw increase is **not** a network-payload increase. The review must not claim one without a measurement.

**Binary assets** (images, fonts) are counted only when their bytes are in the patch text; git binary patches are
marked unavailable rather than guessed.

## 6. Resource evidence

The profiler **does not** run a site. It reads the latest `reports/issues/<nid>/resources/*.json` produced by
`scripts/measure-resources.mjs` and records:

- `measured`, `measured_at`, `path`, `page`;
- the summary rows (median response, PHP peak, container memory);
- a null/absent result with the reason.

That is deliberate: a review must not re-run an expensive evaluation while cached evidence remains valid. If no
measurement exists, the report says so and points at the existing tool rather than inventing a number.

## 7. What the profile does not measure

- correctness, accessibility, security or API compatibility;
- query count (unless an existing resource measurement recorded it);
- browser processing or layout cost;
- the cost of future changes to the code;
- the value of the feature;
- developer or reviewer time (except when the resource ledger recorded it).

It is a **reading guide**. The review supplies the judgement.

## 8. Calibration and sanity checks

- `node scripts/simplicity.mjs self-test` checks the parser, line counts, application, complexity, requirements and
  the "never rejects automatically" invariant.
- `tests/lab/simplicity.test.mjs` checks the pure modules and the schema shape.
- On the pilots, the profile selected the functions that the source review then examined:
  #2942404's three JS helpers and two Weak collections; #3083103's five new methods; #2279111's new render key.
- If a number looks wrong, find the cause before reporting it. Known causes: base file drift, a rename, a masked
  string, a nested closure, a minified file, or a binary patch.

## 9. Why no score

A combined score would hide the decision. A large, well-tested change to a shared API can be simpler than a tiny
change that adds a second mechanism. The review needs the separate comparisons, the requirements mapping and the
alternatives; a scalar would replace them with a number that cannot be argued with.

## 10. Failure modes and guards

The profiler is deliberately hard to crash and easy to distrust:

| Situation | Behaviour |
|---|---|
| A named patch is missing, empty or unreadable | The command stops with a non-zero exit and lists every missing path. It does not silently profile a subset. |
| A hunk does not apply (drifted base) | The file is marked `applied: false`, listed in `problems[]`, and its patch post-image is measured as a snippet. `base_available` becomes false; the report says patch-only. |
| A hunk declares the wrong line counts | `parsePatch` records a warning on the file; the profile continues and the hunk is reported as a problem if it cannot replay. |
| Binary patch | Marked `binary`, not applied; asset bytes remain unavailable rather than guessed. |
| CRLF, new file, deleted file, no final newline | Normalised on read; the no-final-newline marker is preserved in the replayed text. |
| PHP heredoc/nowdoc or a JS regex literal | Masked before brace matching, so `}` in content cannot unbalance a function body. |
| A profile is corrupt | `profile.json` parse errors are reported; `check` exits 1/3 rather than crashing. |
| A profile does not match the schema | The generator validates before writing or printing; `check` validates the saved profile. `--no-validate` is a debug escape hatch, not a normal path. |
| A review names a requirement id not in the profile | The merge stops and lists the ids. It does not silently ignore a stale review. |
| A write fails (permissions, disk) | Files are written to a temporary name and renamed; the command reports the path and exits 3, leaving no partial profile. |
| A patch is larger than 3 MiB, unreadable or unparseable in the cross-issue scan | It is listed under `skipped` with a reason; the scan continues. |
| A profile was produced by an older generator | `generator.version` mismatch makes `check` report it stale, so an analysis change cannot silently reuse old metrics. |
| A viewer profile is missing/corrupt/oversized | `/api/simplicity` returns `{found:false, reason}` or a capped summary; it never exposes the full profile or a filesystem path from the request. |

The JSON Schema supports the keywords used by `schemas/simplicity-profile.schema.json`; `validate()` refuses unknown
schema keywords so a schema edit cannot accidentally weaken enforcement. Run
`node scripts/simplicity.mjs self-test` and `node --test tests/lab/simplicity.test.mjs` after changing the scanner,
the schema or the report.
