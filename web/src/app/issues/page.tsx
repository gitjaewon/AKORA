import { issueArticles, issues } from "@/lib/queries";
import { IssueTile } from "@/components/IssueTile";

export default function IssuesPage() {
  const list = issues();
  return (
    <>
      <div className="flex items-end gap-4 pt-[10px]">
        <h1 className="text-[27px] font-bold text-ink">이슈 속 법률</h1>
        <p className="pb-1 text-[14px] text-sub">최근 7일 뉴스에서 많이 다뤄진 사건과 관련된 법·판례를 모았어요.</p>
      </div>
      <div className="relative mt-[17px] h-[3px] bg-line-strong">
        <span className="absolute -top-[3px] left-0 h-[5px] w-[98px] bg-navy-900" aria-hidden />
      </div>
      <div className="mt-[21px] grid grid-cols-1 gap-[22px] md:grid-cols-3">
        {list.map((i) => (
          <IssueTile key={i.topic} issue={i} latestTitle={issueArticles(i.topic, 1)[0]?.title} />
        ))}
      </div>
      {list.length === 0 && <p className="mt-6 border border-line p-8 text-center text-sub">아직 모인 이슈가 없어요. 잠시 뒤 다시 확인해 주세요.</p>}
    </>
  );
}
