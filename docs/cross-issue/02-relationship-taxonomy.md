# Issue relationship taxonomy

**Status:** proposal for review. Nothing in this document changes an issue, a patch or a merge request.
**Scope:** a vocabulary and evidence contract for relationships between issues in one project. Drupal core is the first
implementation; the vocabulary is project-neutral.
**Companion documents:** [evidence model](03-evidence-and-verification.md), [data schema](04-data-schema.md),
[workflow](06-workflow.md).

## 1. Why "related" and "duplicate" are not enough

Most issue trackers offer three words: *related*, *blocks*, *duplicate*. Contributors use them inconsistently because
the words mix three different questions:

1. **Do users experience the same thing?** (symptom)
2. **Is the same mechanism responsible?** (cause)
3. **Would the same change, test or review settle both?** (work)

Two issues can share a symptom and have unrelated causes. Two issues can share a cause and look different to users.
Two patches can touch the same method and fix different things. Two patches can fix the same thing with incompatible
implementations. A single word cannot carry all of that, and a similarity score carries none of it.

The taxonomy therefore separates three layers and treats *evidence* and *confidence* as properties of every claim, not
as a fourth relationship type.

```mermaid
flowchart LR
    accTitle: Three layers of an issue relationship
    accDescr: User-facing symptoms and barriers are explained by code and standards mechanisms, which are addressed by patches, tests and review decisions. A relationship may hold at one layer and not at another.
    P["Phenomenon<br/>symptom, barrier,<br/>acceptance criterion"] --> M["Mechanism<br/>code path, API,<br/>component, cause"]
    M --> W["Work<br/>patch, test,<br/>review, decision"]
```

**Structured alternative to the diagram.** The three layers are:

| Layer | Question it answers | Example node |
|---|---|---|
| Phenomenon | What does a person experience or fail to do? | "Error-summary link does not move focus to the invalid field" |
| Mechanism | What in the code, configuration or standards produces it? | `FormErrorHandler::displayErrorMessages()` builds a fragment from a non-rendered `#id` |
| Work | What is proposed, tested or decided? | MR !16520 at `4627ee34`, its unit test, reviewer conclusion |

A relationship assertion names its layer. A claim at one layer cannot silently stand in for a claim at another.

## 2. Nodes: the issue is not the unit of work

The reviewer question that motivated this work — *does the proposed fix for issue A also resolve issue B?* — cannot be
answered by an issue-to-issue edge alone. "Issue A" does not fix anything; a **patch revision** does. If the graph only
connects issues, it conflates:

- the issue as a problem report,
- the current proposal attached to it,
- the code that the proposal changes,
- and the test that demonstrates the change.

The model therefore uses these node types. Most trackers expose the first four; the Lab's reports already contain the
evidence behind the rest.

| Node | Identifier shape | Why it exists |
|---|---|---|
| Issue | `issue:3557245` | The tracked report, pinned to a fetched snapshot |
| Merge request | `mr:drupal!16520` | The review container, with state and head |
| Patch | `patch:mr!16520@4627ee34` | An exact diff: the thing that can resolve, conflict or regress |
| Commit | `commit:9f2c1a7` | Upstream history, bisection and regression ranges |
| Repository | `repo:drupal-core` | Project boundary and code identity |
| File | `file:core/modules/inline_form_errors/src/FormErrorHandler.php` | Code location |
| Symbol | `symbol:Drupal\inline_form_errors\FormErrorHandler::displayErrorMessages` | Function, method, class or hook |
| Component | `component:inline_form_errors.module` | Tracker taxonomy, useful for blocking only |
| Test | `test:...FormErrorHandlerTest::testSummaryLinkFragmentUsesAttributesId` | Existing automated test |
| Scenario | `scenario:form-error-summary-link` | Reusable behavioural reproduction, independent of one issue |
| Barrier | `barrier:focus-not-moved-to-invalid-field` | User-facing accessibility barrier |
| Requirement | `requirement:wcag-2.2:3.3.1`, `requirement:act:97a4e1` | Standards clause or rule |
| Evidence | `evidence:sha256:<hex>` | A revision-bound artifact: diff, trace, test result, review note |
| Decision | `decision:...` | A maintainer or team decision that changes what may be concluded, including an architectural decision |

A **root cause** is not assumed to be a single node type. `shares_root_cause` is an assertion between two issues (or
between an issue and a diagnosed mechanism) that must be supported by mechanism-level evidence. Projects that want to
name causes explicitly may add a `defect` node; this proposal keeps it optional so the model does not force a
diagnosis before one exists.

## 3. The relationship types

The table below is the normative list. "Minimum evidence" uses the grades defined in
[03-evidence-and-verification.md](03-evidence-and-verification.md):

- **E0** metadata and provenance (explicit link, component, status, tag)
- **E1** text similarity (BM25, embeddings)
- **E2** code structure (file, hunk, symbol, call path, test location)
- **E3** behaviour (a reproduction scenario fails or passes under stated conditions)
- **E4** mechanism (a traced cause, debugger/stack evidence, mutation or revert)
- **E5** intervention (a patch applied to another issue's reproduction; combined patches; controlled regression run)

| Relationship | Layer | Subject → object | Direction | What it claims | Minimum establishing evidence | Never sufficient on its own |
|---|---|---|---|---|---|---|
| `similar_symptom` | Phenomenon | issue → issue | Symmetric | Two reports describe the same observable failure or the same failed acceptance criterion | E3: both fail equivalent scenarios on a stated baseline, with independently written steps | E1 similarity; shared WCAG criterion; same component |
| `shared_barrier` | Phenomenon | issue → barrier ← issue | Symmetric via barrier | Both reports block the same user task for the same assistive-technology or input method | E3 plus a named barrier and the task it blocks | A tag such as `Accessibility`; an axe rule id |
| `shares_root_cause` | Mechanism | issue ↔ issue | Symmetric | One diagnosed mechanism produces both failures | E4 and E5: same faulty branch/symbol, and fixing one removes the other's reproduction | E2 file overlap; E1 similarity; maintainer intuition |
| `shares_code_path` | Mechanism | issue/patch → symbol/file | Symmetric at issue level | The failures traverse the same function, method or call path | E2 at symbol or call-path level on pinned revisions | Same file; same directory; same subsystem |
| `shares_component` | Mechanism (scope) | issue ↔ issue | Symmetric | Both are filed against the same tracker component | E0 | Nothing about cause; component boundaries are coarse |
| `shares_api` | Mechanism | issue/patch ↔ issue/patch | Symmetric | Both depend on the same affected API, property or contract | E2 plus the API definition/docs, with the exact property named | A grep hit for a common word |
| `overlaps_patch` | Work | patch ↔ patch | Symmetric | Two proposals change the same lines, symbols or tests | E2: overlapping hunks or changed symbol sets on pinned revisions | File-level overlap; a large shared file |
| `compatible_with` | Work | patch ↔ patch | Symmetric | Both can land and behave correctly together | E5: combined application succeeds and both issues' scenarios plus a regression set pass | Clean `git apply` alone |
| `conflicts_with` | Work | patch ↔ patch | Symmetric | The proposals cannot both deliver their intended behaviour | E5: classify textual, semantic or behavioural conflict; cite the failing combination | Overlapping hunks alone (a rebase may resolve it) |
| `shares_test` | Work | issue/patch ↔ issue/patch | Symmetric | The same automated test or scenario is relevant to both | E2: same test method/file, or the same stable scenario id | Same test *file* when methods differ |
| `depends_on` | Work | issue/patch → issue/patch | Directional | B must land first, or A cannot work without B | E4/E5: A fails without B; or B introduces the API/contract A uses; reviewer confirmation | Filing order; a comment saying "after this" |
| `partially_supersedes` | Work | patch → patch/issue | Directional | A covers some, not all, of B's scenarios or acceptance criteria | E5: enumerate which scenarios flip, which remain, and what unique value B still has | A resolves one scenario of B |
| `supersedes` | Work | patch → patch/issue | Directional | A makes B unnecessary for every verified scenario, with no unique behaviour lost | E5 plus maintainer review of the scope comparison | "A is newer"; A has more commits |
| `architecturally_coupled` | Mechanism | issue/patch ↔ issue/patch | Symmetric | They meet in a shared inheritance, render, cache or hook path that makes independent change risky | E2/E4: cite the coupling (e.g. subclass, caller, template chain) | Same component; same architectural label |
| `historically_related` | Provenance | issue ↔ issue | Symmetric | One moved, replaced, reverted, re-filed or previously duplicated the other | E0: commit, comment, status transition or archive record | Title similarity |
| `duplicate_of` | Conclusion | issue → issue | Directional | One tracker item is sufficient: same defect, same required outcome, no unique acceptance criteria | E5 or E4 plus maintainer confirmation, and a scope comparison showing no unique requirement | E1 score; E2 overlap; a reporter's guess |
| `resolves` | Work | patch → issue | Directional | Applying this patch makes the issue's verified scenarios pass | E5: baseline fails, patch passes, regression set does not regress | Patch applies; author says so |
| `partially_resolves` | Work | patch → issue | Directional | It fixes a named subset of the issue's scenarios | E5 with the subset enumerated | One scenario passes |
| `regresses` | Work | patch → issue | Directional | The patch breaks a scenario that passed on baseline | E5 with a clean baseline run | A hunch; a failing unrelated test |
| `contradicted_by` (projection) | Epistemic | assertion → evidence | Directional | Evidence conflicts with a claim, or a later revision removes its basis; stored as `counter_evidence` on the assertion | E3/E5, or a revision change that invalidates the artifact | Absence of evidence |

### 3.1 A note on `duplicate_of`

Duplicate is a **conclusion**, not a similarity category. It is the strongest and most consequential claim in the
taxonomy because it can close someone's work. In this proposal:

- Text similarity, shared component, shared WCAG criterion and file overlap are **discovery signals only**. None can
  create a `duplicate_of` assertion.
- A duplicate claim must show that the two reports have the same required outcome and that one fix satisfies both,
  or that a maintainer has decided equivalence. The scope comparison must be recorded, including anything the older
  report asked for that the newer one does not.
- A duplicate edge is `proposed` until a human with tracker permission confirms it. The Lab never closes, merges or
  marks an issue.

This is deliberately stricter than most trackers. It is also cheaper than the alternative: a wrong duplicate closes a
real defect, and the cost of that failure is paid by users, not by the tool.

### 3.2 Provenance edges (not analytical conclusions)

The tracker's own links and the comments' mentions must be preserved, but they are **not** findings. They are stored
as E0 provenance edges and displayed separately from analytical relationships:

| Provenance edge | Meaning | Evidence | What it never proves |
|---|---|---|---|
| `explicitly_linked` | A tracker field says "related", "parent" or "child" | The fetched field and value | Cause, symptom, compatibility |
| `references` | A summary, comment, commit or MR mentions the other issue | Comment id or commit sha | Anything beyond the mention |
| `parent_of` | The tracker hierarchy places one issue under another | Parent field | Dependency; a meta-issue is not a blocker |
| `duplicate_status` | The tracker status says duplicate and the canonical target is known | Status + comment + target | That the duplicate is correct |

These edges are facts about the record, not about the software. A page can say "linked in the tracker" without
implying the link is technically meaningful. This is also why a candidate built only from a tracker link stays
`candidate`: the link explains why the pair was examined, not what is true about it.

When a tracker says "duplicate" but does not record the canonical issue, store the status on the issue node with the
evidence and leave the edge absent. Do not invent a target.

### 3.3 Structural edges

Some useful edges describe the artifacts rather than a relationship between two issues. They are recorded because
they make the graph traversable, and they are not analytical conclusions:

| Structural edge | Meaning | Source |
|---|---|---|
| `modifies` | A patch changes a file or symbol | The diff; E2 |
| `tests` | A test or scenario exercises a behaviour, component or issue | Test metadata and the scenario's linked issues; E0/E3 |
| `reproduces` | A scenario fails on a stated baseline for an issue | A baseline run; E3 |
| `requires_verification` | **Not an edge.** A candidate flag/status, used because a missing check is not a relationship | The workflow |

`requires_verification` is deliberately a status, not an edge. Making it an edge would let "we have not checked" look
like a finding, which is the opposite of the evidence rule.

## 4. Direction and derivation

Direction is part of the assertion, not a display detail. The following implications hold:

| If this is asserted | This does **not** follow automatically |
|---|---|
| Patch A resolves issue B | Patch B resolves issue A; the issues are duplicates; A's issue can be closed |
| Issue A depends on issue B | B depends on A; the issues share a cause |
| Patch A supersedes patch B | Issue A duplicates issue B; B's issue should be closed |
| A shares a code path with B | A and B share a cause, a symptom or a fix |
| A and B share a symptom | A and B share a cause |
| A and B share a component | A and B are related at all |

Only a small number of derivations are safe, and each must be recorded as a derivation with its rule:

- An issue-level "fixing A may resolve B" is a **derived projection** from `patch(A) resolves issue(B)`. It is
  labelled with the patch revision and the scenario that produced it; it is not a separate, independent claim.
- `duplicate_of` may be displayed transitively for navigation (A→B→C), but a transitive display is labelled
  "via #B" and is not itself a confirmed duplicate claim.
- `supersedes` is transitive only when the scenario sets are nested and each step was verified; do not infer it from
  timestamps.
- `depends_on` is transitive for planning only when the dependency is of the same kind (code, release, review). A
  cycle is an error that should be surfaced, not silently broken.
- `shares_code_path`, `shares_symptom` and `shares_component` are **not** transitive.

## 5. Worked example: the four form-error issues

This is a *candidate* reading from public metadata and diffs, not a set of conclusions. It shows what each layer can
and cannot tell you. Exact revisions are those the Lab fetched; they will move.

| Issue | Component | Proposal | What the diff touches |
|---|---|---|---|
| #3635418 | `text.module` | MR !17698 at `6da2b96f` | `TextareaWidget::errorElement()`, `TextfieldWidget::errorElement()`, `TextFieldTest` |
| #3557245 | `inline_form_errors.module` | MR !16520 at `4627ee34` | `FormErrorHandler::displayErrorMessages()`, its unit test |
| #3589057 | `inline_form_errors.module` | MR !16017 at `8c583cd9` | The same method, plus a new `getErrorElementId()`, its unit test |
| #3083103 | `forms system` | MR !15692 at `ed60e948` | Core `Form\ErrorHandler`, render elements, templates, tests |

Observed signals, which are **not** verdicts:

- #3557245 and #3589057 replace the same lines of the same method, with different strategies. That is
  `overlaps_patch` at E2. Whether they are `compatible_with` or `conflicts_with` requires applying both and running
  both tests: a combined diff is not a combined behaviour.
- #3589057 and #3557245 are explicitly linked in the tracker (one direction) and both are mentioned in #3635418's
  comments. #3635418's proposal changes a different layer (field widgets) while describing the same user-visible
  failure (a summary link that does not reach the field). That is a `similar_symptom` candidate, not evidence of a
  shared cause.
- #3083103 changes the parent class that the inline-form-errors handler extends. That is an
  `architecturally_coupled` candidate at E2/E4, and a possible `depends_on` in either direction. It also touches the
  same unit test file as the other two, which is `shares_test` at E2 — and says nothing by itself about cause.
- No explicit link connects #3083103 to #3589057 in the fetched snapshots. A method that only reads explicit links
  would miss the pair; a method that only reads file overlap would miss #3635418. This is the argument for layered
  discovery in [06-workflow.md](06-workflow.md).

A reviewer-facing page should show these as hypotheses with their reasons, not as a merged verdict:

```text
#3557245  --overlaps_patch(E2, candidate)-->  #3589057
          reason: both replace lines 82-98 of FormErrorHandler::displayErrorMessages
          unknown: combined apply, combined behaviour, which strategy maintainers prefer

#3635418  --similar_symptom(E3?, candidate)-->  #3557245
          reason: both describe a summary link that does not reach a field
          unknown: no shared symbol; reproduction on one fixture not yet attempted

#3083103  --architecturally_coupled(E2, candidate)-->  #3557245
          reason: InlineFormErrorHandler extends core FormErrorHandler, which #3083103 changes
          unknown: whether the parent change alters the child's fragment logic
```

## 6. Negative and absent relationships

A relationship graph that only records positives becomes a machine for confirming suspicion. The model records:

- **`independent_of`** (proposed): a reviewed judgement that two issues are not materially related. It needs a stated
  reason and a review, and it suppresses repeated suggestions. It is not "no edge found".
- **`counter_evidence`** (shown as `contradicted_by` in the interface): evidence that a claim is false, or that a revision removed its basis.
- **`requires_verification`**: a first-class state, not an edge. A candidate that has not been checked is shown as
  such; it is never counted as a relationship in summaries.

"No relationship found" is a search result, not a finding. It should never be phrased as "unrelated".

## 7. Open questions for review

1. Is `shares_root_cause` worth keeping as an issue-to-issue edge, or should it always be modelled through a named
   `defect` node? The edge is simpler; the node is more precise and avoids pairwise duplication.
2. Should `duplicate_of` require a maintainer decision even when the evidence is strong, or can a verified
   technical equivalence be enough to *recommend* it? This proposal recommends, and never closes.
3. Which relationship types need to survive an issue being closed? `shares_code_path`, `shares_test` and
   `architecturally_coupled` remain useful after closure; `resolves` becomes historical.
4. Is `historically_related` too vague to be useful? It may need sub-types (moved, reverted, re-filed,
   previously-duplicated).
5. For cross-project reuse, which types are project-specific? `architecturally_coupled` and `duplicate_of` depend on
   tracker semantics; the rest are portable.

## 8. What would change this taxonomy

- A field trial showing reviewers cannot distinguish the layers in practice.
- Evidence that a simpler three-type model (same symptom / same cause / same work) produces the same decisions with
  less metadata.
- A tracker that already exposes reliable typed links, making several candidate types redundant.
