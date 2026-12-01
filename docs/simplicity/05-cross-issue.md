# Cross-issue analysis

**Status:** DRAFT. Recommendations only; never auto-close, auto-merge or auto-refactor.

A single merge request can be locally simple and globally duplicative. The Lab already models issue relationships
and patch revisions in [`docs/cross-issue/`](../cross-issue/). This extension adds one cheap, deterministic view
over the patches that are actually recorded.

## 1. What it scans

```bash
node scripts/simplicity.mjs cross-issue --write
```

It reads `reports/issues/*/branches/*.patch` (excluding fixtures and interdiff files), parses the added lines and
groups:

- **Added symbol names** that appear in patches for two or more issues (functions, methods, arrows, classes).
- **DOM selectors** used in added JavaScript in patches for two or more issues.
- **State mechanisms** (`WeakMap`, `WeakSet`, `MutationObserver`, listeners, caches) per issue and patch.

Output:

- `reports/simplicity/cross-issue.json` — machine-readable groups;
- `reports/simplicity/CROSS-ISSUE.md` — the readable report.

It is an **index**, not a conclusion. A shared name can be a hook implementation, an override, or the same helper
in two proposals. The report says "check", not "duplicate".

## 2. What it found in the pilot

At the 2026-12-01 run: 120 patch files across 56 issue folders, in 0.4 s.

| Group | Issues | What it suggests |
|---|---|---|
| `handleFormErrors` | #2848307 (inline errors on table elements), #3083103 (programmatic error association) | Two open form-error proposals both work in the same error-handling path. Read both before recommending either; one may make part of the other unnecessary. |
| `preRenderRadiosFormElement`, `setAttributes`, `updateValidity` | #2951317 (radios missing `required`), #3642299 (radio group validation) | The same radio pre-render/validity helpers appear in both. Check whether one proposal already provides the helper the other needs. |
| `new-state-mechanism` | #2942404 | `WeakMap`/`WeakSet` in the message landmark proposal. Not a cross-issue duplicate; a mechanism that needs a lifecycle justification. |
| no shared added symbol | #3557245, #3589057, #3635418 | Three different mechanisms for the same class of broken error-summary link. The evidence does **not** support a shared helper: #3589057's parent-widget helper targets an unprinted id and regresses the file widget; #3635418 is a two-line widget fix; #3557245 is a four-line rendered-id fix. |

The form-error navigation issues #3557245, #3589057 and #3635418 now have patch files and profiles (added
2026-12-01), but the scan does not group them: they share no added symbol name. They are still three mechanisms for
the same class of failure. The shared investigation is in
[`reports/investigations/form-error-association/`](../../reports/investigations/form-error-association/SUMMARY.md);
read it rather than inferring a relationship from the issue titles. `AGENTS.md` rule 15 still applies: read the
issue, its related issues and every merge request's review threads before recommending anything.

## 3. Rules for a consolidation recommendation

Recommend consolidation only when all of these are true:

1. **Two or more demonstrated consumers** exist, in patches or landed code.
2. Their **requirements are compatible**; a shared helper is not a compromise that breaks one case.
3. The shared abstraction is **smaller than the duplication** it removes, including tests and documentation.
4. The **ownership and lifecycle** are clear: which module/service owns it, and when it can be removed.
5. The evidence is linked: issue ids, patch paths and revisions, tests, and the review threads.

Do **not**:

- introduce an abstraction for one caller "because another issue might need it";
- merge two patches because they share a function name;
- close one issue because another looks similar;
- treat a cross-issue group as a duplicate decision. A maintainer confirms duplication.

## 4. Consolidation recommendation template

```markdown
### Candidate: <mechanism> (<issues>)

- **Consumers:** #A at patch `...`, #B at patch `...` (revisions and hashes).
- **Shared requirement:** <the same problem, quoted from both issues>.
- **Evidence of overlap:** <function/selector/state mechanism, file:line>.
- **Proposed shape:** <the smaller shared mechanism>.
- **What it removes:** <lines, helpers, traversals, tests>.
- **What it costs:** <new API, coupling, lifecycle, test changes>.
- **Not proven:** <the configuration or case not tested>.
- **Recommendation:** consolidate / keep separate / investigate further, with the decision owner.
```

## 5. Relationship to the existing cross-issue research

The Lab's cross-issue work defines a taxonomy, an evidence ladder and a relationship graph. This command does not
re-implement it. It produces a cheap prior: a list of places where two patches touch the same mechanism. The
existing workflow decides whether that is a real relationship, using intervention (apply A to B's scenario, with
controls) rather than text similarity. See [`docs/cross-issue/README.md`](../cross-issue/README.md) and
[`06-workflow.md`](../cross-issue/06-workflow.md).

## 6. Limits

- Only recorded patches are scanned. An issue whose proposal exists only in a comment attachment, or whose
  snapshot has no diff, is invisible.
- Added lines only: a modified function that gains no new name is not grouped by name.
- A symbol name is not identity: `handleFormErrors` is a Core method that several issues legitimately extend.
- The scan is local and read-only. It does not fetch drupal.org or post anything.
- A patch larger than 3 MiB, unreadable or not parseable is listed under `skipped` with a reason; the rest of the
  scan continues. The report does not pretend a skipped patch was compared.
- The output is DRAFT until a person reads the linked issues and review threads.
