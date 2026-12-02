# Candidate discovery and verification workflow

**Status:** proposal for review.
**Purpose:** a repeatable process from "a new issue arrived" to "here is a coordinated contribution strategy",
with explicit stages, cheap-first ordering and human control.
**Companion documents:** [taxonomy](02-relationship-taxonomy.md), [evidence](03-evidence-and-verification.md),
[cross-issue testing](07-cross-issue-testing.md), [explorer](08-relationship-explorer.md).

## 1. Two thresholds, one direction

The workflow separates two decisions that are often collapsed:

| Decision | Question | Default | Who |
|---|---|---|---|
| **Discovery** | Is this pair worth a look? | Recall-oriented; a low bar | Deterministic rules and search |
| **Verification** | Is the relationship established? | Precision-oriented; evidence thresholds | A person, with tests |

A candidate that crosses the discovery threshold is **shown**, not asserted. A claim that crosses the verification
threshold is **recorded as verified**, not closed upstream. Nothing in this workflow changes an issue's status.

The pipeline is deliberately one-directional: every stage can add evidence, but only verification can change a
status, and only a maintainer can change a tracker decision.

```mermaid
flowchart LR
    accTitle: Candidate discovery and verification stages
    accDescr: Eight stages move from cheap metadata and text candidates through code and behaviour checks to cross-patch tests, relationship establishment and a coordinated recommendation. Expensive work happens only after cheap filters, and a person reviews before any recommendation.
    S1["1 Discover<br/>metadata, text, code"] --> S2["2 Explain<br/>why this pair"]
    S2 --> S3["3 Inspect<br/>issue, code, repro"]
    S3 --> S4["4 Tests<br/>shared scenario"]
    S4 --> S5["5 Evaluate<br/>each fix alone"]
    S5 --> S6["6 Combine<br/>bounded matrix"]
    S6 --> S7["7 Establish<br/>evidence + review"]
    S7 --> S8["8 Recommend<br/>coordinated strategy"]
    S1 -.->|"cheap, deterministic"| S3
```

**Structured alternative to the diagram.** The eight stages are sequential; stages 1–2 are cheap and automatic,
stage 3 is a human reading pass, stages 4–6 are test work, stage 7 records the claim, and stage 8 produces a
recommendation for a maintainer. Expensive stages run only on pairs that survive the cheap ones.

## 2. Stage 1: discover candidates

Five layers run in increasing cost order. A layer may be skipped; the output records which layers ran.

### 2.1 Metadata (E0, effectively free)

From the existing intake snapshot and `status.json`:

- explicit related links, parent and child links, and reverse links (issues that name this one);
- duplicate status and any comment that says "duplicate of";
- issue tags, component, category, priority, target version;
- status transitions and dates;
- comment references (`#123`), including supersession language ("instead of #12", "dropping proposal A");
- MR review threads and cross-references;
- `[meta]`, `PP-N`, "blocked by", "depends on" conventions.

Metadata gives high-precision edges for *provenance* and weak edges for *meaning*. A related link is a fact; it is
not evidence of a shared cause.

### 2.2 Text (E1, cheap)

Index these fields separately, because they behave differently:

| Field | Weight | Why |
|---|---|---|
| Title | highest | Usually names the component and the failure |
| Problem/Motivation | high | The user-facing claim |
| Steps to reproduce | medium | Distinguishes similar symptoms on different paths |
| Error message / exception | high when present | Exact strings are strong, but only for candidate generation |
| Proposed resolution | medium | Detects competing proposals |
| Review comments | low–medium | Carries decisions and supersession, noisy |
| Tags | low | A tie-breaker, not a topic model |

Use SQLite FTS5 with BM25 and per-column weights, or an equivalent local index. Top-k per field (for example 50) is
enough; the goal is recall, not a complete ranking.

**Optional embeddings.** Add only if the lexical baseline's misses are measured and the misses are paraphrase-shaped.
Embed the title + summary (not the whole thread), cache by content hash, and fuse with BM25 by reciprocal rank.
Do not replace BM25.

**Exact signatures before either.** If reports contain stack traces, error codes or crash signatures, normalize and
match those first. They are higher precision than any text score and cost almost nothing.

### 2.3 Code (E2, moderate)

From the patch diffs and the source checkout:

- changed files and hunks;
- changed symbols (methods, functions, classes, hooks);
- callers and callees of changed symbols;
- inheritance and interface relationships;
- render arrays, templates, theme hooks and libraries touched;
- tests added or modified.

The Lab already has `scripts/code-map.mjs` for definitions, callers and tests, and `git diff` for hunks. Use symbol-
level overlap as the primary code signal; file-level overlap is a prior. Exclude generated, vendored and minified
files, and treat test-only changes as weaker.

**AST comparison** is appropriate when a symbol-level diff is ambiguous: two patches may rewrite the same method
with different structure, or move code without changing it. GumTree-style edit scripts and tree-sitter parses are the
known tools. Use them when:

- a patch moves or reformats code that looks changed at line level;
- two patches change the same symbol with different control flow;
- a generated or templated file makes textual hunks meaningless;
- the question is "same logic, different implementation?" rather than "same file?".

An AST diff can show that two patches add equivalent logic, or that they diverge at a branch. It still describes
structure, not causation; behavioural evidence is still required for a fix claim. AST comparison is a later
optimisation, not a phase-1 requirement.

### 2.4 Behaviour (E3, expensive)

Link issues that:

- affect the same user interaction or page;
- produce similar DOM or accessibility-tree changes;
- affect the same form control or component;
- fail the same acceptance criterion;
- can be reproduced with a common fixture.

The cheapest source is the Lab's existing scenarios (`BUG.feature`, `tools/playwright/evaluate-*.mjs`, variant
`steps`/`checks`). If two issues already have scenarios, compare their assertions before writing anything new. A
shared fixture is a strong hint; a shared assertion is stronger.

### 2.5 Standards (E1/E0, cheap but weak)

Map issues to WCAG success criteria, ACT rules, ARIA requirements, HTML semantics and APG patterns. Use these as
**blocking keys and ranking features**, never as proof. Record the provenance of the mapping: issue author, tag,
axe rule, ACT rule, or human curator. A shared `4.1.2` is nearly meaningless; a shared ACT rule with the same
applicability is much more specific.

## 3. Stage 2: explain why the pair is a candidate

Every candidate carries one or more **reason codes** and a one-sentence explanation generated from the data. This is
the difference between a usable list and a similarity score.

| Reason code | Example sentence |
|---|---|
| `explicit_related` | "The tracker lists these issues as related." |
| `comment_mention` | "#3635418 mentions #3557245 in comment 5." |
| `same_hunk_range` | "Both MRs replace lines 82–98 of `FormErrorHandler::displayErrorMessages()`." |
| `same_symbol` | "Both proposals change `TextareaWidget::errorElement()`." |
| `same_api_contract` | "Both proposals resolve an id under the same Form API rendering contract." |
| `competing_helper` | "Both proposals add a helper with the same name but different bodies." |
| `same_user_interaction` | "Both describe the same keyboard interaction failing at the same step." |
| `shared_inheritance` | "The inline handler extends the core handler that the other proposal changes." |
| `same_test_file` | "Both add methods to `FormErrorHandlerTest.php`." |
| `same_scenario` | "Both issues are reproduced by `scenario:form-error-summary-link`." |
| `shared_error_string` | "Both reports quote the same error text." |
| `same_requirement` | "Both cite WCAG 3.3.1 and describe the same failed task." |
| `patch_text_conflict` | "Applying both patches produces a conflict in the same hunk." |
| `scenario_fails_on_other_patch` | "Issue B's scenario fails on issue A's proposed fix." |

The explanation is deterministic. An optional LLM may rewrite it for readability, but the reason codes and evidence
remain the source of truth, and the model's text is labelled.

### 3.1 Ranking without pretending to know

Candidate ranking uses a transparent score for ordering only:

```text
rank = 0.45 * strongest_signal
     + 0.20 * independent_signal_count_normalised
     + 0.15 * recency
     + 0.10 * open_status
     + 0.10 * component_overlap
```

The weights are a starting point, not a finding. They are configurable, recorded with the build, and calibrated
against human judgements ([12](12-case-study-and-poc.md)). The rank is **not** shown as confidence and never
promotes a relationship. A pair with a high rank and only E1 evidence is still a candidate.

### 3.2 Caps and pruning

- Top 20 candidates per issue, top 50 for a new issue before triage.
- At most 5 candidates shown by default in the interface; the rest behind a disclosure.
- Drop candidates whose only signal is a shared component, a shared WCAG criterion, or a generic word, unless a
  second independent signal exists.
- Exclude the issue itself, issues in another project, and pairs already reviewed as `independent_of`.
- For a queue-wide sweep, use blocking keys (component + year, shared symbol, shared test, shared scenario) rather
  than all-pairs comparison.

### 3.3 When a new issue arrives

The same pipeline runs on intake, not only on demand:

1. `issue-intake.mjs fetch <nid>` creates or refreshes the snapshot.
2. The normalizer writes the issue node and its provenance edges.
3. Candidate generation runs against the cached corpus: metadata closure, FTS5, and code/tests if a patch exists.
4. The top 20 are written to `reports/issues/<nid>/intake/RELATED-CANDIDATES.md`; the top 5 appear in the issue's
   relationship report with their reasons and missing evidence.
5. The result is cached by the issue and index hashes. A later fetch that changes nothing reuses it.

If the issue has no patch yet, only metadata and text run. Code and behaviour candidates are added when a patch
appears, without re-fetching the issue. No model and no new network call is involved.

## 4. Stage 3: inspect before testing

A person (or an agent with the issue text and diffs) reads:

1. the issue summary and the comments that carry decisions, proposals or questions;
2. the related issues, parent and children;
3. every MR review thread, including resolved and closed ones (the Lab's rule 15);
4. the exact diffs and the files they touch;
5. the reproduction steps and any existing test.

The output is a short **inspection note**: what the reported failure is, what the proposal changes, what is already
known, and which relationship types are still plausible. The note cites comment ids and files; it is a handoff, not
a verdict.

Cheap stop conditions:

- The "related" issue is about a different component and has no textual, code or behavioural overlap.
- The proposal is a docs-only or test-only change with no behavioural claim.
- The issues are years apart and the code has moved; revalidate before spending test time.
- The pair is already `contradicted` or `independent_of` with a reason.

## 5. Stage 4: develop shared or complementary tests

Prefer a **black-box scenario** written from the user-visible outcome. Implementation-bound unit tests do not travel:
a test that asserts `getErrorElementId()` exists cannot test a different patch that solves the same problem another
way.

A scenario is shared when:

- it runs on the same fixture and baseline;
- its assertions are about the user-visible result, not an internal method;
- it can be parameterised for each issue's variant without changing its meaning.

If two issues need different fixtures, they can still share a scenario id with parameters. If the assertions diverge,
they are two scenarios, and the relationship is weaker than it looked.

## 6. Stage 5: evaluate each existing fix independently

For each patch P and issue I:

1. Reproduce I on a clean baseline; the scenario must fail.
2. Apply P; run I's scenario and I's own tests; record pass/fail and the exact revisions.
3. Run a regression set that passed on baseline; record any new failure.
4. Record whether P applied cleanly. A clean apply is not a behavioural result.

This is the Lab's existing Before/After pattern, applied to a pinned patch. The difference is that the result is
stored as evidence against a scenario id, not only in the issue's report.

## 7. Stage 6: test meaningful combinations

Do not run all pairs. Select combinations using the signals from stages 1–5:

- both patches touch the same symbol or hunk;
- both are proposed for the same scenario or fixture;
- one issue's test fails on the other's patch;
- one patch introduces a helper the other also introduces;
- a dependency is claimed or implied;
- one patch is much broader than the other (test the broad one alone and with the narrow one).

The full design, including controls and stopping rules, is in [07-cross-issue-testing.md](07-cross-issue-testing.md).
The workflow rule is: **a combination is tested only when source analysis predicts an interaction**, and the
prediction is recorded before the run.

## 8. Stage 7: establish the relationship

For each candidate that survived:

1. Assign the relationship type(s) from the taxonomy.
2. Attach the evidence ids and grade.
3. Record the controls that ran and the ones that did not.
4. Set status (`supported`, `verified`, `contradicted`, `stale`).
5. Record the reviewer, decision and note.
6. Record what would invalidate it (patch head, base, summary, test).

A relationship can be `verified` only when the evidence meets the floor for its type and a person has reviewed it.
A `duplicate_of` recommendation additionally needs a maintainer decision before any upstream action.

## 9. Stage 8: recommend a coordinated strategy

The output is not "merge these". It is one of a small set of explainable recommendations:

- **Review together:** the same reviewer can assess the proposals in one pass.
- **Land a foundational change first:** one patch changes the contract the others rely on.
- **Choose one approach:** two patches solve the same problem differently; a maintainer must choose.
- **Rebase one on the other:** the overlap is textual; the behaviours are compatible.
- **Reuse a test:** one scenario covers both issues; do not write a second.
- **Re-test a stale issue:** an existing fix may already resolve it.
- **Split an issue:** the cluster contains independent scenarios.
- **Do not coordinate yet:** the evidence is too weak; keep watching.

Each recommendation names its evidence, the human decision required, and the cost of being wrong. The prioritization
model is in [09-prioritization.md](09-prioritization.md).

## 10. Worked example: the four form-error issues

This is what the stages produce from the public record, not a set of verdicts.

| Stage | #3635418 | #3557245 | #3589057 | #3083103 |
|---|---|---|---|---|
| Metadata | Mentions #3557245 and #3589057 in comment 5 | Related to #3589057 | Related from #3557245; mentions it in comment 12 | Mentions #3557245 in comment 80; ten related issues |
| Text | "summary link ... textarea/textfield" | "#attributes id ... link anchor" | "setErrorByName ... wrong path" | "associate error messages with inputs" |
| Code | `TextareaWidget::errorElement()`, `TextfieldWidget::errorElement()` | `FormErrorHandler::displayErrorMessages()` | The same method, plus `getErrorElementId()` | Core `FormErrorHandler`, render elements, templates |
| Tests | `TextFieldTest`, functional | `FormErrorHandlerTest::testSummaryLinkFragmentUsesAttributesId` | `FormErrorHandlerTest::testErrorMessageLinkUsesFieldWrapper` | Same test file, different methods |
| Behaviour | Same user-visible failure candidate; no shared scenario yet | Candidate | Candidate | Different layer; may change the parent contract |
| Candidate conclusion | `similar_symptom` with #3557245/#3589057, low confidence | `overlaps_patch` + `shares_api` with #3589057 | `overlaps_patch` + `shares_api` with #3557245 | `architecturally_coupled` with #3557245/#3589057 |

What the layers contribute:

- Metadata alone would show #3557245↔#3589057 and the mentions from #3635418 and #3083103, but not the code overlap.
- Text alone would rank #3635418 with the other two, but would not distinguish the different layers.
- Code alone would find #3557245↔#3589057 and the inheritance link to #3083103, but would miss #3635418.
- Only a shared scenario can decide whether #3635418 and #3557245 describe the same failure or two failures with the
  same wording.

That is the argument for the layered design, and the reason no single score is allowed to establish anything.

## 11. Failure modes and mitigations

| Failure | Symptom | Mitigation |
|---|---|---|
| Similarity trap | Many high-scoring pairs, few useful | Require a second independent signal; show reasons; cap the list |
| Code-overlap trap | Large files create false pairs | Symbol/hunk level; exclude generated files; test behaviour |
| Metadata trap | "Related" links treated as findings | Provenance edges; no confidence from E0 alone |
| Confirmation bias | Tests written to confirm the pair | Independent scenario author; negative controls |
| Staleness | A page shows a relation after the MR moved | Revision-bound assertions; revalidate triggers |
| Overload | A wall of candidates | Top 5 by default; group by reason; progressive disclosure |
| Automation drift | A model starts making duplicate decisions | Deterministic first; LLM only for extraction/rerank; human review |
| Unverifiable claim | "Likely duplicate" with no evidence | Evidence required for status; show missing evidence |

## 12. Measures of success

- **Precision@5** on a human-labelled sample: of the top five candidates shown, how many are useful?
- **Recall on known duplicates**: of a sample of historically closed duplicates, how many were found?
- **Time to first useful candidate** for a new issue.
- **Human minutes per accepted relationship**, compared with the current manual process.
- **Reuse rate**: scenarios and tests used by more than one issue.
- **Cost per verified relationship**: tokens, CPU time and human time.
- **False-promotion rate**: candidates marked verified that a later reviewer reverses.

These are defined and measured in [12](12-case-study-and-poc.md); the resource side is in
[10](10-resource-efficiency.md).

## 13. Why this reduces coordination overhead

The research question asks how to connect issues without adding process. The proposal's answer is that coordination
cost is mostly **reading and deciding**, so the method attacks those two costs and refuses to add meetings, labels or
mandatory steps.

| Overhead source | What this proposal does | Residual cost |
|---|---|---|
| Finding candidate issues | Deterministic search over data the Lab already fetches | Index maintenance |
| Deciding whether a candidate matters | A reason, an evidence grade and a missing-evidence list on every row | Reviewer still reads the issue |
| Repeating the same test | Scenario catalogue and cached runs | Scenario upkeep |
| Repeating the same review | Related proposals grouped for one review pass | Reviewer time, unchanged |
| Chasing stale relationships | Revision-bound assertions and expiry | Revalidation work |
| Learning a new tool | One page, linked from the issue report; no account, no new workflow | Onboarding text |
| Risk of automation | Recommend only; a maintainer decides; never auto-close | Human decision, by design |
| False positives | Caps, two thresholds, `independent_of` memory | Some noise remains |

It does add costs: an index to build, a schema to maintain, scenarios to write, and false candidates to reject. Those
costs are only justified if the evaluation in [12](12-case-study-and-poc.md) shows a net reduction in reviewer time
or a better decision. The plan treats that as a gate, not an assumption.

## 14. Open questions

1. Should a candidate be shown at all when the only signal is a shared WCAG criterion? This proposal says no,
   unless a second signal exists.
2. How much inspection can be delegated to an agent before a person must read the issue? The handoff format already
   separates extraction from interpretation; the review step still needs a person.
3. Should the workflow run on a new issue automatically, or on demand? On demand is cheaper and avoids surprising
   reviewers; a weekly batch is the likely compromise.
4. How are false candidates remembered? `independent_of` with a reason, so the same pair is not re-suggested every
   week.
