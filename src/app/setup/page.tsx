import { redirect } from "next/navigation";
import { missingEnv } from "@/lib/env";

export const dynamic = "force-dynamic";

/** 필수 환경변수가 없을 때 미들웨어가 보여주는 안내 페이지 */
export default function SetupPage() {
  const missing = missingEnv();
  if (missing.length === 0) redirect("/");

  return (
    <main className="flex min-h-dvh items-center justify-center px-4">
      <div className="card w-full max-w-lg space-y-4">
        <h1 className="text-xl font-semibold">환경 설정이 필요합니다</h1>
        <p className="text-sm text-zinc-600">다음 환경변수가 설정되지 않았습니다.</p>
        <ul className="list-inside list-disc rounded-lg bg-zinc-50 p-3 font-mono text-sm">
          {missing.map((name) => (
            <li key={name}>{name}</li>
          ))}
        </ul>
        <ol className="list-inside list-decimal space-y-1 text-sm text-zinc-600">
          <li>
            프로젝트 루트의 <code className="font-mono">.env.example</code> 을 <code className="font-mono">.env.local</code> 로 복사
          </li>
          <li>Supabase 대시보드 &gt; Project Settings &gt; API 의 URL과 anon key, 본인 이메일 입력</li>
          <li>
            개발 서버 재시작 (<code className="font-mono">Ctrl+C</code> 후 <code className="font-mono">npm run dev</code>)
          </li>
        </ol>
        <p className="text-xs text-zinc-400">자세한 순서는 README.md 의 &quot;로컬 실행 준비&quot;를 참고하세요.</p>
      </div>
    </main>
  );
}
