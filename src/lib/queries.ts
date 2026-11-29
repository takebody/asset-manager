import type { SupabaseClient } from "@supabase/supabase-js";
import type { Account, Asset } from "@/lib/types";

export type AssetWithCurrent = Asset & {
  /** 주식: 현재 보유 수량 */
  quantity: number | null;
  /** 수동 자산: 가장 최근에 기록된 금액 */
  latest_value_krw: number | null;
  /** 수동 자산: latest_value_krw 가 기록된 월 */
  latest_value_month: string | null;
};

/** 자산 목록 + 현재 수량/최근 금액 */
export async function fetchAssetsWithCurrent(supabase: SupabaseClient, opts: { assetId?: string } = {}) {
  let assetQuery = supabase.from("assets").select("*").order("category").order("created_at");
  let holdingQuery = supabase.from("current_holdings").select("asset_id, quantity");
  let valueQuery = supabase
    .from("monthly_values")
    .select("asset_id, month, value_krw")
    .eq("source", "MANUAL")
    .order("month", { ascending: false });

  if (opts.assetId) {
    assetQuery = assetQuery.eq("id", opts.assetId);
    holdingQuery = holdingQuery.eq("asset_id", opts.assetId);
    valueQuery = valueQuery.eq("asset_id", opts.assetId).limit(1);
  }

  const [{ data: assets }, { data: holdings }, { data: values }] = await Promise.all([
    assetQuery,
    holdingQuery,
    valueQuery,
  ]);

  const qtyByAsset = new Map((holdings ?? []).map((h) => [h.asset_id as string, Number(h.quantity)]));
  const latestByAsset = new Map<string, { month: string; value_krw: number }>();
  for (const v of values ?? []) {
    if (!latestByAsset.has(v.asset_id)) latestByAsset.set(v.asset_id, { month: v.month, value_krw: Number(v.value_krw) });
  }

  return ((assets ?? []) as Asset[]).map<AssetWithCurrent>((a) => ({
    ...a,
    quantity: qtyByAsset.get(a.id) ?? null,
    latest_value_krw: latestByAsset.get(a.id)?.value_krw ?? null,
    latest_value_month: latestByAsset.get(a.id)?.month ?? null,
  }));
}

export async function fetchAccounts(supabase: SupabaseClient): Promise<Account[]> {
  const { data } = await supabase.from("accounts").select("*").order("created_at");
  return (data ?? []) as Account[];
}
