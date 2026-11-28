"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";

// 시안(Figma 67:210) 상단 메뉴
const ITEMS = [
  { href: "/", label: "입법·개정 소식", match: (p: string) => p === "/" || p.startsWith("/bill/") },
  { href: "/issues", label: "이슈 속 법률", match: (p: string) => p.startsWith("/issue") },
  { href: "/debate", label: "토론", match: (p: string) => p === "/debate" },
  { href: "/bills", label: "주요 법안", match: (p: string) => p === "/bills" },
  { href: "/me", label: "관심 법안", match: (p: string) => p === "/me" },
];

export function NavLinks() {
  const path = usePathname();
  return (
    <nav aria-label="주 메뉴" className="hidden items-center gap-[80px] lg:flex">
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
