"use client";

import { useActionState, useEffect, useRef, useState } from "react";
import { ASSET_CATEGORIES, CATEGORY_LABEL, isStock, type Account, type AssetCategory } from "@/lib/types";
import { createAsset, type FormState } from "./actions";
import { AccountSelect, NumberInput } from "./asset-fields";

const TICKER_PLACEHOLDER: Partial<Record<AssetCategory, string>> = {
  KR_STOCK: "예: 005930",
  US_STOCK: "예: AAPL",
};

const NAME_PLACEHOLDER: Record<AssetCategory, string> = {
  KR_STOCK: "예: 삼성전자",
  US_STOCK: "예: Apple",
  CASH: "예: 파킹통장",
  PENSION: "예: IRP",
  REAL_ESTATE: "예: 거주 아파트",
};

export function NewAssetForm({ accounts }: { accounts: Account[] }) {
  const [category, setCategory] = useState<AssetCategory>("KR_STOCK");
  const [state, action, pending] = useActionState<FormState, FormData>(createAsset, {});
  const formRef = useRef<HTMLFormElement>(null);

  useEffect(() => {
    if (state.ok) formRef.current?.reset();
  }, [state]);

  const stock = isStock(category);

  return (
    <form ref={formRef} action={action} className="space-y-4">
      <fieldset>
        <legend className="label">자산 종류</legend>
        <div className="flex flex-wrap gap-2">
          {ASSET_CATEGORIES.map((c) => (
            <label
              key={c}
              className={`cursor-pointer rounded-full border px-3 py-1.5 text-sm ${
                category === c ? "border-zinc-900 bg-zinc-900 text-white" : "border-zinc-300 bg-white hover:bg-zinc-50"
              }`}
            >
              <input
                type="radio"
                name="category"
                value={c}
                checked={category === c}
                onChange={() => setCategory(c)}
                className="sr-only"
              />
              {CATEGORY_LABEL[c]}
            </label>
          ))}
        </div>
      </fieldset>

      <div className="grid gap-3 sm:grid-cols-2">
        {stock && (
          <div>
            <label className="label" htmlFor="asset-ticker">
              {category === "KR_STOCK" ? "종목코드" : "티커"}
            </label>
            <input
              id="asset-ticker"
              name="ticker"
              required
              autoCapitalize="characters"
              placeholder={TICKER_PLACEHOLDER[category]}
              className="input uppercase"
            />
          </div>
        )}
        <div>
          <label className="label" htmlFor="asset-name">이름</label>
          <input id="asset-name" name="name" required maxLength={80} placeholder={NAME_PLACEHOLDER[category]} className="input" />
        </div>
        <AccountSelect accounts={accounts} />
        {stock ? (
          <NumberInput id="asset-qty" name="quantity" label="보유 수량" suffix="주" hint="시세는 자동으로 반영됩니다 (M3)." />
        ) : (
          <NumberInput id="asset-value" name="value_krw" label="현재 금액" suffix="원" hint="이번 달 금액으로 저장됩니다." />
        )}
      </div>

      <div className="flex items-center gap-3">
        <button className="btn-primary" disabled={pending}>{pending ? "저장 중…" : "자산 추가"}</button>
        {state.error && <p className="text-sm text-red-600">{state.error}</p>}
        {state.ok && <p className="text-sm text-emerald-700">추가했습니다.</p>}
      </div>
    </form>
  );
}
