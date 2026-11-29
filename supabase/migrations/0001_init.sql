-- Asset Manager 초기 스키마 (PRD 7장 데이터 모델)
-- 모든 테이블은 user_id 기준 RLS로 본인 데이터만 접근 가능하다.

-- ───────── enums ─────────
create type asset_category as enum ('KR_STOCK', 'US_STOCK', 'CASH', 'PENSION', 'REAL_ESTATE');
create type valuation_mode as enum ('AUTO', 'MANUAL');
create type value_source as enum ('AUTO', 'MANUAL', 'CARRIED');
create type income_type as enum ('DIVIDEND', 'INTEREST');

-- ───────── accounts: 계좌 ─────────
create table accounts (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid not null default auth.uid() references auth.users (id) on delete cascade,
  name        text not null check (char_length(name) between 1 and 50),
  institution text check (char_length(institution) <= 50),
  created_at  timestamptz not null default now()
);
create index accounts_user_idx on accounts (user_id);

-- ───────── assets: 자산 ─────────
create table assets (
  id             uuid primary key default gen_random_uuid(),
  user_id        uuid not null default auth.uid() references auth.users (id) on delete cascade,
  account_id     uuid references accounts (id) on delete set null,
  name           text not null check (char_length(name) between 1 and 80),
  category       asset_category not null,
  ticker         text,
  market         text check (market in ('KRX', 'US')),
  currency       text not null default 'KRW' check (currency in ('KRW', 'USD')),
  valuation_mode valuation_mode not null,
  is_archived    boolean not null default false,
  created_at     timestamptz not null default now(),
  -- 주식은 티커·시장 필수 + 자동 평가, 그 외는 수동 평가
  constraint stock_fields check (
    (category in ('KR_STOCK', 'US_STOCK') and ticker is not null and market is not null and valuation_mode = 'AUTO')
    or (category not in ('KR_STOCK', 'US_STOCK') and ticker is null and market is null and valuation_mode = 'MANUAL')
  )
);
create index assets_user_idx on assets (user_id);

-- ───────── holding_changes: 주식 수량 변경 이력 ─────────
create table holding_changes (
  id              uuid primary key default gen_random_uuid(),
  user_id         uuid not null default auth.uid() references auth.users (id) on delete cascade,
  asset_id        uuid not null references assets (id) on delete cascade,
  effective_month char(7) not null check (effective_month ~ '^\d{4}-(0[1-9]|1[0-2])$'),
  quantity        numeric(20, 6) not null check (quantity >= 0),
  created_at      timestamptz not null default now(),
  unique (asset_id, effective_month)
);
create index holding_changes_user_idx on holding_changes (user_id);

-- ───────── monthly_values: 월별 평가값 스냅샷 ─────────
create table monthly_values (
  id         uuid primary key default gen_random_uuid(),
  user_id    uuid not null default auth.uid() references auth.users (id) on delete cascade,
  asset_id   uuid not null references assets (id) on delete cascade,
  month      char(7) not null check (month ~ '^\d{4}-(0[1-9]|1[0-2])$'),
  quantity   numeric(20, 6),
  price      numeric(20, 6),
  fx_rate    numeric(20, 6),
  value_krw  numeric(20, 0) not null check (value_krw >= 0),
  source     value_source not null,
  updated_at timestamptz not null default now(),
  unique (asset_id, month)
);
create index monthly_values_user_month_idx on monthly_values (user_id, month);

-- ───────── incomes: 배당·이자 (월·계좌·유형별 합계) ─────────
create table incomes (
  id         uuid primary key default gen_random_uuid(),
  user_id    uuid not null default auth.uid() references auth.users (id) on delete cascade,
  account_id uuid references accounts (id) on delete set null,
  month      char(7) not null check (month ~ '^\d{4}-(0[1-9]|1[0-2])$'),
  type       income_type not null,
  amount_krw numeric(20, 0) not null check (amount_krw >= 0),
  memo       text,
  updated_at timestamptz not null default now(),
  unique nulls not distinct (account_id, month, type)
);
create index incomes_user_month_idx on incomes (user_id, month);

-- ───────── price_cache: 시세/환율 캐시 (공용, 서버만 기록) ─────────
create table price_cache (
  symbol     text not null,
  date       date not null,
  close      numeric(20, 6) not null,
  fetched_at timestamptz not null default now(),
  primary key (symbol, date)
);

-- ───────── settings: 사용자 설정 ─────────
create table settings (
  user_id          uuid primary key default auth.uid() references auth.users (id) on delete cascade,
  reminder_enabled boolean not null default true,
  reminder_day     smallint not null default 1 check (reminder_day between 1 and 28),
  reminder_email   text
);

-- ───────── RLS ─────────
alter table accounts        enable row level security;
alter table assets          enable row level security;
alter table holding_changes enable row level security;
alter table monthly_values  enable row level security;
alter table incomes         enable row level security;
alter table price_cache     enable row level security;
alter table settings        enable row level security;

create policy own_rows on accounts        for all using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy own_rows on assets          for all using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy own_rows on holding_changes for all using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy own_rows on monthly_values  for all using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy own_rows on incomes         for all using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy own_rows on settings        for all using (user_id = auth.uid()) with check (user_id = auth.uid());
-- price_cache: 로그인 사용자는 읽기만, 쓰기는 service_role(cron)만
create policy read_prices on price_cache for select to authenticated using (true);

-- 다른 사용자의 계좌를 자산에 연결하지 못하도록 FK 소유권 검증
create or replace function check_account_owner() returns trigger
language plpgsql security invoker as $$
begin
  if new.account_id is not null and not exists (
    select 1 from accounts where id = new.account_id and user_id = new.user_id
  ) then
    raise exception 'account does not belong to user';
  end if;
  return new;
end $$;

create trigger assets_account_owner  before insert or update on assets  for each row execute function check_account_owner();
create trigger incomes_account_owner before insert or update on incomes for each row execute function check_account_owner();

-- ───────── 뷰: 자산별 현재 수량 (가장 최근 변경) ─────────
create view current_holdings with (security_invoker = true) as
select distinct on (asset_id) asset_id, quantity, effective_month
from holding_changes
order by asset_id, effective_month desc;
