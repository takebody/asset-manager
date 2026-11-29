import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import { env, isAllowedEmail, missingEnv } from "@/lib/env";

const PUBLIC_PATHS = ["/login", "/auth/callback", "/auth/confirm"];

export async function middleware(request: NextRequest) {
  // 환경변수가 없으면 크래시 대신 설정 안내 페이지를 보여준다
  if (missingEnv().length > 0) {
    if (request.nextUrl.pathname === "/setup") return NextResponse.next();
    const url = request.nextUrl.clone();
    url.pathname = "/setup";
    url.search = "";
    return NextResponse.rewrite(url);
  }

  // Supabase 인증 리다이렉트가 Site URL(보통 "/")로 돌아온 경우: 인증 파라미터를 처리 경로로 넘긴다.
  // (그냥 두면 아래 로그인 검사에서 /login 으로 보내지며 code 가 버려진다)
  const forwarded = forwardAuthParams(request);
  if (forwarded) return forwarded;

  let response = NextResponse.next({ request });

  const supabase = createServerClient(env.supabaseUrl, env.supabaseAnonKey, {
    cookies: {
      getAll() {
        return request.cookies.getAll();
      },
      setAll(cookiesToSet) {
        cookiesToSet.forEach(({ name, value }) => request.cookies.set(name, value));
        response = NextResponse.next({ request });
        cookiesToSet.forEach(({ name, value, options }) => response.cookies.set(name, value, options));
      },
    },
  });

  // 세션 갱신 + 사용자 확인 (getUser는 Supabase Auth 서버에서 토큰을 검증한다)
  const {
    data: { user },
  } = await supabase.auth.getUser();

  const { pathname } = request.nextUrl;
  const isPublic = PUBLIC_PATHS.some((p) => pathname.startsWith(p));

  if (!isPublic && (!user || !isAllowedEmail(user.email))) {
    if (user) await supabase.auth.signOut();
    const url = request.nextUrl.clone();
    url.pathname = "/login";
    url.search = "";
    const redirect = NextResponse.redirect(url);
    response.cookies.getAll().forEach((c) => redirect.cookies.set(c));
    return redirect;
  }

  return response;
}

function forwardAuthParams(request: NextRequest): NextResponse | null {
  const { pathname, searchParams } = request.nextUrl;
  if (pathname.startsWith("/auth/")) return null;

  const url = request.nextUrl.clone();
  url.search = "";

  const tokenHash = searchParams.get("token_hash");
  if (tokenHash) {
    url.pathname = "/auth/confirm";
    url.searchParams.set("token_hash", tokenHash);
    url.searchParams.set("type", searchParams.get("type") ?? "email");
    return NextResponse.redirect(url);
  }

  const code = searchParams.get("code");
  if (code) {
    url.pathname = "/auth/callback";
    url.searchParams.set("code", code);
    return NextResponse.redirect(url);
  }

  // Supabase 가 오류와 함께 돌려보낸 경우 (예: ?error=access_denied&error_code=otp_expired)
  const errorCode = searchParams.get("error_code");
  if (errorCode && pathname !== "/login") {
    url.pathname = "/login";
    url.searchParams.set("error", errorCode === "otp_expired" ? "expired" : "auth");
    return NextResponse.redirect(url);
  }

  return null;
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp|ico)$).*)"],
};
