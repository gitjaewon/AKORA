import Link from "next/link";
import { MIN_SEARCHES, weeklyRanking } from "@/lib/queries";
import { Change } from "@/components/RankingPanel";

export default function RankingPage() {
  const { items, total } = weeklyRanking(20);
  return (
    <div className="mx-auto max-w-[720px]">
      <h1 className="text-[24px] font-bold">최근 7일 인기 검색 순위</h1>
      <p className="mt-1.5 text-[14px] leading-relaxed text-sub">
        최근 7일 동안 AKORA 이용자가 많이 검색한 법률·정책이에요. 같은 법을 가리키는 검색어는 하나로 묶고, 같은 사람의 1시간 안 반복 검색은 한 번으로 셉니다.
        순위는 지지율이나 전체 국민 여론이 아니에요.
      </p>
      {total < MIN_SEARCHES ? (
        <p className="mt-6 border border-dashed border-line bg-white p-10 text-center text-[15px] text-sub">
          아직 검색 데이터가 부족해요 (현재 {total}건). {MIN_SEARCHES}건 이상 모이면 순위를 보여 드려요.
        </p>
      ) : (
        <ol className="mt-6 divide-y divide-line border border-line bg-white px-6">
          {items.map((r, i) => (
            <li key={r.topic}>
              <Link href={`/search?q=${encodeURIComponent(r.topic)}`} className="flex items-center gap-5 py-4 hover:opacity-80">
                <span className={`w-8 text-center text-[20px] font-extrabold ${i < 3 ? "text-navy-800" : "text-faint"}`}>{i + 1}</span>
                <span className="flex-1">
                  <span className="block text-[17px] font-bold">{r.topic}</span>
                  <span className="text-[13px] text-sub">{r.category ?? "검색어"}</span>
                </span>
                <span className="text-[14px] text-sub">{r.count}회</span>
                <span className="w-10 text-right">
                  <Change change={r.change} />
                </span>
              </Link>
            </li>
          ))}
        </ol>
      )}
      <p className="mt-3 text-[12px] text-faint">전체 검색 {total}건 기준</p>
    </div>
  );
}
