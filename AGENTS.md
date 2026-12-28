# Revolt Otomotif

Fokus fase sekarang: migrasi frontend pembaca dalam bahasa Indonesia ke Astro statis. Dead Press Society adalah tagline. Rubrik: Breaking & Industry Shift, Deep-Dive & Edukasi Konsumen, The Revolt Debate, On-Ground & First Look. Drive Safely Movement tetap sebagai banner keselamatan. Pertahankan ilustrasi manga, grid editorial asimetris, judul Anton, pemisah hitam, aksen #E4FF00 dan kertas #F7F6F0.

- UI asli ada di `legacy-static/` dan `dist/`. Jangan menimpa sumber asli. Keluaran build Astro ada di `build/`.
- Sumber aplikasi baru ada di `src/`. Halaman mengambil konten lewat service. Komponen hanya menerima props.
- Artikel memakai ID permanen dan slug. Jangan memakai indeks array. Jangan memakai `innerHTML` untuk teks konten.
- Tailwind CSS v4 dipakai bersama CSS custom properties. Jangan merombak visual tanpa persetujuan.
- Jangan sambungkan Supabase, jangan buat CMS, jangan deploy, dan jangan menambah kredensial tanpa instruksi.
- Uji 360, 390, 768, 1024, 1440 px. Cek menu, fokus keyboard dan Escape, artikel, topik multi-kata, pencarian kosong, refresh, Back, dan pengalihan hash lama. Hanya baris topik yang boleh bergulir horizontal.
- Target berikutnya setelah persetujuan: repositori Supabase, lalu CMS. Pertahankan rute yang sudah ada.
