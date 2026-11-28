import Link from "next/link";
import { notFound } from "next/navigation";
import { Bell, BellRing, ExternalLink, Heart, Info } from "lucide-react";
import { currentUser } from "@/lib/auth";
import { aboutLaw, easyTitle, timeAgo, timeline, whoIsAffected } from "@/lib/bill";
import { commentsOf, getBill, relatedBills } from "@/lib/queries";
import { castVote, deleteComment, toggleFollow, toggleLike } from "@/app/actions";
import { StatusBadge } from "@/components/StatusBadge";
import { CategoryIcon } from "@/components/CategoryIcon";
import { CommentForm } from "@/components/CommentForm";

const STANCE = { agree: ["찬성", "text-ongoing bg-ongoing-bg"], disagree: ["반대", "text-passed bg-passed-bg"], neutral: ["중립", "text-ended bg-ended-bg"] } as const;

export default async function BillPage({ params }: PageProps<"/bill/[id]">) {
  const { id } = await params;
  const user = await currentUser();
  const bill = getBill(id, user?.id ?? null);
  if (!bill) notFound();
  const steps = timeline(bill);
  const comments = commentsOf(id);
  const related = relatedBills(bill);
  const who = whoIsAffected(bill);
  const count = (s: string) => comments.filter((c) => c.stance === s).length;

  return (
    <article className="mx-auto max-w-[860px]">
      <Link href="/" className="text-[14px] text-sub hover:underline">← 피드로</Link>

      <header className="mt-4 border border-line bg-white p-7">
        <div className="flex items-center gap-3">
          <StatusBadge status={bill.status} detail />
          <span className="flex items-center gap-1.5 text-[14px] text-sub">
            <CategoryIcon category={bill.category} size={16} /> {bill.category}
          </span>
        </div>
        <h1 className="mt-3 text-[28px] leading-tight font-bold">{easyTitle(bill)}</h1>
        <p className="mt-2 text-[15px] text-sub">
          {bill.name} · 의안번호 {bill.bill_no}
        </p>
        <p className="mt-1 text-[14px] text-faint">
          {bill.proposer} · {bill.proposed_at} 발의{bill.committee ? ` · ${bill.committee}` : ""}
        </p>

        <div className="mt-5 flex flex-wrap gap-2">
          <form action={toggleFollow.bind(null, bill.bill_id)}>
            <button
              className={`flex items-center gap-2 rounded-lg px-4 py-2.5 text-[15px] font-semibold ${
                bill.followed ? "bg-navy-800 text-white" : "border border-line bg-white hover:bg-navy-50"
              }`}
            >
              {bill.followed ? <BellRing size={18} /> : <Bell size={18} />}
              {bill.followed ? "관심 법안 알림 받는 중" : "관심 법안으로 알림 받기"}
            </button>
          </form>
          <form action={toggleLike.bind(null, bill.bill_id)}>
            <button className="flex items-center gap-2 rounded-lg border border-line bg-white px-4 py-2.5 text-[15px] font-semibold hover:bg-navy-50" aria-pressed={!!bill.liked}>
              <Heart size={18} className={bill.liked ? "fill-passed text-passed" : ""} /> 공감 {bill.likes}
            </button>
          </form>
          {bill.link && (
            <a href={bill.link} target="_blank" rel="noreferrer" className="flex items-center gap-2 rounded-lg border border-line bg-white px-4 py-2.5 text-[15px] font-semibold hover:bg-navy-50">
              국회 원문 보기 <ExternalLink size={16} />
            </a>
          )}
        </div>
      </header>

      <Section title="진행 상황">
        <ol className="flex items-start">
          {steps.map((s, i) => (
            <li key={s.label} className="relative flex flex-1 flex-col items-center text-center">
              {i > 0 && <span className={`absolute top-[11px] right-1/2 h-0.5 w-full ${s.done || s.current ? "bg-navy-700" : "bg-line"}`} aria-hidden />}
              <span
                className={`relative z-10 grid size-6 place-items-center rounded-full border-2 ${
                  s.done ? "border-navy-800 bg-navy-800" : s.current ? "border-navy-800 bg-white" : "border-line bg-white"
                }`}
              >
                {s.current && <span className="size-2 rounded-full bg-navy-800" />}
              </span>
              <span className={`mt-2 text-[14px] font-semibold ${s.done || s.current ? "text-ink" : "text-faint"}`}>
                {s.label}
                {s.current && <span className="sr-only"> (현재 단계)</span>}
              </span>
              <span className="text-[12px] text-sub">{s.date ?? (s.current ? (bill.status === "발의" ? "다음 단계" : "진행 중") : "")}</span>
            </li>
          ))}
        </ol>
        {bill.status !== "공포" && steps.some((s) => s.label === "시행") && (
          <p className="mt-4 text-[13px] text-faint">공포 후 시행일은 법제처 데이터 연동 뒤 표시돼요.</p>
        )}
      </Section>

      <Section title="무엇이 바뀌나?" id="changes">
        {bill.ai_changes ? (
          <p className="text-[16px] leading-relaxed whitespace-pre-line">{bill.ai_changes}</p>
        ) : (
          <div className="flex gap-3 rounded-xl bg-canvas p-4 text-[15px] leading-relaxed text-sub">
            <Info size={20} className="mt-0.5 shrink-0" />
            <p>
              이 법안이 구체적으로 무엇을 바꾸는지는 <b className="text-ink">국회 원문의 제안이유 및 주요내용</b>에서 확인할 수 있어요.
              AI가 개정 전후를 쉽게 정리해 주는 기능은 준비 중이에요.{" "}
              {bill.link && (
                <a href={bill.link} target="_blank" rel="noreferrer" className="font-semibold text-navy-800 underline">
                  원문 보러 가기
                </a>
              )}
            </p>
          </div>
        )}
      </Section>

      <Section title="나에게 미치는 영향" id="impact">
        <p className="text-[16px] leading-relaxed">{aboutLaw(bill)}</p>
        {who.length > 0 && (
          <div className="mt-4">
            <p className="text-[14px] font-semibold text-sub">이 법과 관련이 깊은 사람</p>
            <ul className="mt-2 flex flex-wrap gap-2">
              {who.map((w) => (
                <li key={w} className="rounded-full bg-navy-50 px-3.5 py-1.5 text-[14px] font-medium text-navy-800">{w}</li>
              ))}
            </ul>
          </div>
        )}
        <p className="mt-4 text-[12px] text-faint">법의 일반적인 설명이며, 개인 상황에 대한 법률 상담을 대신하지 않아요.</p>
      </Section>

      <Section title={`시민 투표 ${bill.votes}명`} id="vote">
        <p className="text-[15px] text-sub">이 법안에 찬성하나요, 반대하나요? 다시 누르면 투표를 취소할 수 있어요.</p>
        <div className="mt-4 flex gap-3">
          {(["agree", "disagree"] as const).map((c) => (
            <form key={c} action={castVote.bind(null, bill.bill_id, c)}>
              <button
                aria-pressed={bill.my_vote === c}
                className={`border px-6 py-2.5 text-[15px] font-bold ${
                  bill.my_vote === c ? "border-navy-900 bg-navy-900 text-white" : "border-navy-900 bg-white text-navy-900 hover:bg-navy-50"
                }`}
              >
                {c === "agree" ? "찬성" : "반대"}
              </button>
            </form>
          ))}
        </div>
        {bill.votes > 0 && (
          <div className="mt-5">
            <div className="flex h-[6px] bg-[#dce2ea]" aria-hidden>
              <span className="bg-navy-900" style={{ width: `${(bill.agree / bill.votes) * 100}%` }} />
            </div>
            <p className="mt-2 text-[13px] text-sub">
              찬성 {bill.agree}명 · 반대 {bill.votes - bill.agree}명 <span className="text-faint">(AKORA 참여자 투표이며 전체 여론이 아니에요)</span>
            </p>
          </div>
        )}
      </Section>

      <Section title={`의견 나누기 ${comments.length}`} id="opinions">
        {comments.length > 0 && (
          <p className="mb-3 text-[14px] text-sub">
            찬성 {count("agree")} · 중립 {count("neutral")} · 반대 {count("disagree")}
            <span className="text-faint"> (참여자 의견이며 전체 여론이 아니에요)</span>
          </p>
        )}
        {user ? (
          <CommentForm billId={bill.bill_id} />
        ) : (
          <Link href={`/login?next=/bill/${bill.bill_id}`} className="block rounded-xl border border-dashed border-line bg-white p-5 text-center text-[15px] text-sub hover:bg-navy-50">
            로그인하고 의견을 남겨 보세요
          </Link>
        )}
        <ul className="mt-4 flex flex-col gap-3">
          {comments.map((c) => {
            const [label, cls] = STANCE[c.stance as keyof typeof STANCE] ?? STANCE.neutral;
            return (
              <li key={c.id} className="rounded-xl border border-line bg-white p-4">
                <div className="flex items-center gap-2 text-[14px]">
                  <b>{c.nickname}</b>
                  <span className={`rounded-full px-2 py-0.5 text-[12px] font-semibold ${cls}`}>{label}</span>
                  <span className="text-faint">{timeAgo(c.created_at)}</span>
                  {user?.id === c.user_id && (
                    <form action={deleteComment.bind(null, c.id, bill.bill_id)} className="ml-auto">
                      <button className="text-[13px] text-faint hover:text-passed">삭제</button>
                    </form>
                  )}
                </div>
                <p className="mt-2 text-[15px] leading-relaxed whitespace-pre-line">{c.body}</p>
              </li>
            );
          })}
        </ul>
      </Section>

      {related.length > 0 && (
        <Section title={`${bill.law_name} 관련 다른 법안`}>
          <ul className="divide-y divide-line">
            {related.map((r) => (
              <li key={r.bill_id}>
                <Link href={`/bill/${r.bill_id}`} className="flex items-center gap-3 py-3 hover:opacity-80">
                  <StatusBadge status={r.status} />
                  <span className="min-w-0 flex-1 truncate text-[15px]">{r.name}</span>
                  <span className="shrink-0 text-[13px] text-faint">{r.proposer} · {r.proposed_at}</span>
                </Link>
              </li>
            ))}
          </ul>
        </Section>
      )}
    </article>
  );
}

function Section({ title, id, children }: { title: string; id?: string; children: React.ReactNode }) {
  return (
    <section id={id} className="mt-5 scroll-mt-24 border border-line bg-white p-7">
      <h2 className="mb-4 text-[20px] font-bold">{title}</h2>
      {children}
    </section>
  );
}
