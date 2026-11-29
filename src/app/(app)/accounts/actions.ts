"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import { describeDbError } from "@/lib/db-error";

export type FormState = { error?: string; ok?: boolean };

const accountSchema = z.object({
  name: z.string().trim().min(1, "계좌 이름을 입력하세요.").max(50),
  institution: z.string().trim().max(50).optional().transform((v) => v || null),
});

export async function createAccount(_prev: FormState, formData: FormData): Promise<FormState> {
  const parsed = accountSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { error: parsed.error.issues[0].message };

  const supabase = await createClient();
  const { error } = await supabase.from("accounts").insert(parsed.data);
  if (error) return { error: describeDbError("계좌 추가", error) };

  revalidatePath("/accounts");
  return { ok: true };
}

export async function updateAccount(_prev: FormState, formData: FormData): Promise<FormState> {
  const id = z.string().uuid().safeParse(formData.get("id"));
  const parsed = accountSchema.safeParse(Object.fromEntries(formData));
  if (!id.success) return { error: "잘못된 요청입니다." };
  if (!parsed.success) return { error: parsed.error.issues[0].message };

  const supabase = await createClient();
  const { error } = await supabase.from("accounts").update(parsed.data).eq("id", id.data);
  if (error) return { error: describeDbError("계좌 수정", error) };

  revalidatePath("/accounts");
  revalidatePath("/assets");
  return { ok: true };
}

export async function deleteAccount(formData: FormData): Promise<void> {
  const id = z.string().uuid().parse(formData.get("id"));
  const supabase = await createClient();
  // 연결된 자산은 FK on delete set null 로 "계좌 없음"이 된다
  await supabase.from("accounts").delete().eq("id", id);
  revalidatePath("/accounts");
  revalidatePath("/assets");
}
