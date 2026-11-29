import { confirmLogin } from "./actions";

/**
 * 매직링크 도착 페이지. 메일 보안 스캐너가 링크를 미리 열어도 토큰이 소모되지 않도록
 * GET 에서는 확인 버튼만 보여주고, 실제 인증은 버튼(POST)으로 한다.
 */
export default async function ConfirmPage({
  searchParams,
}: {
  searchParams: Promise<{ token_hash?: string; type?: string }>;
}) {
  const { token_hash, type } = await searchParams;

  return (
    <main className="flex min-h-dvh items-center justify-center px-4">
      <div className="card w-full max-w-sm space-y-4 p-8">
        <h1 className="text-xl font-semibold">Asset Manager</h1>
        {token_hash ? (
          <form action={confirmLogin} className="space-y-3">
            <p className="text-sm text-zinc-600">아래 버튼을 눌러 로그인을 완료하세요.</p>
            <input type="hidden" name="token_hash" value={token_hash} />
            <input type="hidden" name="type" value={type ?? "email"} />
            <button className="btn-primary w-full">로그인 계속</button>
          </form>
        ) : (
          <p className="text-sm text-red-600">
            올바르지 않은 로그인 링크입니다. <a href="/login" className="underline">다시 요청</a>하세요.
          </p>
        )}
      </div>
    </main>
  );
}
