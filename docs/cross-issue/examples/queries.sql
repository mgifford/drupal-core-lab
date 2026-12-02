-- Query cookbook for the cross-issue relationship store (schema 0.1.0).
-- All queries are read-only and bounded. :id, :query, :k are parameters.

-- 1. Everything directly connected to an issue, both directions.
SELECT a.id, a.type, a.status, a.confidence_band, a.explanation,
       CASE WHEN a.subject = :id THEN a.object ELSE a.subject END AS other
FROM assertion a
WHERE (a.subject = :id OR a.object = :id)
  AND a.status IN ('supported', 'verified')
ORDER BY
  CASE a.confidence_band
    WHEN 'high' THEN 1 WHEN 'medium_high' THEN 2 WHEN 'medium' THEN 3
    WHEN 'low' THEN 4 ELSE 5
  END,
  a.type;

-- 2. Ego network, two hops, no cycles. Returns the node and the relationship that reached it.
WITH RECURSIVE reach(node_id, depth, via, path) AS (
  SELECT CASE WHEN subject = :id THEN object ELSE subject END,
         1,
         id,
         :id || '>' || CASE WHEN subject = :id THEN object ELSE subject END
  FROM assertion
  WHERE (subject = :id OR object = :id)
    AND status IN ('supported', 'verified')
  UNION ALL
  SELECT CASE WHEN a.subject = r.node_id THEN a.object ELSE a.subject END,
         r.depth + 1,
         a.id,
         r.path || '>' || CASE WHEN a.subject = r.node_id THEN a.object ELSE a.subject END
  FROM assertion a
  JOIN reach r ON a.subject = r.node_id OR a.object = r.node_id
  WHERE r.depth < :max_depth
    AND a.status IN ('supported', 'verified')
    AND instr(r.path, CASE WHEN a.subject = r.node_id THEN a.object ELSE a.subject END) = 0
)
SELECT node_id, MIN(depth) AS depth, via
FROM reach
GROUP BY node_id
ORDER BY depth, node_id;

-- 3. BM25 candidate generation. Weights: node_id 0 (unindexed), title 10, summary 5, comments 2, tags 1.
SELECT node_id,
       bm25(issue_fts, 0.0, 10.0, 5.0, 2.0, 1.0) AS rank,
       snippet(issue_fts, 2, '[', ']', '…', 20) AS context
FROM issue_fts
WHERE issue_fts MATCH :query
  AND node_id <> :id
ORDER BY rank
LIMIT :k;

-- 4. Candidates for an issue that already have a supported code signal, best first.
SELECT a.id, a.type, a.confidence, a.confidence_band, a.explanation
FROM assertion a
WHERE (a.subject = :id OR a.object = :id)
  AND a.status IN ('candidate', 'triaged', 'supported')
  AND a.type IN ('overlaps_patch', 'shares_code_path', 'shares_api', 'shares_test')
ORDER BY a.confidence DESC
LIMIT :k;

-- 5. Assertions that need revalidation because a subject or object revision changed.
--    :seen is a JSON object of node id -> revision hash, built by the caller.
SELECT a.id, a.type, a.subject, a.object, a.status
FROM assertion a
JOIN node n ON n.id IN (a.subject, a.object)
WHERE a.status IN ('supported', 'verified')
  AND json_extract(n.revision_json, '$.sha256') IS NOT NULL
  AND json_extract(n.revision_json, '$.sha256') <> json_extract(:seen, '$.' || replace(n.id, ':', '_'));

-- 6. Confirmed conflict pairs, with the evidence count and the highest grade.
SELECT a.subject, a.object,
       COUNT(DISTINCT ae.evidence_id) AS evidence_count,
       MIN(e.grade) AS best_grade,
       a.confidence_band,
       a.explanation
FROM assertion a
JOIN assertion_evidence ae ON ae.assertion_id = a.id AND ae.role = 'supports'
JOIN evidence e ON e.id = ae.evidence_id
WHERE a.type IN ('conflicts_with', 'regresses')
  AND a.status IN ('supported', 'verified')
GROUP BY a.id
ORDER BY a.confidence DESC;

-- 7. Duplicate chain from an issue, for navigation only (not a new duplicate decision).
WITH RECURSIVE dup(node_id, depth, path) AS (
  SELECT object, 1, subject || '>' || object
  FROM assertion
  WHERE subject = :id AND type = 'duplicate_of' AND status IN ('supported', 'verified')
  UNION ALL
  SELECT a.object, d.depth + 1, d.path || '>' || a.object
  FROM assertion a
  JOIN dup d ON a.subject = d.node_id
  WHERE a.type = 'duplicate_of'
    AND a.status IN ('supported', 'verified')
    AND d.depth < 10
    AND instr(d.path, a.object) = 0
)
SELECT * FROM dup ORDER BY depth;

-- 8. Coverage: how many assertions of each type are in each status, for one project.
SELECT type, status, COUNT(*) AS n
FROM assertion
GROUP BY type, status
ORDER BY type, status;

-- 9. Code locations touched by more than one proposal, a quick "review together" list.
SELECT n.id, n.label, COUNT(DISTINCT a.subject) AS patches
FROM assertion a
JOIN node n ON n.id = a.subject
WHERE a.type = 'shares_code_path'
  AND a.status IN ('supported', 'verified')
GROUP BY n.id
HAVING COUNT(DISTINCT a.subject) > 1;

-- 10. The short list for an issue page: confirmed first, then supported, then up to five candidates.
SELECT type, status, confidence_band, explanation,
       CASE WHEN subject = :id THEN object ELSE subject END AS other
FROM assertion
WHERE (subject = :id OR object = :id)
  AND status IN ('verified', 'supported', 'candidate')
ORDER BY
  CASE status WHEN 'verified' THEN 1 WHEN 'supported' THEN 2 ELSE 3 END,
  confidence DESC
LIMIT 20;
