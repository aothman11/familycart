import { createBrowserClient } from '@supabase/ssr'

export function createClient() {
  return createBrowserClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
  )
}

/* ─────────────────────────────────────────────
   قم بتشغيل هذا SQL في Supabase SQL Editor
   ───────────────────────────────────────────── */
export const SCHEMA_SQL = `
-- تمكين UUID
create extension if not exists "uuid-ossp";

-- جدول المستخدمين (يمتد من auth.users)
create table public.users (
  id          uuid references auth.users(id) on delete cascade primary key,
  name        text not null,
  email       text unique not null,
  avatar_url  text,
  created_at  timestamptz default now()
);

-- جدول القوائم
create table public.lists (
  id          uuid default uuid_generate_v4() primary key,
  owner_id    uuid references public.users(id) on delete cascade not null,
  title       text not null,
  budget      numeric,
  invite_code text unique default substr(md5(random()::text), 1, 8),
  is_archived boolean default false,
  created_at  timestamptz default now()
);

-- جدول أعضاء القائمة
create table public.list_members (
  list_id  uuid references public.lists(id) on delete cascade,
  user_id  uuid references public.users(id) on delete cascade,
  role     text default 'member' check (role in ('admin','member')),
  primary key (list_id, user_id)
);

-- جدول العناصر
create table public.items (
  id          uuid default uuid_generate_v4() primary key,
  list_id     uuid references public.lists(id) on delete cascade not null,
  added_by    uuid references public.users(id) not null,
  name        text not null,
  category    text default 'أخرى',
  quantity    text,
  is_checked  boolean default false,
  checked_by  uuid references public.users(id),
  checked_at  timestamptz,
  source      text default 'manual',
  created_at  timestamptz default now()
);

-- جدول سجل المشتريات
create table public.purchase_history (
  id              uuid default uuid_generate_v4() primary key,
  list_id         uuid references public.lists(id),
  family_id       uuid not null,
  total_spent     numeric default 0,
  store_name      text,
  items_snapshot  jsonb,
  completed_at    timestamptz default now()
);

-- ─── Row Level Security ───
alter table public.users           enable row level security;
alter table public.lists           enable row level security;
alter table public.list_members    enable row level security;
alter table public.items           enable row level security;
alter table public.purchase_history enable row level security;

-- المستخدمون يقرؤون بياناتهم فقط
create policy "users_own" on public.users
  for all using (auth.uid() = id);

-- القوائم: يرى العضو قوائمه فقط
create policy "lists_member" on public.lists
  for all using (
    id in (
      select list_id from public.list_members
      where user_id = auth.uid()
    )
  );

-- العناصر: كل أعضاء القائمة
create policy "items_member" on public.items
  for all using (
    list_id in (
      select list_id from public.list_members
      where user_id = auth.uid()
    )
  );

-- تفعيل Realtime للعناصر والقوائم
alter publication supabase_realtime add table public.items;
alter publication supabase_realtime add table public.lists;
`
