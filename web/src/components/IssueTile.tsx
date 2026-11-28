import Link from "next/link";
import type { IssueRow } from "@/lib/queries";
import { topicById } from "@/lib/issueTopics";

// 최근 이슈 카드: AI 썸네일(있으면) + 제목·요약
export function IssueTile({ issue, latestTitle }: { issue: IssueRow; latestTitle?: string }) {
  const topic = topicById(issue.topic);
  if (!topic) return null;
  return (
    <Link
      href={`/issue/${issue.topic}`}
      className="relative flex flex-col border border-line bg-white transition-shadow hover:shadow-[0_6px_20px_rgba(16,35,67,0.08)]"
    >
      <span className="absolute -top-px -left-px z-10 h-[4px] w-[calc(100%+2px)] bg-passed" aria-hidden />
      {issue.image_title ? (
        <span className="relative block aspect-video overflow-hidden bg-navy-50">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={`/issue-image/${issue.topic}?v=2`} alt="" loading="lazy" className="size-full object-cover" />
          <span className="absolute right-2 bottom-2 bg-black/55 px-1.5 py-0.5 text-[11px] text-white">AI 생성 이미지</span>
        </span>
      ) : null}
      <span className="flex flex-1 flex-col px-[19px] pt-[18px] pb-[20px]">
        <span className="text-[13px] font-bold text-passed">최근 이슈 · {topic.label}</span>
        <span className="mt-[10px] line-clamp-2 text-[20px] leading-[1.3] font-bold text-ink">
          {issue.title ?? `최근 ${topic.label} 관련 보도가 이어지고 있어요`}
        </span>
        <span className="mt-[12px] line-clamp-2 text-[14px] leading-[1.4] text-sub">{issue.summary ?? latestTitle ?? ""}</span>
        <span className="mt-auto pt-4 text-[12px] text-sub">
          최근 7일 기사 {issue.article_count}건 · {topic.laws[0].law} {topic.laws[0].article ?? ""}
        </span>
      </span>
    </Link>
  );
}
