// AI 연결 확인용: npm run ai:check
import { generateJson } from "../src/lib/ai.ts";
const t = Date.now();
const r = await generateJson<{ laws: string[] }>(
  "음주운전 사건 기사와 관련된 한국 법률 이름 두 개를 알려줘.",
  { type: "object", properties: { laws: { type: "array", items: { type: "string" } } }, required: ["laws"] },
  "짧게 답해.",
);
console.log(r ? `${r.model} ${Date.now() - t}ms ${JSON.stringify(r.data)}` : "모든 모델 실패");
