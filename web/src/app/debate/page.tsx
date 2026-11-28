import Link from "next/link";
import { db } from "@/lib/db";
import { easyTitle, type Bill } from "@/lib/bill";
import { StatusBadge } from "@/components/StatusBadge";

type Row = Bill & { total: number; agree: number; disagree: number; neutral: number; last: string };

export default function DebatePage() {
  const rows = db
    .prepare(
      `SELECT b.*, count(c.id) AS total,
         sum(c.stance = 'agree') AS agree, sum(c.stance = 'disagree') AS disagree, sum(c.stance = 'neutral') AS neutral,
         max(c.created_at) AS last
       FROM bills b JOIN comments c ON c.bill_id = b.bill_id
       GROUP BY b.bill_id ORDER BY last DESC LIMIT 30`,
    )
    .all() as Row[];
  return (
    <div className="mx-auto max-w-[860px]">
      <h1 className="text-[24px] font-bold">토론</h1>
      <p className="mt-1 text-[14px] text-sub">의견이 오가는 법안이에요. 사람이 아니라 법과 정책을 이야기해요.</p>
      <ul className="mt-5 flex flex-col gap-3">
        {rows.length === 0 && (
          <li className="border border-dashed border-line bg-white p-10 text-center text-[15px] text-sub">
            아직 토론이 없어요. 법안 화면의 &lsquo;의견 나누기&rsquo;에서 첫 의견을 남겨 보세요.
          </li>
        )}
        {rows.map((r) => (
          <li key={r.bill_id}>
            <Link href={`/bill/${r.bill_id}#opinions`} className="block border border-line bg-white p-5 hover:shadow-[0_4px_20px_rgba(20,26,38,0.06)]">
              <div className="flex items-center gap-3">
                <StatusBadge status={r.status} />
                <span className="text-[14px] text-sub">{r.category}</span>
              </div>
              <h2 className="mt-2 text-[18px] font-bold">{easyTitle(r)}</h2>
              <div className="mt-3 flex h-2 overflow-hidden rounded-full bg-line" aria-hidden>
                <span className="bg-ongoing" style={{ width: `${(r.agree / r.total) * 100}%` }} />
                <span className="bg-faint" style={{ width: `${(r.neutral / r.total) * 100}%` }} />
                <span className="bg-passed" style={{ width: `${(r.disagree / r.total) * 100}%` }} />
              </div>
              <p className="mt-2 text-[13px] text-sub">
                의견 {r.total} · 찬성 {r.agree} · 중립 {r.neutral} · 반대 {r.disagree}
              </p>
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}
