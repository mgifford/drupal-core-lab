# The independent review stage

**Status:** DRAFT. The reviewer is independent of the author; a person remains the decision owner.

## 1. Why a separate stage

An agent that implemented a change is poorly placed to notice that the change was unnecessary. It will read its own
design as the specification. The independent stage deliberately gives a different agent (or person) the evidence
and the opposite instruction: **challenge this implementation; find the simplest viable alternative**.

The stage is non-destructive. The reviewer does not edit the implementation, create a branch or post a review until
a person has evaluated the findings.

## 2. Inputs

`node scripts/simplicity.mjs packet <slug> --write` assembles:

- the issue identity and summary, plus the related-issue table;
- the base commit and changed files;
- the proposed diff (bounded; the patch paths are included for the rest);
- the changed tests and existing evidence links;
- the compatibility requirements;
- the deterministic complexity profile and gates;
- the reusable prompt.

The packet is self-contained for an agent that can read the workspace. It is not a substitute for reading the
issue, the related issues and the review threads.

## 3. Running an agent review

Use the packet and [`prompts/simplicity-review.md`](../../prompts/simplicity-review.md). A workable setup is three
read-only subagents, one per pilot, each given:

- the packet path;
- the prompt path;
- the explicit instruction not to modify, commit, push or post;
- the comparison patches/profiles for the competing proposals;
- a request for a Markdown findings summary and one fenced review JSON.

The reviews are recorded in `reports/issues/<nid>/simplicity/` and merged:

```bash
node scripts/simplicity.mjs profile <slug> --review <review.json> --write
```

The profile's `review.status` becomes `done` only when the JSON is merged. `reviewer` and `at` identify who
reviewed and when. An AI review is labelled as AI-assisted; it is not a maintainer's approval.

## 4. What the reviewer returns

```json
{
  "review": {
    "status": "done",
    "reviewer": "independent reviewer",
    "simplest_alternative": "one sentence, or 'the current implementation is the simplest viable option because …'",
    "verdict": "justified | simpler-viable | insufficient-evidence",
    "findings": [
      { "title": "…", "severity": "info | warning | blocking", "evidence": "file:line, test or run id", "status": "open" }
    ]
  },
  "requirements": [
    { "id": "R01", "category": "essential-functionality", "purpose": "…", "necessary": true, "evidence": "…", "notes": "" }
  ],
  "alternatives": [
    { "id": "A1", "description": "…", "mechanism": "existing-api | markup | existing-function | lifecycle | scope-reduction | state-removal | traversal-removal | helper-reuse | none", "credible": true, "why": "…", "evidence": "…" }
  ],
  "reuse": [
    { "mechanism": "…", "existing": "…", "evidence": "…", "confirmed": true }
  ]
}
```

The merge:

- matches requirements by `id`;
- rejects an unknown category;
- marks a requirement `mapped` only when it has a purpose and a `necessary` value;
- replaces or extends alternatives, reuse and abstractions;
- sets `review` and `subtractive` fields.

## 5. Severity

| Severity | Meaning |
|---|---|
| `blocking` | The change does not meet the demonstrated requirement, breaks a supported contract, or its tests cannot support the claim. This is not a style preference. |
| `warning` | A credible simpler alternative exists, or a stated justification is missing. The author can answer it. |
| `info` | An observation; no action required for this change. |

A gate firing is **not** a finding. A finding needs evidence and a proposed resolution.

## 6. Verdicts

- **`justified`** — the current implementation is the simplest viable option for the demonstrated requirements,
  and the remaining complexity has a stated reason and test.
- **`simpler-viable`** — a credible simpler alternative exists. It may be a smaller mechanism, an existing API,
  a markup-only solution or a reduced scope. The author decides whether to adopt it.
- **`insufficient-evidence`** — the requirement, the test coverage or the runtime evidence is not adequate to
  decide. Do not present this as approval.

## 7. Independence safeguards

- The reviewer did not write the change and does not edit it.
- The reviewer answers all eight alternative questions, even with "no credible alternative".
- The reviewer names the test that makes each functional change necessary, and calls out tests that do not.
- The reviewer says what was not verified (browser, screen reader, keyboard, real AT).
- The author does not mark the review complete; the reviewer's JSON does, and a person still decides what to share.
- If the review finds a possible security vulnerability, it stops and reports it privately (`AGENTS.md` rule 16).

## 8. Human sign-off

The review is evidence, not authority. Before anything is posted:

1. A person reads the issue, the packet, the profile and the review.
2. The person checks the claims that matter (source, tests, configuration).
3. The person decides which findings to act on and what to write on drupal.org.
4. Drafts follow `scripts/check-draft.mjs`; nothing is posted by the Lab.

## 9. Pilot reviews

The three pilot issues have independent agent reviews recorded under `reports/issues/<nid>/simplicity/`. They are
DRAFT and AI-assisted. Their purpose is to test whether the packet and prompt produce useful, evidence-bound
findings; they are not a maintainer's verdict. All three returned `simpler-viable`, and #3083103 gained three
blocking findings that a line-count review would have missed (a lost composite description, a duplicate id, and
deleted summary coverage). See [09-pilot.md](09-pilot.md).
