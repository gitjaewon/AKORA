import Link from "next/link";
import { currentUser } from "@/lib/auth";
import { unreadCount } from "@/lib/queries";
import { logout } from "@/app/actions";
import { NavLinks } from "./NavLinks";

// 시안(Figma 67:210): 높이 81, 하단 경계 #e2e6ec, 아이콘은 Figma에서 받은 SVG
const ICON = 21;

export async function Header() {
  const user = await currentUser();
  const unread = user ? unreadCount(user.id) : 0;
  return (
    <header className="sticky top-0 z-30 border-b border-line bg-white">
      <div className="flex h-[81px] items-center gap-6 px-6 min-[1400px]:gap-10 min-[1400px]:px-[52px]">
        <Link href="/" className="flex shrink-0 items-baseline gap-[14px]" aria-label="AKORA 홈">
          <span className="font-logo text-[33px] leading-none font-bold text-navy-900">AKORA</span>
          <span className="text-[15.7px] text-ink">아코라</span>
        </Link>

        <div className="min-[1400px]:ml-[40px]">
          <NavLinks />
        </div>

        <div className="ml-auto flex shrink-0 items-center">
          <form action="/search" role="search" className="flex items-center gap-[10px]">
            <input
              name="q"
              placeholder="법안 검색"
              aria-label="법안 검색"
              className="h-[34px] w-[150px] rounded-[8px] min-[1400px]:w-[198px] border border-[#d8e0ea] bg-white px-[11px] text-[13px] text-ink outline-none placeholder:text-sub focus:border-navy-900"
            />
            <button aria-label="검색" className="grid size-[21px] place-items-center">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img className="shrink-0" src="/figma/search.svg" width={ICON} height={ICON} alt="" />
            </button>
          </form>

          <Link href={user ? "/notifications" : "/login?next=/notifications"} className="relative ml-6 shrink-0 min-[1400px]:ml-[52px]" aria-label={`알림 ${unread}개`}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img className="shrink-0" src="/figma/bell.svg" width={ICON} height={ICON} alt="" />
            {unread > 0 && <span className="absolute -top-0.5 -right-0.5 size-2 rounded-full bg-passed ring-2 ring-white" />}
          </Link>

          {user ? (
            <details className="relative ml-6 shrink-0 min-[1400px]:ml-[52px]">
              <summary className="flex cursor-pointer list-none items-center" aria-label={`${user.nickname} 메뉴`}>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img className="shrink-0" src="/figma/profile.svg" width={ICON} height={ICON} alt="" />
              </summary>
              <div className="absolute right-0 mt-3 w-48 border border-line bg-white p-1.5 shadow-lg">
                <p className="px-3 py-2 text-[13px] text-sub">{user.nickname}님</p>
                <Link href="/me" className="block px-3 py-2 text-sm hover:bg-navy-50">관심 법안</Link>
                <Link href="/settings/interests" className="block px-3 py-2 text-sm hover:bg-navy-50">관심 분야 설정</Link>
                <Link href="/ranking" className="block px-3 py-2 text-sm hover:bg-navy-50">인기 검색 순위</Link>
                <form action={logout}>
                  <button className="w-full px-3 py-2 text-left text-sm text-sub hover:bg-navy-50">로그아웃</button>
                </form>
              </div>
            </details>
          ) : (
            <Link href="/login" className="ml-6 shrink-0 min-[1400px]:ml-[52px]" aria-label="로그인">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img className="shrink-0" src="/figma/profile.svg" width={ICON} height={ICON} alt="" />
            </Link>
          )}
        </div>
      </div>
    </header>
  );
}
