# Evidence and verification model

**Status:** proposal for review.
**Purpose:** define what counts as evidence for a relationship, how evidence becomes a verified claim, and how
uncertainty and human review are recorded.
**Companion documents:** [taxonomy](02-relationship-taxonomy.md), [data schema](04-data-schema.md),
[workflow](06-workflow.md), [cross-issue testing](07-cross-issue-testing.md).

## 1. The rule

> Similarity finds candidates. Only evidence establishes a relationship.

An automatically discovered relationship is a **hypothesis** until it is supported by evidence appropriate to the
claim. The system must be able to show:

1. what was observed,
2. on which exact revisions,
3. by which method,
4. what the observation does and does not prove,
5. who checked it, and
6. what would invalidate it.

A number without a reason is not evidence. A reason without a revision is not reproducible. A conclusion without a
reviewer is not a decision.

## 2. Evidence grades

The grades are ordered by what they can support, not by how expensive they are. Cheap evidence is valuable; it is
simply not allowed to support expensive claims.

| Grade | Kind | Typical sources | Can support | Cannot support |
|---|---|---|---|---|
| **E0** | Metadata and provenance | Tracker fields, explicit links, status, tags, commit messages, archive records | Scope, history, candidate generation, duplicate chains | Cause, behaviour, compatibility |
| **E1** | Text similarity | BM25/FTS5, embeddings, quoted error strings | Candidate generation, ranking, explanation of *why a candidate was shown* | Any established relationship; duplicate |
| **E2** | Code structure | Diff files/hunks, changed symbols, call paths, test locations, inheritance | `shares_code_path`, `shares_api`, `overlaps_patch`, `shares_test`, `architecturally_coupled` as *supported* (not verified) | Shared cause, same symptom, compatibility, conflict behaviour |
| **E3** | Behaviour | Reproduction scenario, DOM/accessibility-tree trace, real-input browser run, acceptance test | `similar_symptom`, `shared_barrier` as *supported*; reproduction validity | Shared cause, fix equivalence, regression (a regression needs the patch applied, E5) |
| **E4** | Mechanism | Debugger/stack trace, instrumentation, call-path proof, mutation or revert experiment, code-level causal argument reviewed by a maintainer | `shares_root_cause`, `depends_on`, `architecturally_coupled` as *supported* | That a proposed patch resolves the other issue |
| **E5** | Intervention | Patch A applied to issue B's reproduction; combined patch runs; controlled regression suite; cross-patch test matrix | `resolves`, `partially_resolves`, `compatible_with`, `conflicts_with`, `supersedes`, `regresses`, `verified` relationships | That the result generalises beyond the tested scenarios, browsers and fixtures |

**E5 is the strongest evidence available to a project without shipping the change.** It is still bounded: one
scenario, one browser, one fixture and one core revision. The evidence record must state those bounds.

### 2.1 Why this order

It mirrors the difference between correlation, mechanism and intervention:

- E1 says "these read alike".
- E2 says "these touch the same structure".
- E3 says "these fail the same observable test".
- E4 says "this is the mechanism that produces both".
- E5 says "changing this changes that, under controlled conditions".

Only the last supports "patch A resolves issue B". The reviewer question that motivated this work is an E5 question
and should not be answered with an E1 or E2 number.

## 3. Evidence is an artifact, not a sentence

Every piece of evidence is stored as a content-addressed record. A short summary is for people; the payload is for
reproduction.

```json
{
  "id": "evidence:sha256:9f1c0d2e7a4b6c8d",
  "grade": "E5",
  "type": "intervention",
  "method": "playwright-scenario/v1",
  "produced_at": "2026-12-01T10:00:00Z",
  "producer": {
    "tool": "tools/playwright/scenario-run.mjs",
    "version": "0.4.2",
    "operator": "person-or-agent-id"
  },
  "source": {
    "url": "https://git.drupalcode.org/project/drupal/-/merge_requests/16520",
    "revision": "4627ee3491942578fff83e02d867fa7f55de9e5d",
    "base": "drupal-core@11.x:9f2c1a7",
    "sha256": "e23be11e..."
  },
  "environment": {
    "browser": "chromium 141.0.7390.54",
    "os": "macOS 15.7",
    "php": "8.3.14",
    "drupal_profile": "standard",
    "recipe": "repro_form_error_links@sha256:..."
  },
  "summary": "The scenario fails on baseline and passes with !16520; the regression set is unchanged.",
  "payload": {
    "outcome": "pass",
    "scenario": "scenario:form-error-summary-link",
    "assertions_checked": 7,
    "artifacts": ["trace.zip", "a11y-tree.json", "screenshot.png"]
  },
  "limitations": [
    "Chromium only; no screen reader",
    "Single fixture with one required text field",
    "Does not test multi-value fields"
  ]
}
```

Rules for artifacts:

- **Content-addressed.** The id is derived from the canonical JSON, so the same artifact reused by three assertions
  is stored once.
- **Revision-bound.** A URL without a commit, comment id or content hash is not a revision.
- **Environment-bound.** For behavioural evidence: browser, OS, PHP, profile/recipe, viewport and assistive
  technology (or "none").
- **Bounded.** Limitations are mandatory, not optional prose. "Not tested" is a first-class value.
- **Immutable.** A re-run creates a new artifact. The old one stays for history and is marked superseded, not edited.

## 4. Independence, and the double-counting trap

Evidence only raises confidence when it is independent of the signal that produced the candidate and of the other
evidence used.

| Situation | Independent? | Why |
|---|---|---|
| BM25 finds a candidate; a person writes a new scenario from the second issue's steps | Yes | Different method, different source |
| BM25 finds a candidate; a person copies the first issue's test assertions | No | The test inherits the first issue's assumptions |
| Both issues mention the same error string; that string is also the search query | No | One observation counted twice |
| File overlap and "same component" both come from the same tracker field | No | Same source, different labels |
| Patch A passes B's independently written scenario, and a control patch does not | Yes | Intervention plus specificity control |

The model records `independent_evidence_count` and explains the independence in `confidence_basis`. Two cheap signals are not
automatically stronger than one; they may be the same signal wearing two hats.

### 4.1 The negative controls

Every behavioural or interventional claim needs controls, or it is measuring the environment:

1. **Reproduction control:** the scenario fails on the unpatched baseline. If it passes, the scenario is not a
   reproducer and the result is "not a reproducer", not "not related".
2. **Own-fix control:** the scenario passes with the issue's own patch at the tested revision. If it does not, the
   patch or the scenario is wrong; report which.
3. **Specificity control:** an unrelated patch does not make the scenario pass. This distinguishes a fix from a
   flaky or environment-dependent pass.
4. **Regression control:** for `regresses`, the scenario passes on baseline and fails with the patch; for
   `compatible_with`, a stated regression set passes with both patches that passed individually.

If a control cannot be run, the evidence grade drops and the limitation is recorded. "Could not test" is not
"passed".

## 5. Status and confidence are different

`status` says where the claim is in the workflow. `confidence` says how strongly the evidence supports it. They are
stored separately because a well-evidenced claim can still be awaiting review, and a reviewed claim can be stale.

### 5.1 Status lifecycle

```mermaid
flowchart TD
    accTitle: Lifecycle of a relationship assertion
    accDescr: A candidate is discovered, then triaged. Verification either supports it, verifies it after human review, or contradicts it. Any assertion becomes stale when a revision it depends on changes, and may be retired.
    C[candidate] -->|cheap checks| T[triaged]
    T -->|evidence work| U[under verification]
    U -->|evidence consistent| S[supported]
    U -->|control fails| X[contradicted]
    S -->|human review| V[verified]
    S -->|later evidence| X
    V -->|revision changed| ST[stale]
    X --> R[retired]
    ST -->|revalidate| U
    ST -->|no longer relevant| R
    V -->|issue closed or superseded| R
```

| Status | Meaning | May appear in a "related issues" recommendation? |
|---|---|---|
| `candidate` | Produced by a discovery signal; not checked | Only in an explicitly labelled "unverified candidates" list |
| `triaged` | A person or deterministic rule has removed obvious false positives; still unverified | Yes, with "awaiting verification" |
| `under_verification` | Evidence work has started; partial results recorded | Yes, as "in progress" |
| `supported` | Evidence is consistent, but no intervention or no human review | Yes, labelled "supported, not verified" |
| `verified` | E5 (or E4 where the claim is mechanistic) plus human review | Yes, as confirmed |
| `contradicted` | A control or later evidence conflicts | Only as "tested and not supported", with the evidence |
| `stale` | A revision it depends on changed | Hidden by default; shown as "needs re-verification" |
| `retired` | No longer useful (issue closed, patch withdrawn) | No; kept for history |

"Verified" is not "true forever". It means: under the recorded revisions, environments and scenarios, a reviewer
accepted the claim. The next commit can make it stale.

### 5.2 Confidence rubric

Use bands, not false precision. The numeric value exists for sorting and calibration, not for display as a
probability.

| Band | Value | Evidence pattern | Typical example |
|---|---|---|---|
| **High** | 0.85–1.0 | E5 with all controls, an independently written scenario, and human review | Patch A makes B's scenario pass; A's own scenario still passes; a control patch does not; a reviewer confirms |
| **Medium-high** | 0.65–0.84 | E5 without one control, or E4 plus E3 and review | Combined patches apply and pass, but only one browser was tested |
| **Medium** | 0.4–0.64 | One strong type (E2 symbol overlap, E3 shared scenario) with no intervention | Same method changed; same behaviour observed on the same fixture |
| **Low** | 0.15–0.39 | Cheap signals only (E0/E1), or E2 file-level overlap | BM25 top-10; same component and similar titles |
| **Very low** | 0–0.15 | Speculative; often a single keyword | Shared WCAG criterion with no other signal |

Every assertion also records:

- `confidence_basis`: one sentence naming the evidence and what is missing;
- `missing_evidence`: the specific check that would raise the band;
- `assumptions`: what is being taken for granted;
- `independent_evidence_count`;
- `review.status` and `review.reviewers`.

The bands are **not calibrated probabilities** until the project has a labelled sample and has measured how often
each band is right. [12-case-study-and-poc.md](12-case-study-and-poc.md) defines that calibration.

## 6. What "established" requires, by relationship

The taxonomy's minimum evidence is the floor, not the whole test. A claim is `verified` only when all of the
following hold:

| Relationship | Floor | Additional requirement before `verified` |
|---|---|---|
| `similar_symptom` | E3 on both issues, independent scenarios | A person confirms the scenarios assert the same user-visible outcome, not merely the same page |
| `shared_barrier` | E3 plus named barrier | The barrier names the task and the input/AT method; not just a WCAG criterion |
| `shares_root_cause` | E4 and E5 | The mechanism is named at symbol/branch level; fixing one removes the other's reproduction; no contradictory trace |
| `shares_code_path` | E2 symbol or call path | A reviewer confirms the path is on the failure path, not merely present in the file |
| `shares_api` | E2 plus API definition | The exact property/contract is named and both proposals interact with it |
| `overlaps_patch` | E2 hunk/symbol on pinned revisions | A reviewer confirms the overlap is substantive, not a shared import or generated file |
| `compatible_with` | E5 combined apply + scenarios | Regression set passes; combined behaviour is not merely "both applied" |
| `conflicts_with` | E5 combined failure | Conflict is classified (textual/semantic/behavioural) and reproduced; a rebase-only conflict is labelled as such |
| `shares_test` | E2 same test/scenario | The test is relevant to both behaviours, not merely in the same class |
| `depends_on` | E4/E5 | Direction is demonstrated: A fails without B, or B supplies the contract A uses |
| `partially_supersedes` | E5 scoped comparison | The remaining scenarios and B's unique value are enumerated |
| `supersedes` | E5 full scope + review | A maintainer confirms no unique acceptance criterion is lost |
| `architecturally_coupled` | E2/E4 | The coupling is named (inheritance, caller, template, cache) and its relevance to both is explained |
| `historically_related` | E0 provenance | The historical event is cited (commit, comment, status change) |
| `duplicate_of` | E4/E5 + review | A maintainer with tracker permission confirms; the scope comparison is recorded |

## 7. Counter-evidence and revision changes

A graph that cannot record being wrong will be wrong more often. Counter-evidence is stored, not deleted:

- A failed control adds a counter-evidence record and moves the assertion to `contradicted` or back to
  `under_verification`, depending on whether the test was valid.
- A changed patch head, issue summary, test, or base commit makes dependent assertions `stale`. The old evidence
  stays; the assertion records `validity.last_verified_at` when it is checked again.
- A reviewer may disagree with a technical claim. Their decision is a `decision` artifact, recorded with the
  evidence; it does not erase the evidence.
- If two evidence artifacts conflict, both are shown and the assertion stays `under_verification` until a person
  resolves it. The system must not pick the more recent one silently.

Common invalidation triggers:

| Change | Invalidates |
|---|---|
| Patch head moves | `overlaps_patch`, `resolves`, `compatible_with`, `conflicts_with`, `supersedes` |
| Core base moves | Behavioural results, code line references, test results |
| Issue summary edited | Symptom and scope claims derived from it |
| A test is changed or removed | `shares_test`, `regresses` |
| A related issue closes | Recommendations, duplicate/supersession candidates |
| A standard or rule version changes | `shared_barrier` / requirement mappings |

## 8. Human review

The Lab is decision support. It does not post, close, merge or mark duplicates.

A review record contains:

- `reviewer`: a person or a maintainer role (not "the tool");
- `reviewed_at`;
- `decision`: confirm / reject / needs more evidence / out of scope;
- `checked`: what the reviewer actually inspected (scenario run, diff, issue text, test output);
- `note`: free text, including disagreement;
- `conflicts`: whether the reviewer authored one of the patches or reports;
- `ai_assistance`: model, prompt hash and timestamp if a model drafted the explanation — the reviewer is still
  accountable.

Two review levels matter:

- **Technical verification** (any experienced contributor): evidence is valid and the claim is supported.
- **Tracker decision** (maintainer): duplicate, supersession, closure, priority. Only a maintainer can make this
  effective on drupal.org.

AI-assisted evidence is labelled. A model may summarise, extract or draft; it may not be the sole reviewer of a
claim that closes or reclassifies someone's work.

## 9. Worked promotion: from hunk overlap to a bounded claim

Take #3557245 and #3589057. The promotion path is deliberately not "the score went up".

1. **E2, candidate.** Both patches replace the same lines of `displayErrorMessages()`. Record
   `overlaps_patch`, status `candidate`, confidence low/medium, reason `same_hunk_range`, revisions pinned.
2. **E2, triaged.** Read both diffs. One uses `#attributes['id']`; the other adds `getErrorElementId()` with wrapper
   logic. The overlap is substantive. Status `triaged`.
3. **E5, textual conflict.** Apply both to a clean worktree at the same base. If the hunks conflict, record
   `conflicts_with` with type `textual`, and say that a rebase might resolve it. This is *not* behavioural
   incompatibility.
4. **E3, shared scenario.** Write or reuse a black-box scenario: "the summary link's fragment resolves to a rendered
   element". Run it on baseline, A, B, and A+B (if a combined tree can be built). Record each result and the exact
   revisions.
5. **E5, intervention.** If A and B both make the scenario pass, the *symptom* claim is supported. Whether they
   share a cause depends on the mechanism: do they fail for the same reason? A unit test that asserts
   `getErrorElementId()` exists is implementation-bound and does not travel to the other patch; a scenario does.
6. **Review.** A person checks the scenario, the revisions and the controls. Status `verified` for the specific
   claim, with limitations (one browser, one fixture). The duplicate/supersession recommendation remains a
   recommendation until a maintainer decides.

What this example teaches:

- A textual conflict is not a behavioural conflict.
- A shared unit-test file is not a shared behaviour.
- A patch's own test can be too implementation-bound to be cross-issue evidence.
- The strongest portable artifact is a scenario written from the user-visible outcome.

## 10. What the system must never claim

- "These issues are duplicates" without a maintainer decision.
- "This fixes that" because the patch applies or the author says so.
- "No relationship" because a search returned nothing.
- A confidence percentage presented as a probability before calibration.
- A result without a revision, environment and limitations.
- That a synthetic screen-reader run is a human screen-reader pass.
- That a clean combined apply means the fixes are compatible.
- That a passing test proves the absence of a regression outside the tested scenarios.

## 11. Open questions

1. How much of E4 can be automated (stack traces, instrumentation) before it becomes an opaque model judgement?
2. Should `supported` be visible by default, or only `verified` plus a count of candidates? The interface proposal
   leans toward "verified first, supported second, candidates behind a disclosure".
3. How long should a verified assertion remain visible after its issue closes? Historical value suggests keeping it,
   marked `historical`.
4. What is the minimum reviewer competence for each relationship type, and how is that recorded without building a
   permission system?
