import Link from "next/link";
import { aboutLaw, easyTitle, PHASE_LABEL, phaseOf } from "@/lib/bill";
import type { FeedBill } from "@/lib/queries";
import { Card, OutlineButton } from "./V2";
import { VoteBar } from "./VoteBar";

// 시안 V2(Figma 110:136) 법안 카드: 분야, 제목, 설명, 출처, 참여 수, 투표·토론 버튼
export function BillCard({ bill }: { bill: FeedBill }) {
  const href = `/bill/${bill.bill_id}`;
  return (
    <Card className="h-full">
      <span className="text-[13px] font-bold text-navy-900">{bill.category}</span>
      <Link href={href} className="line-clamp-2 text-[19px] leading-[1.3] font-bold text-navy-900 hover:underline">
        {easyTitle(bill)}
      </Link>
      <p className="line-clamp-2 text-[14px] leading-[1.4] text-sub">{aboutLaw(bill)}</p>
      <p className="text-[12px] text-sub">
        {PHASE_LABEL[phaseOf(bill.status)]} · 국회 의안정보시스템{bill.proposed_at && ` · ${bill.proposed_at} 발의`}
      </p>
      <div className="w-full py-1">
        <VoteBar agree={bill.agree} total={bill.votes} demo={!!bill.demo} />
        <p className="mt-0.5 text-right text-[12px] text-sub">의견 {bill.comments}개</p>
      </div>
      <div className="mt-auto flex gap-[16px] pt-1">
        <OutlineButton href={`${href}#vote`}>투표 참여</OutlineButton>
        <OutlineButton href={`${href}#opinions`}>토론 참여</OutlineButton>
      </div>
    </Card>
  );
}
