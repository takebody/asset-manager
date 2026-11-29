function required(name: string, value: string | undefined): string {
  if (!value) throw new Error(`환경변수 ${name} 가 설정되지 않았습니다. .env.local 을 확인하세요.`);
  return value;
}

export const env = {
  get supabaseUrl() {
    return required("NEXT_PUBLIC_SUPABASE_URL", process.env.NEXT_PUBLIC_SUPABASE_URL);
  },
  get supabaseAnonKey() {
    return required("NEXT_PUBLIC_SUPABASE_ANON_KEY", process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY);
  },
  /** 로그인 허용 이메일 (단일 사용자 화이트리스트) */
  get allowedEmail() {
    return required("ALLOWED_EMAIL", process.env.ALLOWED_EMAIL).trim().toLowerCase();
  },
};

const REQUIRED_ENV = {
  NEXT_PUBLIC_SUPABASE_URL: process.env.NEXT_PUBLIC_SUPABASE_URL,
  NEXT_PUBLIC_SUPABASE_ANON_KEY: process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY,
  ALLOWED_EMAIL: process.env.ALLOWED_EMAIL,
};

/** 설정되지 않은 필수 환경변수 이름 목록 (값은 노출하지 않음) */
export function missingEnv(): string[] {
  return Object.entries(REQUIRED_ENV)
    .filter(([, v]) => !v)
    .map(([k]) => k);
}

export function isAllowedEmail(email: string | null | undefined): boolean {
  return !!email && email.trim().toLowerCase() === env.allowedEmail;
}
