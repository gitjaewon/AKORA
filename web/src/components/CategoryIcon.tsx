import { Briefcase, Car, Coins, Cpu, GraduationCap, HeartHandshake, Home, Landmark, Leaf, Scale, type LucideIcon } from "lucide-react";

export const CATEGORY_STYLE: Record<string, { icon: LucideIcon; fg: string; bg: string }> = {
  "노동·취업": { icon: Briefcase, fg: "#2f5fb3", bg: "#e8effb" },
  "주거·부동산": { icon: Home, fg: "#7a4bc4", bg: "#f1ebfb" },
  "경제·금융": { icon: Coins, fg: "#b7791f", bg: "#fbf3e4" },
  "복지·연금": { icon: HeartHandshake, fg: "#c2475f", bg: "#fbeaee" },
  "교통·안전": { icon: Car, fg: "#c05621", bg: "#fcefe6" },
  "디지털·AI": { icon: Cpu, fg: "#2c7a7b", bg: "#e5f4f4" },
  "교육·청년": { icon: GraduationCap, fg: "#2b6cb0", bg: "#e6f0fa" },
  "사법·권리": { icon: Scale, fg: "#4a5568", bg: "#edf0f4" },
  "환경·에너지": { icon: Leaf, fg: "#2f855a", bg: "#e6f4ec" },
  "행정·지역": { icon: Landmark, fg: "#5a6b85", bg: "#edf1f6" },
};

export function CategoryIcon({ category, size = 18 }: { category: string; size?: number }) {
  const s = CATEGORY_STYLE[category] ?? CATEGORY_STYLE["행정·지역"];
  const Icon = s.icon;
  return <Icon size={size} color={s.fg} strokeWidth={2} aria-hidden />;
}

/** 피드 카드의 사진 자리: 분야 색과 큰 아이콘, 법 이름 */
export function CategoryArt({ category, lawName }: { category: string; lawName: string }) {
  const s = CATEGORY_STYLE[category] ?? CATEGORY_STYLE["행정·지역"];
  const Icon = s.icon;
  return (
    <div
      className="relative flex h-full w-full flex-col justify-between overflow-hidden rounded-xl p-4"
      style={{ background: s.bg }}
      aria-hidden
    >
      <Icon size={36} color={s.fg} strokeWidth={1.6} />
      <Icon size={120} color={s.fg} strokeWidth={1} className="absolute -right-6 -bottom-6 opacity-10" />
      <p className="relative line-clamp-2 text-[15px] font-bold leading-snug" style={{ color: s.fg }}>
        {lawName}
      </p>
    </div>
  );
}
