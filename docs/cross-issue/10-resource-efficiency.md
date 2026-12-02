# Resource-efficiency strategy

**Status:** proposal for review.
**Purpose:** keep discovery cheap, make expensive analysis conditional, and measure quality and cost together.
**Companion documents:** [architecture](05-architecture-and-reuse.md), [workflow](06-workflow.md),
[resource monitoring](../RESOURCE-MONITORING.md), [budgets](../../resource-budgets.yml).

## 1. The cost that matters

There are three costs, and they are not comparable:

| Cost | Unit | Typical magnitude | Can be cached? |
|---|---|---|---|
| Fetch and index | HTTP requests, seconds | Low, bounded by the queue size | Yes, by revision |
| Candidate generation | CPU seconds | Very low for metadata/FTS5; moderate for code parsing | Yes, by content hash |
| Model calls | Tokens | Optional; small if scoped to the last few candidates | Yes, by input hash |
| **Human verification** | Minutes | **Dominates** | No, but evidence can be reused |

A design that saves tokens but adds ten candidates per issue has made the problem worse. The target is
**precision at the top of a short list**, not recall over the whole queue.

This is why the proposal:

- caps candidates per issue;
- shows reasons and missing evidence, so a reviewer can reject quickly;
- reuses scenarios and run results across issues;
- treats human minutes as the primary cost in evaluation.

## 2. Cost model

```text
monthly_cost =
    corpus_build
  + changed_issues × (fetch + normalise + index + candidates + optional_models)
  + verified_pairs × (scenario_runs + human_review_minutes)
```

Each term is measured, not assumed. The resource ledger already records `task`, `issue`, `activity`, `duration_ms`,
tokens, CPU and memory; add relationship activities rather than a second accounting system.

### 2.1 Illustrative worked example

These numbers are **assumptions for planning**, not measurements. Replace them with the Lab's ledger after phase 1.

| Assumption | Value |
|---|---|
| Corpus of issues in scope | 5,000 |
| Issues changed per month | 300 |
| Candidates generated per issue | 20 (top 5 shown) |
| Candidate pairs sent to an LLM | 5 per issue, only when ambiguous |
| Average input tokens per LLM check | 1,200 |
| Verified relationships per month | 20 |
| Scenario runs per verified relationship | 4 |
| Human minutes per candidate reviewed | 4 |
| Human minutes per verified relationship | 30 |

Resulting order of magnitude:

| Activity | Monthly estimate | Notes |
|---|---|---|
| Intake fetch | 300 × ~10 requests = 3,000 | Cached; polite single-threaded requests |
| FTS5 index refresh | seconds to a few minutes | Only changed documents |
| BM25 candidates | < 5 minutes CPU | 300 × 50 queries, local |
| Code facts | 300 patches × ~5 files × ~50 ms ≈ 75 s | Tree-sitter/regex; no model |
| Embeddings (optional) | one-time 5,000 docs; ~minutes on CPU | Small model; cached by hash |
| LLM checks (optional) | 300 × 5 × 1,200 ≈ 1.8M input tokens | Cost = tokens × current price; not estimated here |
| Scenario runs | 20 × 4 = 80 runs | 30–120 s each; environment setup dominates |
| **Human review of candidates** | 300 × 5 × 4 min ≈ **100 hours** | The real constraint |

The human line is why a 20-candidate list is not free. A 10% improvement in precision@5 saves more reviewer time
than a 50% reduction in token spend.

## 3. Cheap-first pipeline

| Stage | Default | Cost | Gate to the next stage |
|---|---|---|---|
| 0. Cached snapshot | Always | Zero network | Issue or patch revision changed |
| 1. Provenance edges | Always | Zero | — |
| 2. FTS5/BM25 | Always | Sub-second per query | Top-k, plus a minimum score |
| 3. Code facts | For issues with patches | Seconds per patch | A shared symbol/hunk or a test overlap |
| 4. Behaviour | Only for surviving pairs | Minutes per run | A shared scenario or a strong symptom signal |
| 5. Embeddings | Optional, measured | Minutes one-time, ms per query | Lexical misses are paraphrase-shaped |
| 6. LLM rerank/extract | Optional, top 5–10 | Tokens per issue | Deterministic baseline is insufficient and the model is calibrated |

A pair that fails a cheap stage is not analysed by a more expensive one. The failure is recorded with the stage that
stopped it, so the decision can be revisited.

## 4. Incremental indexing and caching

### 4.1 Keys

- **Issue snapshot:** hash of the fetched issue + comments + related links. A new comment changes it.
- **Patch:** commit sha + diff sha256. A rebase creates a new patch.
- **Code fact:** blob sha + extractor version.
- **Candidate set:** issue hash + index version + candidate-method version.
- **Evidence:** scenario hash + patch sha + base sha + environment hash.
- **Explanation:** reason codes + evidence ids + template version.

If the key is unchanged, reuse the result and say so. Reusing a cached result is not a new observation; do not
increment `independent_evidence_count`.

### 4.2 Invalidation

- New issue comment → text index and any claim that cited a comment.
- Patch head moves → code facts, patch overlap, resolution/compatibility claims.
- Core base moves → behavioural results, line references, test results.
- Test/scenario changes → `shares_test`, `regresses`, `resolves`.
- Component/tag changes → candidate scope and rank, not verified technical claims.
- Standard version changes → requirement mappings.

### 4.3 Store layout

- `.lab-cache/relationships/` for rebuildable derived data (git-ignored).
- `reports/relationships/data/` for the small canonical JSONL that is kept.
- `graph.sqlite` is disposable; rebuild in seconds/minutes.
- Per-issue exports are regenerated only when the issue's subgraph changes.

## 5. Candidate generation budgets

| Operation | Budget | Enforcement |
|---|---|---|
| Metadata + provenance | < 1 s per issue | In-process |
| FTS5 query | < 100 ms per query, top 50 | SQL `LIMIT` |
| Code facts | < 5 s per patch | File count cap, skip generated/vendor |
| Candidate list | ≤ 20 per issue | Hard cap before ranking |
| Displayed candidates | ≤ 5 by default | UI cap |
| Cross-patch runs | ≤ 12 per issue, ≤ 6 per pair | Planner cap |
| Graph export | ≤ 200 nodes, depth ≤ 2, fan-out ≤ 20 | SQL `LIMIT` + cycle check |

The caps are budgets, not correctness rules. When a cap is hit, the output says `truncated` and why, so a reviewer
knows what was not examined.

## 6. Embeddings: optional and measured

When to consider them:

- the lexical baseline has a measured miss rate on paraphrase-shaped pairs (different words, same failure);
- the corpus is large enough that the top-k lexical list is noisy;
- a local CPU model can run within the budget.

How to use them:

- embed title + summary, not whole threads;
- small model (for example a 384-dimensional MiniLM-class model), no GPU;
- cache by content hash;
- fuse with BM25 by reciprocal rank, not by replacing it;
- evaluate on the same labelled sample as BM25, reporting precision@5 and recall.

Do not embed the entire issue text "because it is cheap". The cost is not the bottleneck; the false positives are.

## 7. LLM use: narrow, cached, measured

Use a model only for:

1. extracting structured claims from long comments, with comment-id citations;
2. adjudicating an ambiguous pair after cheap evidence is assembled;
3. rewriting a deterministic explanation for readability.

Do not use a model to:

- score the whole corpus;
- decide duplicates;
- read complete issue threads when a snapshot extract would do;
- produce a verdict without evidence spans.

Controls:

- JSON schema output with an `insufficient_evidence` option;
- max input tokens per call, max calls per issue;
- cache by prompt hash + model + input hash;
- pin the model version; re-evaluate before upgrading;
- store the raw output as evidence with the prompt hash;
- measure cost per accepted relationship, not cost per call.

A reasonable default is **zero model calls** for the first version. Add them only after the deterministic baseline is
measured.

## 8. Reuse of evidence

This is the largest saving and the least developed in most tools.

- A scenario run is keyed by `(scenario, patch, base, environment)`; if nothing changed, reuse it.
- A scenario can serve many issues; its result is evidence for each, with a different assertion link.
- A duplicate's reproducer, crash signature and affected versions should be copied forward, as Mozilla's BugBot does
  ([BugBot](https://wiki.mozilla.org/BugBot)).
- A review note that a pair is `independent_of`, with a reason, suppresses repeated suggestions.
- A patch that is a strict superset of another lets the planner skip the subset runs.

## 9. Bounded graph traversal

- Depth 2 by default; depth 3 only for a duplicate chain or a verified dependency path.
- Fan-out 20 per node; 200 nodes per export.
- Cycle detection in the recursive CTE (`instr(path, id) = 0`).
- Server-side (SQLite) filtering before sending JSON; do not ship the whole graph to the browser.
- The page loads one ego network, not the corpus.

## 10. Measuring quality and cost

Use the Lab's existing resource ledger (`tools/resource/`), not a new one:

- add activities `relationship-discover`, `relationship-verify`, `relationship-review`;
- record `task` (for example `relationships-build-2026-12`) and `issue`;
- record tokens, CPU, memory, wall time and outcome;
- record human minutes separately (manual event, `quality.confidence = "estimated"` until measured);
- report in `reports/resources/` and link from `reports/relationships/EVALUATION.md`.

### 10.1 Comparison design

Run the same evaluation frame through:

| Arm | Description |
|---|---|
| A | Metadata only |
| B | A + FTS5/BM25 |
| C | B + code facts |
| D | C + embeddings (optional) |
| E | D + LLM rerank/extract (optional) |

For each arm, measure:

- precision@5 against human labels;
- recall of known duplicates;
- reviewer time to assess 5 candidates;
- CPU/tokens per issue;
- cost per accepted relationship;
- stale/false-promotion rate after three months.

The frame and labels are defined in [13](13-evaluation-sample.md). Do not compare arms on different issue sets.

### 10.2 What "good" looks like

A first version is useful if:

- precision@5 is clearly better than a component/tag baseline;
- a reviewer can decide in under a minute per candidate;
- the top recommendation is actionable more often than not;
- the cost per verified relationship is lower than the manual process it replaces.

It is not useful if it produces many plausible pairs with no reasons, or if reviewers stop opening it.

## 11. Budgets and stop conditions

Add to `resource-budgets.yml` (observe mode first):

```yaml
limits:
  max_relationship_candidates_per_issue: 20
  max_relationship_runs_per_issue: 12
  max_relationship_llm_tokens_per_issue: 20000
  max_relationship_wall_seconds: 7200
```

Stop conditions:

- A cap is reached → mark `truncated`, do not silently expand.
- A control fails → stop the pair, record why.
- A patch does not apply → record `apply_conflict`, do not run behaviour.
- A model call returns no evidence spans → treat as `insufficient_evidence`, not as a verdict.
- The environment is unhealthy → `blocked`, not `fail`.

## 12. What not to do

- Do not send complete issue threads and codebases to an LLM "for context".
- Do not rebuild the whole index for one changed issue.
- Do not run all pairs in a cluster.
- Do not show 20 candidates when 5 are enough.
- Do not treat a cached result as new evidence.
- Do not measure token cost without measuring reviewer time.
- Do not add embeddings or a model before the deterministic baseline is measured.
- Do not use a vector database for 5,000 documents; a local matrix is enough.

## 13. Open questions

1. What is the real human-minute cost of reviewing a candidate? It needs a timed study, not an estimate.
2. Is a local embedding model worth the dependency and the maintenance, compared with FTS5 plus synonym expansion?
3. How often do cached scenario results go stale before they are reused? Measure the invalidation rate.
4. Can the cross-patch runner reuse a database snapshot and a built site, or does each combination need a fresh
   install? This is the dominant cost of the testing phase.
