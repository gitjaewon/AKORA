// AI 호출을 한 곳에 모은다. 지금은 Gemini(무료 등급)를 쓰고,
// 나중에 다른 모델로 바꿀 때는 이 파일만 고치면 된다.
import { GoogleGenAI, ThinkingLevel } from "@google/genai";

const KEY = process.env.GEMINI_API_KEY ?? "";
// 앞에서부터 시도한다. 품질이 좋은 모델을 먼저 쓰고, 한도가 차거나 실패하면
// 가벼운 모델(무료 한도가 넉넉함)로 넘어간다.
const MODELS = (process.env.GEMINI_MODELS ?? "gemini-3.8-flash,gemini-3.5-flash,gemini-3.5-flash-lite,gemini-flash-lite-latest").split(",");
const TIMEOUT_MS = 60_000;

// 하루 한도를 다 쓴 모델은 이번 실행 동안 건너뛴다
const exhausted = new Set<string>();

export const aiEnabled = () => !!KEY;

/** JSON 스키마에 맞는 결과를 받는다. 모든 모델이 실패하면 null. */
export async function generateJson<T>(prompt: string, schema: object, system: string): Promise<{ data: T; model: string } | null> {
  if (!KEY) return null;
  const ai = new GoogleGenAI({ apiKey: KEY, apiVersion: "v1beta" });
  for (const model of MODELS) {
    if (exhausted.has(model)) continue;
    for (let attempt = 0; attempt < 2; attempt++) {
      try {
        const res = await ai.models.generateContent({
          model,
          contents: prompt,
          config: {
            systemInstruction: system,
            responseMimeType: "application/json",
            responseJsonSchema: schema,
            temperature: 0.2,
            // 2.5 계열은 thinkingBudget, 3 계열은 thinkingLevel을 쓴다
            thinkingConfig: model.startsWith("gemini-2.5") ? { thinkingBudget: 0 } : { thinkingLevel: ThinkingLevel.LOW },
            abortSignal: AbortSignal.timeout(TIMEOUT_MS),
          },
        });
        const text = res.text;
        if (!text) throw new Error("빈 응답");
        return { data: JSON.parse(text) as T, model: res.modelVersion ?? model };
      } catch (e) {
        const msg = (e as Error).message;
        if (msg.includes("PerDay")) {
          console.warn(`  [AI] ${model} 오늘 무료 한도 소진, 다음 모델로`);
          exhausted.add(model);
          break;
        }
        // 분당 한도(429)는 잠시 기다렸다가 같은 모델로 한 번 더
        if (attempt === 0 && msg.includes('"code":429')) {
          console.warn(`  [AI] ${model} 분당 한도 초과, 40초 뒤 다시 시도`);
          await new Promise((r) => setTimeout(r, 40_000));
          continue;
        }
        console.warn(`  [AI] ${model} 실패: ${msg.slice(0, 120)}`);
        break;
      }
    }
  }
  return null;
}
