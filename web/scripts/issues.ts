// 최근 7일 뉴스로 이슈를 만든다.  실행: npm run issues
// 1) 네이버 뉴스 검색으로 사건 유형별 기사 수집
// 2) 기사가 많은 유형부터 AI(Gemini)가 중립적으로 정리하고 관련 조문을 고른다
// 3) 법제처 OC가 있으면 비슷한 사건의 판례 목록을 붙인다
import { openDb } from "../src/lib/db.ts";
import { ISSUE_TOPICS, type IssueTopic } from "../src/lib/issueTopics.ts";
import { mkdirSync, writeFileSync, existsSync } from "node:fs";
import path from "node:path";
import sharp from "sharp";
import { aiEnabled, generateImage, generateJson } from "../src/lib/ai.ts";

const NAVER_ID = process.env.NAVER_CLIENT_ID ?? "";
const NAVER_SECRET = process.env.NAVER_CLIENT_SECRET ?? "";
const LAW_OC = process.env.LAW_OC ?? "";
const DAYS = 7;
const MIN_ARTICLES = 3;
const MAX_AI_ISSUES = 12;
const AI_REFRESH_HOURS = 12;
const FORCE = process.argv.includes("--force"); // 기존 AI 정리를 모두 다시 만든다
export const IMAGE_DIR = path.join(process.cwd(), "data", "issue-images");

/** 이슈 제목으로 썸네일을 만든다. 실존 인물로 오해받지 않도록 사람·얼굴 없는 일러스트로 */
function imagePrompt(title: string, label: string) {
  return `Flat editorial illustration for a Korean news explainer titled "${title}" (topic: ${label}).
Use symbolic objects and places only. Navy (#102343) and white palette with one muted accent color, clean and minimal.
Strictly no people, no faces, no silhouettes of identifiable persons. Absolutely no text, letters, words or numbers anywhere in the image, and no logos.
No weapons, nooses, gallows, blood, injuries, drugs being used, or violent scenes. Keep a calm, neutral, informative tone. Wide 16:9 composition.`;
}

type Article = { link: string; title: string; description: string; source: string; published_at: string };

const clean = (s: string) =>
  s
    .replace(/<[^>]+>/g, "")
    .replace(/&quot;/g, '"')
    .replace(/&apos;|&#39;/g, "'")
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .trim();

async function naverNews(query: string): Promise<Article[]> {
  const url = `https://openapi.naver.com/v1/search/news.json?${new URLSearchParams({ query, display: "100", sort: "date" })}`;
  const res = await fetch(url, { headers: { "X-Naver-Client-Id": NAVER_ID, "X-Naver-Client-Secret": NAVER_SECRET } });
  if (!res.ok) throw new Error(`네이버 ${res.status}: ${(await res.text()).slice(0, 150)}`);
  const data = (await res.json()) as { items: { title: string; originallink: string; link: string; description: string; pubDate: string }[] };
  const since = Date.now() - DAYS * 86400_000;
  return data.items
    .map((it) => ({
      link: it.originallink || it.link,
      title: clean(it.title),
      description: clean(it.description),
      source: new URL(it.originallink || it.link).hostname.replace(/^www\./, ""),
      published_at: new Date(it.pubDate).toISOString(),
    }))
    .filter((a) => Date.parse(a.published_at) >= since);
}

/** 구글 뉴스 RSS 검색 (키 없음). 기사 요약은 없고 제목·언론사·날짜·링크만 온다. */
async function googleNews(query: string): Promise<Article[]> {
  const url = `https://news.google.com/rss/search?${new URLSearchParams({ q: `${query} when:${DAYS}d`, hl: "ko", gl: "KR", ceid: "KR:ko" })}`;
  const res = await fetch(url, { headers: { "User-Agent": "Mozilla/5.0" } });
  if (!res.ok) throw new Error(`구글 뉴스 ${res.status}`);
  const xml = await res.text();
  const since = Date.now() - DAYS * 86400_000;
  const tag = (block: string, name: string) => block.match(new RegExp(`<${name}(?:\\s[^>]*)?>([\\s\\S]*?)</${name}>`))?.[1] ?? "";
  return [...xml.matchAll(/<item>([\s\S]*?)<\/item>/g)]
    .map(([, it]) => {
      const source = clean(tag(it, "source"));
      // 제목 끝의 " - 언론사"를 뗀다
      const title = clean(tag(it, "title")).replace(new RegExp(`\\s+-\\s+${source.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}$`), "");
      return { link: clean(tag(it, "link")), title, description: "", source, published_at: new Date(tag(it, "pubDate")).toISOString() };
    })
    .filter((a) => a.link && Date.parse(a.published_at) >= since);
}

const fetchNews = (q: string) => (NAVER_ID && NAVER_SECRET ? naverNews(q) : googleNews(q));
const NEWS_SOURCE = NAVER_ID && NAVER_SECRET ? "naver" : "google";

type AiIssue = { title: string; summary: string; questions: { q: string; a: string }[]; law_points: { index: number; why: string }[] };

const SCHEMA = {
  type: "object",
  properties: {
    title: { type: "string", description: "이슈 제목. 15~30자. 특정 개인의 이름을 넣지 않는다." },
    summary: { type: "string", description: "기사들이 전하는 상황을 2~3문장으로. '보도에 따르면'처럼 출처를 밝힌다." },
    questions: {
      type: "array",
      description: "사람들이 이 이슈를 보고 궁금해할 법적 질문 2~3개와, 법 조문에 근거한 일반적인 답",
      items: { type: "object", properties: { q: { type: "string" }, a: { type: "string" } }, required: ["q", "a"] },
    },
    law_points: {
      type: "array",
      description: "주어진 조문 목록 중 이 이슈와 관련 있는 것. index는 목록 번호.",
      items: { type: "object", properties: { index: { type: "integer" }, why: { type: "string", description: "이 조문이 왜 관련 있는지 한 문장" } }, required: ["index", "why"] },
    },
  },
  required: ["title", "summary", "questions", "law_points"],
};

const SYSTEM = `너는 법률 SNS 'AKORA'의 편집자야. 최근 뉴스 제목과 요약을 보고, 일반 시민이 이해하기 쉽게 이슈를 정리해.
반드시 지킬 것:
- 특정인이 유죄인지, 형량이 얼마일지 판단하거나 예측하지 않는다. 수사·재판 중인 사람은 확정판결 전까지 무죄로 추정된다.
- 개인의 실명은 쓰지 않는다. "한 배우", "한 임대인"처럼 쓴다.
- 기사에 없는 사실을 만들지 않는다. 기사 내용은 "보도에 따르면"처럼 출처를 밝힌다.
- 법 설명은 주어진 조문 목록 안에서만 하고, 조문 번호를 새로 만들지 않는다.
- 질문의 답은 조문이 무엇을 금지하거나 보장하는지, 피해를 입었을 때 무엇을 할 수 있는지를 구체적으로 2~3문장으로 설명한다. 내용 없이 "조문에서 확인하세요"로만 답하지 않는다.
- 다만 처벌 수위, 기간, 금액, 효력이 생기는 시점(예: "다음 날부터") 같은 숫자와 세부 요건은 확실할 때만 쓴다. 틀린 세부 요건은 시민에게 실제 피해를 준다.
- 법 설명에는 "보도에 따르면"을 붙이지 않는다. "보도에 따르면"은 사건 내용에만 쓴다.
- 사건의 자극적인 세부 묘사는 줄이고, 법적으로 무엇이 쟁점인지에 집중한다.
- 모든 문장을 쉬운 한국어 존댓말 "~해요"체로 쓴다. "~다", "~습니다"로 끝내지 않는다.`;

async function summarize(topic: IssueTopic, articles: Article[]) {
  const laws = topic.laws.map((l, i) => `${i}. ${l.law}${l.article ? ` ${l.article}` : ""} (${l.title})`).join("\n");
  const news = articles
    .slice(0, 25)
    .map((a) => `- [${a.published_at.slice(0, 10)}] ${a.title}${a.description ? ` — ${a.description}` : ""} (${a.source})`)
    .join("\n");
  const prompt = `이슈 유형: ${topic.label}\n\n관련 조문 목록:\n${laws}\n\n최근 ${DAYS}일 기사 (${articles.length}건 중 최신 25건):\n${news}`;
  return generateJson<AiIssue>(prompt, SCHEMA, SYSTEM);
}

type Prec = { case_no: string; case_name: string; court: string; decided_at: string; link: string };

async function precedents(query: string): Promise<Prec[]> {
  if (!LAW_OC) return [];
  const url = `https://www.law.go.kr/DRF/lawSearch.do?${new URLSearchParams({ OC: LAW_OC, target: "prec", type: "JSON", query, display: "5", sort: "ddes" })}`;
  const res = await fetch(url, { headers: { "User-Agent": "Mozilla/5.0" } });
  const data = await res.json();
  if (data.result && data.msg) throw new Error(`법제처: ${data.result} ${data.msg}`);
  const list = data.PrecSearch?.prec ?? [];
  return (Array.isArray(list) ? list : [list]).map((p: Record<string, string>) => ({
    case_no: p["사건번호"],
    case_name: p["사건명"],
    court: p["법원명"],
    decided_at: p["선고일자"],
    link: p["판례상세링크"] ? `https://www.law.go.kr${p["판례상세링크"]}` : "",
  }));
}

async function main() {
  console.log(`뉴스 출처: ${NEWS_SOURCE === "naver" ? "네이버 검색 API" : "구글 뉴스 RSS"}`);
  const db = openDb();
  const seen = new Set<string>();
  const byTopic = new Map<string, Article[]>();

  for (const topic of ISSUE_TOPICS) {
    const list: Article[] = [];
    for (const q of topic.queries) {
      for (const a of await fetchNews(q)) {
        // 한 기사는 먼저 찾은 유형에만. 링크가 달라도 제목이 같으면 같은 기사로 본다
        const key = a.title.replace(/\s|[\[\]"'“”‘’…·.]/g, "");
        if (seen.has(a.link) || seen.has(key)) continue;
        seen.add(a.link);
        seen.add(key);
        list.push(a);
      }
    }
    list.sort((a, b) => b.published_at.localeCompare(a.published_at));
    byTopic.set(topic.id, list);
    console.log(`${topic.label.padEnd(10)} 기사 ${list.length}건`);
  }

  const insArticle = db.prepare(
    "INSERT OR REPLACE INTO issue_articles (link, topic, title, description, source, published_at) VALUES (?, ?, ?, ?, ?, ?)",
  );
  db.prepare("DELETE FROM issue_articles WHERE published_at < ?").run(new Date(Date.now() - DAYS * 86400_000).toISOString());
  const clearTopic = db.prepare("DELETE FROM issue_articles WHERE topic = ?");
  for (const [topic, list] of byTopic) {
    clearTopic.run(topic); // 매번 최신 목록으로 교체
    for (const a of list) insArticle.run(a.link, topic, a.title, a.description, a.source, a.published_at);
  }

  const ranked = ISSUE_TOPICS.filter((t) => (byTopic.get(t.id)?.length ?? 0) >= MIN_ARTICLES).sort(
    (a, b) => byTopic.get(b.id)!.length - byTopic.get(a.id)!.length,
  );

  const upsert = db.prepare(`
    INSERT INTO issues (topic, article_count, title, summary, ai, ai_model, updated_at)
    VALUES (?, ?, ?, ?, ?, ?, datetime('now'))
    ON CONFLICT(topic) DO UPDATE SET article_count = excluded.article_count,
      title = COALESCE(excluded.title, issues.title), summary = COALESCE(excluded.summary, issues.summary),
      ai = COALESCE(excluded.ai, issues.ai), ai_model = COALESCE(excluded.ai_model, issues.ai_model),
      updated_at = excluded.updated_at`);
  db.prepare(`DELETE FROM issues WHERE topic NOT IN (${ranked.map(() => "?").join(",") || "''"})`).run(...ranked.map((t) => t.id));

  // AI 정리 시각 (기존 DB에는 없는 열이라 없으면 추가)
  try {
    db.exec("ALTER TABLE issues ADD COLUMN ai_at TEXT");
  } catch {
    /* 이미 있음 */
  }
  const fresh = db.prepare(`SELECT 1 FROM issues WHERE topic = ? AND ai IS NOT NULL AND ai_at > datetime('now', '-${AI_REFRESH_HOURS} hours')`);
  const markAi = db.prepare("UPDATE issues SET ai_at = datetime('now') WHERE topic = ?");

  if (!aiEnabled()) console.log("GEMINI_API_KEY가 없어 AI 정리 없이 기사만 모읍니다.");
  for (const [i, topic] of ranked.entries()) {
    const list = byTopic.get(topic.id)!;
    let ai: Awaited<ReturnType<typeof summarize>> = null;
    // 정리가 없거나 오래된 이슈만 AI를 부른다 (무료 등급 한도 절약)
    if (i < MAX_AI_ISSUES && aiEnabled() && (FORCE || !fresh.get(topic.id))) {
      process.stdout.write(`AI 정리: ${topic.label} … `);
      ai = await summarize(topic, list);
      console.log(ai ? `완료 (${ai.model})` : "실패");
      if (ai) ai.data.law_points = ai.data.law_points.filter((p) => topic.laws[p.index]); // 목록 밖 번호 제거
    }
    upsert.run(topic.id, list.length, ai?.data.title ?? null, ai?.data.summary ?? null, ai ? JSON.stringify(ai.data) : null, ai?.model ?? null);
    if (ai) markAi.run(topic.id);

    try {
      const precs = await precedents(topic.precedentQuery);
      const ins = db.prepare("INSERT OR REPLACE INTO issue_precedents (topic, case_no, case_name, court, decided_at, link) VALUES (?, ?, ?, ?, ?, ?)");
      for (const p of precs) ins.run(topic.id, p.case_no, p.case_name, p.court, p.decided_at, p.link);
    } catch (e) {
      console.warn(`  판례 검색 실패: ${(e as Error).message}`);
    }
  }
  // 썸네일: 제목이 바뀐 이슈만 새로 만든다
  try {
    db.exec("ALTER TABLE issues ADD COLUMN image_title TEXT");
  } catch {
    /* 이미 있음 */
  }
  if (aiEnabled()) {
    mkdirSync(IMAGE_DIR, { recursive: true });
    const rows = db.prepare("SELECT topic, title, image_title FROM issues WHERE title IS NOT NULL").all() as { topic: string; title: string; image_title: string | null }[];
    const markImage = db.prepare("UPDATE issues SET image_title = ? WHERE topic = ?");
    for (const r of rows) {
      const file = path.join(IMAGE_DIR, `${r.topic}.jpg`);
      if (!FORCE && r.image_title === r.title && existsSync(file)) continue;
      const topic = ISSUE_TOPICS.find((t) => t.id === r.topic);
      process.stdout.write(`썸네일: ${topic?.label ?? r.topic} … `);
      const img = await generateImage(imagePrompt(r.title, topic?.label ?? r.topic));
      if (!img) {
        console.log("실패");
        continue;
      }
      // 웹용으로 줄이고 메타데이터 없이 저장
      writeFileSync(file, await sharp(img.data).resize(960, 540, { fit: "cover" }).jpeg({ quality: 80, mozjpeg: true }).toBuffer());
      markImage.run(r.title, r.topic);
      console.log(`완료 (${img.model})`);
    }
  }

  console.log(`이슈 ${ranked.length}개 저장 (최근 ${DAYS}일, 기사 ${MIN_ARTICLES}건 이상)`);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
