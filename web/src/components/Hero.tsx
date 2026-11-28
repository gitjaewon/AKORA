"use client";
import Link from "next/link";
import { useEffect, useState } from "react";

export type Slide = { href: string; label: string; line1: string; line2: string; sub: string };

// 시안(Figma 67:210) "대표 기사": 1160×414, 남색 상단선 6px, 왼쪽 글 영역 402px, 오른쪽 국회의사당 사진
export function Hero({ slides }: { slides: Slide[] }) {
  const [i, setI] = useState(0);
  const n = slides.length;
  useEffect(() => {
    if (n < 2) return;
    const t = setInterval(() => setI((v) => (v + 1) % n), 7000);
    return () => clearInterval(t);
  }, [n]);
  if (!n) return null;
  const s = slides[i];
  return (
    <section aria-roledescription="carousel" aria-label="법안 뉴스" className="relative border border-line-strong">
      <div className="h-[6px] bg-navy-900" />
      <div className="flex h-[408px]">
        <Link href={s.href} className="relative flex w-[402px] shrink-0 flex-col px-[27px] pt-[35px] hover:bg-navy-50/40">
          <p className="text-[17px] font-bold text-navy-900">{s.label}</p>
          <h2 className={`mt-[45px] leading-[1.22] font-bold text-navy-900 ${s.line2.length > 10 ? "text-[32px]" : "text-[40px]"}`}>
            {s.line1}
            <br />
            {s.line2}
          </h2>
          <p className="mt-[20px] line-clamp-3 text-[18px] leading-[1.35] text-sub">{s.sub}</p>
        </Link>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/figma/assembly.jpg" alt="국회의사당" className="h-full min-w-0 flex-1 object-cover" />
      </div>
      {n > 1 && (
        <div className="absolute top-[357px] left-[174px] flex items-center gap-[12px]">
          {slides.map((_, k) => (
            <button
              key={k}
              onClick={() => setI(k)}
              aria-label={`${k + 1}번째 법안 뉴스`}
              aria-current={k === i ? "true" : undefined}
              className={`rounded-full ${k === i ? "size-[10px] bg-navy-900" : "size-[8px] bg-[#bcc2cb]"}`}
            />
          ))}
        </div>
      )}
    </section>
  );
}
