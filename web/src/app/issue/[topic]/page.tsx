import Link from "next/link";
import { notFound } from "next/navigation";
import { ExternalLink, Gavel, Info, Newspaper, Scale, Sparkles } from "lucide-react";
import { getIssue, issueArticles, issuePrecedents } from "@/lib/queries";
import { lawUrl, precedentSearchUrl, topicById } from "@/lib/issueTopics";
import { timeAgo } from "@/lib/bill";
import { CategoryIcon } from "@/components/CategoryIcon";

type Ai = { questions: { q: string; a: string }[]; law_points: { index: number; why: string }[] };

export default async function IssuePage({ params }: { params: Promise<{ topic: string }> }) {
  const { topic: id } = await params;
  const topic = topicById(id);
  const issue = getIssue(id);
  if (!topic || !issue) notFound();
  const ai: Ai | null = issue.ai ? JSON.parse(issue.ai) : null;
  const articles = issueArticles(id);
  const precs = issuePrecedents(id);
  const why = new Map(ai?.law_points.map((p) => [p.index, p.why]) ?? []);

  return (
    <article className="mx-auto max-w-[860px]">
      <Link href="/issues" className="text-[14px] text-sub hover:underline">← 최근 이슈</Link>

      <header className="mt-4 border border-line bg-white">
        {issue.image_title && (
          <figure className="relative aspect-video overflow-hidden bg-navy-50">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={`/issue-image/${issue.topic}?v=2`} alt={`${topic.label} 관련 AI 생성 이미지`} className="size-full object-cover" />
            <figcaption className="absolute right-3 bottom-3 bg-black/55 px-2 py-1 text-[12px] text-white">
              AI 생성 이미지 · 실제 사건 사진이 아니에요
            </figcaption>
          </figure>
        )}
        <div className="p-7">
        <div className="flex items-center gap-3">
          <span className="rounded-full bg-passed-bg px-2.5 py-0.5 text-[13px] font-semibold text-passed">이슈</span>
          <span className="flex items-center gap-1.5 text-[14px] text-sub">
            <CategoryIcon category={topic.category} size={16} /> {topic.label} · {topic.category}
          </span>
        </div>
        <h1 className="mt-3 text-[28px] leading-tight font-bold">{issue.title ?? `최근 ${topic.label} 관련 보도`}</h1>
        {issue.summary && <p className="mt-3 text-[16px] leading-relaxed">{issue.summary}</p>}
        <p className="mt-3 text-[13px] text-faint">
          최근 7일 기사 {issue.article_count}건 기준 · {timeAgo(issue.updated_at)} 업데이트
          {issue.ai_model && " · AI가 기사 제목과 요약을 바탕으로 정리"}
        </p>
        </div>
      </header>

      <Notice />

      {ai && ai.questions.length > 0 && (
        <Section title="궁금한 점" icon={<Sparkles size={20} />}>
          <dl className="flex flex-col gap-4">
            {ai.questions.map((x) => (
              <div key={x.q} className="rounded-xl bg-canvas p-4">
                <dt className="text-[16px] font-bold">Q. {x.q}</dt>
                <dd className="mt-2 text-[15px] leading-relaxed text-ink">{x.a}</dd>
              </div>
            ))}
          </dl>
          <p className="mt-3 text-[12px] text-faint">AI가 정리한 일반적인 설명이에요. 개별 사건의 결과를 판단하지 않으며, 법률 상담을 대신하지 않아요.</p>
        </Section>
      )}

      <Section title="관련 법 조문" icon={<Scale size={20} />}>
        <ul className="flex flex-col gap-2">
          {topic.laws.map((l, i) => (
            <li key={l.law + l.article}>
              <a href={lawUrl(l)} target="_blank" rel="noreferrer" className="flex items-start gap-3 rounded-xl border border-line p-4 hover:bg-navy-50">
                <span className="flex-1">
                  <span className="block text-[16px] font-bold">
                    {l.law} {l.article && <span className="text-navy-800">{l.article}</span>}
                  </span>
                  <span className="text-[14px] text-sub">{l.title}</span>
                  {why.get(i) && <span className="mt-1.5 block text-[14px] leading-relaxed text-ink">{why.get(i)}</span>}
                </span>
                <ExternalLink size={16} className="mt-1 shrink-0 text-faint" />
              </a>
            </li>
          ))}
        </ul>
        <p className="mt-3 text-[12px] text-faint">조문 원문은 국가법령정보센터에서 열려요.</p>
      </Section>

      <Section title="비슷한 사건의 판례" icon={<Gavel size={20} />}>
        {precs.length > 0 ? (
          <ul className="divide-y divide-line">
            {precs.map((p) => (
              <li key={p.case_no}>
                <a href={p.link} target="_blank" rel="noreferrer" className="flex items-center gap-3 py-3 hover:opacity-80">
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-[15px] font-semibold">{p.case_name}</span>
                    <span className="text-[13px] text-sub">{p.court} · {p.case_no} · {p.decided_at}</span>
                  </span>
                  <ExternalLink size={16} className="shrink-0 text-faint" />
                </a>
              </li>
            ))}
          </ul>
        ) : (
          <a
            href={precedentSearchUrl(topic.precedentQuery)}
            target="_blank"
            rel="noreferrer"
            className="flex items-center justify-between rounded-xl border border-line p-4 text-[15px] hover:bg-navy-50"
          >
            <span>
              국가법령정보센터에서 <b>&lsquo;{topic.precedentQuery}&rsquo;</b> 판례 보기
            </span>
            <ExternalLink size={16} className="text-faint" />
          </a>
        )}
      </Section>

      <Section title={`관련 기사 ${articles.length}`} icon={<Newspaper size={20} />}>
        <ul className="divide-y divide-line">
          {articles.map((a) => (
            <li key={a.link}>
              <a href={a.link} target="_blank" rel="noreferrer" className="block py-3 hover:opacity-80">
                <span className="block text-[15px] font-semibold">{a.title}</span>
                <span className="text-[13px] text-sub">{a.source} · {timeAgo(a.published_at)}</span>
              </a>
            </li>
          ))}
        </ul>
        <p className="mt-3 text-[12px] text-faint">기사 제목과 링크는 뉴스 검색 결과(구글 뉴스)이며, 원문은 각 언론사 사이트에서 열려요.</p>
      </Section>
    </article>
  );
}

function Notice() {
  return (
    <div className="mt-5 flex gap-3 border border-[#f3d9a4] bg-[#fff8ea] p-5 text-[14px] leading-relaxed text-[#7a5a14]">
      <Info size={20} className="mt-0.5 shrink-0" />
      <p>
        수사나 재판 중인 사건은 확정판결 전까지 무죄로 추정돼요. AKORA는 특정인의 유무죄를 판단하지 않고, 사건과 관련된 법과 비슷한 판례를 소개해요.
        특정인에 대한 모욕이나 비방은 운영정책에 따라 제한돼요.
      </p>
    </div>
  );
}

function Section({ title, icon, children }: { title: string; icon: React.ReactNode; children: React.ReactNode }) {
  return (
    <section className="mt-5 border border-line bg-white p-7">
      <h2 className="mb-4 flex items-center gap-2 text-[20px] font-bold">
        {icon}
        {title}
      </h2>
      {children}
    </section>
  );
}
