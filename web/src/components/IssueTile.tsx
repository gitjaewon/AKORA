import Link from "next/link";
import type { IssueRow } from "@/lib/queries";
import { topicById } from "@/lib/issueTopics";

// 법안 카드(BillCard)와 같은 시안 스타일의 이슈 카드
export function IssueTile({ issue, latestTitle }: { issue: IssueRow; latestTitle?: string }) {
  const topic = topicById(issue.topic);
  if (!topic) return null;
  return (
    <Link
      href={`/issue/${issue.topic}`}
      className="relative flex h-[224px] flex-col border border-line bg-white px-[19px] pt-[22px] pb-[20px] transition-shadow hover:shadow-[0_6px_20px_rgba(16,35,67,0.08)]"
    >
      <span className="absolute -top-px -left-px h-[4px] w-[calc(100%+2px)] bg-passed" aria-hidden />
      <span className="text-[13px] font-bold text-passed">이슈 · {topic.label}</span>
      <span className="mt-[12px] line-clamp-2 text-[21px] leading-[1.3] font-bold text-ink">
        {issue.title ?? `최근 ${topic.label} 관련 보도가 이어지고 있어요`}
      </span>
      <span className="mt-[16px] line-clamp-2 text-[14px] leading-[1.35] text-sub">{issue.summary ?? latestTitle ?? ""}</span>
      <span className="mt-auto text-[12px] text-sub">
        최근 7일 기사 {issue.article_count}건 · {topic.laws[0].law} {topic.laws[0].article ?? ""}
      </span>
    </Link>
  );
}
