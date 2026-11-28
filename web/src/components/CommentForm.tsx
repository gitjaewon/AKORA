"use client";
import { useActionState, useEffect, useRef } from "react";
import { addComment, type FormState } from "@/app/actions";

const STANCES = [
  { v: "agree", label: "찬성" },
  { v: "neutral", label: "중립" },
  { v: "disagree", label: "반대" },
];

export function CommentForm({ billId }: { billId: string }) {
  const [state, action, pending] = useActionState<FormState, FormData>(addComment.bind(null, billId), undefined);
  const ref = useRef<HTMLFormElement>(null);
  useEffect(() => {
    if (state && !state.error) ref.current?.reset();
  }, [state]);
  return (
    <form ref={ref} action={action} className="rounded-xl border border-line bg-white p-4">
      <fieldset className="flex gap-2">
        <legend className="sr-only">입장</legend>
        {STANCES.map((s) => (
          <label key={s.v} className="cursor-pointer">
            <input type="radio" name="stance" value={s.v} defaultChecked={s.v === "neutral"} className="peer sr-only" />
            <span className="inline-block rounded-full border border-line px-3.5 py-1.5 text-[14px] font-medium text-sub peer-checked:border-navy-800 peer-checked:bg-navy-800 peer-checked:text-white peer-focus-visible:outline-2">
              {s.label}
            </span>
          </label>
        ))}
      </fieldset>
      <textarea
        name="body"
        rows={3}
        maxLength={1000}
        required
        placeholder="주장과 근거를 함께 적어 주세요. 사람이 아니라 법과 정책을 이야기해요."
        className="mt-3 w-full resize-y rounded-lg border border-line p-3 text-[15px] outline-none focus:border-navy-700"
      />
      <div className="mt-2 flex items-center justify-between">
        <p className="text-[13px] text-passed" role="alert">{state?.error}</p>
        <button disabled={pending} className="rounded-lg bg-navy-800 px-5 py-2.5 text-[15px] font-semibold text-white hover:bg-navy-900 disabled:opacity-60">
          {pending ? "올리는 중…" : "의견 올리기"}
        </button>
      </div>
    </form>
  );
}
