import "server-only";
import { db } from "./db";
import type { Bill } from "./bill";
import { CATEGORIES } from "./laws";

export type FeedBill = Bill & { likes: number; comments: number; votes: number; agree: number; demo: number; my_vote: string | null; liked: number; followed: number };

const FEED_SELECT = `
  SELECT b.*,
    (SELECT count(*) FROM likes l WHERE l.bill_id = b.bill_id) AS likes,
    (SELECT count(*) FROM comments c WHERE c.bill_id = b.bill_id) AS comments,
    (SELECT count(*) FROM votes v WHERE v.bill_id = b.bill_id)
      + COALESCE((SELECT d.agree + d.disagree FROM demo_votes d WHERE d.bill_id = b.bill_id), 0) AS votes,
    (SELECT count(*) FROM votes v WHERE v.bill_id = b.bill_id AND v.choice = 'agree')
      + COALESCE((SELECT d.agree FROM demo_votes d WHERE d.bill_id = b.bill_id), 0) AS agree,
    EXISTS(SELECT 1 FROM demo_votes d WHERE d.bill_id = b.bill_id) AS demo,
    (SELECT choice FROM votes v WHERE v.bill_id = b.bill_id AND v.user_id = :uid) AS my_vote,
    EXISTS(SELECT 1 FROM likes l WHERE l.bill_id = b.bill_id AND l.user_id = :uid) AS liked,
    EXISTS(SELECT 1 FROM follows f WHERE f.bill_id = b.bill_id AND f.user_id = :uid) AS followed
  FROM bills b`;

export type Tab = "all" | "mine" | "latest" | "issue";

export function feed(opts: { tab: Tab; uid: number | null; category?: string; limit?: number }): FeedBill[] {
  const uid = opts.uid ?? -1;
  const limit = opts.limit ?? 30;
  const where: string[] = [];
  const params: Record<string, string | number> = { uid, limit };
  if (opts.category) {
    where.push("b.category = :category");
    params.category = opts.category;
  }
  if (opts.tab === "mine") where.push("b.category IN (SELECT category FROM interests WHERE user_id = :uid)");
  if (opts.tab === "latest") where.push("b.status IN ('발의','위원회 심사','본회의 심의')");
  const order =
    opts.tab === "issue"
      ? "ORDER BY (likes + votes + comments * 2) DESC, b.proposed_at DESC"
      : opts.tab === "all"
        ? // 전체: 같은 법이 연달아 나오지 않도록 법별 최신 1건을 먼저
          "ORDER BY (SELECT count(*) FROM bills b2 WHERE b2.law_name = b.law_name AND b2.proposed_at > b.proposed_at) ASC, b.proposed_at DESC"
          : "ORDER BY b.proposed_at DESC";
  const sql = `${FEED_SELECT} ${where.length ? "WHERE " + where.join(" AND ") : ""} ${order} LIMIT :limit`;
  return db.prepare(sql).all(params) as FeedBill[];
}

export function getBill(id: string, uid: number | null): FeedBill | undefined {
  return db.prepare(`${FEED_SELECT} WHERE b.bill_id = :id`).get({ id, uid: uid ?? -1 }) as FeedBill | undefined;
}

export function relatedBills(b: Bill): Bill[] {
  return db
    .prepare("SELECT * FROM bills WHERE law_name = ? AND bill_id != ? ORDER BY proposed_at DESC LIMIT 5")
    .all(b.law_name, b.bill_id) as Bill[];
}

export type Comment = { id: number; body: string; stance: string; created_at: string; nickname: string; user_id: number };

export function commentsOf(billId: string): Comment[] {
  return db
    .prepare(
      `SELECT c.id, c.body, c.stance, c.created_at, c.user_id, u.nickname FROM comments c
       JOIN users u ON u.id = c.user_id WHERE c.bill_id = ? ORDER BY c.created_at DESC`,
    )
    .all(billId) as Comment[];
}

export function searchBills(q: string, uid: number | null): FeedBill[] {
  const like = `%${q.replace(/\s/g, "%")}%`;
  return db
    .prepare(`${FEED_SELECT} WHERE b.name LIKE :like OR b.law_name LIKE :like OR b.category LIKE :like ORDER BY b.proposed_at DESC LIMIT 50`)
    .all({ like, uid: uid ?? -1 }) as FeedBill[];
}

/** 검색어를 주제로 묶는다: 법 이름에 맞으면 법 이름으로, 아니면 검색어 그대로 */
export function topicOf(q: string): string {
  const compact = q.replace(/\s/g, "");
  const row = db
    .prepare("SELECT law_name FROM bills WHERE replace(law_name,' ','') LIKE ? ORDER BY length(law_name) LIMIT 1")
    .get(`%${compact}%`) as { law_name: string } | undefined;
  return row?.law_name ?? q.trim();
}

export function logSearch(q: string, uid: number | null) {
  const topic = topicOf(q);
  // 같은 사람이 같은 주제를 1시간 안에 다시 검색하면 한 번으로 센다
  if (uid) {
    const dup = db
      .prepare("SELECT 1 FROM searches WHERE user_id = ? AND topic = ? AND created_at > datetime('now','-1 hour')")
      .get(uid, topic);
    if (dup) return;
  }
  db.prepare("INSERT INTO searches (topic, user_id) VALUES (?, ?)").run(topic, uid);
}

export const MIN_SEARCHES = 10;

export type RankItem = { topic: string; count: number; change: number | null; category: string | null };

/** 최근 7일 검색 순위. change: 지난주 대비 순위 변화 (+는 상승, null은 신규) */
export function weeklyRanking(limit = 5): { items: RankItem[]; total: number } {
  const rank = (from: string, to: string) =>
    db
      .prepare(
        `SELECT topic, count(*) AS count FROM searches
         WHERE created_at > datetime('now', ?) AND created_at <= datetime('now', ?)
         GROUP BY topic ORDER BY count DESC, topic LIMIT 50`,
      )
      .all(from, to) as { topic: string; count: number }[];
  const now = rank("-7 days", "+0 days");
  const prev = rank("-14 days", "-7 days");
  const total = now.reduce((s, r) => s + r.count, 0);
  const catOf = db.prepare("SELECT category FROM bills WHERE law_name = ? LIMIT 1");
  const items = now.slice(0, limit).map((r, i) => {
    const before = prev.findIndex((p) => p.topic === r.topic);
    const cat = catOf.get(r.topic) as { category: string } | undefined;
    return { topic: r.topic, count: r.count, change: before < 0 ? null : before - i, category: cat?.category ?? null };
  });
  return { items, total };
}

export function interestsOf(uid: number): string[] {
  return (db.prepare("SELECT category FROM interests WHERE user_id = ?").all(uid) as { category: string }[]).map((r) => r.category);
}

export function unreadCount(uid: number): number {
  return (db.prepare("SELECT count(*) AS n FROM notifications WHERE user_id = ? AND is_read = 0").get(uid) as { n: number }).n;
}

export type Notice = { id: number; bill_id: string; message: string; is_read: number; created_at: string };

export function notificationsOf(uid: number): Notice[] {
  return db.prepare("SELECT * FROM notifications WHERE user_id = ? ORDER BY created_at DESC LIMIT 50").all(uid) as Notice[];
}

export function followedBills(uid: number): FeedBill[] {
  return db
    .prepare(`${FEED_SELECT} WHERE b.bill_id IN (SELECT bill_id FROM follows WHERE user_id = :uid) ORDER BY b.proposed_at DESC`)
    .all({ uid }) as FeedBill[];
}

export function lastSync(): string | null {
  return (db.prepare("SELECT max(updated_at) AS t FROM bills").get() as { t: string | null }).t;
}

export { CATEGORIES };

export type IssueRow = {
  topic: string;
  article_count: number;
  title: string | null;
  summary: string | null;
  ai: string | null;
  ai_model: string | null;
  updated_at: string;
  image_title?: string | null; // 썸네일을 만든 제목 (있으면 썸네일 있음)
};
export type IssueArticle = { link: string; title: string; description: string; source: string; published_at: string };
export type IssuePrecedent = { case_no: string; case_name: string; court: string; decided_at: string; link: string };

export function issues(): IssueRow[] {
  return db.prepare("SELECT * FROM issues ORDER BY article_count DESC").all() as IssueRow[];
}

export function getIssue(topic: string): IssueRow | undefined {
  return db.prepare("SELECT * FROM issues WHERE topic = ?").get(topic) as IssueRow | undefined;
}

export function issueArticles(topic: string, limit = 30): IssueArticle[] {
  return db.prepare("SELECT * FROM issue_articles WHERE topic = ? ORDER BY published_at DESC LIMIT ?").all(topic, limit) as IssueArticle[];
}

export function issuePrecedents(topic: string): IssuePrecedent[] {
  return db.prepare("SELECT * FROM issue_precedents WHERE topic = ? ORDER BY decided_at DESC").all(topic) as IssuePrecedent[];
}

/** 참여(투표+의견)가 많은 법안. 아직 참여가 없으면 최신 법안 */
export function mostDiscussed(limit: number, uid: number | null): FeedBill[] {
  return db
    .prepare(`${FEED_SELECT} ORDER BY (votes + comments * 2) DESC, b.proposed_at DESC LIMIT :limit`)
    .all({ uid: uid ?? -1, limit }) as FeedBill[];
}

export type UpcomingLaw = {
  id: string;
  law: string;
  effective_date: string;
  headline: string;
  change: string;
  example: string | null;
  who: string;
  penalty: string | null;
  sources: string;
  model: string | null;
  updated_at: string;
};

/** 오늘(한국 시간) 이후 시행되는 법령, 가까운 순 */
export function upcomingLaws(limit = 50): UpcomingLaw[] {
  return db
    .prepare("SELECT * FROM upcoming_laws WHERE effective_date >= date('now', '+9 hours') ORDER BY effective_date, law LIMIT ?")
    .all(limit) as UpcomingLaw[];
}

export function getUpcoming(id: string): UpcomingLaw | undefined {
  return db.prepare("SELECT * FROM upcoming_laws WHERE id = ?").get(id) as UpcomingLaw | undefined;
}

/** 시행일까지 남은 날 (한국 시간 기준) */
export function daysUntil(date: string): number {
  const today = new Date(Date.now() + 9 * 3600_000).toISOString().slice(0, 10);
  return Math.round((Date.parse(date) - Date.parse(today)) / 86400_000);
}
