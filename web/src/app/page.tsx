import { aboutLaw, phaseOf } from "@/lib/bill";
import { feed, mostDiscussed } from "@/lib/queries";
import { lawInfo } from "@/lib/laws";
import { OFFICIAL_PETITION_URL, PETITIONS } from "@/lib/petitions";
import { Hero, type Slide } from "@/components/Hero";
import { BillCard } from "@/components/BillCard";
import { Card, OutlineButton, SectionHead, SolidButton } from "@/components/V2";

// 시안 V2(Figma 110:147) 메인: 대표 기사 → 시민 참여 광장 → 최신 입법·개정 소식 → 주목받는 국민청원 → 활발한 시민 토론

const HERO_LAWS = ["근로기준법", "주택임대차보호법", "국민연금법", "최저임금법", "도로교통법", "저작권법", "소득세법", "개인정보 보호법"];
const HERO_LINE2 = { ongoing: "무엇이 달라질까?", passed: "국회를 통과했어요", promulgated: "공포됐어요", ended: "논의가 끝났어요" } as const;

export default function Home() {
  const latest = feed({ tab: "latest", uid: null, limit: 200 });

  const slides: Slide[] = [];
  for (const law of HERO_LAWS) {
    if (slides.length === 3) break;
    const b = latest.find((x) => x.law_name === law);
    if (!b || !lawInfo(b.law_name)) continue;
    slides.push({ href: `/bill/${b.bill_id}`, label: "법안 뉴스", line1: `${b.law_name},`, line2: HERO_LINE2[phaseOf(b.status)], sub: aboutLaw(b) });
  }

  // 참여가 많은 법안 (법마다 1건). 참여 수가 같으면 생활과 가까운 법(HERO_LAWS 순서)을 먼저
  const rank = (law: string) => (HERO_LAWS.indexOf(law) + 1 || 99);
  const candidates = mostDiscussed(200, null)
    .filter((b) => lawInfo(b.law_name))
    .sort((a, b) => b.votes + b.comments * 2 - (a.votes + a.comments * 2) || rank(a.law_name) - rank(b.law_name));
  const used = new Set<string>();
  const pick = (n: number) => {
    const out: typeof candidates = [];
    for (const b of candidates) {
      if (out.length === n) break;
      if (used.has(b.law_name)) continue;
      used.add(b.law_name);
      out.push(b);
    }
    return out;
  };
  const plaza = pick(2);
  const debate = pick(1)[0];

  const seen = new Set<string>();
  const newest = feed({ tab: "all", uid: null, limit: 60 }).filter((b) => !seen.has(b.law_name) && seen.add(b.law_name)).slice(0, 3);

  return (
    <div className="flex flex-col gap-[24px]">
      <Hero slides={slides} />

      <SectionHead title="시민 참여 광장" />
      <div className="grid grid-cols-1 gap-[24px] md:grid-cols-2">
        {plaza.map((b) => (
          <Card key={b.bill_id}>
            <span className="text-[13px] font-bold text-navy-900">{b.category} · 시민 의견</span>
            <h3 className="text-[21px] font-bold text-navy-900">{b.law_name} 개정에 대한 시민 의견</h3>
            <p className="line-clamp-1 text-[15px] text-sub">{aboutLaw(b)}</p>
            <p className="text-[13px] text-sub">
              투표 {b.votes}명 · 의견 {b.comments}개
            </p>
            <SolidButton href={`/bill/${b.bill_id}#vote`}>시민 참여하기</SolidButton>
          </Card>
        ))}
      </div>

      <SectionHead title="최신 입법·개정 소식">
        <a href="/bills?sort=latest" className="hover:text-navy-900">전체 보기</a>
      </SectionHead>
      <div className="grid grid-cols-1 gap-[24px] md:grid-cols-3">
        {newest.map((b) => (
          <BillCard key={b.bill_id} bill={b} />
        ))}
      </div>

      <SectionHead title="주목받는 국민청원">예시 데이터 · 공식 청원 연동 예정</SectionHead>
      <div className="grid grid-cols-1 gap-[24px] md:grid-cols-2">
        {PETITIONS.map((p) => (
          <Card key={p.title} className="gap-[14px]">
            <h3 className="text-[20px] font-bold text-navy-900">{p.title}</h3>
            {p.agreed && p.goal ? (
              <>
                <p className="text-[14px] text-sub">
                  공식 국민동의청원 · 예시 {p.agreed.toLocaleString()}명 / {p.goal.toLocaleString()}명
                </p>
                <div className="h-[6px] w-full bg-[#dce2ea]" aria-hidden>
                  <div className="h-full bg-navy-900" style={{ width: `${Math.min(100, (p.agreed / p.goal) * 100)}%` }} />
                </div>
              </>
            ) : (
              <p className="text-[14px] text-sub">공식 청원 데이터 연동 예정</p>
            )}
            <div className="flex gap-[16px]">
              <OutlineButton href={OFFICIAL_PETITION_URL} external>
                {p.agreed ? "공식 청원 바로가기" : "공식 청원 보기"}
              </OutlineButton>
              {p.related && <OutlineButton href={`/search?q=${encodeURIComponent(p.related)}`}>관련 토론</OutlineButton>}
            </div>
          </Card>
        ))}
      </div>

      <SectionHead title="활발한 시민 토론" />
      {debate && (
        <div className="grid grid-cols-1 gap-[24px] md:grid-cols-2">
          <Card className="gap-[14px]">
            <span className="text-[15px] font-bold whitespace-pre text-navy-900">{`시민 토론  /  ${debate.category}`}</span>
            <h3 className="text-[21px] font-bold text-navy-900">{debate.law_name}, 이렇게 바뀌어도 될까요?</h3>
            <p className="text-[14px] text-sub">근거와 대안을 중심으로 의견을 나눠보세요.</p>
            <p className="text-[13px] whitespace-pre text-sub">{`의견 ${debate.comments}개  ·  투표 ${debate.votes}명`}</p>
            <SolidButton href={`/bill/${debate.bill_id}#opinions`}>토론 참여하기</SolidButton>
          </Card>
        </div>
      )}

      <p className="mt-3 text-center text-[12px] whitespace-pre text-sub">
        {`AKORA  ·  법안 정보: 국회 열린국회정보  ·  국민청원은 예시 데이터예요`}
      </p>
    </div>
  );
}
