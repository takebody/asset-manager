import { createClient } from "@/lib/supabase/server";
import type { Account } from "@/lib/types";
import { AccountForm, AccountRow } from "./account-forms";

export default async function AccountsPage() {
  const supabase = await createClient();
  const [{ data: accounts }, { data: assets }] = await Promise.all([
    supabase.from("accounts").select("*").order("created_at"),
    supabase.from("assets").select("account_id").eq("is_archived", false),
  ]);

  const assetCount = new Map<string, number>();
  for (const a of assets ?? []) {
    if (a.account_id) assetCount.set(a.account_id, (assetCount.get(a.account_id) ?? 0) + 1);
  }

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-semibold">계좌</h1>

      <section className="card">
        <h2 className="mb-3 font-medium">새 계좌</h2>
        <AccountForm />
      </section>

      <section className="card">
        <h2 className="mb-3 font-medium">등록된 계좌</h2>
        {!accounts?.length ? (
          <p className="text-sm text-zinc-500">아직 등록된 계좌가 없습니다.</p>
        ) : (
          <ul className="divide-y divide-zinc-100">
            {(accounts as Account[]).map((acc) => (
              <AccountRow key={acc.id} account={acc} assetCount={assetCount.get(acc.id) ?? 0} />
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
