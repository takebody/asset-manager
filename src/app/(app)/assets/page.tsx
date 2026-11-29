import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { fetchAccounts, fetchAssetsWithCurrent, type AssetWithCurrent } from "@/lib/queries";
import { formatKRW, formatQuantity } from "@/lib/month";
import { ASSET_CATEGORIES, CATEGORY_LABEL, isStock } from "@/lib/types";
import { NewAssetForm } from "./new-asset-form";

export default async function AssetsPage({ searchParams }: { searchParams: Promise<{ archived?: string }> }) {
  const showArchived = (await searchParams).archived === "1";
  const supabase = await createClient();
  const [assets, accounts] = await Promise.all([fetchAssetsWithCurrent(supabase), fetchAccounts(supabase)]);

  const accountName = new Map(accounts.map((a) => [a.id, a.name]));
  const visible = assets.filter((a) => a.is_archived === showArchived);
  const archivedCount = assets.filter((a) => a.is_archived).length;

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-semibold">자산</h1>

      {!showArchived && (
        <section className="card">
          <h2 className="mb-3 font-medium">새 자산</h2>
          <NewAssetForm accounts={accounts} />
        </section>
      )}

      <div className="flex items-center justify-between">
        <h2 className="font-medium">{showArchived ? "보관된 자산" : "보유 자산"}</h2>
        <Link href={showArchived ? "/assets" : "/assets?archived=1"} className="text-sm text-zinc-500 hover:text-zinc-900">
          {showArchived ? "← 보유 자산 보기" : `보관된 자산 (${archivedCount})`}
        </Link>
      </div>

      {visible.length === 0 ? (
        <p className="card text-sm text-zinc-500">
          {showArchived ? "보관된 자산이 없습니다." : "아직 등록된 자산이 없습니다. 위에서 추가해 보세요."}
        </p>
      ) : (
        ASSET_CATEGORIES.map((cat) => {
          const items = visible.filter((a) => a.category === cat);
          if (!items.length) return null;
          return (
            <section key={cat} className="card">
              <h3 className="mb-2 text-sm font-semibold text-zinc-500">
                {CATEGORY_LABEL[cat]} · {items.length}
              </h3>
              <ul className="divide-y divide-zinc-100">
                {items.map((a) => (
                  <AssetItem key={a.id} asset={a} accountName={a.account_id ? accountName.get(a.account_id) : undefined} />
                ))}
              </ul>
            </section>
          );
        })
      )}
    </div>
  );
}

function AssetItem({ asset, accountName }: { asset: AssetWithCurrent; accountName?: string }) {
  return (
    <li>
      <Link href={`/assets/${asset.id}`} className="-mx-2 flex items-center gap-3 rounded-lg px-2 py-3 hover:bg-zinc-50">
        <div className="min-w-0 flex-1">
          <p className="truncate font-medium">
            {asset.name}
            {asset.ticker && <span className="ml-2 text-sm font-normal text-zinc-400">{asset.ticker}</span>}
          </p>
          <p className="text-sm text-zinc-500">{accountName ?? "계좌 없음"}</p>
        </div>
        <div className="text-right text-sm">
          {isStock(asset.category) ? (
            <p className="font-medium">{formatQuantity(asset.quantity)}주</p>
          ) : (
            <>
              <p className="font-medium">{formatKRW(asset.latest_value_krw)}</p>
              {asset.latest_value_month && <p className="text-xs text-zinc-400">{asset.latest_value_month} 기준</p>}
            </>
          )}
        </div>
      </Link>
    </li>
  );
}
