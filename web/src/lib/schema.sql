PRAGMA journal_mode = WAL;
PRAGMA foreign_keys = ON;

CREATE TABLE IF NOT EXISTS bills (
  bill_id        TEXT PRIMARY KEY,
  bill_no        TEXT NOT NULL,
  name           TEXT NOT NULL,
  law_name       TEXT NOT NULL,
  proposer       TEXT,
  proposer_kind  TEXT,
  committee      TEXT,
  proposed_at    TEXT,
  status         TEXT NOT NULL,
  decided_at     TEXT,
  promulgated_at TEXT,
  prom_no        TEXT,
  link           TEXT,
  category       TEXT NOT NULL,
  ai_title       TEXT,
  ai_summary     TEXT,
  ai_changes     TEXT,
  updated_at     TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS bills_proposed ON bills(proposed_at DESC);

CREATE TABLE IF NOT EXISTS users (
  id            INTEGER PRIMARY KEY AUTOINCREMENT,
  email         TEXT NOT NULL UNIQUE,
  nickname      TEXT NOT NULL UNIQUE,
  password_hash TEXT NOT NULL,
  created_at    TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS sessions (
  token      TEXT PRIMARY KEY,
  user_id    INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  expires_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS interests (
  user_id  INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  category TEXT NOT NULL,
  PRIMARY KEY (user_id, category)
);

CREATE TABLE IF NOT EXISTS follows (
  user_id     INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  bill_id     TEXT NOT NULL REFERENCES bills(bill_id) ON DELETE CASCADE,
  created_at  TEXT NOT NULL DEFAULT (datetime('now')),
  PRIMARY KEY (user_id, bill_id)
);

CREATE TABLE IF NOT EXISTS likes (
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  bill_id TEXT NOT NULL REFERENCES bills(bill_id) ON DELETE CASCADE,
  PRIMARY KEY (user_id, bill_id)
);

CREATE TABLE IF NOT EXISTS comments (
  id         INTEGER PRIMARY KEY AUTOINCREMENT,
  bill_id    TEXT NOT NULL REFERENCES bills(bill_id) ON DELETE CASCADE,
  user_id    INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  stance     TEXT NOT NULL DEFAULT 'neutral',
  body       TEXT NOT NULL,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS searches (
  id         INTEGER PRIMARY KEY AUTOINCREMENT,
  topic      TEXT NOT NULL,
  user_id    INTEGER,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE INDEX IF NOT EXISTS searches_time ON searches(created_at);

CREATE TABLE IF NOT EXISTS notifications (
  id         INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id    INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  bill_id    TEXT NOT NULL,
  message    TEXT NOT NULL,
  is_read    INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

-- 이슈: 최근 7일 뉴스에서 모은 사건 유형별 묶음
CREATE TABLE IF NOT EXISTS issues (
  topic         TEXT PRIMARY KEY,
  article_count INTEGER NOT NULL,
  title         TEXT,
  summary       TEXT,
  ai            TEXT,           -- AI 정리 결과 JSON (questions, law_points)
  ai_model      TEXT,
  updated_at    TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS issue_articles (
  link        TEXT PRIMARY KEY,
  topic       TEXT NOT NULL,
  title       TEXT NOT NULL,
  description TEXT,
  source      TEXT,
  published_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS issue_articles_topic ON issue_articles(topic, published_at DESC);

CREATE TABLE IF NOT EXISTS issue_precedents (
  topic      TEXT NOT NULL,
  case_no    TEXT NOT NULL,
  case_name  TEXT,
  court      TEXT,
  decided_at TEXT,
  link       TEXT,
  PRIMARY KEY (topic, case_no)
);

-- 법안 찬반 투표 (1인 1표, 다시 누르면 바꾸거나 취소)
CREATE TABLE IF NOT EXISTS votes (
  user_id    INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  bill_id    TEXT NOT NULL REFERENCES bills(bill_id) ON DELETE CASCADE,
  choice     TEXT NOT NULL CHECK (choice IN ('agree','disagree')),
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  PRIMARY KEY (user_id, bill_id)
);

-- 곧 시행되는 법령: AI가 구글 검색(정부 발표·법령정보)으로 찾아 정리. 출처가 있는 것만 저장
CREATE TABLE IF NOT EXISTS upcoming_laws (
  id             TEXT PRIMARY KEY,
  law            TEXT NOT NULL,
  effective_date TEXT NOT NULL,
  headline       TEXT NOT NULL,
  change         TEXT NOT NULL,
  example        TEXT,
  who            TEXT,            -- JSON 배열
  penalty        TEXT,
  sources        TEXT NOT NULL,   -- JSON [{title, uri}]
  model          TEXT,
  updated_at     TEXT NOT NULL
);

-- 시연용 예시 투표 수 (seed:demo가 넣고 --clear로 지움). 화면에 "예시 데이터 포함"으로 표시
CREATE TABLE IF NOT EXISTS demo_votes (
  bill_id  TEXT PRIMARY KEY REFERENCES bills(bill_id) ON DELETE CASCADE,
  agree    INTEGER NOT NULL,
  disagree INTEGER NOT NULL
);
