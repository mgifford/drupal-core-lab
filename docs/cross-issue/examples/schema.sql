-- Proposed SQLite build for the cross-issue relationship graph (schema 0.1.0).
-- The JSONL files remain the source of truth; this database is a disposable, queryable index.
-- Usage: sqlite3 .lab-cache/relationships.db < docs/cross-issue/examples/schema.sql

PRAGMA journal_mode = WAL;
PRAGMA foreign_keys = ON;

CREATE TABLE IF NOT EXISTS schema_meta (
  key TEXT PRIMARY KEY,
  value TEXT NOT NULL
);

INSERT INTO schema_meta (key, value) VALUES ('schema_version', '0.1.0')
  ON CONFLICT (key) DO UPDATE SET value = excluded.value;

CREATE TABLE IF NOT EXISTS node (
  id TEXT PRIMARY KEY,
  type TEXT NOT NULL,
  project TEXT NOT NULL,
  label TEXT NOT NULL,
  url TEXT,
  revision_json TEXT,
  attrs_json TEXT,
  updated_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
);

CREATE INDEX IF NOT EXISTS node_type_idx ON node (type);
CREATE INDEX IF NOT EXISTS node_project_idx ON node (project);

CREATE TABLE IF NOT EXISTS evidence (
  id TEXT PRIMARY KEY,
  grade TEXT NOT NULL CHECK (grade IN ('E0', 'E1', 'E2', 'E3', 'E4', 'E5')),
  type TEXT NOT NULL,
  method TEXT NOT NULL,
  produced_at TEXT NOT NULL,
  producer_json TEXT,
  source_json TEXT,
  environment_json TEXT,
  summary TEXT NOT NULL,
  payload_json TEXT,
  limitations_json TEXT,
  supersedes TEXT REFERENCES evidence (id)
);

CREATE INDEX IF NOT EXISTS evidence_grade_idx ON evidence (grade);
CREATE INDEX IF NOT EXISTS evidence_method_idx ON evidence (method);

-- Symmetric assertions are stored once, with subject < object (lexical order).
-- The UNIQUE constraint below does not enforce that order by itself; the builder does.
CREATE TABLE IF NOT EXISTS assertion (
  id TEXT PRIMARY KEY,
  type TEXT NOT NULL,
  subject TEXT NOT NULL REFERENCES node (id),
  object TEXT NOT NULL REFERENCES node (id),
  direction TEXT NOT NULL CHECK (direction IN ('subject_to_object', 'symmetric')),
  scope TEXT NOT NULL CHECK (scope IN ('issue', 'patch', 'code', 'test', 'standard', 'history')),
  status TEXT NOT NULL CHECK (status IN ('candidate', 'triaged', 'under_verification', 'supported', 'verified', 'contradicted', 'stale', 'retired')),
  confidence REAL NOT NULL CHECK (confidence >= 0 AND confidence <= 1),
  confidence_band TEXT NOT NULL CHECK (confidence_band IN ('very_low', 'low', 'medium', 'medium_high', 'high')),
  confidence_basis TEXT,
  reason_codes_json TEXT,
  explanation TEXT NOT NULL,
  missing_evidence_json TEXT,
  assumptions_json TEXT,
  independent_evidence_count INTEGER NOT NULL DEFAULT 0,
  discovery_json TEXT,
  validity_json TEXT NOT NULL,
  review_json TEXT NOT NULL,
  derivation_json TEXT,
  updated_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  UNIQUE (type, subject, object, scope)
);

CREATE INDEX IF NOT EXISTS assertion_subject_idx ON assertion (subject, status);
CREATE INDEX IF NOT EXISTS assertion_object_idx ON assertion (object, status);
CREATE INDEX IF NOT EXISTS assertion_type_idx ON assertion (type);
CREATE INDEX IF NOT EXISTS assertion_status_idx ON assertion (status);

CREATE TABLE IF NOT EXISTS assertion_evidence (
  assertion_id TEXT NOT NULL REFERENCES assertion (id) ON DELETE CASCADE,
  evidence_id TEXT NOT NULL REFERENCES evidence (id),
  role TEXT NOT NULL DEFAULT 'supports' CHECK (role IN ('supports', 'contradicts', 'context')),
  PRIMARY KEY (assertion_id, evidence_id, role)
);

CREATE INDEX IF NOT EXISTS assertion_evidence_evidence_idx ON assertion_evidence (evidence_id);

-- Human review is append-only: a later decision does not erase an earlier one.
CREATE TABLE IF NOT EXISTS review_log (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  assertion_id TEXT NOT NULL REFERENCES assertion (id) ON DELETE CASCADE,
  reviewer TEXT NOT NULL,
  role TEXT NOT NULL CHECK (role IN ('contributor', 'maintainer', 'accessibility_reviewer', 'author')),
  reviewed_at TEXT NOT NULL,
  decision TEXT NOT NULL CHECK (decision IN ('confirm', 'reject', 'needs_more_evidence', 'out_of_scope')),
  checked_json TEXT,
  note TEXT,
  conflict INTEGER NOT NULL DEFAULT 0,
  ai_assisted INTEGER NOT NULL DEFAULT 0
);

CREATE INDEX IF NOT EXISTS review_log_assertion_idx ON review_log (assertion_id, reviewed_at);

-- Full-text index for candidate generation. Rebuild the rows for a node when its snapshot changes.
CREATE VIRTUAL TABLE IF NOT EXISTS issue_fts USING fts5(
  node_id UNINDEXED,
  title,
  summary,
  comments,
  tags,
  tokenize = 'porter unicode61',
  columnsize = 0
);

-- Convenience views. They are projections; the assertion table is authoritative.
CREATE VIEW IF NOT EXISTS v_confirmed AS
  SELECT * FROM assertion WHERE status = 'verified';

CREATE VIEW IF NOT EXISTS v_candidates AS
  SELECT * FROM assertion WHERE status IN ('candidate', 'triaged', 'under_verification');

CREATE VIEW IF NOT EXISTS v_needs_revalidation AS
  SELECT * FROM assertion WHERE status = 'stale';

-- A pair may legitimately have several assertions (symptom, code, work). This view collapses
-- them for a "top relationship" list without discarding the detail.
CREATE VIEW IF NOT EXISTS v_issue_pair AS
  SELECT
    CASE WHEN subject < object THEN subject ELSE object END AS a,
    CASE WHEN subject < object THEN object ELSE subject END AS b,
    MAX(CASE WHEN status = 'verified' THEN 3 WHEN status = 'supported' THEN 2 WHEN status IN ('candidate', 'triaged', 'under_verification') THEN 1 ELSE 0 END) AS strength,
    COUNT(*) AS assertions,
    GROUP_CONCAT(DISTINCT type) AS types
  FROM assertion
  WHERE subject LIKE 'issue:%' AND object LIKE 'issue:%'
  GROUP BY a, b;
