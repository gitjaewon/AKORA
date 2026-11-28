import { PHASE_LABEL, phaseOf } from "@/lib/bill";

const STYLE = {
  ongoing: "bg-ongoing-bg text-ongoing",
  passed: "bg-passed-bg text-passed",
  promulgated: "bg-done-bg text-done",
  ended: "bg-ended-bg text-ended",
} as const;

export function StatusBadge({ status, detail = false }: { status: string; detail?: boolean }) {
  const phase = phaseOf(status);
  const label = detail && phase !== "ongoing" ? status : PHASE_LABEL[phase];
  return <span className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-[13px] font-semibold ${STYLE[phase]}`}>{label}</span>;
}
