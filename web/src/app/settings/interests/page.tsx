import { redirect } from "next/navigation";
import { currentUser } from "@/lib/auth";
import { CATEGORIES } from "@/lib/laws";
import { interestsOf } from "@/lib/queries";
import { saveInterests } from "@/app/actions";
import { CategoryIcon } from "@/components/CategoryIcon";

export default async function InterestsPage({ searchParams }: PageProps<"/settings/interests">) {
  const user = await currentUser();
  if (!user) redirect("/login?next=/settings/interests");
  const { welcome } = await searchParams;
  const mine = new Set(interestsOf(user.id));
  return (
    <div className="mx-auto mt-4 max-w-[640px] border border-line bg-white p-8">
      {welcome && <p className="mb-2 text-[15px] font-semibold text-navy-800">{user.nickname}님, 반가워요!</p>}
      <h1 className="text-[24px] font-bold">관심 분야를 골라 주세요</h1>
      <p className="mt-1.5 text-[15px] text-sub">고른 분야의 법 소식을 맞춤 피드에 모아 드려요. 나중에 언제든 바꿀 수 있어요.</p>
      <form action={saveInterests} className="mt-6">
        <div className="grid grid-cols-2 gap-3">
          {CATEGORIES.map((c) => (
            <label key={c} className="cursor-pointer">
              <input type="checkbox" name="category" value={c} defaultChecked={mine.has(c)} className="peer sr-only" />
              <span className="flex items-center gap-3 rounded-xl border-2 border-line px-4 py-3.5 text-[16px] font-medium peer-checked:border-navy-800 peer-checked:bg-navy-50 peer-focus-visible:outline-2">
                <CategoryIcon category={c} size={20} />
                {c}
              </span>
            </label>
          ))}
        </div>
        <button className="mt-6 h-12 w-full rounded-lg bg-navy-800 text-[16px] font-semibold text-white hover:bg-navy-900">저장하고 맞춤 피드 보기</button>
      </form>
    </div>
  );
}
