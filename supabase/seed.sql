-- Seed naskah contoh Revolt Otomotif. Aman dijalankan ulang.
begin;

insert into public.authors (slug, name, bio) values ('redaksi-revolt', 'Redaksi Revolt', 'Meja editorial Revolt Otomotif. Naskah contoh untuk pratinjau pembaca.')
on conflict (slug) do update set name = excluded.name, bio = excluded.bio;

insert into public.categories (slug, name, nav_label, sort_order) values ('breaking-industry-shift', 'Breaking & Industry Shift', 'Breaking', 0)
on conflict (slug) do update set name = excluded.name, nav_label = excluded.nav_label, sort_order = excluded.sort_order;
insert into public.categories (slug, name, nav_label, sort_order) values ('deep-dive-edukasi', 'Deep-Dive & Edukasi Konsumen', 'Deep-Dive', 1)
on conflict (slug) do update set name = excluded.name, nav_label = excluded.nav_label, sort_order = excluded.sort_order;
insert into public.categories (slug, name, nav_label, sort_order) values ('revolt-debate', 'The Revolt Debate', 'Debate', 2)
on conflict (slug) do update set name = excluded.name, nav_label = excluded.nav_label, sort_order = excluded.sort_order;
insert into public.categories (slug, name, nav_label, sort_order) values ('on-ground-first-look', 'On-Ground & First Look', 'First Look', 3)
on conflict (slug) do update set name = excluded.name, nav_label = excluded.nav_label, sort_order = excluded.sort_order;

insert into public.topics (slug, label, sort_order) values ('skyline-r34', 'Skyline R34', 0)
on conflict (slug) do update set label = excluded.label, sort_order = excluded.sort_order;
insert into public.topics (slug, label, sort_order) values ('honda', 'Honda', 1)
on conflict (slug) do update set label = excluded.label, sort_order = excluded.sort_order;
insert into public.topics (slug, label, sort_order) values ('livina', 'Livina', 2)
on conflict (slug) do update set label = excluded.label, sort_order = excluded.sort_order;
insert into public.topics (slug, label, sort_order) values ('omoda', 'Omoda', 3)
on conflict (slug) do update set label = excluded.label, sort_order = excluded.sort_order;
insert into public.topics (slug, label, sort_order) values ('byd', 'BYD', 4)
on conflict (slug) do update set label = excluded.label, sort_order = excluded.sort_order;
insert into public.topics (slug, label, sort_order) values ('fuso', 'Fuso', 5)
on conflict (slug) do update set label = excluded.label, sort_order = excluded.sort_order;

insert into public.articles (
  id, slug, title, excerpt, content, category_slug, author_slug,
  cover_image, cover_kind, image_alt, status, featured,
  published_at, updated_at, seo_title, seo_description, legacy_numeric_id
) values (
  'skyline-r34', 'skyline-r34', 'Kenapa kita masih terobsesi dengan Skyline R34?', 'Ada mobil yang kita kenal dari jalanan. Ada juga yang pertama kali kita kenal lewat tombol stik PlayStation.',
  '["Ada mobil yang kita kenal dari jalanan. Ada juga yang pertama kali kita kenal lewat tombol stik PlayStation.","Coba gambar sebuah R34 dari ingatan. Mungkin yang muncul duluan empat lampu belakang bulat, sayap tinggi, atau warna biru yang mengilap di bawah lampu garasi virtual. Siluetnya mudah dikenali bahkan ketika semua emblem dilepas.","Di layar, kita bisa mencoba warna, memilih pelek, lalu mengulang tikungan yang sama berkali-kali. Pengalaman itu memberi banyak orang kenangan pribadi tentang mobil yang belum pernah mereka kendarai.","Itu pula daya tariknya di tengah deretan mobil baru. Untuk sebagian penggemar, melihat R34 berarti mengingat sore panjang bersama teman dan satu stik yang dipakai bergantian."]'::jsonb, 'revolt-debate', 'redaksi-revolt',
  '/assets/skyline.png', 'manga', 'Ilustrasi manga Nissan Skyline R34 biru melaju di jalan pegunungan',
  'published', false, '2026-11-02', '2026-11-02',
  'Kenapa kita masih terobsesi dengan Skyline R34? — Revolt Otomotif', 'Ada mobil yang kita kenal dari jalanan. Ada juga yang pertama kali kita kenal lewat tombol stik PlayStation.', 0
)
on conflict (id) do update set
  slug = excluded.slug,
  title = excluded.title,
  excerpt = excluded.excerpt,
  content = excluded.content,
  category_slug = excluded.category_slug,
  author_slug = excluded.author_slug,
  cover_image = excluded.cover_image,
  cover_kind = excluded.cover_kind,
  image_alt = excluded.image_alt,
  status = excluded.status,
  featured = excluded.featured,
  published_at = excluded.published_at,
  updated_at = excluded.updated_at,
  seo_title = excluded.seo_title,
  seo_description = excluded.seo_description,
  legacy_numeric_id = excluded.legacy_numeric_id;
delete from public.article_tags where article_id = 'skyline-r34';
insert into public.article_tags (article_id, topic_slug, position) values ('skyline-r34', 'skyline-r34', 0);

insert into public.articles (
  id, slug, title, excerpt, content, category_slug, author_slug,
  cover_image, cover_kind, image_alt, status, featured,
  published_at, updated_at, seo_title, seo_description, legacy_numeric_id
) values (
  'livina', 'livina', 'Sayonara Livina, kalah bersaing atau dibiarkan mati?', 'Apa yang membuat sebuah MPV keluarga pelan-pelan hilang dari percakapan?',
  '["Apa yang membuat sebuah MPV keluarga pelan-pelan hilang dari percakapan?","Bagi keluarga yang mencari mobil tujuh kursi, pilihan sering bermula di kursi baris ketiga. Akses masuk, ruang bagasi saat semua kursi terpakai, dan kemudahan servis ikut menentukan keputusan.","Untuk menilai perjalanan Livina, redaksi perlu membandingkan distribusi, stok diler, dan pembaruan produk pada periode yang sama. Satu bulan tanpa angka penjualan belum cukup untuk menyimpulkan akhir sebuah model."]'::jsonb, 'revolt-debate', 'redaksi-revolt',
  '/assets/ig/livina.webp', 'instagram', 'Sampul Instagram Sayonara Livina dengan stempel Officially Gone',
  'published', true, '2026-11-04', '2026-11-04',
  'Sayonara Livina, kalah bersaing atau dibiarkan mati? — Revolt Otomotif', 'Apa yang membuat sebuah MPV keluarga pelan-pelan hilang dari percakapan?', 1
)
on conflict (id) do update set
  slug = excluded.slug,
  title = excluded.title,
  excerpt = excluded.excerpt,
  content = excluded.content,
  category_slug = excluded.category_slug,
  author_slug = excluded.author_slug,
  cover_image = excluded.cover_image,
  cover_kind = excluded.cover_kind,
  image_alt = excluded.image_alt,
  status = excluded.status,
  featured = excluded.featured,
  published_at = excluded.published_at,
  updated_at = excluded.updated_at,
  seo_title = excluded.seo_title,
  seo_description = excluded.seo_description,
  legacy_numeric_id = excluded.legacy_numeric_id;
delete from public.article_tags where article_id = 'livina';
insert into public.article_tags (article_id, topic_slug, position) values ('livina', 'livina', 0);

insert into public.articles (
  id, slug, title, excerpt, content, category_slug, author_slug,
  cover_image, cover_kind, image_alt, status, featured,
  published_at, updated_at, seo_title, seo_description, legacy_numeric_id
) values (
  'omoda-o4', 'omoda-o4', 'Omoda O4, sepintar apa mobil listrik ini?', 'Fitur yang paling berguna sering kali justru yang paling jarang kita sadari.',
  '["Fitur yang paling berguna sering kali justru yang paling jarang kita sadari.","Dalam uji penggunaan harian, kami ingin melihat berapa langkah yang dibutuhkan untuk mengubah suhu, membuka kamera parkir, dan mengatur tujuan navigasi.","Pertanyaan berikutnya adalah bagaimana sistem menyampaikan peringatan. Apakah pengemudi langsung memahami maksudnya atau harus membaca beberapa layar dulu?"]'::jsonb, 'deep-dive-edukasi', 'redaksi-revolt',
  '/assets/ig/omoda.webp', 'instagram', 'Sampul Instagram Omoda O4 EV dengan harga Rp 329 juta',
  'published', false, '2026-11-06', '2026-11-06',
  'Omoda O4, sepintar apa mobil listrik ini? — Revolt Otomotif', 'Fitur yang paling berguna sering kali justru yang paling jarang kita sadari.', 2
)
on conflict (id) do update set
  slug = excluded.slug,
  title = excluded.title,
  excerpt = excluded.excerpt,
  content = excluded.content,
  category_slug = excluded.category_slug,
  author_slug = excluded.author_slug,
  cover_image = excluded.cover_image,
  cover_kind = excluded.cover_kind,
  image_alt = excluded.image_alt,
  status = excluded.status,
  featured = excluded.featured,
  published_at = excluded.published_at,
  updated_at = excluded.updated_at,
  seo_title = excluded.seo_title,
  seo_description = excluded.seo_description,
  legacy_numeric_id = excluded.legacy_numeric_id;
delete from public.article_tags where article_id = 'omoda-o4';
insert into public.article_tags (article_id, topic_slug, position) values ('omoda-o4', 'omoda', 0);

insert into public.articles (
  id, slug, title, excerpt, content, category_slug, author_slug,
  cover_image, cover_kind, image_alt, status, featured,
  published_at, updated_at, seo_title, seo_description, legacy_numeric_id
) values (
  'honda-diler', 'honda-diler', 'Ada apa dengan jaringan diler Honda?', 'Menelusuri perubahan bisnis otomotif dari ruang pamer dan bengkel.',
  '["Menelusuri perubahan bisnis otomotif dari ruang pamer dan bengkel.","Pemandangan ruang pamer yang sepi hanya menceritakan sebagian kondisi sebuah diler. Aktivitas bengkel, pasokan suku cadang, dan pemesanan daring juga layak dilihat.","Untuk membaca tren secara utuh, bandingkan jumlah cabang aktif dan data transaksi antartahun di wilayah yang sama."]'::jsonb, 'breaking-industry-shift', 'redaksi-revolt',
  '/assets/ig/honda.webp', 'instagram', 'Sampul Instagram diler Honda dengan deretan mobil di ruang pamer',
  'published', false, '2026-11-08', '2026-11-08',
  'Ada apa dengan jaringan diler Honda? — Revolt Otomotif', 'Menelusuri perubahan bisnis otomotif dari ruang pamer dan bengkel.', 3
)
on conflict (id) do update set
  slug = excluded.slug,
  title = excluded.title,
  excerpt = excluded.excerpt,
  content = excluded.content,
  category_slug = excluded.category_slug,
  author_slug = excluded.author_slug,
  cover_image = excluded.cover_image,
  cover_kind = excluded.cover_kind,
  image_alt = excluded.image_alt,
  status = excluded.status,
  featured = excluded.featured,
  published_at = excluded.published_at,
  updated_at = excluded.updated_at,
  seo_title = excluded.seo_title,
  seo_description = excluded.seo_description,
  legacy_numeric_id = excluded.legacy_numeric_id;
delete from public.article_tags where article_id = 'honda-diler';
insert into public.article_tags (article_id, topic_slug, position) values ('honda-diler', 'honda', 0);

insert into public.articles (
  id, slug, title, excerpt, content, category_slug, author_slug,
  cover_image, cover_kind, image_alt, status, featured,
  published_at, updated_at, seo_title, seo_description, legacy_numeric_id
) values (
  'fuso', 'fuso', 'Fuso lintas generasi, kenangan di balik kemudi', 'Sebuah kabin berbentuk kotak bisa mengingatkan kita pada perjalanan panjang.',
  '["Sebuah kabin berbentuk kotak bisa mengingatkan kita pada perjalanan panjang.","Lihat lampu bulat, kaca depan lebar, dan garis pintunya. Pada kendaraan kerja, bentuk sederhana seperti ini punya tempat tersendiri dalam ingatan visual kota.","Dalam liputan lintas generasi, detail yang menarik justru datang dari pengemudi. Bagaimana posisi duduk, pandangan ke depan, dan ruang penyimpanan berubah dari tahun ke tahun?"]'::jsonb, 'on-ground-first-look', 'redaksi-revolt',
  '/assets/ig/fuso.webp', 'instagram', 'Sampul Instagram truk Fuso Colt 120 menghadap kamera',
  'published', false, '2026-11-10', '2026-11-10',
  'Fuso lintas generasi, kenangan di balik kemudi — Revolt Otomotif', 'Sebuah kabin berbentuk kotak bisa mengingatkan kita pada perjalanan panjang.', 4
)
on conflict (id) do update set
  slug = excluded.slug,
  title = excluded.title,
  excerpt = excluded.excerpt,
  content = excluded.content,
  category_slug = excluded.category_slug,
  author_slug = excluded.author_slug,
  cover_image = excluded.cover_image,
  cover_kind = excluded.cover_kind,
  image_alt = excluded.image_alt,
  status = excluded.status,
  featured = excluded.featured,
  published_at = excluded.published_at,
  updated_at = excluded.updated_at,
  seo_title = excluded.seo_title,
  seo_description = excluded.seo_description,
  legacy_numeric_id = excluded.legacy_numeric_id;
delete from public.article_tags where article_id = 'fuso';
insert into public.article_tags (article_id, topic_slug, position) values ('fuso', 'fuso', 0);

insert into public.articles (
  id, slug, title, excerpt, content, category_slug, author_slug,
  cover_image, cover_kind, image_alt, status, featured,
  published_at, updated_at, seo_title, seo_description, legacy_numeric_id
) values (
  'chery-byd', 'chery-byd', 'Chery Q vs BYD Atto 1, apa yang perlu dibandingkan?', 'Mulai dari tempat parkir di rumah hingga barang bawaan akhir pekan.',
  '["Mulai dari tempat parkir di rumah hingga barang bawaan akhir pekan.","Sebelum membandingkan angka jarak tempuh, tulis dulu rute rutin dan lokasi pengisian yang mudah dijangkau. Lalu coba masukkan barang bawaan ke bagasi.","Pastikan varian dan metode pengujian setara saat menyandingkan spesifikasi."]'::jsonb, 'deep-dive-edukasi', 'redaksi-revolt',
  '/assets/ig/chery-byd.webp', 'instagram', 'Sampul Instagram perbandingan Chery Q dan BYD Atto 1',
  'published', false, '2026-11-12', '2026-11-12',
  'Chery Q vs BYD Atto 1, apa yang perlu dibandingkan? — Revolt Otomotif', 'Mulai dari tempat parkir di rumah hingga barang bawaan akhir pekan.', 5
)
on conflict (id) do update set
  slug = excluded.slug,
  title = excluded.title,
  excerpt = excluded.excerpt,
  content = excluded.content,
  category_slug = excluded.category_slug,
  author_slug = excluded.author_slug,
  cover_image = excluded.cover_image,
  cover_kind = excluded.cover_kind,
  image_alt = excluded.image_alt,
  status = excluded.status,
  featured = excluded.featured,
  published_at = excluded.published_at,
  updated_at = excluded.updated_at,
  seo_title = excluded.seo_title,
  seo_description = excluded.seo_description,
  legacy_numeric_id = excluded.legacy_numeric_id;
delete from public.article_tags where article_id = 'chery-byd';
insert into public.article_tags (article_id, topic_slug, position) values ('chery-byd', 'byd', 0);

insert into public.articles (
  id, slug, title, excerpt, content, category_slug, author_slug,
  cover_image, cover_kind, image_alt, status, featured,
  published_at, updated_at, seo_title, seo_description, legacy_numeric_id
) values (
  'mg-malang', 'mg-malang', 'Melihat lebih dekat ruang pamer MG di Malang', 'Dari mobil pajangan sampai layanan setelah pembelian.',
  '["Dari mobil pajangan sampai layanan setelah pembelian.","Saat mengunjungi ruang pamer, daftar pertanyaan sebaiknya mencakup jadwal perawatan, ketersediaan komponen, dan proses pemesanan servis.","Catatan ini membantu pembeli menilai pengalaman memiliki kendaraan setelah keluar dari diler."]'::jsonb, 'on-ground-first-look', 'redaksi-revolt',
  '/assets/ig/mg.webp', 'instagram', 'Sampul Instagram peresmian diler MG di Malang dengan MGS6 EV',
  'published', false, '2026-11-14', '2026-11-14',
  'Melihat lebih dekat ruang pamer MG di Malang — Revolt Otomotif', 'Dari mobil pajangan sampai layanan setelah pembelian.', 6
)
on conflict (id) do update set
  slug = excluded.slug,
  title = excluded.title,
  excerpt = excluded.excerpt,
  content = excluded.content,
  category_slug = excluded.category_slug,
  author_slug = excluded.author_slug,
  cover_image = excluded.cover_image,
  cover_kind = excluded.cover_kind,
  image_alt = excluded.image_alt,
  status = excluded.status,
  featured = excluded.featured,
  published_at = excluded.published_at,
  updated_at = excluded.updated_at,
  seo_title = excluded.seo_title,
  seo_description = excluded.seo_description,
  legacy_numeric_id = excluded.legacy_numeric_id;
delete from public.article_tags where article_id = 'mg-malang';
insert into public.article_tags (article_id, topic_slug, position) values ('mg-malang', 'mg', 0);

insert into public.articles (
  id, slug, title, excerpt, content, category_slug, author_slug,
  cover_image, cover_kind, image_alt, status, featured,
  published_at, updated_at, seo_title, seo_description, legacy_numeric_id
) values (
  'dashcam', 'dashcam', 'Apa yang luput dari rekaman dashcam?', 'Satu sudut kamera menyimpan banyak informasi sekaligus menyisakan pertanyaan.',
  '["Satu sudut kamera menyimpan banyak informasi sekaligus menyisakan pertanyaan.","Gambar dari kaca depan sering kali tidak memperlihatkan kondisi di belakang mobil. Cuplikan singkat juga bisa menghilangkan peristiwa sebelum rekaman dimulai.","Dalam liputan kejadian di jalan, pisahkan hal yang terlihat dari dugaan. Hindari menyebarkan identitas pribadi dan beri ruang untuk koreksi."]'::jsonb, 'deep-dive-edukasi', 'redaksi-revolt',
  '/assets/ig/dashcam.webp', 'instagram', 'Sampul Instagram rekaman dashcam mobil masuk got di Puri Indah',
  'published', false, '2026-11-16', '2026-11-16',
  'Apa yang luput dari rekaman dashcam? — Revolt Otomotif', 'Satu sudut kamera menyimpan banyak informasi sekaligus menyisakan pertanyaan.', 7
)
on conflict (id) do update set
  slug = excluded.slug,
  title = excluded.title,
  excerpt = excluded.excerpt,
  content = excluded.content,
  category_slug = excluded.category_slug,
  author_slug = excluded.author_slug,
  cover_image = excluded.cover_image,
  cover_kind = excluded.cover_kind,
  image_alt = excluded.image_alt,
  status = excluded.status,
  featured = excluded.featured,
  published_at = excluded.published_at,
  updated_at = excluded.updated_at,
  seo_title = excluded.seo_title,
  seo_description = excluded.seo_description,
  legacy_numeric_id = excluded.legacy_numeric_id;
delete from public.article_tags where article_id = 'dashcam';
insert into public.article_tags (article_id, topic_slug, position) values ('dashcam', 'dashcam', 0);

commit;
