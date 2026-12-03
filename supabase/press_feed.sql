-- 원고료 기자단 모아보기 (2026-12-03 시범 운영)
-- 시범 운영: 다꾸파트너스에 로그인한 회원은 누구나 무료로 전체 목록을 봐요(2026-12-03 시온님 "그냥 무료로").
-- press_trial·press_vip 표는 나중에 유료로 바꿀 때 쓰려고 남겨 둠.
-- 목록은 저장소·사이트 파일에 올리지 않고 이 표에만 둬요. 표를 직접 읽을 수 없고 함수로만 읽어요.
-- 매일 GitHub Actions(press-feed.yml)가 service_role 키로 press_feed 를 통째로 바꿔요.
-- 시온님이 Supabase SQL Editor 에 통째로 붙여 넣고 Run. 여러 번 실행해도 괜찮아요. (press_jobs.sql 을 먼저 실행해 둔 상태여야 해요)

create table if not exists public.press_feed (
  id text primary key,          -- 모집 주소
  t text not null,              -- 제목
  src text,                     -- 모집 사이트
  url text not null,
  o text,                       -- 원고료·제공 원문
  amt integer,                  -- 원고료 숫자(읽을 수 있을 때만)
  ch text,                      -- blog / insta / reels / clip / youtube / shop
  s date, e date, pub date,     -- 모집 시작 · 모집 마감 · 글 마감
  at timestamptz default now()
);
alter table public.press_feed enable row level security;   -- 정책 없음 = 표를 직접 못 읽음
alter table public.press_feed add column if not exists a integer;  -- 지원자 수(읽을 수 있는 사이트만)
alter table public.press_feed add column if not exists n integer;  -- 모집 인원

create table if not exists public.press_trial (
  user_id uuid primary key references auth.users(id) on delete cascade,
  started timestamptz not null default now()
);
alter table public.press_trial enable row level security;

-- 수강생 등 계속 볼 수 있는 회원(관리자가 넣음)
create table if not exists public.press_vip (
  user_id uuid primary key references auth.users(id) on delete cascade,
  note text, added timestamptz default now()
);
alter table public.press_vip enable row level security;

-- 내 상태: login(로그인 안 함) / free(시범 운영 무료) / vip / admin
create or replace function public.press_feed_status() returns jsonb language plpgsql stable security definer set search_path = public as $$
declare st timestamptz;
begin
  if auth.uid() is null then return jsonb_build_object('state','login'); end if;
  if public.is_press_admin() then return jsonb_build_object('state','admin'); end if;
  if exists(select 1 from press_vip where user_id = auth.uid()) then return jsonb_build_object('state','vip'); end if;
  return jsonb_build_object('state','free');
end $$;

-- 7일 무료 시작(한 사람 한 번만, 다시 눌러도 처음 날짜 그대로)
create or replace function public.press_trial_start() returns jsonb language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is null then raise exception 'login'; end if;
  insert into press_trial(user_id) values (auth.uid()) on conflict (user_id) do nothing;
  return public.press_feed_status();
end $$;

-- 전체 목록(무료 기간 중·VIP·관리자만)
create or replace function public.press_feed_get() returns setof public.press_feed language plpgsql stable security definer set search_path = public as $$
declare s text := (public.press_feed_status())->>'state';
begin
  if s not in ('free','trial','vip','admin') then raise exception 'locked:%', s; end if;
  return query select * from press_feed where e >= (now() at time zone 'Asia/Seoul')::date order by e, amt desc nulls last;
end $$;

-- 맛보기 숫자(누구나): 모집 중 개수
create or replace function public.press_feed_count() returns integer language sql stable security definer set search_path = public as
$$ select count(*)::int from press_feed where e >= (now() at time zone 'Asia/Seoul')::date $$;

-- 관리자 화면용: 무료 보기 시작한 사람 수·지금 무료 기간인 사람 수
create or replace function public.press_trial_stats() returns jsonb language plpgsql stable security definer set search_path = public as $$
begin
  if not public.is_press_admin() then raise exception 'admin'; end if;
  return jsonb_build_object('total',(select count(*) from press_trial),
    'active',(select count(*) from press_trial where started + interval '7 days' > now()),
    'today',(select count(*) from press_trial where (started at time zone 'Asia/Seoul')::date = (now() at time zone 'Asia/Seoul')::date),
    'vip',(select count(*) from press_vip));
end $$;

revoke all on public.press_feed, public.press_trial, public.press_vip from anon, authenticated;
-- 매일 목록을 넣는 GitHub Actions(service_role 키)만 표에 쓰기 가능
grant select, insert, update, delete on public.press_feed to service_role;
grant execute on function public.press_feed_status() to authenticated;
grant execute on function public.press_trial_start() to authenticated;
grant execute on function public.press_feed_get() to authenticated;
grant execute on function public.press_feed_count() to anon, authenticated;
grant execute on function public.press_trial_stats() to authenticated;

-- 수강생을 계속 보게 하려면(회원 번호는 마이페이지 맨 아래 "회원 번호 복사"):
-- insert into public.press_vip(user_id, note) values ('여기에-회원번호', '수강생') on conflict do nothing;
