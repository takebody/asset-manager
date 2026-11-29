-- 로그인 사용자(authenticated)에게 테이블 권한 부여
-- 최근 Supabase 프로젝트는 SQL 로 만든 테이블에 Data API 권한을 자동으로 주지 않는다.
-- 실제 행 접근 범위는 0001 의 RLS 정책(user_id = auth.uid())이 제한한다.
-- anon(비로그인)에는 아무 권한도 주지 않는다.

grant usage on schema public to authenticated;

grant select, insert, update, delete on table
  public.accounts,
  public.assets,
  public.holding_changes,
  public.monthly_values,
  public.incomes,
  public.settings
to authenticated;

-- 시세 캐시는 읽기만 (쓰기는 서버 Cron 이 service role 로)
grant select on table public.price_cache to authenticated;
grant select on public.current_holdings to authenticated;

-- identity/serial 컬럼이 생길 경우 대비
grant usage, select on all sequences in schema public to authenticated;
