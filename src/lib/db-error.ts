type PgError = { code?: string; message: string; details?: string | null; hint?: string | null };

/** Supabase/PostgREST 오류를 서버 로그에 남기고 화면용 메시지로 바꾼다 */
export function describeDbError(context: string, error: PgError | null | undefined, fallback = "저장에 실패했습니다."): string {
  if (!error) return fallback;
  console.error(`[db] ${context} 실패:`, { code: error.code, message: error.message, details: error.details, hint: error.hint });

  const code = error.code ?? "";
  if (code === "PGRST205" || code === "42P01" || /schema cache|does not exist/i.test(error.message)) {
    return "DB 테이블이 없습니다. Supabase SQL Editor 에서 supabase/migrations/0001_init.sql 을 실행하세요.";
  }
  if (/permission denied for (table|view|schema|sequence)/i.test(error.message)) {
    return "DB 테이블 권한이 없습니다. Supabase SQL Editor 에서 supabase/migrations/0002_grants.sql 을 실행하세요.";
  }
  if (code === "42501" || /row-level security/i.test(error.message)) {
    return "권한이 없습니다(RLS). 로그아웃 후 다시 로그인해 보세요.";
  }
  if (code === "PGRST301" || /jwt/i.test(error.message)) {
    return "로그인 세션이 만료됐습니다. 다시 로그인하세요.";
  }
  if (code === "23505") return "이미 같은 항목이 있습니다.";
  if (code === "23514") return `입력값이 규칙에 맞지 않습니다 (${error.message}).`;
  if (code === "23503") return "연결된 계좌나 자산을 찾을 수 없습니다.";
  return `${fallback} (${code || "unknown"}) 서버 터미널 로그를 확인하세요.`;
}
