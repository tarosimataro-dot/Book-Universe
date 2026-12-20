-- 本の図解サービス：初期スキーマ（設計書「データの設計」に対応）
-- 方針：書誌と中身を分ける／中身と図解は版と状態を持つ／評価・回遊の記録は版に紐づける


create type content_status as enum ('draft', 'review', 'published', 'archived');
create type content_source as enum ('prototype', 'ai', 'human');
create type user_role as enum ('reader', 'editor');

-- 利用者 -------------------------------------------------------------
create table profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  display_name text,
  role user_role not null default 'reader',
  invited_at timestamptz not null default now()
);

create function is_editor() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from profiles where id = auth.uid() and role = 'editor');
$$;

-- 本（書誌） -----------------------------------------------------------
create table books (
  id text primary key,                 -- 試作のID（例: sapiens）
  isbn text unique,
  title text not null,
  author text not null,
  year int,
  is_story boolean not null default false,
  biblio_source text,                  -- 書誌の出典（例: 国立国会図書館サーチ）
  created_at timestamptz not null default now()
);

-- 本の中身（版つき） -----------------------------------------------------
create table book_contents (
  id uuid primary key default gen_random_uuid(),
  book_id text not null references books (id) on delete cascade,
  version int not null,
  status content_status not null default 'draft',
  source content_source not null,
  summary text,
  question text,
  answer text,
  layout text,
  claims jsonb not null default '[]',  -- [{idx,text,detail,alt}]
  reviewed_by uuid references profiles (id),
  reviewed_at timestamptz,
  review_minutes numeric,              -- 確認にかかった時間（制作時間の計測）
  created_at timestamptz not null default now(),
  unique (book_id, version)
);
-- 公開できるのは1冊につき1版だけ
create unique index book_contents_one_published on book_contents (book_id) where status = 'published';

-- 型 ------------------------------------------------------------------
create table diagram_types (
  id text primary key,                 -- 型カタログのID（例: E）
  name text not null,
  description text,
  is_story boolean not null default false,
  template_key text,                   -- 型テンプレートがあれば（例: cycle）
  catalog_status text
);

create table thinking_types (
  id text primary key,                 -- 例: causal
  name text not null,
  definition text not null,
  question text not null,
  sort int not null,
  version text not null default 'v0'
);

create table diagram_thinking_map (
  diagram_type_id text references diagram_types (id) on delete cascade,
  thinking_type_id text references thinking_types (id) on delete cascade,
  primary key (diagram_type_id, thinking_type_id)
);

-- 図解（版つき） ---------------------------------------------------------
create table diagrams (
  id uuid primary key default gen_random_uuid(),
  book_id text not null references books (id) on delete cascade,
  slot text not null default 'main',   -- 1冊に複数の図があるとき（例: sapiens2）
  version int not null,
  status content_status not null default 'draft',
  source content_source not null,
  name text,
  caption text,
  spec jsonb not null,                 -- {kind:'template',type,params} | {kind:'scene',scene}
  diagram_type_id text references diagram_types (id),
  lint_ok boolean not null,
  lint_problems jsonb not null default '[]',
  reviewed_by uuid references profiles (id),
  reviewed_at timestamptz,
  created_at timestamptz not null default now(),
  unique (book_id, slot, version)
);
create unique index diagrams_one_published on diagrams (book_id, slot) where status = 'published';
-- 自動チェックを通らない図は公開できない
alter table diagrams add constraint diagrams_publish_needs_lint check (status <> 'published' or lint_ok);

create table book_thinking_types (
  book_id text references books (id) on delete cascade,
  thinking_type_id text references thinking_types (id),
  role text not null check (role in ('main', 'sub')),
  source text not null check (source in ('auto', 'human')),
  confirmed_by uuid references profiles (id),
  confirmed_at timestamptz,
  primary key (book_id, thinking_type_id)
);
create unique index book_thinking_one_main on book_thinking_types (book_id) where role = 'main';

-- 宇宙の位置 -------------------------------------------------------------
create table cosmos_nodes (
  id text primary key,
  tree text not null check (tree in ('field', 'q')),   -- 分野で／問いで
  parent_id text references cosmos_nodes (id) on delete cascade,
  level int not null,                  -- 1=銀河団 2=銀河 3=問い
  label text not null,
  x numeric, y numeric,
  sort int not null default 0
);
create table cosmos_members (
  node_id text references cosmos_nodes (id) on delete cascade,
  book_id text references books (id) on delete cascade,
  sort int not null default 0,
  primary key (node_id, book_id)
);
create table book_edges (
  a text references books (id) on delete cascade,
  b text references books (id) on delete cascade,
  primary key (a, b)
);

-- 寄り道 ----------------------------------------------------------------
create table detours (
  id uuid primary key default gen_random_uuid(),
  book_id text not null references books (id) on delete cascade,
  claim_idx int,
  kind text not null,                  -- book / place / thing / learn
  title text,
  note text,
  note_tbd boolean not null default false,  -- 中身が未選定（試作の要選定）
  ease text,
  target_book_id text references books (id),
  pr boolean not null default false,   -- PR区分（この版では表示しない）
  sort int not null default 0,
  status content_status not null default 'draft'
);

-- 読者の記録 -------------------------------------------------------------
create table records (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references profiles (id) on delete cascade,
  book_id text references books (id) on delete cascade,
  detour_id uuid references detours (id) on delete cascade,
  kind text not null check (kind in ('bookmark', 'read', 'visited', 'note')),
  body text,
  is_public boolean not null default false,
  created_at timestamptz not null default now()
);

create table diagram_ratings (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references profiles (id) on delete cascade,
  diagram_id uuid not null references diagrams (id) on delete cascade,
  verdict text not null check (verdict in ('good', 'thin', 'wrong')),
  reasons text[] not null default '{}',
  created_at timestamptz not null default now(),
  unique (user_id, diagram_id)
);

create table requests (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references profiles (id) on delete set null,
  kind text not null check (kind in ('book', 'feedback')),
  body text not null,
  context jsonb not null default '{}',   -- そのときいた場所
  status text not null default 'open',
  created_at timestamptz not null default now()
);

-- 計測 ------------------------------------------------------------------
create table events (
  id bigint generated always as identity primary key,
  user_id uuid references profiles (id) on delete set null,
  session_id text not null,
  name text not null,                  -- open_book / open_diagram / warp / back ...
  book_id text,
  props jsonb not null default '{}',
  at timestamptz not null default now()
);
create index events_session on events (session_id, at);

create table wander_runs (
  id uuid primary key default gen_random_uuid(),
  started_at timestamptz not null default now(),
  app_version text,
  persona text not null,
  steps int not null,
  books_met int not null,
  lost_count int not null default 0
);
create table wander_findings (
  id uuid primary key default gen_random_uuid(),
  run_id uuid not null references wander_runs (id) on delete cascade,
  kind text not null,                  -- lost / lint / missing_diagram / dead_end / panel_mismatch ...
  book_id text,
  detail text,
  count int not null default 1
);

-- 描き直し候補（評価と自動回遊をまとめて見る） ------------------------------
create view redraw_queue with (security_invoker = true) as
select d.id as diagram_id, d.book_id, d.slot,
       count(r.*) filter (where r.verdict = 'thin')  as thin,
       count(r.*) filter (where r.verdict = 'wrong') as wrong,
       not d.lint_ok as lint_failed
from diagrams d
left join diagram_ratings r on r.diagram_id = d.id
where d.status in ('draft', 'review', 'published')
group by d.id
having count(r.*) filter (where r.verdict in ('thin', 'wrong')) > 0 or not d.lint_ok;

-- 権限（RLS） -------------------------------------------------------------
alter table profiles enable row level security;
alter table books enable row level security;
alter table book_contents enable row level security;
alter table diagram_types enable row level security;
alter table thinking_types enable row level security;
alter table diagram_thinking_map enable row level security;
alter table diagrams enable row level security;
alter table book_thinking_types enable row level security;
alter table cosmos_nodes enable row level security;
alter table cosmos_members enable row level security;
alter table book_edges enable row level security;
alter table detours enable row level security;
alter table records enable row level security;
alter table diagram_ratings enable row level security;
alter table requests enable row level security;
alter table events enable row level security;
alter table wander_runs enable row level security;
alter table wander_findings enable row level security;

-- 招待制：ログインした人だけが読める。下書きは作り手だけ。
create policy profiles_self on profiles for select to authenticated using (id = auth.uid() or is_editor());
create policy profiles_self_update on profiles for update to authenticated using (id = auth.uid()) with check (id = auth.uid() and role = (select role from profiles where id = auth.uid()));

create policy read_books on books for select to authenticated using (true);
create policy read_types on diagram_types for select to authenticated using (true);
create policy read_thinking on thinking_types for select to authenticated using (true);
create policy read_map on diagram_thinking_map for select to authenticated using (true);
create policy read_cosmos on cosmos_nodes for select to authenticated using (true);
create policy read_members on cosmos_members for select to authenticated using (true);
create policy read_edges on book_edges for select to authenticated using (true);
create policy read_btt on book_thinking_types for select to authenticated using (confirmed_at is not null or is_editor());

create policy read_contents on book_contents for select to authenticated using (status = 'published' or is_editor());
create policy read_diagrams on diagrams for select to authenticated using (status = 'published' or is_editor());
create policy read_detours on detours for select to authenticated using (status = 'published' or is_editor());

-- 作り手は中身を書ける
create policy edit_books on books for all to authenticated using (is_editor()) with check (is_editor());
create policy edit_contents on book_contents for all to authenticated using (is_editor()) with check (is_editor());
create policy edit_diagrams on diagrams for all to authenticated using (is_editor()) with check (is_editor());
create policy edit_btt on book_thinking_types for all to authenticated using (is_editor()) with check (is_editor());
create policy edit_detours on detours for all to authenticated using (is_editor()) with check (is_editor());
create policy edit_types on diagram_types for all to authenticated using (is_editor()) with check (is_editor());
create policy edit_thinking on thinking_types for all to authenticated using (is_editor()) with check (is_editor());
create policy edit_map on diagram_thinking_map for all to authenticated using (is_editor()) with check (is_editor());
create policy edit_cosmos on cosmos_nodes for all to authenticated using (is_editor()) with check (is_editor());
create policy edit_members on cosmos_members for all to authenticated using (is_editor()) with check (is_editor());
create policy edit_edges on book_edges for all to authenticated using (is_editor()) with check (is_editor());

-- 自分の記録は自分だけ（公開を選んだものは読める）
create policy own_records on records for all to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy public_records on records for select to authenticated using (is_public);

create policy own_ratings on diagram_ratings for all to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy editor_ratings on diagram_ratings for select to authenticated using (is_editor());

create policy own_requests on requests for insert to authenticated with check (user_id = auth.uid());
create policy read_requests on requests for select to authenticated using (user_id = auth.uid() or is_editor());
create policy edit_requests on requests for update to authenticated using (is_editor()) with check (is_editor());

create policy own_events on events for insert to authenticated with check (user_id = auth.uid());
create policy editor_events on events for select to authenticated using (is_editor());

-- 自動回遊の結果は、サーバー（サービスロール）が書き、作り手が読む
create policy editor_wander_runs on wander_runs for select to authenticated using (is_editor());
create policy editor_wander_findings on wander_findings for select to authenticated using (is_editor());
