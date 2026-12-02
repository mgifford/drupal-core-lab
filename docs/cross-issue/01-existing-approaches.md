# Existing approaches: research summary

**Status:** research summary for review. Sources were read on 2026-12-01; project workflows change.
**Question:** how do mature projects find duplicate, related and conflicting work, and what is actually known about
the methods?
**Companion documents:** [taxonomy](02-relationship-taxonomy.md), [workflow](06-workflow.md),
[resource efficiency](10-resource-efficiency.md).

## 1. How this was researched, and what it is not

Three parallel searches covered:

1. project practice in Drupal, Chromium, Mozilla, Linux, Kubernetes, Debian, LibreOffice, Rust, Python and LLVM;
2. the duplicate-bug-detection (DBRD), issue–commit linking and code-aware literature, plus tooling;
3. Drupal's issue metadata and the accessibility standards that issues cite.

The findings below distinguish **ESTABLISHED** (routine use or replicated), **EXPERIMENTAL** (piloted, single-benchmark
or fast-moving) and **UNCERTAIN** (could not verify). Where a project documents a policy but publishes no outcome
data, that is stated. Vendor claims are not treated as evaluations.

This is not a systematic review. It is enough to avoid inventing infrastructure that already exists, and to choose a
cheap-first design with realistic expectations.

## 2. What mature projects actually do

| Project | Duplicate decision | Typed relationships | Work coordination | Transferable idea |
|---|---|---|---|---|
| **Drupal** | Maintainer changes status to *Closed (duplicate)* and links the canonical issue; no dedicated duplicate type in the legacy field model | Parent, related (untyped URLs); `[meta]` and `PP-N` title conventions; blocking is prose | GitLab MRs; issue forks; review status | Keep the duplicate record and copy useful evidence forward |
| **Chromium** | A person with edit rights closes as duplicate; an automated triage agent duplicates only when "very confident (same symptom and same trigger)", otherwise lists possibly related bugs | Hotlists and components | ClusterFuzz crash dedupe, bisection, revert-to-verify | A high-confidence gate plus a suggestion-only mode |
| **Mozilla** | Human resolves; BugBot copies metadata and crash signatures between duplicates | `depends_on`, `blocks`, `see also`, `regressed_by`; `meta` keyword | mozregression ranges; uplift flags | Per-rule bots with an explicit opt-out (`[no-nag]`) and audit comments |
| **Linux** | syzbot merges similar crash signatures automatically; humans `#syz dup` | Commit trailers: `Closes:`, `Link:`, `Fixes:`; `base-commit` | b4, lore, patchwork; regzbot | Report the exact commit range and the reproducer, not just a link |
| **Kubernetes** | Human finds the duplicate; a bot applies `triage/duplicate` | Cross-references; Prow `blocker_label` issues | Tide merge queue filters un-rebased PRs | Make blockers machine-enforceable at merge time |
| **Debian** | **Merges** reports rather than marking duplicates; merge is symmetric and transitive | `block`/`unblock`; version tracking | Patch tags, backports | Shared state avoids copying status between duplicate records |
| **LibreOffice** | Bugzilla duplicate resolution | Bugzilla blocks/depends | bibisect, Regression By field | A keyword state machine for bisection, not free-text triage |
| **Python** | `Duplicate of #N` comment creates a GitHub timeline event; closes with a reason | GitHub dependencies and sub-issues | Backport bots | Keep the close reason and the canonical link together |
| **LLVM** | `duplicate` label plus a comment pointing at the original | GitHub links | Reduced test cases (`creduce`, `llvm-reduce`), `opt-bisect` | Require a minimal reproducer; it is the largest quality lever |

Sources: [Drupal issue fields](https://www.drupal.org/docs/develop/issues/fields-and-other-parts-of-an-issue/list-of-issue-fields),
[Chromium triage](https://www.chromium.org/getting-involved/bug-triage/),
[Chromium bug-triage agent](https://chromium.googlesource.com/chromium/src/+/main/components/omnibox/bug-triage.md),
[Bugzilla workflow](https://bugzilla.readthedocs.io/en/latest/administering/workflow.html),
[BugBot](https://wiki.mozilla.org/BugBot), [syzbot](https://github.com/google/syzkaller/blob/master/docs/syzbot.md),
[kernel submitting patches](https://docs.kernel.org/process/submitting-patches.html),
[Kubernetes triage](https://www.kubernetes.dev/docs/guide/issue-triage/),
[Prow Tide](https://docs.prow.k8s.io/docs/components/core/tide/config/),
[Debian BTS control](https://www.debian.org/Bugs/server-control),
[LibreOffice bibisect](https://wiki.documentfoundation.org/QA/Bibisect),
[CPython issue tracker](https://devguide.python.org/triage/issue-tracker/),
[LLVM bug life cycle](https://llvm.org/docs/BugLifeCycle.html).

### 2.1 Established patterns

1. **Duplicate closure is a human act, or a very narrow automation.** Chromium, Kubernetes, Bugzilla projects and
   Drupal all require a person with tracker permission. Chromium's deployed agent is the exception, and it is
   explicitly limited to high confidence and specific components ([bug-triage.md](https://chromium.googlesource.com/chromium/src/+/main/components/omnibox/bug-triage.md)).
2. **Typed links are rare; prose is common.** Even where `blocks`/`depends_on` exist, teams use titles (`[meta]`,
   `PP-1`) and comments to carry meaning. A methodology that only reads typed fields will miss most relationships.
3. **The strongest dedupe signal is a machine artifact, not text.** Crash signatures (Sentry, syzbot, ClusterFuzz),
   bisection ranges (mozregression, bibisect) and reduced test cases (LLVM) outperform title similarity because they
   identify the same failure, not the same words.
4. **Good bots do bookkeeping, not judgement.** Mozilla's BugBot copies metadata from duplicates, consolidates crash
   signatures and nags about missing regression data. It does not decide that a bug is a duplicate. Kubernetes'
   triage bot applies labels but leaves the decision to a SIG.
5. **Opt-out and audit matter.** Mozilla's `[no-nag]` and the bot's comment explaining each change are small features
   that make automation tolerable. Drupal's migration to bot-mediated labels has the same goal: a visible audit trail.

### 2.2 Experimental or unproven

- **ML duplicate suggestion in production.** Mozilla's BugBug ships a duplicate classifier, but the publicly
  documented evaluation is for component assignment (60% threshold, >80% precision on a held-out time window), not
  duplicates ([Mozilla Hacks, 2019](https://hacks.mozilla.org/2019/04/teaching-machines-to-triage-firefox-bugs/)).
  No duplicate precision figure was found.
- **LLM bisection and triage.** syzbot's LLM "AI bisection" is documented as a hypothesis, not a test result
  ([syzbot docs](https://github.com/google/syzkaller/blob/master/docs/syzbot.md)). Chromium's agent is public but its
  false-positive rate is not published.
- **Automatic issue-to-WCAG classification.** No validated, maintained system was found. The available resources are
  human-curated databases and page-level detectors ([A11y Database](https://www.colorado.edu/digital-accessibility/testing/self-study-resources/practical-tool-diving-digital-accessibility-a11y-database),
  [WCAG-ODC](https://zenodo.org/records/20559553)).

## 3. What the detection literature says

### 3.1 Text is the baseline, not the answer

Lexical retrieval with field weights (BM25/BM25F) is the method to beat. On the Eclipse dataset, REP reaches
RR@1 = 0.460, RR@5 = 0.673 and RR@10 = 0.721 with all fields; removing the description drops RR@10 to 0.573, while
removing product/component changes it by at most ~4% ([Zhang et al., 2023](https://doi.org/10.1145/3576042)). In other
words: **the text does the work; categorical metadata is a tie-breaker.** Bugzilla's own duplicate finder is even
more lexical: a full-text query over the summary only ([Bugzilla/Bug.pm](https://github.com/bugzilla/bugzilla/blob/master/Bugzilla/Bug.pm)).

Across six projects (Eclipse, Mozilla, Hadoop, Spark, Kibana, VSCode; duplicate rates 2.7–10.4%), the best method
reaches RR@5 ≈ 0.4–0.6. That means the correct master is missing from the top five in 40–60% of cases
([Zhang et al., 2023](https://doi.org/10.1145/3576042)). A demo on Eclipse alone (RR@10 ≈ 0.7) will overstate
performance elsewhere.

### 3.2 Semantic similarity helps with paraphrase, not with proof

19–23% of duplicate reports are textually dissimilar ([Mukherjee & Rahman, 2025](https://arxiv.org/abs/2503.18832)).
Embeddings close some of that gap, but BM25 remains a strong out-of-domain baseline and bug text is full of exact
tokens (identifiers, error codes, stack frames) that dense models blur ([BEIR](https://arxiv.org/abs/2104.08663)).
A hybrid lexical + vector + cross-encoder rerank is defensible; pure dense is not. Semantic similarity is a candidate
generator, never a duplicate verdict.

### 3.3 Deep models do not dominate

The DBRD lineage runs from SVM pair classification and REP to DBTM, Siamese networks and transformer models. The
consistent finding is that deep models need large corpora and do not beat REP reliably on smaller or cross-tracker
data ([Zhang et al., 2023](https://doi.org/10.1145/3576042)). Headline F1s of 95–98% usually come from balanced
duplicate/non-duplicate **pair classification**, a different task from ranking a master out of thousands of reports;
they do not transfer.

### 3.4 Code-aware linking is strong but easy to over-trust

File overlap is a useful prior and a bad gate. Tangled commits mix unrelated edits, refactors move code without
changing behaviour, generated and vendored files pollute the signal, and one file can host many unrelated bugs
([Herzig & Zeller, 2013](https://dl.acm.org/doi/10.5555/2487085.2487113)). Symbol-level and AST-level signals
(GumTree, tree-sitter) are better, but still describe structure, not causation
([GumTree](https://doi.org/10.1145/2642937.2642982), [tree-sitter](https://tree-sitter.github.io/tree-sitter/)).

Issue–commit link recovery has its own cautionary result: under a realistic distribution with many plausible-but-
unrelated commits, prior state of the art collapses, and an LLM-reranked retrieval reaches P@1 = 75.03%
([EasyLink, 2025](https://arxiv.org/abs/2507.09199)). Stack traces and crash signatures remain the highest-precision
dedupe available; Sentry groups on stack trace, then exception, then message, and never splits a fingerprint group
automatically ([Sentry grouping](https://docs.sentry.io/concepts/data-management/event-grouping/)).

### 3.5 LLMs are best used as rerankers and extractors

The best-documented LLM design keeps a calibrated lexical retriever and uses the model to enrich or rerank the last
few candidates: CUPID reaches RR@10 = 0.602–0.654, +5–8% over the prior state of the art
([CUPID](https://arxiv.org/abs/2308.10022)). Agentic linking reports large gains at roughly US$0.01 per issue
([LinkAnchor](https://doi.org/10.1145/3808191)), but the failure modes are the ones that matter here: hallucinated
causality, over-confident duplicates, plausible-but-unrelated candidates, context dilution and model drift. Sentry's
production compromise is the right shape: AI may merge *new* items above a threshold, never split a fingerprint
group, and a human can unmerge.

### 3.6 The false-positive problem is structural

Duplicates are a small minority of reports (2.7–10.4% in the benchmark). A system with 90% precision still produces
mostly noise at repository scale, and a top-5 list with RR@5 = 0.5 wastes half the reviewer's clicks. This is why
projects gate automation and why the interface must show **why** a candidate was suggested and what is missing.
Precision at the top of the list matters more than recall over the whole queue.

## 4. Graph and storage evidence

The useful schema is a property graph, but the storage does not have to be a graph database. SQLite supports
recursive CTEs for transitive duplicate chains, FTS5 with `bm25()` for text ranking, and JSON columns for sparse
metadata ([SQLite FTS5](https://sqlite.org/fts5.html#the_bm25_function), [SQLite WITH](https://sqlite.org/lang_with.html)).
A 2025 study of k-hop subgraph extraction found SQLite's in-process engine competitive with, and at the high end much
faster than, Neo4j (≈874 s vs ≈8,757 s at the worst point) ([DEXA 2025](https://doi.org/10.1007/978-3-032-34374-1_6)).
Graph databases earn their operational cost when variable-length path queries (3+ hops) over 10^8+ edges or graph
algorithms are the core workload. A lab with 10^4–10^6 edges and 1–3-hop questions does not meet that bar.

GraphQL is a query interface, not a storage model. SQL:2023's SQL/PGQ narrows the gap further
([ISO/IEC 9075-16:2023](https://webstore.iec.ch/en/publication/86055)).

## 5. Tooling that already exists

| Tool | Role | Licence | Status |
|---|---|---|---|
| Bugzilla `possible_duplicates` | Summary full-text duplicate suggestions | MPL-2.0 | Active |
| BugBug / mozilla/ai-dev | ML triage: duplicate, regression, component | MPL-2.0 | Active |
| Prow | Kubernetes issue/PR automation and merge queue | Apache-2.0 | Active |
| Triage Party | Stateless triage dashboard over GitHub | Apache-2.0 | Active, low maintenance |
| b4 | Patch-series tracking, review, `b4 bugs` | GPL-2.0 | Active |
| Patchwork | Patch tracking and delegation | GPL-2.0 | Active |
| tree-sitter / GumTree | AST parsing and fine-grained diffing | MIT / LGPL-3.0 | Active |
| Sentry | Crash grouping/fingerprinting | Source-available (FSL) | Active |
| syzkaller/syzbot | Kernel crash dedupe and reporting | Apache-2.0 | Active |

There is **no turnkey open-source DBRD service**. BugBug is the closest production system and is Mozilla-specific in
its feature engineering; Prow and Triage Party automate routing, not duplicate decisioning. The Lab should reuse
libraries and patterns, not adopt a platform.

## 6. Drupal-specific findings

Drupal is mid-migration, so the adapter must handle two shapes ([GitLab issues migration](https://www.drupal.org/docs/develop/issues/gitlab-issues-for-drupalorg-projects)):

- **Legacy `project_issue` nodes.** `api-d7` exposes status, priority, category, component, version,
  `field_issue_parent`, `field_issue_related`, files and comments
  ([API docs](https://www.drupal.org/drupalorg/docs/apis/rest-and-other-apis)). The relationship links are **untyped
  URLs**: the API says two issues are linked, not whether the link means related, blocks, or duplicate.
- **GitLab work items.** Migrated projects use scoped labels (`state::`, `priority::`, `category::`) and typed issue
  links (`relates_to`, `blocks`, `is_blocked_by`) ([issue links API](https://docs.gitlab.com/api/issue_links/)).
  `node/{nid}.json` can return only `{"new_url": ...}` for a migrated issue, so a fetcher must follow the redirect.

Consequences for the methodology:

1. **Never infer a type from an untyped legacy link.** Record `explicitly_linked` as provenance and let the
   analytical layer decide.
2. **Duplicate meaning comes from status plus a related link plus a comment.** The documented procedure is to close
   the less useful issue as duplicate, link the canonical issue and copy useful information
   ([maintaining issues](https://www.drupal.org/docs/develop/issues/issue-procedures-and-etiquette/maintaining-and-responding-to-issues-for-a)).
3. **Meta and blocking are conventions, not fields.** `[meta]` and `PP-N` are title conventions; a postponed issue
   should say what blocks it. Parse them, but label the result as inferred
   ([special issue titles](https://www.drupal.org/docs/develop/issues/fields-and-other-parts-of-an-issue/special-issue-titles)).
4. **Accessibility is a tag, not a schema.** The canonical tag is `Accessibility`; `Needs accessibility review` requests
   sign-off. `wcagNNN` tags are an informal convention. Issues cite WCAG criteria in free text
   ([special tags](https://www.drupal.org/docs/develop/issues/fields-and-other-parts-of-an-issue/issue-tags-special-tags)).
5. **The API is read-only and rate-limited in practice.** Use a user agent, single-threaded requests, local caching
   and defensive pagination (the documentation mentions both 50 and 100 as limits).

## 7. Standards as discovery signals

WCAG 2.2 is a normative document, not a rule API. Machine-readable mappings exist in tooling: axe-core tags rules
with `wcag412`-style identifiers and ACT rule ids, but the mapping is many-to-many and a passing rule is not a
conformance claim ([axe rule descriptions](https://github.com/dequelabs/axe-core/blob/develop/doc/rule-descriptions.md)).
Several WCAG 2.2 rules are present but disabled by default (`target-size`, for example).

ACT Rules Format is the most useful model for reusable scenarios. A rule has an applicability, expectations,
assumptions, input aspects (DOM, CSS, accessibility tree) and passed/failed/inapplicable test cases
([ACT Rules Format 1.1](https://www.w3.org/TR/act-rules-format/)). Rule 97a4e1 ("Button has non-empty accessible
name") is a concrete template ([rule 97a4e1](https://www.w3.org/WAI/standards-guidelines/act/rules/97a4e1/)).
Mapping that structure onto issue scenarios gives a scenario catalogue with explicit preconditions, assertions,
fixtures and expected outcomes.

Two cautions:

- A shared WCAG criterion is a weak signal. `1.3.1`, `1.4.3` and `4.1.2` cover enormous surfaces; two issues citing
  `4.1.2` are not thereby related.
- Automated checks are evidence, not proof. Drupal's own accessibility statement and WAI-ARIA make the same point
  ([Drupal accessibility](https://www.drupal.org/about/features/accessibility),
  [WAI-ARIA 1.2](https://www.w3.org/TR/wai-aria-1.2/)).

## 8. Ten lessons for a transferable methodology

1. **Cheap first, expensive last.** Exact signatures, metadata and BM25 should run before embeddings or an LLM.
2. **Similarity is recall; evidence is precision.** Do not let a score create a relationship.
3. **Use two thresholds.** A low bar for "show as candidate", a high bar for "recommend action", and a human decision
   before anything changes upstream.
4. **Preserve the tracker's own links as provenance.** They explain why a pair was examined and are often untyped.
5. **Prefer artifacts that identify the failure**: a reproducer, a crash signature, a bisection range, a scenario.
6. **Code overlap is a prior, not a gate.** Symbol-level beats file-level; neither proves cause.
7. **Do not automate closure.** Copy Chromium's high-confidence gate and Debian's reversible merge, not a bot that
   closes duplicates.
8. **Measure reviewer time saved, not just precision.** A suggestion that is right but arrives with no reason still
   costs a click and a context switch.
9. **Keep the evidence after the issue closes.** A scenario, a crash signature or a bisection range is reusable
   knowledge; a comment on a closed issue is not.
10. **Design for two schemas and for change.** Drupal's migration is the immediate example; any tracker will move.

## 9. What this changes in the proposal

- The discovery pipeline in [06](06-workflow.md) starts with metadata, FTS5 and code structure, and makes embeddings
  and LLM reranking optional, measured layers.
- The taxonomy in [02](02-relationship-taxonomy.md) separates untyped tracker links from analytical claims.
- The evidence model in [03](03-evidence-and-verification.md) makes E5 (intervention) the requirement for
  `resolves`/`compatible_with`/`conflicts_with`.
- The schema in [04](04-data-schema.md) uses SQLite as a build artifact, not a service.
- The interface in [08](08-relationship-explorer.md) leads with reasons and missing evidence, not scores.
- The implementation plan in [11](11-implementation-plan.md) reuses the Lab's intake, patch, test and report
  machinery rather than building a second system.

## 10. Gaps and non-findings

- No published precision for BugBug's duplicate classifier; no false-positive statistics for Chromium's triage
  agent.
- No maintained Drupal contrib tool for duplicate detection in the issue queue.
- No validated automatic issue-text-to-WCAG classifier.
- Rust's current merge-queue details and several projects (Fedora, GNOME, Eclipse) were not verified and are not
  claimed.
- Drupal's migration is time-sensitive; field names and label schemes should be re-checked before implementation.
