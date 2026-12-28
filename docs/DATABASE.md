# Database

Sumber pembaca bisa memakai Supabase. Jika `.env` belum diisi, situs tetap membaca JSON lokal.

## Rekaman artikel

Setiap artikel wajib punya:

- `id` permanen
- `slug` unik
- `title`
- `excerpt`
- `content`
- `category`
- `author`
- `coverImage`
- `imageAlt`
- `tags`
- `status`
- `featured`
- `publishedAt`
- `updatedAt`
- `seo.title`
- `seo.description`

Field tambahan saat ini: `coverKind`, `legacyNumericId`.

## Tabel

`authors`

- `slug` primary key
- `name`
- `bio`

`categories`

- `slug` primary key
- `name`
- `nav_label`
- `sort_order`

Rubrik saat ini: `breaking-industry-shift`, `deep-dive-edukasi`, `revolt-debate`, `on-ground-first-look`.

`topics`

- `slug` primary key
- `label`
- `sort_order`

`articles`

- `id` primary key
- `slug` unique
- `title`
- `excerpt`
- `content` jsonb
- `category_slug` references `categories.slug`
- `author_slug` references `authors.slug`
- `cover_image`
- `cover_kind`
- `image_alt`
- `status`
- `featured`
- `published_at`
- `updated_at`
- `seo_title`
- `seo_description`
- `legacy_numeric_id`

`article_tags`

- `article_id`
- `topic_slug`
- `position`

Tag seperti `mg` dan `dashcam` boleh ada di `article_tags` meski belum punya halaman topik.

## Keamanan

Row Level Security aktif di semua tabel. Peran `anon` hanya boleh `select`. Artikel dan tag hanya terbaca jika `status = 'published'`. Tidak ada kebijakan tulis untuk pembaca.

Aplikasi memakai anon atau publishable key. Jangan menaruh service role di frontend atau di `.env` yang dipakai `astro build` untuk situs pembaca.

## Berkas

- `supabase/migrations/20261226120000_init.sql` — tabel, indeks, RLS
- `supabase/seed.sql` — naskah contoh dari JSON lokal
- `npm run db:seed-sql` — membuat ulang `supabase/seed.sql` dari `src/data`

## Sambungan aplikasi

1. Buat proyek di dashboard Supabase.
2. Jalankan migration, lalu seed, di SQL Editor.
3. Salin Project URL dan anon/publishable key ke `.env` mengikuti `.env.example`.
4. `src/services/article-service.ts` memilih Supabase jika kedua variabel itu terisi.

Halaman tetap memanggil `articleService`. Komponen tidak perlu diubah.

## Pengalihan lama

ID angka lama `0`–`7` tetap dipetakan ke ID permanen untuk tautan hash seperti `#baca/1`.
