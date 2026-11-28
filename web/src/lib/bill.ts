import { josa, lawInfo } from "./laws.ts";

export type Bill = {
  bill_id: string;
  bill_no: string;
  name: string;
  law_name: string;
  proposer: string | null;
  proposer_kind: string | null;
  committee: string | null;
  proposed_at: string | null;
  status: string;
  decided_at: string | null;
  promulgated_at: string | null;
  prom_no: string | null;
  link: string | null;
  category: string;
  ai_title: string | null;
  ai_summary: string | null;
  ai_changes: string | null;
};

const ONGOING = ["발의", "위원회 심사", "본회의 심의"];
const PASSED = ["원안가결", "수정가결"];

export type Phase = "ongoing" | "passed" | "promulgated" | "ended";

export function phaseOf(status: string): Phase {
  if (ONGOING.includes(status)) return "ongoing";
  if (PASSED.includes(status)) return "passed";
  if (status === "공포") return "promulgated";
  return "ended";
}

export const PHASE_LABEL: Record<Phase, string> = {
  ongoing: "입법 진행 중",
  passed: "국회 통과",
  promulgated: "공포 완료",
  ended: "종료",
};

/** 법안명과 상태만으로 만드는 쉬운 제목. 법안 내용은 추측하지 않는다. */
export function easyTitle(b: Bill): string {
  if (b.ai_title) return b.ai_title;
  const law = b.law_name;
  const isNew = b.name.includes("제정") || !/개정|폐지/.test(b.name) && !lawInfo(law);
  const target = isNew ? `${law}${josa(law, "을", "를")} 새로 만들자는 법안` : `${law} 개정안`;
  switch (b.status) {
    case "발의":
      return isNew ? `${target}이 발의됐어요` : `${law}${josa(law, "을", "를")} 바꾸자는 법안이 발의됐어요`;
    case "위원회 심사":
      return `${target}, 위원회에서 심사 중이에요`;
    case "본회의 심의":
      return `${target}, 본회의 표결을 앞두고 있어요`;
    case "원안가결":
    case "수정가결":
      return `${target}이 국회를 통과했어요`;
    case "공포":
      return `${target}이 공포됐어요`;
    case "대안반영폐기":
      return `${target}이 다른 법안(대안)에 합쳐졌어요`;
    case "철회":
      return `${target}이 철회됐어요`;
    case "부결":
      return `${target}이 부결됐어요`;
    default:
      return `${target}이 폐기됐어요`;
  }
}

export function aboutLaw(b: Bill): string {
  if (b.ai_summary) return b.ai_summary;
  return lawInfo(b.law_name)?.about ?? `${b.law_name}에 관한 법안이에요. 자세한 내용은 국회 원문에서 확인할 수 있어요.`;
}

export function whoIsAffected(b: Bill): string[] {
  return lawInfo(b.law_name)?.who ?? [];
}

export type Step = { label: string; date: string | null; done: boolean; current: boolean };

/** 발의 → 위원회 심사 → 본회의 의결 → 공포 → 시행 */
export function timeline(b: Bill): Step[] {
  const phase = phaseOf(b.status);
  const reachedCommittee = b.status !== "발의" || !!b.committee;
  const steps: Step[] = [
    { label: "발의", date: b.proposed_at, done: true, current: false },
    { label: "위원회 심사", date: null, done: reachedCommittee, current: false },
    { label: phase === "ended" ? b.status : "본회의 의결", date: phase === "ongoing" ? null : b.decided_at, done: phase !== "ongoing", current: false },
    { label: "공포", date: b.promulgated_at, done: phase === "promulgated", current: false },
    { label: "시행", date: null, done: false, current: false },
  ];
  if (phase === "ended") steps.splice(3);
  const firstOpen = steps.findIndex((s) => !s.done);
  if (firstOpen > 0 && phase !== "ended") steps[firstOpen].current = true;
  return steps;
}

export function timeAgo(iso: string | null): string {
  if (!iso) return "";
  const d = new Date(iso.length === 10 ? `${iso}T00:00:00+09:00` : iso.replace(" ", "T") + "Z");
  const diff = (Date.now() - d.getTime()) / 1000;
  if (diff < 60) return "방금 전";
  if (diff < 3600) return `${Math.floor(diff / 60)}분 전`;
  if (diff < 86400) return `${Math.floor(diff / 3600)}시간 전`;
  if (diff < 86400 * 30) return `${Math.floor(diff / 86400)}일 전`;
  return iso.slice(0, 10);
}
