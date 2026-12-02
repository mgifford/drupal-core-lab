# Pilot: does the methodology find meaningful simplifications?

**Status:** DRAFT, AI-assisted. The pilot profiles are deterministic; the review findings are provisional until a
person has reviewed them. Nothing was posted to drupal.org and no branch was pushed.

## 1. Method

- Profiles were generated from the patches already recorded in `reports/issues/<nid>/branches/` and the base
  commit recorded for each proposal.
- No new Drupal environment was built. `envs/core.git` supplied the base files; patches were replayed in memory.
- Each issue's canonical report is `reports/issues/<nid>/SIMPLICITY.md`; comparisons keep a named
  `simplicity/<name>/` folder.
- An independent agent review was run from the packet for the three main issues; its findings are recorded separately and marked AI-assisted. The related form-error navigation issues use the shared investigation's measured verdict instead.
- The comparisons below are **not** a ranking. The numbers are separate measures; there is no score.

Commands used (one line each; see the report for the exact patch list):

```bash
node scripts/simplicity.mjs profile --patch=<patch> --issue=<nid> --base-commit=<sha> --write
node scripts/simplicity.mjs packet  --patch=<patch> --issue=<nid> --base-commit=<sha> --write
node scripts/simplicity.mjs cross-issue --write
```

Base commit for all three pilots: `0387fb948f786bc344a5cc54aa0d98b8f552e378` (2026-11-25). #2942404's original MR
!6112 was also profiled against its own pinned base `66a4c78b453be62c644f7a438dd4c5190b027c59`.

In the tables, `184 (+10)` means **184 lines added and 10 removed**; it is not a net figure.

## 2. #2942404 — System messages should be accessible

| Proposal | Production lines | Test lines | Production files | New JS helpers | State mechanisms | Raw JS delta | Gates |
|---|---:|---:|---:|---:|---|---:|---|
| Region-only (Variant C) | 18 (+3) | 0 | 3 | 0 | none | none | 2 |
| Original MR !6112 (pinned base) | 16 (+8) | 19 (+15) | 4 | 0 | none | none | 2 |
| Consolidated full v2 | 184 (+10) | 231 (+6) | 5 | 3 | `WeakMap`, `WeakSet`, 3 DOM queries | +4,869 B (+57.8%) | 5 |

The consolidated proposal adds a JavaScript lifecycle around `core/misc/message.js`: `addLandmark`,
`removeLandmark`, `updateLandmark`, a `WeakSet` of default instances, a `WeakMap` of assigned landmark values, and
a containment fix so a new message is not nested inside an existing live region. The Twig-only variant adds
`role="region"` and a label to the outer container in three templates.

**What the methodology surfaced**

1. The JS lifecycle is much larger than the Twig-only fix, and the raw JS grows by 57.8%. This is not automatically
   a problem: the issue explicitly asks for JavaScript-created messages and their containment. The question is
   whether the **landmark bookkeeping** needs JS in addition to the template.
2. `landmarks` (WeakMap) records the exact role/label values Drupal assigned so cleanup can leave later changes by
   another script in place. The DOM already carries `data-drupal-messages-landmark`, and the assigned values are
   constants (`role="region"`, `Drupal.t('System messages')`). The WeakMap looks redundant with the attribute plus
   constants.
3. `defaultInstances` (WeakSet) distinguishes the default container from a caller-supplied wrapper. An instance
   property set in the constructor carries the same fact without module-level state.
4. `hasMessages()` re-queries all messages on every add/remove/clear; `select` already traverses them. This is a
   candidate for a second traversal, not necessarily removable.
5. The performance-budget YAML changes are a consequence of the byte increase, not a requirement of the landmark.

**What the tests establish** — the consolidated proposal has 231 added test lines across nine files, including
JavaScript messages, BigPipe, MessageCommand and performance assertions. It is well covered. That does **not** prove
that either Weak collection is necessary; a removal experiment is needed. The Twig-only variant has no test change;
the template change may be covered by existing markup tests, but the pilot did not run them.

**Provisional simplest viable direction** — keep the Twig region and the containment fix (they address the
demonstrated dynamic-message problem), and try replacing the two Weak collections with the existing data attribute,
constants and an instance property. Keep whichever mechanism a failing test proves necessary. This is a
**simpler-viable** direction, not a deletion recommendation.

## 3. #3083103 — Programmatically associate error messages with inputs

| Proposal | Production lines | Test lines | Production files | New public methods | Cyclomatic added | Cognitive added | Gates |
|---|---:|---:|---:|---:|---:|---:|---|
| Original MR !15692 | 115 (+30) | 57 (+15) | 8 | 0 | 1 | 0 | 3 |
| August 6 proposal | 140 (+3) | 0 | 7 | 2 | 27 | 33 | 6 |
| Corrected candidate (describedby + tests) | 172 (+7) | 532 (+157) | 3 | 1 | 31 | 27 | 2 |

**What the methodology surfaced**

1. The corrected candidate adds `public static function getErrorId(array $element)`. The calls in the patch are
   `static::getErrorId()` and `FormErrorHandler::getErrorId()` inside the same class; no other production file
   calls it. The profile's `local-fix-new-public-api` gate fires (3 production files, a new public API). Making it
   non-public, or inlining the two calls, is a concrete reduction of public surface with no behaviour change unless
   a consumer or test proves otherwise.
2. The candidate adds `#error_id` to the element and later falls back to `$element['#error_id'] ?? FormErrorHandler::getErrorId($element)`.
   That is additional render state; the review must establish whether every path that needs the ID sets it, or
   whether the fallback is defending an untested path.
3. `addErrorDescription()` manually tokenises `aria-describedby`. It may duplicate existing attribute handling; the
   review should check before adding a helper. The profile suggests existing calls (`FormElementHelper::getElementByName`,
   `Renderer::renderInIsolation`) were reused, which is the right direction.
4. The August 6 proposal has **no test change**, 27 added cyclomatic points and three recursive functions. The
   profile's `production-without-tests` and `new-recursion` gates both fire. That is exactly the shape the method is
   meant to catch; it does not by itself prove the proposal wrong.
5. The corrected candidate's 532 test lines are large, but they test different configurations (IFE on/off, Stark,
   default_admin, AJAX/BigPipe). Test volume is not production complexity; do not penalise it. The question is
   whether any test is redundant or whether a smaller production change would need fewer tests.

**Provisional simplest viable direction** — reduce `getErrorId()` to non-public visibility (or inline it) and
verify the `#error_id` fallback is necessary. Keep the candidate's association mechanism: it is the only proposal
that addresses the default_admin/IFE dangling-reference problem with tests.

## 4. #2279111 — Form API `item` elements should not use `for`

| Proposal | Production lines | Test lines | Production files | Test files | New render contract | Gates |
|---|---:|---:|---:|---:|---|---|
| MR !16464 (newer) | 41 (+11) | 83 (+3) | 7 | 4 | `#labelable` | 2 |
| MR !16441 (earlier) | 62 (+11) | 93 (+16) | 7 | 10 | `#labelable` (partial base) | 3 |

**What the methodology surfaced**

1. The newer proposal is smaller in production lines and changed test files than the earlier one, while adding the
   same render contract. Before writing another implementation, the Lab can compare these two — exactly the
   "compare existing proposals first" requirement.
2. `#labelable` is a new render-array contract, not just a markup change. The profile's `new-render-contract` gate
   fires. The review must state its default, its consumers (Item and FormPreprocess and theme templates), and its
   test.
3. `ElementInfoManager::buildInfo()` changes. The heuristic classifies it as performance because the method mentions
   a cache; that is probably wrong. The reviewer must classify it from the requirement (the `#labelable` default)
   rather than the heuristic.
4. Seven production files change, including five theme template overrides. The `unrelated-components` gate fires.
   Each override is plausibly required for the markup to apply in every theme; the review must confirm, not assume.
5. The earlier MR !16441's base replay was partial (one Claro template is absent at the chosen base). The profile
   says `base_available: false`; comparisons with it are labelled.

**Provisional simplest viable direction** — the newer MR is already the smaller proposal; the review should confirm
that the `tag` variable and `#labelable` are both needed, and that no theme override is unrelated cleanup.

## 5. Related form-error navigation issues

The pilot also profiled the three related proposals, whose read-only intake snapshots and shared investigation
already existed. Their summaries are the evidence; the profile adds the shape and the cost.

| Issue | Proposal | Production | Tests | Files | What the shared investigation established | Simplicity note |
|---|---|---:|---:|---:|---|---|
| #3557245 | !16520 `3557245-mr16520` | 4 added, 3 removed | 58 added | 1 | Fixes the `#attributes['id']` cases and the string-`'0'` case, but `$has_id = !empty($id) || $id !== 0` is always true, so `NULL`/`''` produce links with an empty fragment. Three unresolved review threads. | Four production lines. The smaller fix still needs the truthiness condition corrected and tested; no new helper. Only the workflow gate (`requirements-unmapped`) fires. |
| #3589057 | !16017 `3589057-mr16017` | 40 added, 4 removed | 67 added | 1 | Does **not** apply to `0387fb948f7`; the 3-way port adds `getErrorElementId()`, which targets the parent widget `#id` — also not printed — and **regresses the file widget**. | The helper is a new abstraction that does not meet the requirement. The simpler direction is the rendered-id fix used by #3557245/#3635418, not a parent lookup. The profile is patch-only (base unavailable) and flags the new function. |
| #3635418 | !17698 `3635418-mr17698` | 2 added, 2 removed | 75 added | 2 | Two `errorElement()` returns `$element['value']` instead of `$element`; measured clean on textarea/textfield. It does not fix the image/file widgets, which are separate issues. | The smallest proposal in the cluster. Its production change is two lines; the test is the bulk. Only the workflow gate (`requirements-unmapped`) fires; no code-shape gate. |

**Cross-issue conclusion:** these are three mechanisms for one class of failure, and the evidence does **not**
support consolidating them into a shared helper yet:

- #3635418 is the minimal shape for the widget-container case.
- #3557245 is the minimal shape for the `#attributes['id']` case, once its truthiness bug is fixed.
- #3589057's parent-widget helper is larger, targets an id that is not printed, and regresses the file widget. It is
  not a candidate for a shared abstraction; it is a proposal to replace.

#2848307 (*Inline errors not working on form table elements*) has recorded patches. The cross-issue scan groups it
with #3083103 on `handleFormErrors`: both proposals work in the same error-handling path. Read both before
recommending either; one may make part of the other unnecessary.

The profile rows for these issues are at `reports/issues/<nid>/SIMPLICITY.md`; their reviews are `not-run`, because
the shared investigation already supplies the measured verdict and a person has not reviewed a simplicity verdict
for them.

## 6. Cross-issue signals

`node scripts/simplicity.mjs cross-issue --write` scanned 120 patch files across 56 issue folders in 0.4 s and found:

| Group | Issues | Signal |
|---|---|---|
| `handleFormErrors` | #2848307, #3083103 | Same error path; check for overlap and one making the other unnecessary. |
| `preRenderRadiosFormElement`, `setAttributes`, `updateValidity` | #2951317, #3642299 | Same radio helper/validity code; check for a shared proposal. |
| `WeakMap`/`WeakSet` | #2942404 | Competing state mechanisms within one issue's proposals; needs a lifecycle justification. |

These are **candidates**, not duplicate decisions. No consolidation was proposed.

## 7. Independent review results

Three read-only subagent reviews were run from the packets. They are **AI-assisted and DRAFT**: no test, browser or
screen reader was run, and the MR review threads were unreadable (HTTP 401). Their JSON is in each issue's
`simplicity/review-agent.json`; the merged form is `simplicity/review-merged.json`.

| Issue | Verdict | Strongest findings |
|---|---|---|
| #2942404 | `simpler-viable` | The issue's proposed resolution is Twig-only, so the 160-line JS lifecycle is a separately justified enhancement; `defaultInstances` (WeakSet) is replaceable by an instance property; `landmarks` (WeakMap) duplicates the ownership data attribute and is required only by `testLandmarkNameChange`; `isMessage`/`hasMessages` and the `:scope` query are over-built; the containment change is a behaviour change beyond the issue. |
| #3083103 | `simpler-viable` | **Blocking:** composite groups with `#description` lose the error token (preprocess overwrites `aria-describedby`); with IFE enabled an untitled element gets the id twice; the base IFE summary test was deleted, not replaced. **Warning:** `getErrorId()` is public with no external consumer; `isInsideTable()` is untested and its `managed_file` clause unreachable; the declared patches omit the fixture/AJAX test needed to reproduce the claimed runs. |
| #2279111 | `simpler-viable` | The `ElementInfoManager::buildInfo()` `#labelable` default has no runtime consumer; the `!$labelable` wrapper-`#id` rewrite regresses `password_confirm` (label `for` points at an id no longer on the wrapper); the `aria-describedby` target is the title span, not the description; three of the four theme overrides are untested. |

The reviewers agreed with the profiler's selection of the interesting places, and corrected its limits: the
#2942404 profile briefly mis-attributed an unchanged `select()` method (fixed in `tools/simplicity/lang.mjs`), and
the first #3083103 profile did not detect `#error_id` as a render key (fixed in the render-key scanner).

All three verdicts are **simpler-viable**, not "the proposal is wrong": each keeps the demonstrated mechanism and
names the smaller alternative. No experiment was applied.

## 8. What the methodology found, and what it missed

**Found**

- The largest complexity in each pilot is visible immediately: the 2942404 JS lifecycle, the 3083103 new public
  helper and render state, the 2279111 render contract and theme overrides.
- Small vs large proposals for the same issue are comparable without building another environment (#2942404
  region-only vs consolidated; #2279111 !16464 vs !16441).
- A proposal with no tests and new recursion (#3083103 August 6) is flagged before anyone reads the whole thread.

**Missed or not attempted**

- It does not prove the bug or verify accessibility. The Lab's Before/After evidence does that.
- It does not measure the optimised JS payload, query count or runtime; those need the resource tooling.
- It does not decide whether the 2942404 JS containment is required in every configuration; only a reviewer with
  the issue and the tests can do that.
- It does not compare the three form-error navigation issues that have no lab patches.
- It does not replace the maintainer's judgement or a person's review.

## 9. Conclusion

The pilot supports the methodology's central claim: a deterministic profile makes the cost and the shape of a
proposal visible before a review, and it does so in under a second per issue after the first run. It identified
concrete, evidence-bound simplification candidates — two Weak collections in #2942404, a public helper and render
state in #3083103, an element-info default and a wrapper-`#id` regression in #2279111 — without deleting code,
weakening a test or posting upstream.

The independent reviews went further than the profile: all three returned `simpler-viable`, and #3083103 gained
three **blocking** findings that a line-count review would not have found (lost composite descriptions, a duplicate
id, and deleted summary coverage). That is the intended division of labour: the profiler selects and measures; the
reviewer reads the contract and the tests.

The next step is a person's review of the independent findings, then one bounded subtractive experiment (the
#2942404 WeakSet/WeakMap or the #3083103 `isInsideTable()` removal). No experiment was applied in this pilot. The
reviews are AI-assisted and did not run tests, a browser or a screen reader; they must not be presented as a
maintainer's verdict.
