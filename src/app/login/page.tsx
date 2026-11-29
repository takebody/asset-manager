import { LoginForm } from "./login-form";

const ERROR_MESSAGES: Record<string, string> = {
  pkce: "로그인 링크를 요청한 브라우저와 다른 브라우저에서 열었거나, 링크가 이미 사용됐습니다. Supabase 메일 템플릿을 README 안내대로 바꾸면 어느 브라우저에서나 열 수 있습니다.",
  expired: "로그인 링크가 만료됐거나 이미 사용됐습니다. 새 링크를 요청하세요.",
  not_allowed: "허용되지 않은 계정입니다.",
  invalid_link: "올바르지 않은 로그인 링크입니다. 새 링크를 요청하세요.",
  auth: "로그인에 실패했습니다. 새 링크를 요청하세요.",
};

export default async function LoginPage({ searchParams }: { searchParams: Promise<{ error?: string }> }) {
  const { error } = await searchParams;
  const initialError = error ? (ERROR_MESSAGES[error] ?? ERROR_MESSAGES.auth) : undefined;

  return (
    <main className="flex min-h-dvh items-center justify-center px-4">
      <div className="w-full max-w-sm rounded-2xl border border-zinc-200 bg-white p-8 shadow-sm">
        <h1 className="text-xl font-semibold">Asset Manager</h1>
        <p className="mt-1 text-sm text-zinc-500">이메일로 받은 링크를 눌러 로그인합니다.</p>
        <LoginForm key={error ?? ""} initialError={initialError} />
      </div>
    </main>
  );
}
