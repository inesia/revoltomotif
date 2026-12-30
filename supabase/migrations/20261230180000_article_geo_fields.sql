-- Revolt Otomotif: kolom GEO/SEO (key_takeaways & faq) pada public.articles
-- plus pembaruan contoh artikel lengkap SEO+GEO untuk Grand Livina (id = 'livina').
-- Jalankan file ini di Supabase Dashboard -> SQL Editor.

alter table public.articles
  add column if not exists key_takeaways jsonb not null default '[]'::jsonb,
  add column if not exists faq jsonb not null default '[]'::jsonb;

do $$
begin
  if not exists (
    select 1 from pg_constraint where conname = 'articles_key_takeaways_is_array'
  ) then
    alter table public.articles
      add constraint articles_key_takeaways_is_array
      check (jsonb_typeof(key_takeaways) = 'array');
  end if;

  if not exists (
    select 1 from pg_constraint where conname = 'articles_faq_is_array'
  ) then
    alter table public.articles
      add constraint articles_faq_is_array
      check (jsonb_typeof(faq) = 'array');
  end if;
end $$;

-- Perbarui artikel Grand Livina (id = 'livina') menjadi naskah contoh lengkap SEO + GEO
update public.articles
set
  title = 'Sayonara Grand Livina: Kalah Bersaing atau Dibiarkan Mati?',
  excerpt = 'Sayonara Grand Livina: perjalanan MPV keluarga ikonik Nissan di Indonesia yang pernah jadi primadona kenyamanan sebelum pelan-pelan menghilang dari persaingan LMPV.',
  key_takeaways = $kt$[
    "Nissan Grand Livina meluncur pada 2007 (L10) dan 2013 (L11) dengan keunggulan unik: sasis monokok, penggerak roda depan, dan kenyamanan berkendara ala sedan.",
    "Pada 2019, nama Grand ditanggalkan menjadi All-New Livina yang berbagi platform penuh dengan Mitsubishi Xpander tanpa ritme pembaruan fitur yang setara rivalnya.",
    "Penyusutan jaringan diler, minimnya penyegaran produk, serta fokus prinsipal Nissan pada lini e-POWER membuat Livina kehilangan daya tarik di segmen LMPV.",
    "Pemilik Livina lama maupun generasi 2019+ tetap aman soal perawatan berkat ekosistem bengkel spesialis dan kesamaan komponen mekanis dengan Mitsubishi Xpander."
  ]$kt$::jsonb,
  content = $ct$[
    "Sayonara Grand Livina bukan sekadar cerita tentang satu model mobil keluarga yang berhenti dijual di diler. Berakhirnya kiprah LMPV andalan Nissan di Indonesia menandai tutupnya satu bab penting sejarah mobil tujuh penumpang yang dulu berani melawan arus lewat rasa berkendara ala sedan.",
    "## Era Kejayaan Grand Livina L10 dan L11",
    "Ketika pertama kali meluncur di Indonesia pada 2007 dengan kode bodi L10, Nissan Grand Livina menawarkan formula yang berbeda total dari mayoritas rivalnya saat itu. Di tengah dominasi MPV berpenggerak roda belakang yang kaku dan tinggi, Grand Livina hadir dengan sasis monokok, penggerak roda depan, posisi duduk rendah, serta bantingan suspensi empuk yang membuat perjalanan jauh terasa lebih santai bagi pengemudi maupun penumpang.",
    "Karakter unik itulah yang membuat Grand Livina cepat membangun basis penggemar loyal, bahkan berlanjut saat generasi penyegaran L11 hadir pada 2013 dengan pembaruan desain dan transmisi Xtronic CVT. Namun keunggulan teknis saja ternyata tidak cukup untuk bertahan di segmen paling berdarah di pasar otomotif nasional.",
    "## Titik Balik 2019: Berbagi Platform dengan Mitsubishi Xpander",
    "Titik balik paling menentukan terjadi pada 2019 ketika Nissan memutuskan mengubah total identitas produk ini. Nama \"Grand\" ditanggalkan menjadi All-New Livina, dan alih-alih membangun generasi penerus mandiri, Nissan memilih strategi berbagi platform secara menyeluruh dengan Mitsubishi Xpander hasil aliansi Renault–Nissan–Mitsubishi.",
    "Secara bisnis, langkah berbagi basis tersebut memangkas biaya riset dan produksi secara drastis. Namun bagi konsumen Indonesia yang jeli membandingkan spesifikasi, strategi ini justru memunculkan dilema besar: kenapa harus membeli Livina jika kembaran aslinya menawarkan jaringan diler lebih luas, pembaruan fitur lebih cepat, serta harga jual kembali yang lebih stabil?",
    "## Kalah Bersaing atau Sengaja Dibiarkan Mati?",
    "Ketimpangan ritme pembaruan produk membuat posisi Livina semakin terjepit dari tahun ke tahun. Sementara Toyota Avanza dan Daihatsu Xenia beralih ke platform penggerak roda depan modern, Hyundai Stargazer masuk membawa fitur bantuan berkendara ADAS, dan Mitsubishi Xpander rutin mendapat penyegaran kabin hingga transmisi CVT, Livina nyaris jalan di tempat tanpa pembaruan berarti sejak 2019.",
    "Di saat yang sama, penyusutan jaringan diler dan bengkel resmi Nissan di berbagai kota ikut menggerus rasa aman calon pembeli mobil keluarga. Bagi konsumen LMPV di kelas harga Rp 250 juta hingga Rp 350 jutaan, kemudahan servis berkala, ketersediaan suku cadang cepat, dan kepastian nilai jual kembali sering kali lebih menentukan daripada sekadar desain gril V-Motion.",
    "Melihat pola tersebut, pertanyaan \"kalah bersaing atau dibiarkan mati?\" sebenarnya memiliki jawaban yang saling berkaitan. Livina memang kalah gesit menghadapi gempuran fitur rival-rival barunya, tetapi kekalahan itu tidak lepas dari keputusan strategis prinsipal yang lebih memprioritaskan lini elektrifikasi e-POWER seperti Kicks dan Serena ketimbang menyuntikkan investasi baru ke segmen LMPV konvensional.",
    "## Nasib Pemilik, Suku Cadang, dan Pasar Mobil Bekas",
    "Lantas, bagaimana nasib pemilik Grand Livina dan All-New Livina saat ini? Untuk generasi L10 dan L11, ekosistem bengkel spesialis independen serta pasokan suku cadang aftermarket di Indonesia tergolong sangat matang karena populasinya pernah besar selama lebih dari satu dekade. Sementara bagi pemilik Livina generasi 2019 ke atas, kesamaan komponen mekanis dengan Mitsubishi Xpander justru menjadi jaring pengaman tersendiri untuk urusan perawatan jangka panjang.",
    "Di pasar mobil bekas, Grand Livina generasi lawas tetap punya tempat sebagai alternatif MPV nyaman dengan harga terjangkau, selama calon pembeli teliti memeriksa kondisi transmisi CVT, kaki-kaki, dan riwayat pendinginan mesin. Namun untuk ruang pamer mobil baru, panggung Livina telah resmi usai.",
    "Kepergian Grand Livina menjadi pengingat keras bagi pabrikan otomotif di Indonesia: nama besar dan kenangan manis tidak pernah cukup untuk menjaga sebuah model tetap hidup. Tanpa pembaruan produk yang konsisten dan dukungan purnajual yang kuat, ikon keluarga paling nyaman sekalipun bisa perlahan menghilang dari percakapan."
  ]$ct$::jsonb,
  faq = $fq$[
    {
      "question": "Apakah Nissan Grand Livina dan All-New Livina sudah resmi disuntik mati di Indonesia?",
      "answer": "Ya, lini Nissan Livina sudah menghilang dari daftar model baru aktif di pasar LMPV Indonesia setelah tidak lagi mendapat pembaruan produk sejak 2019 dan fokus Nissan bergeser ke model elektrifikasi e-POWER."
    },
    {
      "question": "Apa perbedaan utama Grand Livina L10/L11 dengan All-New Livina 2019?",
      "answer": "Grand Livina L10 (2007) dan L11 (2013) dikembangkan murni oleh Nissan dengan karakter rendah ala sedan, sedangkan All-New Livina (2019) menanggalkan nama Grand dan berbagi platform, mesin, serta sasis penuh dengan Mitsubishi Xpander."
    },
    {
      "question": "Apakah suku cadang Nissan Grand Livina masih mudah ditemukan?",
      "answer": "Masih mudah. Untuk generasi L10 dan L11 tersedia banyak suku cadang aftermarket dan bengkel spesialis Nissan, sementara generasi 2019 ke atas banyak berbagi komponen mekanis dan kaki-kaki dengan Mitsubishi Xpander."
    },
    {
      "question": "Apakah Grand Livina bekas masih layak dibeli untuk mobil keluarga?",
      "answer": "Masih layak jika mencari MPV tujuh penumpang yang nyaman dengan anggaran terjangkau, asalkan calon pembeli memeriksa seksama kondisi transmisi CVT (pada L11), sistem pendingin mesin, serta kaki-kaki."
    },
    {
      "question": "Mengapa penjualan Nissan Livina kalah jauh dari Mitsubishi Xpander padahal satu basis?",
      "answer": "Karena Xpander mendapatkan pembaruan fitur lebih rutin (termasuk transmisi CVT dan penyegaran kabin), memiliki jaringan diler dan bengkel resmi lebih luas, serta nilai jual kembali yang lebih kuat di pasar Indonesia."
    }
  ]$fq$::jsonb,
  image_alt = 'Sampul editorial Sayonara Nissan Grand Livina dengan stempel Officially Gone oleh Revolt Otomotif',
  seo_title = 'Sayonara Grand Livina: Kenapa Disuntik Mati? — Revolt',
  seo_description = 'Nissan Grand Livina resmi menghilang dari lini LMPV Indonesia. Simak sejarah, penyebab kalah bersaing, dan nasib suku cadang bagi pemiliknya di sini.',
  updated_at = '2026-12-30'
where id = 'livina';
