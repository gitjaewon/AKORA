import Link from "next/link";
import { Clock3, Minus, Triangle } from "lucide-react";
import { MIN_SEARCHES, weeklyRanking } from "@/lib/queries";

const RANK_COLOR = ["bg-[#d64545]", "bg-[#4553a8]", "bg-navy-800", "bg-[#eef0f3] !text-ink", "bg-[#eef0f3] !text-ink"];

export function Change({ change }: { change: number | null }) {
  if (change === null) return <span className="text-[12px] font-bold text-passed">NEW</span>;
  if (change === 0) return <Minus size={16} className="text-faint" aria-label="변동 없음" />;
  const up = change > 0;
  return (
    <span className={`flex items-center gap-1 text-[15px] font-semibold ${up ? "text-passed" : "text-ongoing"}`} aria-label={`${Math.abs(change)}계단 ${up ? "상승" : "하락"}`}>
      <Triangle size={10} className={`fill-current ${up ? "" : "rotate-180"}`} />
      {Math.abs(change)}
    </span>
  );
}

export function RankingPanel() {
  const { items, total } = weeklyRanking(5);
  return (
    <section className="border border-line bg-white p-5">
      <div className="flex items-center justify-between">
        <h2 className="text-[19px] font-bold">최근 7일 인기 검색 순위</h2>
        <span className="flex items-center gap-1 text-[13px] text-sub">
          <Clock3 size={14} /> 지난 7일 기준
        </span>
      </div>
      {total < MIN_SEARCHES ? (
        <p className="mt-6 mb-2 rounded-xl bg-canvas p-4 text-[14px] leading-relaxed text-sub">
          아직 검색 데이터가 부족해요. 검색이 {MIN_SEARCHES}건 이상 모이면 순위를 보여드려요.
        </p>
      ) : (
        <ol className="mt-3 divide-y divide-line">
          {items.map((r, i) => (
            <li key={r.topic}>
              <Link href={`/search?q=${encodeURIComponent(r.topic)}`} className="flex items-center gap-4 py-3 hover:opacity-80">
                <span className={`grid size-9 shrink-0 place-items-center rounded-lg text-[16px] font-bold text-white ${RANK_COLOR[i]}`}>{i + 1}</span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-[16px] font-bold">{r.topic}</span>
                  <span className="block truncate text-[13px] text-sub">{r.category ?? "검색어"} · {r.count}회</span>
                </span>
                <Change change={r.change} />
              </Link>
            </li>
          ))}
        </ol>
      )}
      <p className="mt-2 text-[12px] leading-relaxed text-faint">AKORA 이용자 검색 기준이며, 지지율이나 전체 여론이 아니에요.</p>
    </section>
  );
}
