"use server";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { db } from "@/lib/db";
import { checkPassword, currentUser, endSession, hashPassword, startSession } from "@/lib/auth";
import { CATEGORIES } from "@/lib/laws";

export type FormState = { error?: string } | undefined;

async function requireUser(next = "/") {
  const user = await currentUser();
  if (!user) redirect(`/login?next=${encodeURIComponent(next)}`);
  return user;
}

const safeNext = (v: FormDataEntryValue | null) => {
  const s = String(v ?? "/");
  return s.startsWith("/") && !s.startsWith("//") ? s : "/";
};

export async function signup(_: FormState, form: FormData): Promise<FormState> {
  const email = String(form.get("email") ?? "").trim().toLowerCase();
  const nickname = String(form.get("nickname") ?? "").trim();
  const password = String(form.get("password") ?? "");
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return { error: "이메일 형식을 확인해 주세요." };
  if (nickname.length < 2 || nickname.length > 12) return { error: "닉네임은 2~12자로 정해 주세요." };
  if (password.length < 8) return { error: "비밀번호는 8자 이상이어야 해요." };
  if (db.prepare("SELECT 1 FROM users WHERE email = ?").get(email)) return { error: "이미 가입된 이메일이에요." };
  if (db.prepare("SELECT 1 FROM users WHERE nickname = ?").get(nickname)) return { error: "이미 쓰고 있는 닉네임이에요." };
  const r = db.prepare("INSERT INTO users (email, nickname, password_hash) VALUES (?, ?, ?)").run(email, nickname, hashPassword(password));
  await startSession(Number(r.lastInsertRowid));
  redirect("/settings/interests?welcome=1");
}

export async function login(_: FormState, form: FormData): Promise<FormState> {
  // 이메일 또는 닉네임으로 로그인
  const id = String(form.get("email") ?? "").trim();
  const password = String(form.get("password") ?? "");
  const user = db.prepare("SELECT id, password_hash FROM users WHERE email = ? OR nickname = ?").get(id.toLowerCase(), id) as
    | { id: number; password_hash: string }
    | undefined;
  if (!user || !checkPassword(password, user.password_hash)) return { error: "아이디 또는 비밀번호가 맞지 않아요." };
  await startSession(user.id);
  redirect(safeNext(form.get("next")));
}

export async function logout() {
  await endSession();
  redirect("/");
}

export async function toggleLike(billId: string) {
  const user = await requireUser(`/bill/${billId}`);
  const del = db.prepare("DELETE FROM likes WHERE user_id = ? AND bill_id = ?").run(user.id, billId);
  if (!del.changes) db.prepare("INSERT INTO likes (user_id, bill_id) VALUES (?, ?)").run(user.id, billId);
  revalidatePath("/", "layout");
}

export async function toggleFollow(billId: string) {
  const user = await requireUser(`/bill/${billId}`);
  const del = db.prepare("DELETE FROM follows WHERE user_id = ? AND bill_id = ?").run(user.id, billId);
  if (!del.changes) db.prepare("INSERT INTO follows (user_id, bill_id) VALUES (?, ?)").run(user.id, billId);
  revalidatePath("/", "layout");
}

export async function addComment(billId: string, _: FormState, form: FormData): Promise<FormState> {
  const user = await requireUser(`/bill/${billId}`);
  const body = String(form.get("body") ?? "").trim();
  const stance = ["agree", "disagree", "neutral"].includes(String(form.get("stance"))) ? String(form.get("stance")) : "neutral";
  if (body.length < 2) return { error: "의견을 두 글자 이상 적어 주세요." };
  if (body.length > 1000) return { error: "의견은 1000자까지 쓸 수 있어요." };
  db.prepare("INSERT INTO comments (bill_id, user_id, stance, body) VALUES (?, ?, ?, ?)").run(billId, user.id, stance, body);
  revalidatePath(`/bill/${billId}`);
  return {};
}

export async function deleteComment(commentId: number, billId: string) {
  const user = await requireUser(`/bill/${billId}`);
  db.prepare("DELETE FROM comments WHERE id = ? AND user_id = ?").run(commentId, user.id);
  revalidatePath(`/bill/${billId}`);
}

export async function saveInterests(form: FormData) {
  const user = await requireUser("/settings/interests");
  const picked = form.getAll("category").map(String).filter((c) => (CATEGORIES as readonly string[]).includes(c));
  db.prepare("DELETE FROM interests WHERE user_id = ?").run(user.id);
  const ins = db.prepare("INSERT INTO interests (user_id, category) VALUES (?, ?)");
  for (const c of picked) ins.run(user.id, c);
  revalidatePath("/", "layout");
  redirect("/me");
}

export async function markAllRead() {
  const user = await requireUser("/notifications");
  db.prepare("UPDATE notifications SET is_read = 1 WHERE user_id = ?").run(user.id);
  revalidatePath("/", "layout");
}

export async function castVote(billId: string, choice: "agree" | "disagree") {
  const user = await requireUser(`/bill/${billId}`);
  const prev = db.prepare("SELECT choice FROM votes WHERE user_id = ? AND bill_id = ?").get(user.id, billId) as { choice: string } | undefined;
  if (prev?.choice === choice) db.prepare("DELETE FROM votes WHERE user_id = ? AND bill_id = ?").run(user.id, billId); // 같은 버튼 다시 누르면 취소
  else db.prepare("INSERT OR REPLACE INTO votes (user_id, bill_id, choice) VALUES (?, ?, ?)").run(user.id, billId, choice);
  revalidatePath("/", "layout");
}
