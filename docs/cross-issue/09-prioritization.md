# Prioritization and recommendations

**Status:** proposal for review.
**Purpose:** turn a relationship graph into a short, explainable set of opportunities for contributors and
maintainers — without automating decisions that belong to people.
**Companion documents:** [workflow](06-workflow.md), [evidence](03-evidence-and-verification.md),
[explorer](08-relationship-explorer.md).

## 1. What a recommendation is, and is not

A recommendation is a **proposal for human attention**, with:

- the opportunity (what could be done),
- the evidence (why it is worth doing),
- the unknowns (what has not been checked),
- the owner of the decision (who may act),
- the cost and the risk of being wrong,
- an expiry (when it must be revalidated).

It is not:

- a command to close, merge, duplicate or reprioritise an issue;
- a claim that a patch is ready;
- a substitute for reading the issue and its review threads;
- a permanent label. It expires when the revisions it depends on change.

## 2. Recommendation types

| Type | Trigger | Evidence needed | Human action | Risk if wrong |
|---|---|---|---|---|
| **Review together** | Two or more open proposals touch the same symbol, scenario or contract | `overlaps_patch` or `shares_api`/`architecturally_coupled`, both open | One reviewer reads them in one pass | Reviewer time; low harm |
| **Choose one approach** | Two patches solve the same problem differently | `conflicts_with` (semantic) or `overlaps_patch` + competing implementations | Maintainer chooses a direction | Wasted work if the choice is premature |
| **Rebase one on the other** | Textual overlap only; behaviours may be compatible | `apply_conflict` but no behavioural conflict | Author rebases; reviewer re-tests | Rebase may hide a real conflict |
| **Land a foundational change first** | One patch changes a parent class, API, template or contract the others use | `architecturally_coupled` or `depends_on`, with a code path | Maintainer sequences the work | Ordering may be wrong; blocked work |
| **Re-test a stale issue** | An existing patch may already resolve an older issue | `scenario` fails baseline, patch passes; issue open/stale | Contributor re-runs and reports | Duplicate effort; false hope |
| **Reduce duplicated implementation** | Two patches add the same helper or change the same lines | `overlaps_patch` + same new symbol | Authors compare; one adopts the other | Loss of a better approach |
| **Reduce duplicated test development** | Two issues need the same scenario or fixture | `shares_test` or shared scenario id | Reuse one scenario; link both issues | A test that is too broad to diagnose either |
| **Split an overly broad issue** | One issue's scenarios span independent components or causes | Multiple scenarios with no shared mechanism | Maintainer splits the issue | Fragmentation; lost context |
| **Avoid a conflicting contribution** | Two active patches cannot both land | `conflicts_with` with a reproduced combination failure | Warn authors; coordinate | Discourages a valid alternative |
| **Architectural problem** | Many issues across components share a mechanism | Repeated `shares_root_cause` or `architecturally_coupled` across a cluster | Maintainer/architect considers a broader change | Over-generalising from a small sample |

## 3. Scoring

Use a transparent score to order recommendations, not to decide them:

```text
priority = (impact × leverage × confidence) / max(cost, 1)
```

| Factor | Scale | Inputs | Notes |
|---|---|---|---|
| **Impact** | 0–5 | Severity/priority, affected users, WCAG level, whether the task is blocked | A Critical accessibility barrier outranks a cosmetic issue |
| **Leverage** | 0–5 | Number of issues/paths affected, tests reused, review evidence reused | A foundational change scores high |
| **Confidence** | 0.2–1.0 | Evidence band: verified 1.0, supported 0.7, candidate 0.3 | Never use a similarity score here |
| **Cost** | 0.5–5 | Estimated verification hours, patch complexity, environment runs | A recommendation that needs a new fixture costs more |

The score is a sorting device. The interface shows the factors, not only the number. A high score with a low
confidence is still shown as a candidate, not as an action.

### 3.1 Caps and ordering

- At most **3 recommendations per issue** and **20 queue-wide**, so the page stays a short list.
- Order by score, then by evidence band, then by recency of the underlying change.
- Suppress a recommendation already accepted or rejected, unless a revision changes.
- Never recommend the same pair twice with different wording; merge into one record with several triggers.

## 4. Worked examples from the four issues

These are candidate recommendations, not decisions. The exact wording is what a reviewer would see.

### 4.1 #3557245 and #3589057 — review together / choose one approach

```text
Opportunity: Compare the two id-resolution strategies before either lands.
Why: Both patches replace the same lines of FormErrorHandler::displayErrorMessages()
     (MR !16520 at 4627ee34; MR !16017 at 8c583cd9). They add different helpers and tests.
Evidence: E2 hunk/symbol overlap; both open; no combined behavioural run.
Unknown: whether both behaviours are compatible, and which approach maintainers prefer.
Decision owner: inline_form_errors maintainer.
Action: read both diffs and tests together; ask authors to compare strategies.
Do not: mark either as duplicate, or merge both without a combined run.
Expires: when either head moves or either issue changes status.
```

### 4.2 #3083103 — possible foundational change

```text
Opportunity: Decide whether the core FormErrorHandler change should land before or after
             the inline-form-errors link fixes.
Why: Inline FormErrorHandler extends the core class that #3083103 changes; the inline
     proposals (#3557245, #3589057) rely on that subclass's fragment logic.
Evidence: E2 inheritance/coupling; shared unit test file; no behavioural run.
Unknown: whether the parent change alters the child's id resolution.
Decision owner: forms system maintainer + accessibility team.
Action: sequence the work; add a scenario that runs on the parent change alone.
Do not: assume independence because the files differ.
Expires: when either patch is rebased or merged.
```

### 4.3 #3635418 — shared scenario, not a duplicate

```text
Opportunity: Use one black-box scenario to decide whether #3635418 and #3557245 describe
             the same failure or two failures with the same wording.
Why: Both report a summary link that does not reach the field; the proposals change
     different layers (text widgets vs FormErrorHandler).
Evidence: E1 text similarity; comment mention; no shared symbol or scenario.
Unknown: whether the same user-visible outcome is asserted.
Decision owner: contributor who owns the scenario.
Action: write/execute scenario:form-error-summary-link on both baselines.
Do not: mark as duplicate on the strength of the symptom description.
Expires: when the scenario exists or either summary changes.
```

### 4.4 Queue-level — architectural theme

If several form-error issues across `inline_form_errors`, `text` and `forms system` share the same
`FormErrorHandler`/render-array mechanism, the recommendation is not "merge them". It is:

```text
Opportunity: Consider a coordinated design note for error-id resolution across the form
             render pipeline, rather than three independent link fixes.
Why: 4 issues, 4 patches, 2 source files, 1 shared parent class, 1 shared test file.
Evidence: E2 code structure; no root-cause claim yet.
Unknown: whether the mechanisms are actually the same; the behavioural matrix is not run.
Decision owner: forms system + accessibility maintainers.
Action: decide whether a design note is warranted; if not, continue issue by issue.
Do not: close or merge issues to simplify the cluster.
```

## 5. Guardrails

1. **No upstream action.** The system never posts, closes, merges, labels or changes priority.
2. **No duplicate/supersession recommendation without a maintainer decision.** It may say "candidate for
   supersession" with the scope comparison, but the decision is recorded separately.
3. **No recommendation from E1 alone.** A recommendation needs at least one E2/E3 signal, or an explicit tracker link
   plus a stated reason to look.
4. **No "review together" for issues with unresolved disagreement between the authors.** Surface the disagreement
   instead.
5. **No architectural recommendation from fewer than three independent issues.** One pair is a coincidence.
6. **Every recommendation expires.** The expiry is the next revision change, or a date for queue-level items.
7. **Every recommendation names a human owner role.** "The tool" is never the owner.
8. **Accessibility severity is not overridden by the score.** A Critical barrier with a low leverage still appears.

## 6. Output contract

```json
{
  "id": "rec:sha256:...",
  "type": "choose_one_approach",
  "scope": ["issue:3557245", "issue:3589057"],
  "title": "Compare the two id-resolution strategies before either lands",
  "why": "Both patches replace the same lines ...",
  "triggers": ["rel:overlap-16520-16017"],
  "evidence": ["evidence:sha256:..."],
  "unknowns": ["combined behaviour", "maintainer preference"],
  "decision_owner": "inline_form_errors maintainer",
  "action": "read both diffs and tests together",
  "do_not": ["mark either as duplicate", "merge both without a combined run"],
  "score": { "impact": 3, "leverage": 3, "confidence": 0.62, "cost": 2, "value": 2.79 },
  "created_at": "2026-12-01T12:00:00Z",
  "expires_at": null,
  "expires_on": ["patch head change", "issue status change"],
  "review": { "status": "proposed", "by": null, "at": null, "note": null }
}
```

The `why` is generated from the triggers and evidence; an LLM may improve the prose but cannot change the triggers.
`do_not` is part of the contract, not a UI hint.

## 7. Measuring whether it helps

Recommendations are hypotheses too. Track:

- **Acceptance rate:** recommendations a maintainer or contributor acts on, by type.
- **Useful-to-noise:** accepted / shown, per issue and per queue.
- **Time saved:** estimated manual search + reading time minus the time to review the recommendation.
- **False recommendation rate:** accepted then reversed, or rejected with a reason.
- **Coverage:** known duplicate/stale pairs that were recommended.
- **Staleness:** recommendations shown after their evidence expired (should be zero).

A recommendation that is never acted on is not necessarily wrong — reviewers are busy — but a type with a
consistently low acceptance rate should be removed or redesigned.

## 8. Open questions

1. Should queue-level architectural recommendations be limited to issues the Lab has evaluated, or include the whole
   core queue? The former is defensible with current data; the latter needs a fetch policy.
2. How should conflicting maintainer decisions be represented? The review log can hold both; the UI needs a
   "disputed" state.
3. Is "review together" useful when the reviewer is already the component maintainer? It may be redundant; measure.
4. Should the score be shown at all? It helps sorting but invites false precision; the proposal shows factors and a
   band, and hides the raw value behind a disclosure.
