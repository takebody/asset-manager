"use client";

import { useActionState } from "react";
import type { AssetWithCurrent } from "@/lib/queries";
import { isStock, type Account } from "@/lib/types";
import { updateAsset, type FormState } from "../actions";
import { AccountSelect, NumberInput } from "../asset-fields";

export function EditAssetForm({ asset, accounts }: { asset: AssetWithCurrent; accounts: Account[] }) {
  const [state, action, pending] = useActionState<FormState, FormData>(updateAsset, {});

  return (
    <form action={action} className="space-y-4">
      <input type="hidden" name="id" value={asset.id} />
      <div className="grid gap-3 sm:grid-cols-2">
        <div>
          <label className="label" htmlFor="edit-name">이름</label>
          <input id="edit-name" name="name" required maxLength={80} defaultValue={asset.name} className="input" />
        </div>
        <AccountSelect accounts={accounts} defaultValue={asset.account_id} />
        {isStock(asset.category) ? (
          <NumberInput id="edit-qty" name="quantity" label="보유 수량" suffix="주" defaultValue={asset.quantity} />
        ) : (
          <NumberInput id="edit-value" name="value_krw" label="현재 금액" suffix="원" defaultValue={asset.latest_value_krw} />
        )}
      </div>
      <div className="flex items-center gap-3">
        <button className="btn-primary" disabled={pending}>{pending ? "저장 중…" : "저장"}</button>
        {state.error && <p className="text-sm text-red-600">{state.error}</p>}
        {state.ok && <p className="text-sm text-emerald-700">저장했습니다.</p>}
      </div>
    </form>
  );
}
