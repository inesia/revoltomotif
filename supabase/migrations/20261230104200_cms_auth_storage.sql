-- Revolt Otomotif: auth admin, pengaturan beranda, dan storage sampul untuk CMS.
-- Jalankan file ini di Supabase Dashboard -> SQL Editor setelah 20261226120000_init.sql.

-- 1. Daftar akun admin (hanya bisa diisi lewat SQL Editor / Dashboard Supabase)
create table if not exists public.admin_users (
  user_id uuid primary key references auth.users (id) on delete cascade,
  email text,
  created_at timestamptz not null default now()
);

alter table public.admin_users enable row level security;
revoke all on table public.admin_users from anon, authenticated;
grant select on table public.admin_users to authenticated;

drop policy if exists "Admins can read own row" on public.admin_users;
create policy "Admins can read own row"
  on public.admin_users
  for select
  to authenticated
  using ((select auth.uid()) = user_id);

-- 2. Pengaturan kurasi beranda (menggantikan homepage.json saat memakai Supabase)
create table if not exists public.homepage_settings (
  id text primary key default 'default' check (id = 'default'),
  featured_id text references public.articles (id) on delete set null,
  latest_ids jsonb not null default '[]'::jsonb,
  drive_safely_id text references public.articles (id) on delete set null,
  updated_at timestamptz not null default now(),
  constraint homepage_settings_latest_is_array check (jsonb_typeof(latest_ids) = 'array')
);

alter table public.homepage_settings enable row level security;
revoke all on table public.homepage_settings from anon, authenticated;
grant select on table public.homepage_settings to anon, authenticated;
grant insert, update on table public.homepage_settings to authenticated;

drop policy if exists "Public can read homepage settings" on public.homepage_settings;
create policy "Public can read homepage settings"
  on public.homepage_settings
  for select
  to anon, authenticated
  using (true);

drop policy if exists "Admins can insert homepage settings" on public.homepage_settings;
create policy "Admins can insert homepage settings"
  on public.homepage_settings
  for insert
  to authenticated
  with check (
    exists (
      select 1
      from public.admin_users au
      where au.user_id = (select auth.uid())
    )
  );

drop policy if exists "Admins can update homepage settings" on public.homepage_settings;
create policy "Admins can update homepage settings"
  on public.homepage_settings
  for update
  to authenticated
  using (
    exists (
      select 1
      from public.admin_users au
      where au.user_id = (select auth.uid())
    )
  )
  with check (
    exists (
      select 1
      from public.admin_users au
      where au.user_id = (select auth.uid())
    )
  );

-- 3. Izin tulis khusus admin (anon tetap hanya bisa baca artikel published)
grant insert, update, delete on table public.articles to authenticated;
grant insert, update, delete on table public.article_tags to authenticated;
grant insert, update, delete on table public.topics to authenticated;
grant insert, update, delete on table public.categories to authenticated;
grant insert, update, delete on table public.authors to authenticated;

-- Articles: admin bisa baca semua (termasuk draft), tambah, ubah, hapus
drop policy if exists "Admins can read all articles" on public.articles;
create policy "Admins can read all articles"
  on public.articles
  for select
  to authenticated
  using (
    exists (
      select 1
      from public.admin_users au
      where au.user_id = (select auth.uid())
    )
  );

drop policy if exists "Admins can insert articles" on public.articles;
create policy "Admins can insert articles"
  on public.articles
  for insert
  to authenticated
  with check (
    exists (
      select 1
      from public.admin_users au
      where au.user_id = (select auth.uid())
    )
  );

drop policy if exists "Admins can update articles" on public.articles;
create policy "Admins can update articles"
  on public.articles
  for update
  to authenticated
  using (
    exists (
      select 1
      from public.admin_users au
      where au.user_id = (select auth.uid())
    )
  )
  with check (
    exists (
      select 1
      from public.admin_users au
      where au.user_id = (select auth.uid())
    )
  );

drop policy if exists "Admins can delete articles" on public.articles;
create policy "Admins can delete articles"
  on public.articles
  for delete
  to authenticated
  using (
    exists (
      select 1
      from public.admin_users au
      where au.user_id = (select auth.uid())
    )
  );

-- Article tags: admin bisa baca semua tag (termasuk draft), tambah, ubah, hapus
drop policy if exists "Admins can read all article tags" on public.article_tags;
create policy "Admins can read all article tags"
  on public.article_tags
  for select
  to authenticated
  using (
    exists (
      select 1
      from public.admin_users au
      where au.user_id = (select auth.uid())
    )
  );

drop policy if exists "Admins can insert article tags" on public.article_tags;
create policy "Admins can insert article tags"
  on public.article_tags
  for insert
  to authenticated
  with check (
    exists (
      select 1
      from public.admin_users au
      where au.user_id = (select auth.uid())
    )
  );

drop policy if exists "Admins can update article tags" on public.article_tags;
create policy "Admins can update article tags"
  on public.article_tags
  for update
  to authenticated
  using (
    exists (
      select 1
      from public.admin_users au
      where au.user_id = (select auth.uid())
    )
  )
  with check (
    exists (
      select 1
      from public.admin_users au
      where au.user_id = (select auth.uid())
    )
  );

drop policy if exists "Admins can delete article tags" on public.article_tags;
create policy "Admins can delete article tags"
  on public.article_tags
  for delete
  to authenticated
  using (
    exists (
      select 1
      from public.admin_users au
      where au.user_id = (select auth.uid())
    )
  );

-- Topics: admin bisa tambah, ubah, hapus
drop policy if exists "Admins can insert topics" on public.topics;
create policy "Admins can insert topics"
  on public.topics
  for insert
  to authenticated
  with check (
    exists (
      select 1
      from public.admin_users au
      where au.user_id = (select auth.uid())
    )
  );

drop policy if exists "Admins can update topics" on public.topics;
create policy "Admins can update topics"
  on public.topics
  for update
  to authenticated
  using (
    exists (
      select 1
      from public.admin_users au
      where au.user_id = (select auth.uid())
    )
  )
  with check (
    exists (
      select 1
      from public.admin_users au
      where au.user_id = (select auth.uid())
    )
  );

drop policy if exists "Admins can delete topics" on public.topics;
create policy "Admins can delete topics"
  on public.topics
  for delete
  to authenticated
  using (
    exists (
      select 1
      from public.admin_users au
      where au.user_id = (select auth.uid())
    )
  );

-- Categories & authors: admin bisa ubah/tambah bila diperlukan
drop policy if exists "Admins can manage categories" on public.categories;
create policy "Admins can manage categories"
  on public.categories
  for all
  to authenticated
  using (
    exists (
      select 1
      from public.admin_users au
      where au.user_id = (select auth.uid())
    )
  )
  with check (
    exists (
      select 1
      from public.admin_users au
      where au.user_id = (select auth.uid())
    )
  );

drop policy if exists "Admins can manage authors" on public.authors;
create policy "Admins can manage authors"
  on public.authors
  for all
  to authenticated
  using (
    exists (
      select 1
      from public.admin_users au
      where au.user_id = (select auth.uid())
    )
  )
  with check (
    exists (
      select 1
      from public.admin_users au
      where au.user_id = (select auth.uid())
    )
  );

-- 4. Bucket Storage publik untuk sampul artikel (upload/ubah/hapus khusus admin)
insert into storage.buckets (id, name, public)
values ('covers', 'covers', true)
on conflict (id) do nothing;

drop policy if exists "Public can read cover images" on storage.objects;
create policy "Public can read cover images"
  on storage.objects
  for select
  to anon, authenticated
  using (bucket_id = 'covers');

drop policy if exists "Admins can upload cover images" on storage.objects;
create policy "Admins can upload cover images"
  on storage.objects
  for insert
  to authenticated
  with check (
    bucket_id = 'covers'
    and exists (
      select 1
      from public.admin_users au
      where au.user_id = (select auth.uid())
    )
  );

drop policy if exists "Admins can update cover images" on storage.objects;
create policy "Admins can update cover images"
  on storage.objects
  for update
  to authenticated
  using (
    bucket_id = 'covers'
    and exists (
      select 1
      from public.admin_users au
      where au.user_id = (select auth.uid())
    )
  )
  with check (
    bucket_id = 'covers'
    and exists (
      select 1
      from public.admin_users au
      where au.user_id = (select auth.uid())
    )
  );

drop policy if exists "Admins can delete cover images" on storage.objects;
create policy "Admins can delete cover images"
  on storage.objects
  for delete
  to authenticated
  using (
    bucket_id = 'covers'
    and exists (
      select 1
      from public.admin_users au
      where au.user_id = (select auth.uid())
    )
  );
