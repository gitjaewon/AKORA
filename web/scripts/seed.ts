// 시연용 콘텐츠 시드. 저장소에 올려 두고, 빈 DB로 처음 시작할 때 채운다.
//   내보내기: node scripts/seed.ts export [DB 경로]   → seed/content.json, seed/issue-images/
//   가져오기: node scripts/seed.ts import             → 비어 있는 테이블만 채운다 (기존 데이터는 건드리지 않음)
// 가입자·세션·댓글·투표·검색 기록 같은 개인 데이터는 내보내지 않는다.
import { DatabaseSync } from "node:sqlite";
import { copyFileSync, existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { openDb } from "../src/lib/db.ts";

const SEED_DIR = path.join(process.cwd(), "seed");
const SEED_FILE = path.join(SEED_DIR, "content.json");
const SEED_IMAGES = path.join(SEED_DIR, "issue-images");
const DATA_IMAGES = path.join(process.cwd(), "data", "issue-images");

// 콘텐츠 테이블만. 기사 목록은 상세 화면에 보이는 만큼(이슈당 30건)만
const TABLES: Record<string, string> = {
  bills: "SELECT * FROM bills",
  upcoming_laws: "SELECT * FROM upcoming_laws",
  issues: "SELECT * FROM issues",
  issue_articles: `SELECT link, topic, title, description, source, published_at FROM (
      SELECT *, row_number() OVER (PARTITION BY topic ORDER BY published_at DESC) AS rn FROM issue_articles) WHERE rn <= 30`,
  issue_precedents: "SELECT * FROM issue_precedents",
};

type Row = Record<string, string | number | null>;

function exportSeed(dbPath: string) {
  const db = new DatabaseSync(dbPath, { readOnly: true });
  const content: Record<string, Row[]> = {};
  for (const [table, sql] of Object.entries(TABLES)) content[table] = db.prepare(sql).all() as Row[];
  mkdirSync(SEED_IMAGES, { recursive: true });
  writeFileSync(SEED_FILE, JSON.stringify({ exported_at: new Date().toISOString(), ...content }, null, 1));
  const imgSrc = path.join(path.dirname(dbPath), "issue-images");
  let images = 0;
  if (existsSync(imgSrc)) {
    for (const f of readdirSync(imgSrc)) {
      copyFileSync(path.join(imgSrc, f), path.join(SEED_IMAGES, f));
      images++;
    }
  }
  console.log(Object.entries(content).map(([t, r]) => `${t} ${r.length}`).join(", ") + `, 이미지 ${images}장`);
}

function importSeed() {
  if (!existsSync(SEED_FILE)) return console.log("시드 파일이 없어 건너뜁니다.");
  const seed = JSON.parse(readFileSync(SEED_FILE, "utf8")) as Record<string, Row[]>;
  const db = openDb();
  // 시드에 있는 열이 아직 없으면 추가 (스크립트가 나중에 붙이는 열)
  for (const [table, col] of [["issues", "ai_at"], ["issues", "image_title"]]) {
    try {
      db.exec(`ALTER TABLE ${table} ADD COLUMN ${col} TEXT`);
    } catch {
      /* 이미 있음 */
    }
  }
  const filled: string[] = [];
  for (const table of Object.keys(TABLES)) {
    const rows = seed[table] ?? [];
    const count = (db.prepare(`SELECT count(*) AS n FROM ${table}`).get() as { n: number }).n;
    if (count > 0 || rows.length === 0) continue;
    const cols = Object.keys(rows[0]);
    const ins = db.prepare(`INSERT OR IGNORE INTO ${table} (${cols.join(",")}) VALUES (${cols.map(() => "?").join(",")})`);
    db.exec("BEGIN");
    for (const r of rows) ins.run(...cols.map((c) => r[c]));
    db.exec("COMMIT");
    filled.push(`${table} ${rows.length}`);
  }
  if (existsSync(SEED_IMAGES)) {
    mkdirSync(DATA_IMAGES, { recursive: true });
    for (const f of readdirSync(SEED_IMAGES)) {
      const dest = path.join(DATA_IMAGES, f);
      if (!existsSync(dest)) copyFileSync(path.join(SEED_IMAGES, f), dest);
    }
  }
  console.log(filled.length ? `시드 데이터로 채움: ${filled.join(", ")}` : "이미 데이터가 있어 시드는 건너뜁니다.");
}

const [mode, dbPath] = process.argv.slice(2);
if (mode === "export") exportSeed(dbPath ?? path.join(process.cwd(), "data", "akora.db"));
else if (mode === "import") importSeed();
else console.log("사용법: node scripts/seed.ts export [DB 경로] | import");
