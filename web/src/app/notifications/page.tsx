import Link from "next/link";
import { redirect } from "next/navigation";
import { currentUser } from "@/lib/auth";
import { timeAgo } from "@/lib/bill";
import { notificationsOf } from "@/lib/queries";
import { markAllRead } from "@/app/actions";

export default async function NotificationsPage() {
  const user = await currentUser();
  if (!user) redirect("/login?next=/notifications");
  const items = notificationsOf(user.id);
  return (
    <div className="mx-auto max-w-[720px]">
      <div className="flex items-center justify-between">
        <h1 className="text-[24px] font-bold">알림</h1>
        {items.some((n) => !n.is_read) && (
          <form action={markAllRead}>
            <button className="text-[14px] font-semibold text-navy-800 hover:underline">모두 읽음</button>
          </form>
        )}
      </div>
      <p className="mt-1 text-[14px] text-sub">관심 법안의 진행 단계가 바뀌면 알려 드려요.</p>
      <ul className="mt-5 flex flex-col gap-2">
        {items.length === 0 && (
          <li className="border border-dashed border-line bg-white p-10 text-center text-[15px] text-sub">
            아직 알림이 없어요. 법안 화면에서 &lsquo;관심 법안으로 알림 받기&rsquo;를 눌러 보세요.
          </li>
        )}
        {items.map((n) => (
          <li key={n.id}>
            <Link href={`/bill/${n.bill_id}`} className={`flex items-start gap-3 rounded-xl border border-line p-4 hover:bg-navy-50 ${n.is_read ? "bg-white" : "bg-navy-50"}`}>
              {!n.is_read && <span className="mt-2 size-2 shrink-0 rounded-full bg-passed" aria-label="읽지 않음" />}
              <span className="flex-1 text-[15px]">{n.message}</span>
              <span className="shrink-0 text-[13px] text-faint">{timeAgo(n.created_at)}</span>
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}
