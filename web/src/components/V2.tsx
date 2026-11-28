import Link from "next/link";
import type { ReactNode } from "react";

// 시안 V2(Figma 110:147) 공통 조각: 섹션 제목(24px + 남색 2px 줄), 카드(테두리 #dce2ea, 안쪽 20px), 버튼

export function SectionHead({ title, children }: { title: string; children?: ReactNode }) {
  return (
    <div className="flex flex-col gap-[14px]">
      <div className="flex items-end">
        <h2 className="text-[24px] font-bold text-navy-900">{title}</h2>
        {children && <div className="ml-auto pb-1 text-[13px] text-sub">{children}</div>}
      </div>
      <div className="h-[2px] bg-navy-900" />
    </div>
  );
}

export function Card({ children, className = "" }: { children: ReactNode; className?: string }) {
  return <div className={`flex flex-col items-start gap-[12px] border border-[#dce2ea] bg-white p-[20px] ${className}`}>{children}</div>;
}

export function OutlineButton({ href, children, external }: { href: string; children: ReactNode; external?: boolean }) {
  const cls = "border border-navy-900 bg-white px-[14px] py-[10px] text-[14px] font-bold text-navy-900 hover:bg-navy-50";
  return external ? (
    <a href={href} target="_blank" rel="noreferrer" className={cls}>
      {children}
    </a>
  ) : (
    <Link href={href} className={cls}>
      {children}
    </Link>
  );
}

export function SolidButton({ href, children }: { href: string; children: ReactNode }) {
  return (
    <Link href={href} className="border border-navy-900 bg-navy-900 px-[16px] py-[10px] text-[14px] font-bold text-white hover:bg-navy-800">
      {children}
    </Link>
  );
}
