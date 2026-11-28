"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";

// 시안(Figma 67:210) 상단 메뉴
const ITEMS = [
  { href: "/", label: "입법·개정 소식", match: (p: string) => p === "/" || p.startsWith("/upcoming") || p.startsWith("/bill/") },
  { href: "/issues", label: "최근 이슈", match: (p: string) => p.startsWith("/issue") },
  { href: "/bills", label: "주요 입법 법안", match: (p: string) => p === "/bills" },
  { href: "/me", label: "관심 법안", match: (p: string) => p === "/me" },
];

export function NavLinks() {
  const path = usePathname();
  return (
    <nav aria-label="주 메뉴" className="hidden items-center gap-8 lg:flex min-[1400px]:gap-[80px]">
      {ITEMS.map(({ href, label, match }) => {
        const active = match(path);
        return (
          <Link
            key={href}
            href={href}
            aria-current={active ? "page" : undefined}
            className={`text-[16px] whitespace-nowrap ${active ? "font-bold text-navy-900" : "text-sub hover:text-navy-900"}`}
          >
            {label}
          </Link>
        );
      })}
    </nav>
  );
}
