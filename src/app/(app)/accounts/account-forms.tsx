"use client";

import { useActionState, useEffect, useRef, useState } from "react";
import type { Account } from "@/lib/types";
import { ConfirmButton } from "@/components/confirm-button";
import { createAccount, deleteAccount, updateAccount, type FormState } from "./actions";

export function AccountForm() {
  const [state, action, pending] = useActionState<FormState, FormData>(createAccount, {});
  const formRef = useRef<HTMLFormElement>(null);

  useEffect(() => {
    if (state.ok) formRef.current?.reset();
  }, [state]);

  return (
    <form ref={formRef} action={action} className="grid gap-3 sm:grid-cols-[1fr_1fr_auto] sm:items-end">
      <div>
        <label className="label" htmlFor="acc-name">계좌 이름</label>
        <input id="acc-name" name="name" required maxLength={50} placeholder="예: 키움 위탁" className="input" />
      </div>
      <div>
        <label className="label" htmlFor="acc-inst">금융기관 (선택)</label>
        <input id="acc-inst" name="institution" maxLength={50} placeholder="예: 키움증권" className="input" />
      </div>
      <button className="btn-primary" disabled={pending}>추가</button>
      {state.error && <p className="text-sm text-red-600 sm:col-span-3">{state.error}</p>}
    </form>
  );
}

export function AccountRow({ account, assetCount }: { account: Account; assetCount: number }) {
  const [editing, setEditing] = useState(false);
  const [state, action, pending] = useActionState<FormState, FormData>(updateAccount, {});

  useEffect(() => {
    if (state.ok) setEditing(false);
  }, [state]);

  if (editing) {
    return (
      <li className="py-3">
        <form action={action} className="grid gap-2 sm:grid-cols-[1fr_1fr_auto_auto]">
          <input type="hidden" name="id" value={account.id} />
          <input name="name" defaultValue={account.name} required maxLength={50} className="input" aria-label="계좌 이름" />
          <input name="institution" defaultValue={account.institution ?? ""} maxLength={50} className="input" aria-label="금융기관" />
          <button className="btn-primary" disabled={pending}>저장</button>
          <button type="button" className="btn-secondary" onClick={() => setEditing(false)}>취소</button>
          {state.error && <p className="text-sm text-red-600 sm:col-span-4">{state.error}</p>}
        </form>
      </li>
    );
  }

  return (
    <li className="flex items-center gap-3 py-3">
      <div className="min-w-0 flex-1">
        <p className="truncate font-medium">{account.name}</p>
        <p className="text-sm text-zinc-500">
          {account.institution ?? "기관 미입력"} · 자산 {assetCount}개
        </p>
      </div>
      <button className="btn-secondary" onClick={() => setEditing(true)}>수정</button>
      <form action={deleteAccount}>
        <input type="hidden" name="id" value={account.id} />
        <ConfirmButton
          message={assetCount > 0 ? `이 계좌의 자산 ${assetCount}개는 '계좌 없음'으로 바뀝니다. 삭제할까요?` : "계좌를 삭제할까요?"}
        >
          삭제
        </ConfirmButton>
      </form>
    </li>
  );
}
