-- Revolt Otomotif: RBAC ketat (super_admin, editor, contributor)
-- Jalankan file ini di Supabase Dashboard -> SQL Editor.

-- 1. Skema privat (tidak diekspos ke Data API) untuk helper cek role tanpa rekursi RLS
create schema if not exists private;
revoke all on schema private from public, anon, authenticated;

-- 2. Lengkapi kolom role, nama tampilan, dan status aktif pada public.admin_users
alter table public.admin_users
  add column if not exists role text not null default 'contributor',
  add column if not exists display_name text,
  add column if not exists is_active boolean not null default true;

do $$
begin
  if not exists (
    select 1 from pg_constraint where conname = 'admin_users_role_check'
  ) then
    alter table public.admin_users
      add constraint admin_users_role_check
      check (role in ('super_admin', 'editor', 'contributor'));
  end if;
end $$;

-- Naikkan akun admin yang sudah terdaftar sebelumnya menjadi super_admin agar tidak terkunci
update public.admin_users
set role = 'super_admin'
where role = 'contributor';

-- 3. Kolom kepemilikan artikel untuk membatasi hak edit kontributor
alter table public.articles
  add column if not exists created_by uuid references auth.users (id) on delete set null;

-- 4. Helper function privat (aman: hanya membaca role milik auth.uid() yang aktif)
create or replace function private.current_user_role()
returns text
language sql
stable
security definer
set search_path = ''
as $$
  select au.role
  from public.admin_users au
  where au.user_id = (select auth.uid())
    and au.is_active = true
  limit 1;
$$;

revoke all on function private.current_user_role() from public, anon;
grant usage on schema private to authenticated;
grant execute on function private.current_user_role() to authenticated;

-- 5. RLS pada public.admin_users
grant select, insert, update, delete on table public.admin_users to authenticated;

drop policy if exists "Admins can read own row" on public.admin_users;
drop policy if exists "Users can read own row or super_admin reads all" on public.admin_users;
create policy "Users can read own row or super_admin reads all"
  on public.admin_users
  for select
  to authenticated
  using (
    (select auth.uid()) = user_id
    or private.current_user_role() = 'super_admin'
  );

drop policy if exists "Super admin can insert users" on public.admin_users;
create policy "Super admin can insert users"
  on public.admin_users
  for insert
  to authenticated
  with check (private.current_user_role() = 'super_admin');

drop policy if exists "Super admin can update users" on public.admin_users;
create policy "Super admin can update users"
  on public.admin_users
  for update
  to authenticated
  using (private.current_user_role() = 'super_admin')
  with check (private.current_user_role() = 'super_admin');

drop policy if exists "Super admin can delete users" on public.admin_users;
create policy "Super admin can delete users"
  on public.admin_users
  for delete
  to authenticated
  using (private.current_user_role() = 'super_admin');

-- 6. RLS ketat pada public.articles
drop policy if exists "Admins can read all articles" on public.articles;
drop policy if exists "Admins can insert articles" on public.articles;
drop policy if exists "Admins can update articles" on public.articles;
drop policy if exists "Admins can delete articles" on public.articles;

create policy "Editorial or owner can read articles"
  on public.articles
  for select
  to authenticated
  using (
    private.current_user_role() in ('super_admin', 'editor')
    or (
      private.current_user_role() = 'contributor'
      and created_by = (select auth.uid())
    )
  );

create policy "Editorial can insert any article or contributor draft"
  on public.articles
  for insert
  to authenticated
  with check (
    private.current_user_role() in ('super_admin', 'editor')
    or (
      private.current_user_role() = 'contributor'
      and status = 'draft'
      and featured = false
      and created_by = (select auth.uid())
    )
  );

create policy "Editorial can update any article or contributor own draft"
  on public.articles
  for update
  to authenticated
  using (
    private.current_user_role() in ('super_admin', 'editor')
    or (
      private.current_user_role() = 'contributor'
      and status = 'draft'
      and created_by = (select auth.uid())
    )
  )
  with check (
    private.current_user_role() in ('super_admin', 'editor')
    or (
      private.current_user_role() = 'contributor'
      and status = 'draft'
      and featured = false
      and created_by = (select auth.uid())
    )
  );

create policy "Editorial can delete articles"
  on public.articles
  for delete
  to authenticated
  using (private.current_user_role() in ('super_admin', 'editor'));

-- 7. RLS pada public.article_tags
drop policy if exists "Admins can read all article tags" on public.article_tags;
drop policy if exists "Admins can insert article tags" on public.article_tags;
drop policy if exists "Admins can update article tags" on public.article_tags;
drop policy if exists "Admins can delete article tags" on public.article_tags;

create policy "Editorial or owner can read article tags"
  on public.article_tags
  for select
  to authenticated
  using (
    private.current_user_role() in ('super_admin', 'editor')
    or exists (
      select 1 from public.articles a
      where a.id = article_tags.article_id
        and a.created_by = (select auth.uid())
    )
  );

create policy "Editorial or owner draft can insert article tags"
  on public.article_tags
  for insert
  to authenticated
  with check (
    private.current_user_role() in ('super_admin', 'editor')
    or (
      private.current_user_role() = 'contributor'
      and exists (
        select 1 from public.articles a
        where a.id = article_tags.article_id
          and a.created_by = (select auth.uid())
          and a.status = 'draft'
      )
    )
  );

create policy "Editorial or owner draft can update article tags"
  on public.article_tags
  for update
  to authenticated
  using (
    private.current_user_role() in ('super_admin', 'editor')
    or (
      private.current_user_role() = 'contributor'
      and exists (
        select 1 from public.articles a
        where a.id = article_tags.article_id
          and a.created_by = (select auth.uid())
          and a.status = 'draft'
      )
    )
  )
  with check (
    private.current_user_role() in ('super_admin', 'editor')
    or (
      private.current_user_role() = 'contributor'
      and exists (
        select 1 from public.articles a
        where a.id = article_tags.article_id
          and a.created_by = (select auth.uid())
          and a.status = 'draft'
      )
    )
  );

create policy "Editorial or owner draft can delete article tags"
  on public.article_tags
  for delete
  to authenticated
  using (
    private.current_user_role() in ('super_admin', 'editor')
    or (
      private.current_user_role() = 'contributor'
      and exists (
        select 1 from public.articles a
        where a.id = article_tags.article_id
          and a.created_by = (select auth.uid())
          and a.status = 'draft'
      )
    )
  );

-- 8. RLS pada topics & homepage_settings (hanya super_admin & editor)
drop policy if exists "Admins can insert topics" on public.topics;
drop policy if exists "Admins can update topics" on public.topics;
drop policy if exists "Admins can delete topics" on public.topics;

create policy "Editorial can insert topics"
  on public.topics
  for insert
  to authenticated
  with check (private.current_user_role() in ('super_admin', 'editor'));

create policy "Editorial can update topics"
  on public.topics
  for update
  to authenticated
  using (private.current_user_role() in ('super_admin', 'editor'))
  with check (private.current_user_role() in ('super_admin', 'editor'));

create policy "Editorial can delete topics"
  on public.topics
  for delete
  to authenticated
  using (private.current_user_role() in ('super_admin', 'editor'));

drop policy if exists "Admins can insert homepage settings" on public.homepage_settings;
drop policy if exists "Admins can update homepage settings" on public.homepage_settings;

create policy "Editorial can insert homepage settings"
  on public.homepage_settings
  for insert
  to authenticated
  with check (private.current_user_role() in ('super_admin', 'editor'));

create policy "Editorial can update homepage settings"
  on public.homepage_settings
  for update
  to authenticated
  using (private.current_user_role() in ('super_admin', 'editor'))
  with check (private.current_user_role() in ('super_admin', 'editor'));

-- 9. RLS pada categories & authors (hanya super_admin)
drop policy if exists "Admins can manage categories" on public.categories;
create policy "Super admin can manage categories"
  on public.categories
  for all
  to authenticated
  using (private.current_user_role() = 'super_admin')
  with check (private.current_user_role() = 'super_admin');

drop policy if exists "Admins can manage authors" on public.authors;
create policy "Super admin can manage authors"
  on public.authors
  for all
  to authenticated
  using (private.current_user_role() = 'super_admin')
  with check (private.current_user_role() = 'super_admin');

-- 10. Storage bucket covers: semua role aktif boleh upload, hanya super_admin & editor boleh ubah/hapus
drop policy if exists "Admins can upload cover images" on storage.objects;
drop policy if exists "Admins can update cover images" on storage.objects;
drop policy if exists "Admins can delete cover images" on storage.objects;

create policy "Active team can upload cover images"
  on storage.objects
  for insert
  to authenticated
  with check (
    bucket_id = 'covers'
    and private.current_user_role() in ('super_admin', 'editor', 'contributor')
  );

create policy "Editorial can update cover images"
  on storage.objects
  for update
  to authenticated
  using (
    bucket_id = 'covers'
    and private.current_user_role() in ('super_admin', 'editor')
  )
  with check (
    bucket_id = 'covers'
    and private.current_user_role() in ('super_admin', 'editor')
  );

create policy "Editorial can delete cover images"
  on storage.objects
  for delete
  to authenticated
  using (
    bucket_id = 'covers'
    and private.current_user_role() in ('super_admin', 'editor')
  );
