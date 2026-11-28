import { DatabaseSync } from "node:sqlite";
import { mkdirSync, readFileSync } from "node:fs";
import path from "node:path";

const DATA_DIR = path.join(process.cwd(), "data");
const SCHEMA = path.join(process.cwd(), "src", "lib", "schema.sql");

export function openDb(): DatabaseSync {
  mkdirSync(DATA_DIR, { recursive: true });
  // 여러 프로세스(빌드 작업자, 동기화 스크립트)가 동시에 열 수 있으므로 잠금을 기다린다
  const db = new DatabaseSync(path.join(DATA_DIR, "akora.db"), { timeout: 10_000 });
  db.exec(readFileSync(SCHEMA, "utf8"));
  return db;
}

// 처음 쓸 때 연다 (모듈을 불러오기만 하는 빌드 단계에서는 열지 않는다).
// 개발 서버가 모듈을 다시 불러와도 연결을 하나만 유지한다.
const g = globalThis as unknown as { __akoraDb?: DatabaseSync };
function instance(): DatabaseSync {
  return (g.__akoraDb ??= openDb());
}

export const db = new Proxy({} as DatabaseSync, {
  get(_, key) {
    const real = instance();
    const value = Reflect.get(real, key);
    return typeof value === "function" ? value.bind(real) : value;
  },
});
