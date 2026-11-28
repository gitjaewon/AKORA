import Link from "next/link";
import { redirect } from "next/navigation";
import { currentUser } from "@/lib/auth";
import { feed, followedBills, interestsOf } from "@/lib/queries";
import { BillCard } from "@/components/BillCard";

// "관심 법안": 알림을 켠 법안 + 관심 분야의 최신 법안
export default async function MyBillsPage() {
  const user = await currentUser();
  if (!user) redirect("/login?next=/me");
  const followed = followedBills(user.id);
  const interests = interestsOf(user.id);
  const mine = interests.length ? feed({ tab: "mine", uid: user.id, limit: 9 }) : [];

  return (
    <>
      <Heading title="관심 법안" note="진행 단계가 바뀌면 알림으로 알려 드려요." />
      <div className="mt-[21px] grid grid-cols-1 gap-[22px] md:grid-cols-3">
        {followed.map((b) => (
          <BillCard key={b.bill_id} bill={b} />
        ))}
        {followed.length === 0 && (
          <p className="col-span-full border border-line p-8 text-center text-[15px] text-sub">
            아직 관심 법안이 없어요. 법안 화면에서 &lsquo;관심 법안으로 알림 받기&rsquo;를 눌러 보세요.
          </p>
        )}
      </div>

      <div className="mt-12">
        <Heading title="내 관심 분야" note={interests.length ? interests.join(" · ") : "관심 분야를 고르면 맞는 법안을 모아 드려요."}>
          <Link href="/settings/interests" className="ml-auto pb-1 text-[14px] text-sub hover:text-navy-900">관심 분야 설정</Link>
        </Heading>
        <div className="mt-[21px] grid grid-cols-1 gap-[22px] md:grid-cols-3">
          {mine.map((b) => (
            <BillCard key={b.bill_id} bill={b} />
          ))}
        </div>
      </div>
    </>
  );
}

function Heading({ title, note, children }: { title: string; note: string; children?: React.ReactNode }) {
  return (
    <>
      <div className="flex items-end gap-4 pt-[10px]">
        <h1 className="text-[27px] font-bold text-ink">{title}</h1>
        <p className="pb-1 text-[14px] text-sub">{note}</p>
        {children}
      </div>
      <div className="relative mt-[17px] h-[3px] bg-line-strong">
        <span className="absolute -top-[3px] left-0 h-[5px] w-[98px] bg-navy-900" aria-hidden />
      </div>
    </>
  );
}
