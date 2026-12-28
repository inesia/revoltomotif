-- Revolt Otomotif: skema pembaca. Jalankan di SQL Editor Supabase.
-- Tulisan hanya dibaca publik jika status = published.

create table if not exists public.authors (
  slug text primary key,
  name text not null,
  bio text not null
);

create table if not exists public.categories (
  slug text primary key,
  name text not null,
  nav_label text not null,
  sort_order integer not null default 0
);

create table if not exists public.topics (
  slug text primary key,
  label text not null,
  sort_order integer not null default 0
);

create table if not exists public.articles (
  id text primary key,
  slug text not null unique,
  title text not null,
  excerpt text not null,
  content jsonb not null,
  category_slug text not null references public.categories (slug),
  author_slug text not null references public.authors (slug),
  cover_image text not null,
  cover_kind text not null check (cover_kind in ('manga', 'instagram')),
  image_alt text not null,
  status text not null check (status in ('draft', 'published')),
  featured boolean not null default false,
  published_at date not null,
  updated_at date not null,
  seo_title text not null,
  seo_description text not null,
  legacy_numeric_id integer unique,
  constraint articles_content_is_array check (jsonb_typeof(content) = 'array')
);

create table if not exists public.article_tags (
  article_id text not null references public.articles (id) on delete cascade,
  topic_slug text not null,
  position integer not null default 0,
  primary key (article_id, topic_slug)
);

create index if not exists articles_status_published_at_idx
  on public.articles (status, published_at desc);
create index if not exists articles_category_slug_idx
  on public.articles (category_slug);
create index if not exists articles_author_slug_idx
  on public.articles (author_slug);
create index if not exists article_tags_topic_slug_idx
  on public.article_tags (topic_slug);

alter table public.authors enable row level security;
alter table public.categories enable row level security;
alter table public.topics enable row level security;
alter table public.articles enable row level security;
alter table public.article_tags enable row level security;

revoke all on table public.authors from anon, authenticated;
revoke all on table public.categories from anon, authenticated;
revoke all on table public.topics from anon, authenticated;
revoke all on table public.articles from anon, authenticated;
revoke all on table public.article_tags from anon, authenticated;

grant select on table public.authors to anon, authenticated;
grant select on table public.categories to anon, authenticated;
grant select on table public.topics to anon, authenticated;
grant select on table public.articles to anon, authenticated;
grant select on table public.article_tags to anon, authenticated;

drop policy if exists "Public can read authors" on public.authors;
create policy "Public can read authors"
  on public.authors
  for select
  to anon, authenticated
  using (true);

drop policy if exists "Public can read categories" on public.categories;
create policy "Public can read categories"
  on public.categories
  for select
  to anon, authenticated
  using (true);

drop policy if exists "Public can read topics" on public.topics;
create policy "Public can read topics"
  on public.topics
  for select
  to anon, authenticated
  using (true);

drop policy if exists "Public can read published articles" on public.articles;
create policy "Public can read published articles"
  on public.articles
  for select
  to anon, authenticated
  using (status = 'published');

drop policy if exists "Public can read tags of published articles" on public.article_tags;
create policy "Public can read tags of published articles"
  on public.article_tags
  for select
  to anon, authenticated
  using (
    exists (
      select 1
      from public.articles
      where articles.id = article_tags.article_id
        and articles.status = 'published'
    )
  );
