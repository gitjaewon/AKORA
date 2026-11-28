import Link from "next/link";
import { daysUntil, type UpcomingLaw } from "@/lib/queries";
import { Card, OutlineButton } from "./V2";

export function dDay(date: string) {
  const d = daysUntil(date);
  return d <= 0 ? "오늘 시행" : `D-${d}`;
}

export function koDate(date: string) {
  const [, m, d] = date.split("-").map(Number);
  return `${m}월 ${d}일`;
}

// 한 달 안에 시행되는 법령 카드 (시안 V2 카드 스타일)
export function UpcomingCard({ item }: { item: UpcomingLaw }) {
  const href = `/upcoming/${item.id}`;
  return (
    <Card className="h-full">
      <div className="flex items-center gap-2">
        <span className="bg-navy-900 px-2 py-0.5 text-[12px] font-bold text-white">{dDay(item.effective_date)}</span>
        <span className="text-[13px] font-bold text-navy-900">{koDate(item.effective_date)} 시행</span>
      </div>
      <span className="text-[13px] text-sub">{item.law}</span>
      <Link href={href} className="line-clamp-2 text-[19px] leading-[1.3] font-bold text-navy-900 hover:underline">
        {item.headline}
      </Link>
      <p className="line-clamp-2 text-[14px] leading-[1.4] text-sub">{item.change}</p>
      {item.penalty && (
        <p className="line-clamp-2 border-l-[3px] border-passed pl-2 text-[13px] leading-[1.4] text-ink">
          <b className="text-passed">과태료·벌칙</b> {item.penalty}
        </p>
      )}
      <div className="mt-auto pt-1">
        <OutlineButton href={href}>AI 분석 보기</OutlineButton>
      </div>
    </Card>
  );
}
