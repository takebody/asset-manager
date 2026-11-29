"use server";

import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { isAllowedEmail } from "@/lib/env";

export type LoginState = { status: "idle" | "sent" | "error"; message?: string };

export async function sendMagicLink(_prev: LoginState, formData: FormData): Promise<LoginState> {
  const email = String(formData.get("email") ?? "").trim();

  // 허용되지 않은 이메일에도 동일한 응답을 줘서 계정 존재 여부를 노출하지 않는다
  const sentState: LoginState = { status: "sent", message: "로그인 링크를 이메일로 보냈습니다. 메일함을 확인하세요." };
  if (!isAllowedEmail(email)) return sentState;

  const origin = (await headers()).get("origin") ?? "";
  const supabase = await createClient();
  const { error } = await supabase.auth.signInWithOtp({
    email,
    options: {
      shouldCreateUser: false, // Supabase 대시보드에서 미리 만든 사용자만 로그인
      emailRedirectTo: `${origin}/auth/callback`,
    },
  });

  if (error) {
    // 서버 터미널에만 원인 기록 (화면에는 일반화된 메시지)
    console.error("[login] signInWithOtp 실패:", { status: error.status, code: error.code, message: error.message });
    if (/fetch failed/i.test(error.message)) {
      const diag = await diagnoseSupabaseUrl();
      console.error("[login] Supabase URL 진단:", diag);
      return { status: "error", message: diag.hint };
    }
    return { status: "error", message: describeOtpError(error) };
  }
  return sentState;
}

/** NEXT_PUBLIC_SUPABASE_URL 형식·DNS 확인 (값 자체는 로그에 남기지 않음) */
async function diagnoseSupabaseUrl(): Promise<{ check: string; hint: string }> {
  const raw = process.env.NEXT_PUBLIC_SUPABASE_URL ?? "";
  const fix = ".env.local 의 NEXT_PUBLIC_SUPABASE_URL 을 Supabase 대시보드의 Project URL(https://<프로젝트ID>.supabase.co)로 고치고 서버를 재시작하세요.";

  if (raw !== raw.trim() || /["']/.test(raw)) return { check: "공백/따옴표 포함", hint: `URL 앞뒤에 공백이나 따옴표가 있습니다. ${fix}` };
  let url: URL;
  try {
    url = new URL(raw);
  } catch {
    return { check: "URL 형식 아님", hint: `URL 형식이 아닙니다. ${fix}` };
  }
  if (url.protocol !== "https:") return { check: "https 아님", hint: `https:// 로 시작해야 합니다. ${fix}` };
  if (url.pathname !== "/" && url.pathname !== "") {
    return { check: "경로 포함", hint: `URL 뒤에 경로(/rest/v1 등)가 붙어 있습니다. 도메인까지만 입력하세요. ${fix}` };
  }
  if (/YOUR-PROJECT|example\.supabase\.co/i.test(url.hostname)) {
    return { check: "예시 값 그대로", hint: `.env.example 의 예시 값이 그대로입니다. ${fix}` };
  }

  try {
    const { lookup } = await import("node:dns/promises");
    await lookup(url.hostname);
  } catch (e) {
    const code = (e as { code?: string }).code ?? "unknown";
    return {
      check: `DNS 조회 실패 (${code})`,
      hint: `Supabase 주소를 찾을 수 없습니다(${code}). 프로젝트 ID 오타이거나 프로젝트가 삭제·일시정지됐을 수 있습니다. ${fix}`,
    };
  }
  return {
    check: "DNS 정상, 연결 실패",
    hint: "Supabase 주소는 맞지만 연결에 실패했습니다. 대시보드에서 프로젝트가 일시정지(Paused) 상태인지 확인하세요.",
  };
}

function describeOtpError(error: { status?: number; code?: string; message: string }): string {
  const code = error.code ?? "";
  if (code === "over_email_send_rate_limit" || error.status === 429) {
    const wait = error.message.match(/after (\d+) seconds/)?.[1];
    return wait
      ? `방금 링크를 보냈습니다. ${wait}초 후에 다시 요청할 수 있습니다. 먼저 메일함을 확인하세요.`
      : "이메일 발송 한도를 초과했습니다. Supabase 기본 메일은 시간당 발송 수가 적으니 잠시 후 다시 시도하세요.";
  }
  if (code === "otp_disabled" || code === "signup_disabled" || /signups not allowed/i.test(error.message)) {
    return "Supabase에 이 이메일 사용자가 없습니다. Authentication > Users 에서 사용자를 먼저 추가하세요.";
  }
  if (code === "email_provider_disabled") {
    return "Supabase에서 이메일 로그인이 꺼져 있습니다. Authentication > Sign In / Providers 에서 Email 을 켜세요.";
  }
  if (error.status === 401 || /invalid api key/i.test(error.message)) {
    return "Supabase API 키가 올바르지 않습니다. .env.local 의 NEXT_PUBLIC_SUPABASE_ANON_KEY 를 확인하세요.";
  }
  if (/fetch failed|ENOTFOUND|ECONNREFUSED/i.test(error.message)) {
    return "Supabase 서버에 연결할 수 없습니다. .env.local 의 NEXT_PUBLIC_SUPABASE_URL 과 네트워크(사내 프록시 등)를 확인하세요.";
  }
  return `링크 발송에 실패했습니다 (${error.code ?? error.status ?? "unknown"}). 서버 터미널 로그를 확인하세요.`;
}

export async function signOut() {
  const supabase = await createClient();
  await supabase.auth.signOut();
  redirect("/login");
}
