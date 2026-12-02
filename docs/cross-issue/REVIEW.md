# Review agenda: cross-issue methodology

**Purpose:** decide whether the methodology is sound enough to build phase 1, and record the decisions that the
implementation depends on.
**Duration:** 90 minutes.
**Status:** proposed agenda; no meeting has taken place.
**Decision record to fill in:** [`examples/review-decisions.json`](examples/review-decisions.json).
**Pre-read:** [README](README.md), [taxonomy](02-relationship-taxonomy.md), [evidence model](03-evidence-and-verification.md),
[case study](12-case-study-and-poc.md), [evaluation sample](13-evaluation-sample.md), and the
[pilot sample frame](examples/sample-frame.json).

## 1. Outputs by the end

1. A recorded decision on each of the seven questions below, with the reason and the dissenting view.
2. A go / no-go / revise decision for phase 1.
3. A named owner and a date for the first action.
4. Confirmation of the publication and privacy boundary.
5. Agreement on the pilot frame: the 26 issues with full snapshots, or a wider fetch first.

If a decision cannot be made, it is recorded as **deferred**, with an owner and a date. A deferred decision is not
permission to build.

## 2. Attendees and roles

| Role | Who | Needed for |
|---|---|---|
| Chair | Project owner | Decisions, tie-breaks, final sign-off |
| Core maintainer | Forms system and/or accessibility maintainer | Whether the vocabulary and recommendations are acceptable upstream |
| Accessibility reviewer | A contributor who reviews accessibility issues | Whether the barrier/requirement mapping is credible |
| Lab maintainer | Whoever runs the Lab weekly | Cost, environments, operational load |
| Note-taker | Any attendee | Decision record and actions |

**Quorum:** the chair, one maintainer, and one other person. Without a maintainer, the meeting can review but cannot
approve recommendations that affect upstream interpretation.

## 3. Agenda

| Time | Item | Question | Output |
|---|---|---|---|
| 0–5 | Purpose and outputs | What must be decided today? | Agenda confirmed |
| 5–15 | Why this exists | What does the current process cost, and what does the Lab already have? | Shared problem statement |
| 15–30 | Taxonomy and evidence | Are the relationship types and the E0–E5 floors usable? | D3 |
| 30–45 | Scope and sample | Which issues are in the pilot, and what can be concluded from them? | D1 |
| 45–55 | Duplicates and publication | Who may mark a duplicate, and what may be published? | D2, D4 |
| 55–70 | Architecture and interface | JSONL/SQLite/static page; no model in phase 1? | D5, D6 |
| 70–85 | Phase 1 | Is the deterministic prototype approved, with what conditions? | D7 |
| 85–90 | Actions and close | Who does what, by when? | Action list |

## 4. Decisions

### D1 — Pilot scope

**Question:** Which issues form the first evaluation frame?

| Option | What it means | Cost | What it can show |
|---|---|---|---|
| **A. 26-snapshot census** (recommended) | Use every issue with a full `.lab-cache` snapshot | No network | Whether the pipeline works and whether candidates are plausible; **not** queue-wide prevalence |
| B. Fetch the missing 19 | Refresh `issue-intake` for the 19 `status.json` issues without a snapshot, so all 45 status issues have one | Network, ~1–2 hours | A fuller Lab census, still accessibility-heavy |
| C. Add a 50-issue queue sample now | Fetch a stratified core-queue sample | Network, several hours, new failure modes | Generalisation and duplicate recall, but before the pilot is validated |

**Recommendation:** A first, then B. C only after the pilot's precision@5 is measured.
**Why:** the 26 snapshots already contain the four case issues and 7 provenance pairs. A queue sample before the
pipeline is debugged would confound method quality with fetch and migration problems.

### D2 — Duplicate and supersession policy

**Question:** What may the system say, and who may act?

| Option | Meaning | Risk |
|---|---|---|
| **A. Recommend only** (recommended) | The system may say "candidate duplicate/supersession" with a scope comparison; a maintainer decides | Slow, but preserves trust |
| B. Maintainer-confirmed record | The Lab records a maintainer decision but never posts it | Requires a maintainer workflow |
| C. Auto-mark on high confidence | The system changes the tracker | Unacceptable: a wrong duplicate closes a real defect |

**Recommendation:** A for phase 1, with B as the record format when a maintainer does decide. No automation of
closure, merging or status changes.

### D3 — Taxonomy and evidence floor

**Question:** Do we accept the 15 analytical types, the provenance/structural edges, and the E0–E5 floors?

| Option | Meaning |
|---|---|
| **A. Accept as proposed** (recommended) | Build to the documented floors; revisit after the evaluation |
| B. Reduce to three types | Same symptom / same cause / same work; less metadata, less precision |
| C. Loosen the floors | Allow E2/E1 to establish more; faster, but invites false claims |

**Recommendation:** A. In particular, keep: `duplicate_of` needs a maintainer decision; `compatible_with` and
`conflicts_with` need E5; `shares_root_cause` needs E4/E5.

### D4 — Publication and privacy boundary

**Question:** What may appear on the public Pages site?

| Option | Contents | Risk |
|---|---|---|
| **A. Conservative** (recommended) | Issue numbers, titles (already public), relationship type, reason, evidence grade, dates, component, status | Low; still useful |
| B. Include comment excerpts | Adds context, but republishes text and may include personal opinions | Licence, attribution and privacy review needed |
| C. Include reviewer identities and review text | Useful for provenance, but exposes people and unresolved disagreement | Not recommended |

**Recommendation:** A. No comment text, reviewer emails, local paths, private/security issues or unpublished
patches. Confirm the drupal.org content licence and attribution terms before B is considered.

### D5 — Storage and interface

**Question:** JSONL + SQLite + static HTML, or a graph database / GraphQL service now?

| Option | Meaning | Cost |
|---|---|---|
| **A. JSONL canonical + SQLite build + static HTML** (recommended) | One file, no service, portable, accessible by default | Low |
| B. Add a read-only GraphQL service | Flexible queries, but a runtime, schema, auth and caching | Medium |
| C. Graph database | Justified only for deep variable-length queries at scale | High, no measured need |

**Recommendation:** A. Revisit B only if the table UI cannot answer a real cross-issue question.

### D6 — Model use in phase 1

**Question:** Do we allow embeddings or an LLM in the first build?

| Option | Meaning | Risk |
|---|---|---|
| **A. None** (recommended) | Deterministic metadata, FTS5 and code facts only | Misses paraphrase; measurable later |
| B. Local embeddings only | Better paraphrase recall; small dependency | Cost and evaluation burden |
| C. LLM rerank/extract | Best on ambiguous pairs; needs cost and hallucination controls | Premature before a baseline exists |

**Recommendation:** A. Add B or C only after the deterministic baseline's misses are measured and the evaluation
can detect an improvement.

### D7 — Phase 1 go / no-go

**Question:** Is the deterministic prototype approved?

Scope if approved:

- read existing snapshots, `status.json` and patches;
- emit provenance and code-overlap assertions;
- build the FTS5 index and BM25 candidate list;
- write a per-issue Markdown report and a JSONL/SQLite store;
- no network beyond cached data, no model, no UI, no upstream writes.

| Decision | Meaning |
|---|---|
| **Go** (recommended) | Build the read-only prototype against the 26-snapshot census |
| Go with conditions | e.g. only after the 19 missing snapshots are fetched, or only after a maintainer reviews the output |
| No-go / revise | The vocabulary or evidence model needs another round |

**Recommendation:** Go, with the 26 snapshots, and a stop after the per-issue report is reviewed by one maintainer.

## 5. Decision rules

- Aim for consensus; the chair decides if consensus fails.
- Record dissent; do not average it away.
- A decision without an owner and a date is not a decision.
- A deferred decision blocks the work it governs; it does not authorise a workaround.
- Decisions expire when the evidence that supported them changes (new patch, new migration, failed control).
- Do not decide upstream actions here. This meeting decides what the Lab builds and publishes, not what drupal.org
  does.

## 6. After the meeting

1. Fill in [`examples/review-decisions.json`](examples/review-decisions.json) within 48 hours.
2. Open one issue per action, with the decision id in the title.
3. Record the phase 1 go/no-go in the repository, not only in chat.
4. Re-check the Drupal migration assumption before the first fetch; it is time-sensitive.
5. Do not post anything upstream from this meeting.

## 7. If the review cannot happen soon

The cheapest reversible step is still available: generate the provenance graph from the 26 snapshots and report the
7 provenance pairs plus the code-overlap pairs. That does not require D2–D6, only D1 (scope) and D7 (permission to
write a read-only script). It produces evidence for the next review instead of waiting for it.
