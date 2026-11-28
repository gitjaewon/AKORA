import { readFile } from "node:fs/promises";
import path from "node:path";

// 이슈 썸네일(AI 생성 이미지)을 data/issue-images에서 읽어 보낸다
export async function GET(_req: Request, { params }: { params: Promise<{ topic: string }> }) {
  const { topic } = await params;
  if (!/^[a-z-]+$/.test(topic)) return new Response("Not found", { status: 404 });
  try {
    const file = await readFile(path.join(process.cwd(), "data", "issue-images", `${topic}.jpg`));
    return new Response(new Uint8Array(file), {
      headers: { "Content-Type": "image/jpeg", "Cache-Control": "public, max-age=3600" },
    });
  } catch {
    return new Response("Not found", { status: 404 });
  }
}
