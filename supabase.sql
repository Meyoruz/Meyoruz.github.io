-- Me'yor: Supabase bazasi (SQL Editor'da bir marta ishga tushiriladi)
create table if not exists public.kv (
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  key text not null,
  value jsonb not null,
  updated_at timestamptz not null default now(),
  primary key (user_id, key)
);
alter table public.kv enable row level security;
create policy "kv_select_own" on public.kv for select to authenticated using (auth.uid() = user_id);
create policy "kv_insert_own" on public.kv for insert to authenticated with check (auth.uid() = user_id);
create policy "kv_update_own" on public.kv for update to authenticated using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "kv_delete_own" on public.kv for delete to authenticated using (auth.uid() = user_id);
grant select, insert, update, delete on public.kv to authenticated;

create table if not exists public.feedback (
  id bigint generated always as identity primary key,
  user_id uuid default auth.uid() references auth.users(id) on delete set null,
  name text,
  rating int,
  text text,
  created_at timestamptz not null default now()
);
alter table public.feedback enable row level security;
create policy "feedback_insert_own" on public.feedback for insert to authenticated with check (auth.uid() = user_id);
grant insert on public.feedback to authenticated;
