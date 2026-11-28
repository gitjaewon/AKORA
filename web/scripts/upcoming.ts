// 한 달 안에 시행되는 법령을 AI가 구글 검색으로 찾아 정리한다.  실행: npm run upcoming
// 법제처 API(시행일) 승인 전까지 쓰는 방법. 검색 근거(출처)가 있는 항목만 저장한다.
import { createHash } from "node:crypto";
import { openDb } from "../src/lib/db.ts";
import { generateGrounded, type Source } from "../src/lib/ai.ts";

const kst = (d: Date) => new Date(d.getTime() + 9 * 3600_000).toISOString().slice(0, 10);
const today = kst(new Date());
const until = kst(new Date(Date.now() + 31 * 86400_000));

type Item = {
  law: string;
  effective_date: string;
  headline: string;
  change: string;
  example: string;
  who: string[];
  penalty: string;
  sources: string[]; // 근거가 된 사이트 도메인
};

const SYSTEM = `너는 법률 SNS 'AKORA'의 편집자야. 반드시 구글 검색으로 정부 발표(korea.kr, 각 부처 누리집), 국가법령정보센터(law.go.kr), 언론 기사를 찾아 확인한 내용만 쓴다.
- 검색 결과에서 시행일과 내용을 확인하지 못한 법령은 넣지 않는다. 기억에 의존하지 않는다.
- 과태료·벌칙(penalty)은 검색 결과에 금액이나 처분이 나온 경우에만 쓰고, 확인하지 못하면 빈 문자열로 둔다.
- example은 시민이 겪을 수 있는 상황을 1~2문장으로 든 예시다. "예를 들어"로 시작한다. 법이 정한 내용을 벗어나지 않는다.
- 쉬운 한국어 존댓말 "~해요"체로 쓴다. 실존 개인의 이름은 쓰지 않는다.`;

function prompt() {
  return `오늘은 ${today}이야. ${today}부터 ${until} 사이에 시행되는 대한민국 법령(법률·시행령·시행규칙) 변경 사항 중 시민 생활에 영향이 큰 것을 검색해서 최대 8개 찾아줘.
결과는 아래 형식의 JSON 배열만 출력해. 설명 문장이나 코드 블록 표시는 쓰지 마.
[{"law": "법령명", "effective_date": "YYYY-MM-DD", "headline": "무엇이 바뀌는지 20자 안쪽 제목", "change": "바뀌는 내용 2~3문장", "example": "예를 들어 ...", "who": ["영향받는 사람"], "penalty": "과태료·벌칙 (확인된 경우만)", "sources": ["근거 사이트 도메인"]}]`;
}

function parse(text: string): Item[] {
  const start = text.indexOf("[");
  const end = text.lastIndexOf("]");
  if (start < 0 || end < start) return [];
  try {
    return JSON.parse(text.slice(start, end + 1)) as Item[];
  } catch {
    return [];
  }
}

async function main() {
  console.log(`곧 시행되는 법령 검색: ${today} ~ ${until}`);
  const res = await generateGrounded(prompt(), SYSTEM);
  if (!res) {
    console.log("AI 검색 실패: 기존 데이터를 유지합니다.");
    return;
  }
  const items = parse(res.text);
  // 항목별 출처: 답변에서 그 항목이 차지하는 구간에 걸친 근거(groundingSupports)만 모은다.
  // 근거 구간을 찾지 못하면 항목이 적어 낸 사이트 도메인과 같은 검색 결과로 대신한다.
  const spans = items.map((it) => {
    const start = res.text.indexOf(`"${it.law}"`);
    return start;
  });
  const valid = items
    .map((it, i) => {
      const start = spans[i];
      const end = spans.slice(i + 1).find((x) => x > start) ?? res.text.length;
      const idx = new Set<number>();
      if (start >= 0) {
        for (const sp of res.supports) {
          const at = sp.text ? res.text.indexOf(sp.text) : -1;
          if (at >= start && at < end) sp.sourceIndexes.forEach((n) => idx.add(n));
        }
      }
      let matched: Source[] = [...idx].map((n) => res.sources[n]).filter((x) => x?.uri);
      if (matched.length === 0) {
        const domains = (it.sources ?? []).map((d) => d.replace(/^https?:\/\//, "").replace(/^www\./, "").split("/")[0]);
        matched = res.sources.filter((s) => s.uri && domains.some((d) => d && (s.title.includes(d) || d.includes(s.title)))).slice(0, 3);
      }
      // 같은 링크는 한 번만
      matched = matched.filter((s, k, arr) => arr.findIndex((x) => x.uri === s.uri) === k);
      return { ...it, matched };
    })
    .filter((it) => it.law && /^\d{4}-\d{2}-\d{2}$/.test(it.effective_date) && it.effective_date >= today && it.effective_date <= until && it.matched.length > 0);

  console.log(`AI가 찾은 ${items.length}건 중 검증 통과 ${valid.length}건 (${res.model}, 검색 출처 ${res.sources.length}개)`);
  if (valid.length === 0) {
    console.log("검증을 통과한 항목이 없어 기존 데이터를 유지합니다.");
    return;
  }

  const db = openDb();
  const ins = db.prepare(`INSERT INTO upcoming_laws (id, law, effective_date, headline, change, example, who, penalty, sources, model, updated_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, datetime('now'))`);
  db.exec("BEGIN");
  db.prepare("DELETE FROM upcoming_laws").run();
  for (const it of valid) {
    const id = createHash("sha1").update(`${it.law}|${it.effective_date}`).digest("hex").slice(0, 12);
    ins.run(id, it.law, it.effective_date, it.headline || it.law, it.change, it.example || null, JSON.stringify(it.who ?? []), it.penalty || null, JSON.stringify(it.matched), res.model);
    console.log(`  ${it.effective_date}  ${it.law} — ${it.headline}`);
  }
  db.exec("COMMIT");
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
