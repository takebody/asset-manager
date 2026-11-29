"use client";

import { useState } from "react";

/** 두 번 눌러야 제출되는 버튼 (첫 클릭 시 확인 문구 표시) */
export function ConfirmButton({ message, children }: { message: string; children: React.ReactNode }) {
  const [armed, setArmed] = useState(false);

  if (!armed) {
    return (
      <button type="button" className="btn-danger" onClick={() => setArmed(true)}>
        {children}
      </button>
    );
  }

  return (
    <span className="flex flex-wrap items-center gap-2">
      <span className="text-sm text-zinc-600">{message}</span>
      <button type="submit" className="btn-danger font-semibold">확인</button>
      <button type="button" className="btn-secondary" onClick={() => setArmed(false)}>취소</button>
    </span>
  );
}
