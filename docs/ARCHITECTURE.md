# Arsitektur

Revolt Otomotif adalah situs editorial statis. Astro menghasilkan HTML saat build. Interaksi kecil memakai TypeScript vanilla. Tidak ada React.

## Lapisan

- `src/pages` — rute file. Setiap halaman memanggil `articleService`, lalu mengoper data ke komponen.
- `src/layouts` — kerangka HTML, header, topik, footer, dialog.
- `src/components` — tampilan. Data masuk hanya lewat props.
- `src/services/article-service.ts` — API konten untuk halaman: beranda, pencarian, terkait, rubrik, penulis, topik.
- `src/repositories` — `ArticleRepository`, implementasi JSON lokal, dan implementasi Supabase.
- `src/data` — rekaman JSON tervalidasi Zod. Dipakai jika `SUPABASE_URL` belum diisi.
- `src/types` — kontrak TypeScript.
- `src/scripts` — dialog, pencarian, pengalihan hash.
- `src/styles` — token dan tata letak.
- `src/config` — identitas situs, kurasi beranda, peta ID lama.
- `src/lib` — skema Zod, slug, SEO, dan klien Supabase sisi server.

## Alur data

1. Jika `SUPABASE_URL` dan `SUPABASE_ANON_KEY` ada, `SupabaseArticleRepository` membaca artikel terbit saat build. Jika belum ada, `LocalJsonArticleRepository` membaca `src/data/articles.json`.
2. `ArticleService` menyusun data halaman dari repositori dan katalog rubrik, penulis, serta topik.
3. Halaman Astro memanggil service di frontmatter.
4. Komponen merender props menjadi HTML statis.

Kunci Supabase hanya dipakai di server build. Komponen tidak memanggil database.

## Rute

| Path | Isi |
| --- | --- |
| `/` | Beranda |
| `/artikel/` | Semua artikel |
| `/artikel/[slug]/` | Detail artikel |
| `/kategori/[slug]/` | Rubrik: Breaking & Industry Shift, Deep-Dive & Edukasi Konsumen, The Revolt Debate, On-Ground & First Look |
| `/topik/[slug]/` | Topik |
| `/penulis/[slug]/` | Penulis |
| `/pencarian/` | Pencarian |
| `/tentang/` | Tentang Kami |
| `/kontak/` | Kontak |
| `/pedoman-media-siber/` | Pedoman Media Siber |
| `/disclaimer/` | Disclaimer |

`getStaticPaths` membuat halaman dinamis saat build.

## Interaksi klien

JavaScript hanya untuk:

- dialog cari dan menu
- filter halaman pencarian
- pengalihan hash lama

Pencarian dialog dan halaman pencarian menyaring kartu yang sudah dirender. Teks tidak dimasukkan lewat `innerHTML`.

## Kinerja

- Keluaran statis
- Font lokal
- Setiap halaman punya judul, deskripsi, canonical, Open Graph, dan Twitter Card
- Artikel memakai H1, lead, penulis, tanggal, topik, dan JSON-LD `NewsArticle`
- Gambar sampul memakai `width`/`height` dan rasio tetap
- Hero beranda dan sampul artikel tidak di-lazy-load
- Gambar daftar memakai `loading="lazy"`
- Tidak ada hidrasi framework UI

## Cloudflare

`wrangler.jsonc` menyajikan `./build` sebagai Workers Static Assets. Tidak ada Worker aplikasi, tidak ada deploy, tidak ada kredensial.
