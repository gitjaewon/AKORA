// 열린국회정보에서 법안을 받아 DB에 넣는다.  실행: npm run sync
// 키가 없으면 요청 하나에 5건만 오므로, 최신 목록과 관심 많은 법 이름별로 나눠 받는다.
import { openDb } from "../src/lib/db.ts";
import { categoryOf, lawNameOf } from "../src/lib/laws.ts";

const BASE = "https://open.assembly.go.kr/portal/openapi";
const KEY = process.env.ASSEMBLY_API_KEY ?? "";
const SIZE = KEY ? 100 : 5;

// 시연용으로 법 이름별 최신 법안을 함께 받는다
const WATCH = ["근로기준법", "주택임대차보호법", "국민연금법", "도로교통법", "저작권법", "최저임금법", "소득세법", "개인정보 보호법", "고등교육법", "전세사기피해자"];

type Row = Record<string, string | null>;

async function call(code: string, params: Record<string, string | number>): Promise<Row[]> {
  const q = new URLSearchParams({ Type: "json", pIndex: "1", pSize: String(SIZE), AGE: "22", ...Object.fromEntries(Object.entries(params).map(([k, v]) => [k, String(v)])) });
  if (KEY) q.set("KEY", KEY);
  const res = await fetch(`${BASE}/${code}?${q}`, { headers: { "User-Agent": "Mozilla/5.0" } });
  const data = await res.json();
  if (!data[code]) {
    if (data.RESULT?.CODE === "INFO-200") return [];
    throw new Error(`${code}: ${data.RESULT?.CODE} ${data.RESULT?.MESSAGE}`);
  }
  return data[code][1].row ?? [];
}

function statusOf(r: Row): string {
  if (r.PROC_RESULT_CD) return r.PROC_RESULT_CD;
  if (r.LAW_SUBMIT_DT || r.CMT_PROC_DT || r.COMMITTEE_PROC_DT) return "본회의 심의";
  if (r.COMMITTEE_DT) return "위원회 심사";
  return "발의";
}

async function main() {
  const rows: Row[] = [];
  rows.push(...(await call("TVBPMBILL11", {})));          // 최신 접수
  rows.push(...(await call("nzpltgfqabtcpsmai", {})));    // 최근 처리
  for (const name of WATCH) rows.push(...(await call("TVBPMBILL11", { BILL_NAME: name })));

  const db = openDb();
  const get = db.prepare("SELECT status FROM bills WHERE bill_id = ?");
  const upsert = db.prepare(`
    INSERT INTO bills (bill_id, bill_no, name, law_name, proposer, proposer_kind, committee, proposed_at,
                       status, decided_at, link, category, updated_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, datetime('now'))
    ON CONFLICT(bill_id) DO UPDATE SET
      committee = excluded.committee, status = CASE WHEN bills.status = '공포' THEN bills.status ELSE excluded.status END,
      decided_at = excluded.decided_at, updated_at = excluded.updated_at`);
  const notify = db.prepare(`
    INSERT INTO notifications (user_id, bill_id, message)
    SELECT user_id, ?, ? FROM follows WHERE bill_id = ?`);

  let added = 0, changed = 0;
  const seen = new Set<string>();
  for (const r of rows) {
    const id = r.BILL_ID!;
    if (seen.has(id)) continue;
    seen.add(id);
    const name = r.BILL_NAME!;
    const law = lawNameOf(name);
    const status = statusOf(r);
    const before = get.get(id) as { status: string } | undefined;
    upsert.run(id, r.BILL_NO!, name, law, r.PROPOSER, r.PROPOSER_KIND, r.CURR_COMMITTEE, r.PROPOSE_DT,
      status, r.PROC_DT, r.LINK_URL, categoryOf(law, r.CURR_COMMITTEE));
    if (!before) added++;
    else if (before.status !== status && before.status !== "공포") {
      changed++;
      notify.run(id, `관심 법안 '${law}' 상태가 '${before.status}'에서 '${status}'(으)로 바뀌었어요.`, id);
    }
  }

  // 가결된 법안은 공포 여부를 확인한다
  const passed = db.prepare("SELECT bill_id, law_name FROM bills WHERE status IN ('원안가결','수정가결')").all() as { bill_id: string; law_name: string }[];
  const setProm = db.prepare("UPDATE bills SET status = '공포', promulgated_at = ?, prom_no = ? WHERE bill_id = ?");
  for (const b of passed) {
    const [d] = await call("BILLINFODETAIL", { BILL_ID: b.bill_id });
    if (d?.PROM_DT) {
      setProm.run(d.PROM_DT, d.PROM_NO, b.bill_id);
      notify.run(b.bill_id, `관심 법안 '${b.law_name}'이(가) ${d.PROM_DT}에 공포됐어요.`, b.bill_id);
      changed++;
    }
  }

  const total = (db.prepare("SELECT count(*) AS n FROM bills").get() as { n: number }).n;
  console.log(`새 법안 ${added}건, 상태 변경 ${changed}건, 전체 ${total}건${KEY ? "" : " (인증키 없음: 요청당 5건)"}`);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
