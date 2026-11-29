-- 윷놀이 3단계 데이터베이스 표
-- Supabase 대시보드 → SQL Editor에 이 내용을 붙여 넣고 Run을 누르면 표가 만들어진다.

-- 게임 닉네임 (계정 하나에 하나). 카카오·구글의 실제 이름, 이메일, 사진은 저장하지 않는다.
create table if not exists public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  nickname text not null
);

-- 판마다 사람별 결과 한 줄 (승이면 won = true)
create table if not exists public.game_results (
  id bigint generated always as identity primary key,
  user_id uuid not null references auth.users (id) on delete cascade,
  won boolean not null,
  match_id text not null,
  finished_at timestamptz not null default now()
);

create index if not exists game_results_user_id_idx on public.game_results (user_id);

-- 보안 규칙(Row Level Security)을 켜고 허용 규칙은 만들지 않는다.
-- → 화면에 들어가는 공개 키(anon key)로는 읽기·쓰기가 막히고, 게임 서버의 비밀 키(service role key)만 쓸 수 있다.
alter table public.profiles enable row level security;
alter table public.game_results enable row level security;

-- 게임 서버(비밀 키 = service_role)만 두 표를 읽고 쓸 수 있게 허락한다.
-- (프로젝트를 만들 때 "Grant API access to new tables automatically"를 끈 경우에 필요.
--  공개 키(anon)와 로그인한 사용자(authenticated)에게는 허락하지 않는다)
grant select, insert, update on public.profiles to service_role;
grant select, insert on public.game_results to service_role;
grant usage, select on all sequences in schema public to service_role;

-- 일시정지 막기용: 3일마다 GitHub Actions가 부르는 아주 가벼운 함수 (데이터는 아무것도 읽지 않는다)
create or replace function public.ping() returns integer language sql as $$ select 1 $$;
grant execute on function public.ping() to anon;
