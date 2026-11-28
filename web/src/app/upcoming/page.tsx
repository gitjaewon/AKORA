import { upcomingLaws } from "@/lib/queries";
import { SectionHead } from "@/components/V2";
import { UpcomingCard } from "@/components/UpcomingCard";

export default function UpcomingListPage() {
  const list = upcomingLaws();
  return (
    <div className="flex flex-col gap-[24px]">
      <SectionHead title="한 달 안에 시행되는 법">AI가 정부 발표·법령정보를 검색해 정리 · 출처 확인 필요</SectionHead>
      <div className="grid grid-cols-1 gap-[24px] md:grid-cols-3">
        {list.map((u) => (
          <UpcomingCard key={u.id} item={u} />
        ))}
      </div>
      {list.length === 0 && <p className="border border-line p-8 text-center text-sub">아직 모인 시행 예정 법령이 없어요.</p>}
    </div>
  );
}
