// 찬반 가로 막대: 왼쪽 찬성(파랑 #2f6fde), 오른쪽 반대(빨강 #d64545). 색약 검사 통과한 조합.
// 두 구간 사이에 2px 흰 틈, 비율 글자는 막대 색이 아니라 본문 글자색으로 쓴다.

export function VoteBar({ agree, total, demo = false, size = "sm" }: { agree: number; total: number; demo?: boolean; size?: "sm" | "lg" }) {
  const lg = size === "lg";
  if (total === 0) {
    return (
      <div className="w-full">
        <div className={`${lg ? "h-[12px]" : "h-[8px]"} w-full rounded-[4px] bg-[#dce2ea]`} aria-hidden />
        <p className="mt-1.5 text-[12px] text-sub">아직 투표가 없어요 · 첫 투표를 남겨 보세요</p>
      </div>
    );
  }
  const disagree = total - agree;
  const pa = Math.round((agree / total) * 100);
  const pd = 100 - pa;
  const label = `찬성 ${pa}% (${agree.toLocaleString()}명), 반대 ${pd}% (${disagree.toLocaleString()}명)`;

  return (
    <figure className="w-full" aria-label={label}>
      <div className={`flex items-baseline justify-between ${lg ? "text-[15px]" : "text-[12px]"} text-ink`}>
        <span className="flex items-center gap-1.5">
          <span className="inline-block size-2 rounded-[2px] bg-ongoing" aria-hidden />
          찬성 <b className="tabular-nums">{pa}%</b>
        </span>
        <span className="flex items-center gap-1.5">
          반대 <b className="tabular-nums">{pd}%</b>
          <span className="inline-block size-2 rounded-[2px] bg-passed" aria-hidden />
        </span>
      </div>
      <div className={`mt-1 flex ${lg ? "h-[12px]" : "h-[8px]"} w-full gap-[2px]`}>
        {pa > 0 && (
          <span className="group relative block h-full rounded-[4px] bg-ongoing" style={{ width: `${pa}%` }}>
            <Tip>찬성 {agree.toLocaleString()}명</Tip>
          </span>
        )}
        {pd > 0 && (
          <span className="group relative block h-full rounded-[4px] bg-passed" style={{ width: `${pd}%` }}>
            <Tip>반대 {disagree.toLocaleString()}명</Tip>
          </span>
        )}
      </div>
      <figcaption className={`mt-1 ${lg ? "text-[13px]" : "text-[12px]"} text-sub`}>
        {total.toLocaleString()}명 투표{demo && " · 예시 데이터 포함"}
      </figcaption>
    </figure>
  );
}

function Tip({ children }: { children: React.ReactNode }) {
  return (
    <span className="pointer-events-none absolute bottom-full left-1/2 z-10 mb-1.5 -translate-x-1/2 bg-ink px-1.5 py-0.5 text-[11px] whitespace-nowrap text-white opacity-0 transition-opacity group-hover:opacity-100">
      {children}
    </span>
  );
}
