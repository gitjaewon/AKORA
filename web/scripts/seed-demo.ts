// 시연용 데이터: 검색 기록(인기 검색 순위)과 법안별 예시 투표 수. 실제 이용자 데이터가 아니므로 시연 뒤에는 지울 것.
//   넣기: npm run seed:demo        지우기: npm run seed:demo -- --clear
// 시연용 기록은 user_id = 0 으로 표시해서 실제 기록과 구분한다.
import { randomBytes, scryptSync } from "node:crypto";
import { openDb } from "../src/lib/db.ts";

const db = openDb();
db.prepare("DELETE FROM searches WHERE user_id = 0").run();
db.prepare("DELETE FROM demo_votes").run();
// 시연용 계정 (아이디 test1234 / 비밀번호 test1234). 로컬 시연 전용이라 공개 서버에서는 DEMO_SEED를 끌 것
const DEMO_EMAIL = "test1234@akora.kr";

if (process.argv.includes("--clear")) {
  db.prepare("DELETE FROM users WHERE email = ?").run(DEMO_EMAIL); // 이 계정의 투표·의견도 함께 지워짐
  console.log("시연용 계정, 검색 기록, 예시 투표를 지웠어요.");
} else {
  // [주제, 이번 주 횟수, 지난주 횟수]
  const plan: [string, number, number][] = [
    ["근로기준법", 42, 30],
    ["국민연금법", 35, 38],
    ["주택임대차보호법", 31, 22],
    ["도로교통법", 24, 33],
    ["저작권법", 20, 9],
    ["최저임금법", 15, 12],
    ["개인정보 보호법", 11, 14],
    ["소득세법", 8, 10],
  ];
  const ins = db.prepare("INSERT INTO searches (topic, user_id, created_at) VALUES (?, 0, datetime('now', ?))");
  for (const [topic, now, prev] of plan) {
    for (let i = 0; i < now; i++) ins.run(topic, `-${(i * 37) % 160} hours`);
    for (let i = 0; i < prev; i++) ins.run(topic, `-${170 + ((i * 41) % 160)} hours`);
  }
  // 계정은 없을 때만 만든다 (시연 중 남긴 투표·의견이 재시작으로 지워지지 않게)
  if (!db.prepare("SELECT 1 FROM users WHERE email = ? OR nickname = ?").get(DEMO_EMAIL, "test1234")) {
    const salt = randomBytes(16);
    db.prepare("INSERT INTO users (email, nickname, password_hash) VALUES (?, ?, ?)").run(
      DEMO_EMAIL,
      "test1234",
      `${salt.toString("hex")}:${scryptSync("test1234", salt, 64).toString("hex")}`,
    );
  }

  // 법안별 예시 투표: 법안 번호로 정해지는 값이라 다시 넣어도 같은 숫자가 나온다
  const bills = db.prepare("SELECT bill_id, bill_no FROM bills").all() as { bill_id: string; bill_no: string }[];
  const insVote = db.prepare("INSERT INTO demo_votes (bill_id, agree, disagree) VALUES (?, ?, ?)");
  for (const b of bills) {
    const n = Number(b.bill_no) || 1;
    const total = 30 + ((n * 7919) % 420); // 30~449명
    const ratio = 0.25 + (((n * 104729) % 56) / 100); // 찬성 25~80%
    const agree = Math.round(total * ratio);
    insVote.run(b.bill_id, agree, total - agree);
  }
  console.log(`시연용 계정(test1234), 검색 기록, 법안 ${bills.length}건의 예시 투표를 넣었어요. 시연 뒤에는 npm run seed:demo -- --clear 로 지워 주세요.`);
}
