import { NextResponse, type NextRequest } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { isAllowedEmail } from "@/lib/env";

/** 매직링크 클릭 후 돌아오는 경로: code → 세션 교환 */
export async function GET(request: NextRequest) {
  const { searchParams, origin } = request.nextUrl;
  const code = searchParams.get("code");

  if (code) {
    const supabase = await createClient();
    const { data, error } = await supabase.auth.exchangeCodeForSession(code);
    if (!error && isAllowedEmail(data.user?.email)) {
      return NextResponse.redirect(`${origin}/`);
    }
    if (error) {
      console.error("[auth/callback] exchangeCodeForSession 실패:", { status: error.status, code: error.code, message: error.message });
    }
    await supabase.auth.signOut();
    // PKCE 방식은 링크를 요청한 브라우저에서만 동작한다 → 다른 브라우저로 열었을 가능성 안내
    return NextResponse.redirect(`${origin}/login?error=${error ? "pkce" : "not_allowed"}`);
  }

  return NextResponse.redirect(`${origin}/login?error=invalid_link`);
}
