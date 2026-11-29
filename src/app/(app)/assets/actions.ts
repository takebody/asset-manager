"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import { currentMonthKST } from "@/lib/month";
import { describeDbError } from "@/lib/db-error";
import { ASSET_CATEGORIES, isStock } from "@/lib/types";

export type FormState = { error?: string; ok?: boolean };

const optionalUuid = z
  .string()
  .optional()
  .transform((v) => v || null)
  .pipe(z.string().uuid().nullable());

const numberField = (label: string) =>
  z
    .string()
    .trim()
    .transform((v) => v.replaceAll(",", ""))
    .refine((v) => /^\d+(\.\d+)?$/.test(v), `${label}은(는) 0 이상의 숫자로 입력하세요.`)
    .transform(Number);

const baseSchema = z.object({
  name: z.string().trim().min(1, "자산 이름을 입력하세요.").max(80),
  account_id: optionalUuid,
});

const TICKER_RULES = {
  KR_STOCK: { re: /^[0-9A-Z]{6}$/, hint: "국내 종목코드는 6자리입니다 (예: 005930)." },
  US_STOCK: { re: /^[A-Z][A-Z0-9.\-]{0,9}$/, hint: "미국 티커를 입력하세요 (예: AAPL, BRK.B)." },
} as const;

function revalidateAll() {
  revalidatePath("/assets");
  revalidatePath("/accounts");
  revalidatePath("/");
}

export async function createAsset(_prev: FormState, formData: FormData): Promise<FormState> {
  const raw = Object.fromEntries(formData) as Record<string, string>;
  const category = z.enum(ASSET_CATEGORIES).safeParse(raw.category);
  const base = baseSchema.safeParse(raw);
  if (!category.success) return { error: "자산 종류를 선택하세요." };
  if (!base.success) return { error: base.error.issues[0].message };

  const supabase = await createClient();
  const month = currentMonthKST();

  if (isStock(category.data)) {
    const rule = TICKER_RULES[category.data as keyof typeof TICKER_RULES];
    const ticker = (raw.ticker ?? "").trim().toUpperCase();
    if (!rule.re.test(ticker)) return { error: rule.hint };
    const qty = numberField("수량").safeParse(raw.quantity ?? "");
    if (!qty.success) return { error: qty.error.issues[0].message };

    const isKR = category.data === "KR_STOCK";
    const { data: asset, error } = await supabase
      .from("assets")
      .insert({
        ...base.data,
        category: category.data,
        ticker,
        market: isKR ? "KRX" : "US",
        currency: isKR ? "KRW" : "USD",
        valuation_mode: "AUTO",
      })
      .select("id")
      .single();
    if (error || !asset) return { error: describeDbError("자산 추가", error, "자산 저장에 실패했습니다.") };

    const { error: hErr } = await supabase
      .from("holding_changes")
      .insert({ asset_id: asset.id, effective_month: month, quantity: qty.data });
    if (hErr) {
      await supabase.from("assets").delete().eq("id", asset.id);
      return { error: describeDbError("수량 기록", hErr, "수량 저장에 실패했습니다.") };
    }
  } else {
    const value = numberField("금액").safeParse(raw.value_krw ?? "");
    if (!value.success) return { error: value.error.issues[0].message };

    const { data: asset, error } = await supabase
      .from("assets")
      .insert({ ...base.data, category: category.data, currency: "KRW", valuation_mode: "MANUAL" })
      .select("id")
      .single();
    if (error || !asset) return { error: describeDbError("자산 추가", error, "자산 저장에 실패했습니다.") };

    const { error: vErr } = await supabase
      .from("monthly_values")
      .insert({ asset_id: asset.id, month, value_krw: Math.round(value.data), source: "MANUAL" });
    if (vErr) {
      await supabase.from("assets").delete().eq("id", asset.id);
      return { error: describeDbError("금액 기록", vErr, "금액 저장에 실패했습니다.") };
    }
  }

  revalidateAll();
  return { ok: true };
}

export async function updateAsset(_prev: FormState, formData: FormData): Promise<FormState> {
  const raw = Object.fromEntries(formData) as Record<string, string>;
  const id = z.string().uuid().safeParse(raw.id);
  const base = baseSchema.safeParse(raw);
  if (!id.success) return { error: "잘못된 요청입니다." };
  if (!base.success) return { error: base.error.issues[0].message };

  const supabase = await createClient();
  const { data: asset } = await supabase.from("assets").select("category").eq("id", id.data).single();
  if (!asset) return { error: "자산을 찾을 수 없습니다." };

  const month = currentMonthKST();

  if (isStock(asset.category)) {
    const qty = numberField("수량").safeParse(raw.quantity ?? "");
    if (!qty.success) return { error: qty.error.issues[0].message };
    const { error } = await supabase
      .from("holding_changes")
      .upsert({ asset_id: id.data, effective_month: month, quantity: qty.data }, { onConflict: "asset_id,effective_month" });
    if (error) return { error: describeDbError("수량 수정", error, "수량 저장에 실패했습니다.") };
  } else {
    const value = numberField("금액").safeParse(raw.value_krw ?? "");
    if (!value.success) return { error: value.error.issues[0].message };
    const { error } = await supabase.from("monthly_values").upsert(
      { asset_id: id.data, month, value_krw: Math.round(value.data), source: "MANUAL", updated_at: new Date().toISOString() },
      { onConflict: "asset_id,month" },
    );
    if (error) return { error: describeDbError("금액 수정", error, "금액 저장에 실패했습니다.") };
  }

  const { error } = await supabase.from("assets").update(base.data).eq("id", id.data);
  if (error) return { error: describeDbError("자산 수정", error) };

  revalidateAll();
  revalidatePath(`/assets/${id.data}`);
  return { ok: true };
}

export async function setArchived(formData: FormData): Promise<void> {
  const id = z.string().uuid().parse(formData.get("id"));
  const archived = formData.get("archived") === "true";
  const supabase = await createClient();
  await supabase.from("assets").update({ is_archived: archived }).eq("id", id);
  revalidateAll();
  revalidatePath(`/assets/${id}`);
}

export async function deleteAsset(formData: FormData): Promise<void> {
  const id = z.string().uuid().parse(formData.get("id"));
  const supabase = await createClient();
  await supabase.from("assets").delete().eq("id", id);
  revalidateAll();
  redirect("/assets");
}
