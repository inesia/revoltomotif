# Revolt Otomotif

Situs editorial otomotif dalam bahasa Indonesia. Tagline: Dead Press Society. Rubrik: Breaking & Industry Shift, Deep-Dive & Edukasi Konsumen, The Revolt Debate, On-Ground & First Look. Drive Safely Movement tetap tampil sebagai banner keselamatan.

Fase sekarang: frontend Astro statis dengan repositori Supabase siap pakai. Jika `.env` belum diisi, pembaca tetap memakai JSON lokal. CMS lokal tanpa login tersedia saat `npm run dev`. Autentikasi dan deployment produksi belum dikerjakan.

UI statis asli disimpan di `legacy-static/` dan `dist/`. Jangan hapus `dist/` sebagai keluaran build. Hasil build Astro ada di `build/`.

## Menjalankan pengembangan lokal

Pakai Node.js 22. Di Windows, jika `nvm` tersedia:

```powershell
nvm use 22.20.0
npm install
npm run dev
```

Buka URL yang dicetak Astro, biasanya `http://localhost:4321`.

Pratinjau hasil statis:

```powershell
npm run build
npm run preview
```

Versi HTML lama masih bisa dibuka dari `legacy-static/dist/index.html` atau `py -m http.server 8080 --directory legacy-static/dist`.

## Perintah

- `npm run dev` — server pengembangan
- `npm run check` / `npm run typecheck` — pemeriksaan tipe
- `npm run build` — `astro check` lalu keluaran statis ke `build/`
- `npm run preview` — pratinjau `build/`
- `npm run db:seed-sql` — membuat ulang `supabase/seed.sql` dari JSON lokal

## Menambah komponen

1. Buat berkas di `src/components/NamaKomponen.astro`.
2. Terima data lewat props. Jangan membaca JSON atau repository dari komponen.
3. Pakai kelas yang sudah ada di `src/styles/global.css` agar arah visual tetap.
4. Impor komponen itu dari halaman atau layout.

## CMS lokal

Jalankan `npm run dev`, lalu buka `http://localhost:4321/cms/` (pakai garis miring di akhir).

- **Artikel**: tulis, sunting, hapus, atur status draf atau terbit, rubrik, topik, sampul, dan SEO. Pratinjau Google dan daftar cek SEO tampil di bawah editor.
- **Beranda**: pilih headline utama, banner Drive Safely Movement, dan urutan kabar terbaru. Disimpan ke `src/data/homepage.json`.
- **Topik**: tambah topik baru. Topik yang masih dipakai artikel tidak bisa dihapus.

CMS menulis langsung ke `src/data/*.json` dan mengunggah gambar ke `public/assets/` atau `public/assets/ig/`. Tidak ada login karena CMS hanya hidup di server pengembangan lokal dan tidak ikut ke `build/`. Jangan menjalankan `npm run dev` di server publik. Kode CMS ada di `cms/`.

## Menambah artikel manual

1. Tambah rekaman di `src/data/articles.json` dengan ID permanen, slug unik, dan semua field wajib.
2. Jika rubrik, penulis, atau topik baru, tambahkan juga di `categories.json`, `authors.json`, atau `topics.json`.
3. Taruh sampul di `public/assets/` atau `public/assets/ig/`. Untuk konten Instagram, pakai berkas yang sama dengan unggahan.
4. Jalankan `npm run build`. Halaman `/artikel/[slug]/` dibuat otomatis lewat `getStaticPaths`.

Jangan memakai posisi array sebagai identitas artikel.

## Mengubah sistem desain

Token warna, font, dan tata letak ada di `src/styles/global.css`. Pertahankan aksen `#E4FF00`, kertas `#F7F6F0`, judul Anton, ilustrasi manga, dan grid editorial asimetris. Detail ada di `docs/DESIGN-SYSTEM.md`.

## Menyambungkan Supabase

1. Buat proyek di [Supabase](https://supabase.com/dashboard).
2. Di SQL Editor, jalankan `supabase/migrations/20261226120000_init.sql`, lalu `supabase/seed.sql`.
3. Salin `.env.example` menjadi `.env`.
4. Isi `SUPABASE_URL` dan `SUPABASE_ANON_KEY` dari Project Settings → API. Pakai anon atau publishable key.
5. Jalankan `npm run build`. Halaman tetap memanggil `articleService`.

Jangan commit `.env`. Jangan memakai service role di situs pembaca. Detail tabel ada di `docs/DATABASE.md`.

## Build statis dan Cloudflare

```powershell
npm run build
```

`wrangler.jsonc` menunjuk aset statis ke `./build`. Konfigurasi ini hanya menyiapkan Workers Static Assets. Jangan deploy dan jangan menambah kredensial produksi tanpa instruksi.

## Rute

- `/`
- `/artikel/`
- `/artikel/[slug]/`
- `/kategori/[slug]/`
- `/topik/[slug]/`
- `/penulis/[slug]/`
- `/pencarian/`
- `/tentang/`
- `/kontak/`
- `/pedoman-media-siber/`
- `/disclaimer/`

Tautan hash lama seperti `#baca/1` atau `#simpan` dialihkan di peramban. `#simpan` kembali ke beranda.
