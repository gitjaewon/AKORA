// 시연용 검색 기록을 넣는다. 실제 이용자 검색이 아니므로 시연 뒤에는 지울 것.
//   넣기: npm run seed:demo        지우기: npm run seed:demo -- --clear
// 시연용 기록은 user_id = 0 으로 표시해서 실제 기록과 구분한다.
import { openDb } from "../src/lib/db.ts";

const db = openDb();
db.prepare("DELETE FROM searches WHERE user_id = 0").run();

if (process.argv.includes("--clear")) {
  console.log("시연용 검색 기록을 지웠어요.");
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
  console.log("시연용 검색 기록을 넣었어요. 시연 뒤에는 npm run seed:demo -- --clear 로 지워 주세요.");
}
