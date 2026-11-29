import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { fetchAssetsWithCurrent } from "@/lib/queries";
import { ASSET_CATEGORIES, CATEGORY_LABEL } from "@/lib/types";

/** M1 임시 대시보드: 카테고리별 자산 개수. 차트는 M4에서 구현 */
export default async function DashboardPage() {
  const supabase = await createClient();
  const assets = (await fetchAssetsWithCurrent(supabase)).filter((a) => !a.is_archived);

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-semibold">대시보드</h1>
      <p className="card text-sm text-zinc-500">
        총자산 추이와 배당 차트는 시세 연동(M3) 이후 표시됩니다.{" "}
        <Link href="/assets" className="font-medium text-zinc-900 underline">자산 등록하기</Link>
      </p>
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-5">
        {ASSET_CATEGORIES.map((c) => (
          <div key={c} className="card">
            <p className="text-xs text-zinc-500">{CATEGORY_LABEL[c]}</p>
            <p className="mt-1 text-xl font-semibold">{assets.filter((a) => a.category === c).length}</p>
          </div>
        ))}
      </div>
    </div>
  );
}
