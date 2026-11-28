import Link from "next/link";
import { notFound } from "next/navigation";
import { ExternalLink } from "lucide-react";
import { getUpcoming } from "@/lib/queries";
import { lawUrl } from "@/lib/issueTopics";
import { timeAgo } from "@/lib/bill";
import { Card, OutlineButton, SectionHead } from "@/components/V2";
import { dDay, koDate } from "@/components/UpcomingCard";

export default async function UpcomingPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const item = getUpcoming(id);
  if (!item) notFound();
  const who: string[] = JSON.parse(item.who || "[]");
  const sources: { title: string; uri: string }[] = JSON.parse(item.sources);

  return (
    <article className="mx-auto flex max-w-[860px] flex-col gap-[24px]">
      <Link href="/upcoming" className="text-[14px] text-sub hover:underline">← 곧 시행되는 법</Link>

      <header className="border border-line-strong">
        <div className="h-[6px] bg-navy-900" />
        <div className="p-7">
          <div className="flex items-center gap-2">
            <span className="bg-navy-900 px-2.5 py-0.5 text-[13px] font-bold text-white">{dDay(item.effective_date)}</span>
            <span className="text-[15px] font-bold text-navy-900">{koDate(item.effective_date)}부터 시행</span>
          </div>
          <p className="mt-3 text-[15px] text-sub">{item.law}</p>
          <h1 className="mt-1 text-[30px] leading-tight font-bold text-navy-900">{item.headline}</h1>
          <div className="mt-5 flex flex-wrap gap-3">
            <OutlineButton href={lawUrl({ law: item.law })} external>
              국가법령정보센터에서 원문 보기
            </OutlineButton>
          </div>
        </div>
      </header>

      <SectionHead title="무엇이 바뀌나요?" />
      <p className="text-[16px] leading-relaxed text-ink">{item.change}</p>

      {item.example && (
        <>
          <SectionHead title="생활 속 예시" />
          <Card>
            <span className="text-[13px] font-bold text-navy-900">AI가 만든 예시</span>
            <p className="text-[16px] leading-relaxed text-ink">{item.example}</p>
          </Card>
        </>
      )}

      {who.length > 0 && (
        <>
          <SectionHead title="누구에게 영향이 있나요?" />
          <ul className="flex flex-wrap gap-2">
            {who.map((w) => (
              <li key={w} className="border border-[#dce2ea] px-3.5 py-2 text-[15px] font-medium text-navy-900">{w}</li>
            ))}
          </ul>
        </>
      )}

      <SectionHead title="과태료·벌칙" />
      {item.penalty ? (
        <p className="border-l-4 border-passed bg-passed-bg/50 p-4 text-[16px] leading-relaxed text-ink">{item.penalty}</p>
      ) : (
        <p className="text-[15px] text-sub">검색한 자료에서 과태료나 벌칙은 확인되지 않았어요. 정확한 내용은 법령 원문에서 확인해 주세요.</p>
      )}

      <SectionHead title="출처" />
      <ul className="flex flex-col gap-1">
        {sources.map((s, i) => (
          <li key={s.uri + i}>
            <a href={s.uri} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1.5 text-[14px] text-navy-900 underline">
              {s.title} <ExternalLink size={13} />
            </a>
          </li>
        ))}
      </ul>

      <p className="border border-[#f3d9a4] bg-[#fff8ea] p-4 text-[13px] leading-relaxed text-[#7a5a14]">
        AI가 정부 발표와 법령정보를 구글 검색으로 찾아 정리한 내용이에요({timeAgo(item.updated_at)} 업데이트). 시행일과 과태료 등 세부 내용은
        바뀔 수 있으니 출처와 법령 원문을 꼭 확인해 주세요. 법률 상담을 대신하지 않아요.
      </p>
    </article>
  );
}
