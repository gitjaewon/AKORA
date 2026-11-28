import Link from "next/link";
import { currentUser } from "@/lib/auth";
import { feed, type Tab } from "@/lib/queries";
import { CATEGORIES } from "@/lib/laws";
import { BillCard } from "@/components/BillCard";

// "주요 입법 법안": 반응 많은 순 / 최신 순, 분야 필터
export default async function BillsPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const sp = await searchParams;
  const sort: Tab = sp.sort === "latest" ? "latest" : "issue";
  const category = typeof sp.category === "string" && (CATEGORIES as readonly string[]).includes(sp.category) ? sp.category : undefined;
  const user = await currentUser();
  const bills = feed({ tab: sort, uid: user?.id ?? null, category, limit: 60 });
  const qs = (o: Record<string, string | undefined>) => {
    const p = new URLSearchParams(Object.entries({ sort: sort === "latest" ? "latest" : undefined, category, ...o }).filter(([, v]) => v) as [string, string][]);
    return `/bills${p.size ? `?${p}` : ""}`;
  };

  return (
    <>
      <div className="flex items-end gap-6 pt-[10px]">
        <h1 className="text-[27px] font-bold text-ink">주요 입법 법안</h1>
        <nav className="flex gap-4 pb-1 text-[15px]">
          <Link href={qs({ sort: undefined })} className={sort === "issue" ? "font-bold text-navy-900" : "text-sub"}>반응 많은 순</Link>
          <Link href={qs({ sort: "latest" })} className={sort === "latest" ? "font-bold text-navy-900" : "text-sub"}>최신 순</Link>
        </nav>
      </div>
      <div className="relative mt-[17px] h-[3px] bg-line-strong">
        <span className="absolute -top-[3px] left-0 h-[5px] w-[98px] bg-navy-900" aria-hidden />
      </div>

      <div className="mt-5 flex flex-wrap gap-2">
        <Link href={qs({ category: undefined })} className={`border px-3 py-1.5 text-[13px] ${!category ? "border-navy-900 bg-navy-900 text-white" : "border-line text-sub"}`}>전체</Link>
        {CATEGORIES.map((c) => (
          <Link key={c} href={qs({ category: c })} className={`border px-3 py-1.5 text-[13px] ${category === c ? "border-navy-900 bg-navy-900 text-white" : "border-line text-sub hover:text-navy-900"}`}>
            {c}
          </Link>
        ))}
      </div>

      <div className="mt-[21px] grid grid-cols-1 gap-[22px] md:grid-cols-3">
        {bills.map((b) => (
          <BillCard key={b.bill_id} bill={b} />
        ))}
      </div>
      {bills.length === 0 && <p className="mt-6 border border-line p-8 text-center text-sub">이 분야의 법안이 아직 없어요.</p>}
    </>
  );
}
