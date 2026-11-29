import Link from "next/link";
import { notFound } from "next/navigation";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import { fetchAccounts, fetchAssetsWithCurrent } from "@/lib/queries";
import { currentMonthKST, formatQuantity } from "@/lib/month";
import { CATEGORY_LABEL, isStock } from "@/lib/types";
import { ConfirmButton } from "@/components/confirm-button";
import { deleteAsset, setArchived } from "../actions";
import { EditAssetForm } from "./edit-asset-form";

export default async function AssetDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!z.string().uuid().safeParse(id).success) notFound();

  const supabase = await createClient();
  const [[asset], accounts, { data: history }] = await Promise.all([
    fetchAssetsWithCurrent(supabase, { assetId: id }),
    fetchAccounts(supabase),
    supabase
      .from("holding_changes")
      .select("effective_month, quantity")
      .eq("asset_id", id)
      .order("effective_month", { ascending: false })
      .limit(12),
  ]);
  if (!asset) notFound();

  const stock = isStock(asset.category);

  return (
    <div className="space-y-6">
      <Link href="/assets" className="text-sm text-zinc-500 hover:text-zinc-900">← 자산 목록</Link>

      <div>
        <p className="text-sm text-zinc-500">{CATEGORY_LABEL[asset.category]}</p>
        <h1 className="text-2xl font-semibold">
          {asset.name}
          {asset.ticker && <span className="ml-2 text-base font-normal text-zinc-400">{asset.ticker}</span>}
        </h1>
        {asset.is_archived && <p className="mt-1 text-sm text-amber-700">보관된 자산입니다.</p>}
      </div>

      <section className="card">
        <h2 className="mb-1 font-medium">수정</h2>
        <p className="mb-4 text-sm text-zinc-500">
          {stock ? "수량" : "금액"} 변경은 이번 달({currentMonthKST()})부터 적용됩니다.
        </p>
        <EditAssetForm asset={asset} accounts={accounts} />
      </section>

      {stock && history && history.length > 0 && (
        <section className="card">
          <h2 className="mb-3 font-medium">수량 변경 이력</h2>
          <ul className="divide-y divide-zinc-100 text-sm">
            {history.map((h) => (
              <li key={h.effective_month} className="flex justify-between py-2">
                <span className="text-zinc-500">{h.effective_month}부터</span>
                <span className="font-medium">{formatQuantity(Number(h.quantity))}주</span>
              </li>
            ))}
          </ul>
        </section>
      )}

      <section className="card flex flex-wrap items-center gap-3">
        <form action={setArchived}>
          <input type="hidden" name="id" value={asset.id} />
          <input type="hidden" name="archived" value={String(!asset.is_archived)} />
          <button className="btn-secondary">{asset.is_archived ? "보관 해제" : "보관 (전량 매도·해지 시)"}</button>
        </form>
        <form action={deleteAsset}>
          <input type="hidden" name="id" value={asset.id} />
          <ConfirmButton message="모든 월별 기록이 함께 삭제되며 되돌릴 수 없습니다.">영구 삭제</ConfirmButton>
        </form>
      </section>
    </div>
  );
}
