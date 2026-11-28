import { currentUser } from "@/lib/auth";
import { logSearch, searchBills } from "@/lib/queries";
import { BillCard } from "@/components/BillCard";

export default async function SearchPage({ searchParams }: PageProps<"/search">) {
  const { q } = await searchParams;
  const query = typeof q === "string" ? q.trim().slice(0, 50) : "";
  const user = await currentUser();
  if (query.length >= 2) logSearch(query, user?.id ?? null);
  const bills = query ? searchBills(query, user?.id ?? null) : [];
  return (
    <div>
      <h1 className="text-[22px] font-bold">
        {query ? (
          <>
            &lsquo;{query}&rsquo; 검색 결과 <span className="text-sub">{bills.length}건</span>
          </>
        ) : (
          "검색어를 입력해 주세요"
        )}
      </h1>
      <div className="mt-5 grid grid-cols-1 gap-[22px] md:grid-cols-3">
        {query && bills.length === 0 && (
          <p className="col-span-full border border-line bg-white p-10 text-center text-[15px] text-sub">
            맞는 법안이 없어요. 법 이름(예: 근로기준법)이나 분야(예: 주거)로 검색해 보세요.
          </p>
        )}
        {bills.map((b) => (
          <BillCard key={b.bill_id} bill={b} />
        ))}
      </div>
    </div>
  );
}
