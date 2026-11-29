"use client";

import { useActionState } from "react";
import { sendMagicLink, type LoginState } from "./actions";

export function LoginForm({ initialError }: { initialError?: string }) {
  const [state, action, pending] = useActionState<LoginState, FormData>(
    sendMagicLink,
    initialError ? { status: "error", message: initialError } : { status: "idle" },
  );

  return (
    <>
      <form action={action} className="mt-6 space-y-3">
        <label className="block text-sm font-medium" htmlFor="email">
          이메일
        </label>
        <input id="email" name="email" type="email" required autoComplete="email" className="input" />
        <button type="submit" disabled={pending} className="btn-primary w-full">
          {pending ? "보내는 중…" : "로그인 링크 받기"}
        </button>
      </form>

      {state.message && (
        <p className={`mt-4 text-sm ${state.status === "error" ? "text-red-600" : "text-emerald-700"}`} role="status">
          {state.message}
        </p>
      )}
    </>
  );
}
