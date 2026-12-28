# Revolt Otomotif • UI 0.1

Buka folder ini di Cursor. Klik dua kali dist/index.html untuk melihat UI. Tanpa npm, API, atau build. Untuk origin lokal yang stabil, jalankan `py -m http.server 8080 --directory dist` di Windows dengan Python, lalu buka http://localhost:8080. Di Linux atau macOS gunakan python3 sebagai pengganti py.

## Peta proyek
- dist/ adalah sumber statis yang diedit langsung. Jangan hapus sebagai keluaran build.
- index.html berisi kerangka. style.css mengatur token dan tata letak. app.js mengatur tampilan, rute hash, pencarian, dan bookmark. stories.js memuat delapan contoh lokal dengan ID permanen.
- assets/ di dalam dist memuat ilustrasi Skyline buatan AI, dua screenshot feed milik pengguna, sampul IG di assets/ig/, dan font lokal. Lisensi font ada di licenses/.
- Logo sementara. Sampul di assets/ig/ dipotong dari screenshot feed agar rasio unggahan Instagram tetap utuh. Ganti dengan ekspor asli berizin sebelum tayang; unggah berkas yang sama dengan IG, tanpa produksi visual kedua. Naskah simulasi, urutan Terkini dan topik Ramai dikurasi manual untuk demonstrasi.
- Simpanan memakai localStorage dan kembali ke memori sesi bila diblokir. Panel Instagram mengarah ke artikel lokal. Belum ada video, data langsung, CMS, autentikasi atau deployment.

## Prompt awal untuk Grok di Cursor
Baca AGENTS.md dan README.md, jalankan versi awal, periksa desktop serta ponsel. Pertahankan arah visual yang ada. Prioritaskan koreksi responsive, aksesibilitas, dan pemisahan komponen berdasarkan umpan balik pemilik. Tunjukkan perubahan yang diusulkan dan hasil tes. Tunda migrasi framework dan backend sampai UI disetujui.
