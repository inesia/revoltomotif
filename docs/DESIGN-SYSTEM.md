# Sistem desain

Arah visual mengikuti UI pembaca yang sudah ada. Jangan merombak tanpa persetujuan.

## Token

- Kertas: `#F7F6F0` (`--paper`)
- Aksen: `#E4FF00` (`--acid`)
- Teks: `#101010`
- Header/footer: `#0b0b0b`
- Fokus: `#815aff`
- Label kecil: `#5e35c2`

Token yang sama juga dideklarasikan di `@theme` Tailwind v4.

## Tipografi

- Judul: Anton
- Teks: Inter
- Logo: Montserrat 900 italic, nama internal `Logo`
- Label padat: Barlow Condensed 800 italic, nama internal `Bar`
- Meta: monospace

Berkas font ada di `public/assets/`. Lisensi OFL ada di `licenses/` dan `public/licenses/`.

## Tata letak

- Lebar konten: `min(92%, 1320px)`
- Beranda: grid asimetris `1.97fr 1fr`, lalu `1.6fr 1fr` di bawah 1000 px, lalu satu kolom di bawah 760 px. Di bawahnya ada Feed artikel yang belum tampil di sorotan atau Terkini.
- Headline beranda memakai rasio sampul Instagram 3:4
- Artikel Instagram: sampul 3:4 di kiri, naskah di kanan; menumpuk di bawah 1000 px
- Artikel manga: sampul 16:9
- Naskah artikel: jejak halaman, H1, lead, penulis, tanggal, isi, lalu topik
- Pemisah hitam, bayangan keras, label miring

## Gambar

- Headline beranda memakai sampul Instagram 3:4
- Ilustrasi manga Skyline tetap tersedia di artikelnya
- Sampul Instagram memakai rasio 3:4 dan `object-fit: contain` agar teks unggahan tetap utuh
- Jangan produksi visual kedua untuk artikel yang sudah punya sampul IG

## Responsif

Uji 360, 390, 768, 1024, 1440 px.

- Di bawah 1000 px, navigasi pindah ke menu
- Hanya `#tags` yang boleh bergulir horizontal
- Target sentuh minimal 44 px

## Yang tidak diubah tanpa izin

Ilustrasi manga, grid editorial, Anton, aksen lime, latar kertas, dan perilaku responsif yang sudah ada.
