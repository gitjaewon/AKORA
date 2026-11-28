import Link from "next/link";
import { aboutLaw, phaseOf } from "@/lib/bill";
import { feed, mostDiscussed, upcomingLaws } from "@/lib/queries";
import { lawInfo } from "@/lib/laws";
import { OFFICIAL_PETITION_URL, PETITIONS } from "@/lib/petitions";
import { Hero, type Slide } from "@/components/Hero";
import { dDay, koDate, UpcomingCard } from "@/components/UpcomingCard";
import { Card, OutlineButton, SectionHead, SolidButton } from "@/components/V2";

// 시안 V2(Figma 110:147) 메인: 대표 기사(곧 시행되는 법) → 한 달 안에 시행되는 법 → 지금 핫한 토론 → 주목받는 국민청원

const HERO_LAWS = ["근로기준법", "주택임대차보호법", "국민연금법", "최저임금법", "도로교통법", "저작권법", "소득세법", "개인정보 보호법"];
const HERO_LINE2 = { ongoing: "무엇이 달라질까?", passed: "국회를 통과했어요", promulgated: "공포됐어요", ended: "논의가 끝났어요" } as const;

export default function Home() {
  const latest = feed({ tab: "latest", uid: null, limit: 200 });

  // 대표 기사: 곧 시행되는 법(가까운 순 3개). 없으면 생활과 가까운 법의 진행 중 법안
  const upcoming = upcomingLaws(6);
  const slides: Slide[] = upcoming.slice(0, 3).map((u) => ({
    href: `/upcoming/${u.id}`,
    label: `곧 시행돼요 · ${dDay(u.effective_date)}`,
    line1: `${koDate(u.effective_date)}부터,`,
    line2: u.headline,
    sub: u.change,
  }));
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
  const hot: typeof candidates = [];
  for (const b of candidates) {
    if (hot.length === 3) break;
    if (!hot.some((h) => h.law_name === b.law_name)) hot.push(b);
  }

  return (
    <div className="flex flex-col gap-[24px]">
      <Hero slides={slides} />

      {upcoming.length > 0 && (
        <>
          <SectionHead title="한 달 안에 시행되는 법">
            <Link href="/upcoming" className="hover:text-navy-900">AI가 정부 발표·법령정보를 검색해 정리 · 전체 보기</Link>
          </SectionHead>
          <div className="grid grid-cols-1 gap-[24px] md:grid-cols-3">
            {upcoming.map((u) => (
              <UpcomingCard key={u.id} item={u} />
            ))}
          </div>
        </>
      )}

      <SectionHead title="지금 핫한 토론">투표와 의견이 많은 순 · AKORA 참여자 기준</SectionHead>
      <div className="grid grid-cols-1 gap-[24px] md:grid-cols-3">
        {hot.map((b) => (
          <Card key={b.bill_id} className="h-full">
            <span className="text-[13px] font-bold text-navy-900">{b.category} · 시민 토론</span>
            <Link href={`/bill/${b.bill_id}`} className="text-[21px] leading-[1.3] font-bold text-navy-900 hover:underline">
              {b.law_name}, 이렇게 바뀌어도 될까요?
            </Link>
            <p className="line-clamp-2 text-[14px] leading-[1.4] text-sub">{aboutLaw(b)}</p>
            <p className="text-[13px] text-sub">
              투표 {b.votes}명 · 의견 {b.comments}개
              {b.votes > 0 && ` · 찬성 ${Math.round((b.agree / b.votes) * 100)}%`}
            </p>
            <div className="mt-auto flex gap-[12px] pt-1">
              <SolidButton href={`/bill/${b.bill_id}#vote`}>투표 참여</SolidButton>
              <OutlineButton href={`/bill/${b.bill_id}#opinions`}>토론 참여</OutlineButton>
            </div>
          </Card>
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

      <p className="mt-3 text-center text-[12px] whitespace-pre text-sub">
        {`AKORA  ·  법안 정보: 국회 열린국회정보  ·  국민청원은 예시 데이터예요`}
      </p>
    </div>
  );
}
