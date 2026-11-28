"use client";
import Link from "next/link";
import { useActionState } from "react";
import { login, signup, type FormState } from "@/app/actions";

const input = "mt-1.5 h-12 w-full rounded-lg border border-line bg-white px-4 text-[15px] outline-none focus:border-navy-700";

export function AuthForm({ mode, next = "/" }: { mode: "login" | "signup"; next?: string }) {
  const [state, action, pending] = useActionState<FormState, FormData>(mode === "login" ? login : signup, undefined);
  const isSignup = mode === "signup";
  return (
    <div className="mx-auto mt-10 max-w-[420px] border border-line bg-white p-8">
      <h1 className="text-[24px] font-bold">{isSignup ? "AKORA 가입하기" : "로그인"}</h1>
      <p className="mt-1.5 text-[15px] text-sub">의견은 자유롭게, 발언은 책임 있게.</p>
      <form action={action} className="mt-6 flex flex-col gap-4">
        <input type="hidden" name="next" value={next} />
        <label className="text-[14px] font-semibold">
          {isSignup ? "이메일" : "이메일 또는 닉네임"}
          <input
            name="email"
            type={isSignup ? "email" : "text"}
            autoComplete={isSignup ? "email" : "username"}
            required
            className={input}
          />
        </label>
        {isSignup && (
          <label className="text-[14px] font-semibold">
            닉네임 <span className="font-normal text-faint">(2~12자, 토론에서 보여요)</span>
            <input name="nickname" required minLength={2} maxLength={12} className={input} />
          </label>
        )}
        <label className="text-[14px] font-semibold">
          비밀번호 {isSignup && <span className="font-normal text-faint">(8자 이상)</span>}
          <input name="password" type="password" autoComplete={isSignup ? "new-password" : "current-password"} required minLength={isSignup ? 8 : undefined} className={input} />
        </label>
        <p className="min-h-5 text-[14px] text-passed" role="alert">{state?.error}</p>
        <button disabled={pending} className="h-12 rounded-lg bg-navy-800 text-[16px] font-semibold text-white hover:bg-navy-900 disabled:opacity-60">
          {pending ? "잠시만요…" : isSignup ? "가입하기" : "로그인"}
        </button>
      </form>
      <p className="mt-5 text-center text-[14px] text-sub">
        {isSignup ? "이미 계정이 있나요? " : "처음이신가요? "}
        <Link href={isSignup ? "/login" : "/signup"} className="font-semibold text-navy-800 underline">
          {isSignup ? "로그인" : "가입하기"}
        </Link>
      </p>
      {isSignup && <p className="mt-4 text-center text-[12px] text-faint">정식 서비스에서는 본인인증 후 1인 1계정으로 운영돼요.</p>}
    </div>
  );
}
