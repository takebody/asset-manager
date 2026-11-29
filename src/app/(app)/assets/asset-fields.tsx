import type { Account } from "@/lib/types";

export function AccountSelect({ accounts, defaultValue }: { accounts: Account[]; defaultValue?: string | null }) {
  return (
    <div>
      <label className="label" htmlFor="asset-account">계좌 (선택)</label>
      <select id="asset-account" name="account_id" defaultValue={defaultValue ?? ""} className="input">
        <option value="">계좌 없음</option>
        {accounts.map((a) => (
          <option key={a.id} value={a.id}>
            {a.name}
            {a.institution ? ` (${a.institution})` : ""}
          </option>
        ))}
      </select>
    </div>
  );
}

export function NumberInput({
  id,
  name,
  label,
  defaultValue,
  suffix,
  hint,
}: {
  id: string;
  name: string;
  label: string;
  defaultValue?: number | null;
  suffix: string;
  hint?: string;
}) {
  return (
    <div>
      <label className="label" htmlFor={id}>{label}</label>
      <div className="relative">
        <input
          id={id}
          name={name}
          inputMode="decimal"
          required
          defaultValue={defaultValue ?? ""}
          className="input pr-10 text-right"
        />
        <span className="pointer-events-none absolute inset-y-0 right-3 flex items-center text-sm text-zinc-500">{suffix}</span>
      </div>
      {hint && <p className="mt-1 text-xs text-zinc-500">{hint}</p>}
    </div>
  );
}
