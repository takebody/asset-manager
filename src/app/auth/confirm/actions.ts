"use server";

import type { EmailOtpType } from "@supabase/supabase-js";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { isAllowedEmail } from "@/lib/env";

const OTP_TYPES: EmailOtpType[] = ["email", "magiclink", "signup", "invite", "recovery", "email_change"];

/** 확인 페이지에서 "계속"을 눌렀을 때 token_hash 로 세션 발급 (브라우저 무관) */
export async function confirmLogin(formData: FormData): Promise<void> {
  const tokenHash = String(formData.get("token_hash") ?? "");
  const type = String(formData.get("type") ?? "email") as EmailOtpType;
  if (!tokenHash || !OTP_TYPES.includes(type)) redirect("/login?error=invalid_link");

  const supabase = await createClient();
  const { data, error } = await supabase.auth.verifyOtp({ token_hash: tokenHash, type });

  if (error) {
    console.error("[auth/confirm] verifyOtp 실패:", { status: error.status, code: error.code, message: error.message });
    redirect(`/login?error=${error.code === "otp_expired" ? "expired" : "auth"}`);
  }
  if (!isAllowedEmail(data.user?.email)) {
    await supabase.auth.signOut();
    redirect("/login?error=not_allowed");
  }
  redirect("/");
}
