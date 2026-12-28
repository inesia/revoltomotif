// ID permanen. Sampul IG memakai berkas yang sama dengan unggahan, tanpa crop ulang.
const stories = [
  {
    id: "skyline-r34",
    category: "Budaya",
    title: "Kenapa kita masih terobsesi dengan Skyline R34?",
    cover: "assets/skyline.png",
    kind: "manga",
    body: [
      "Ada mobil yang kita kenal dari jalanan. Ada juga yang pertama kali kita kenal lewat tombol stik PlayStation.",
      "Coba gambar sebuah R34 dari ingatan. Mungkin yang muncul duluan empat lampu belakang bulat, sayap tinggi, atau warna biru yang mengilap di bawah lampu garasi virtual. Siluetnya mudah dikenali bahkan ketika semua emblem dilepas.",
      "Di layar, kita bisa mencoba warna, memilih pelek, lalu mengulang tikungan yang sama berkali-kali. Pengalaman itu memberi banyak orang kenangan pribadi tentang mobil yang belum pernah mereka kendarai.",
      "Itu pula daya tariknya di tengah deretan mobil baru. Untuk sebagian penggemar, melihat R34 berarti mengingat sore panjang bersama teman dan satu stik yang dipakai bergantian.",
    ],
  },
  {
    id: "livina",
    category: "Analisis",
    title: "Sayonara Livina, kalah bersaing atau dibiarkan mati?",
    cover: "assets/ig/livina.webp",
    kind: "ig",
    body: [
      "Apa yang membuat sebuah MPV keluarga pelan-pelan hilang dari percakapan?",
      "Bagi keluarga yang mencari mobil tujuh kursi, pilihan sering bermula di kursi baris ketiga. Akses masuk, ruang bagasi saat semua kursi terpakai, dan kemudahan servis ikut menentukan keputusan.",
      "Untuk menilai perjalanan Livina, redaksi perlu membandingkan distribusi, stok diler, dan pembaruan produk pada periode yang sama. Satu bulan tanpa angka penjualan belum cukup untuk menyimpulkan akhir sebuah model.",
    ],
  },
  {
    id: "omoda-o4",
    category: "Elektrik",
    title: "Omoda O4, sepintar apa mobil listrik ini?",
    cover: "assets/ig/omoda.webp",
    kind: "ig",
    body: [
      "Fitur yang paling berguna sering kali justru yang paling jarang kita sadari.",
      "Dalam uji penggunaan harian, kami ingin melihat berapa langkah yang dibutuhkan untuk mengubah suhu, membuka kamera parkir, dan mengatur tujuan navigasi.",
      "Pertanyaan berikutnya adalah bagaimana sistem menyampaikan peringatan. Apakah pengemudi langsung memahami maksudnya atau harus membaca beberapa layar dulu?",
    ],
  },
  {
    id: "honda-diler",
    category: "Berita",
    title: "Ada apa dengan jaringan diler Honda?",
    cover: "assets/ig/honda.webp",
    kind: "ig",
    body: [
      "Menelusuri perubahan bisnis otomotif dari ruang pamer dan bengkel.",
      "Pemandangan ruang pamer yang sepi hanya menceritakan sebagian kondisi sebuah diler. Aktivitas bengkel, pasokan suku cadang, dan pemesanan daring juga layak dilihat.",
      "Untuk membaca tren secara utuh, bandingkan jumlah cabang aktif dan data transaksi antartahun di wilayah yang sama.",
    ],
  },
  {
    id: "fuso",
    category: "Ulasan",
    title: "Fuso lintas generasi, kenangan di balik kemudi",
    cover: "assets/ig/fuso.webp",
    kind: "ig",
    body: [
      "Sebuah kabin berbentuk kotak bisa mengingatkan kita pada perjalanan panjang.",
      "Lihat lampu bulat, kaca depan lebar, dan garis pintunya. Pada kendaraan kerja, bentuk sederhana seperti ini punya tempat tersendiri dalam ingatan visual kota.",
      "Dalam liputan lintas generasi, detail yang menarik justru datang dari pengemudi. Bagaimana posisi duduk, pandangan ke depan, dan ruang penyimpanan berubah dari tahun ke tahun?",
    ],
  },
  {
    id: "chery-byd",
    category: "Elektrik",
    title: "Chery Q vs BYD Atto 1, apa yang perlu dibandingkan?",
    cover: "assets/ig/chery-byd.webp",
    kind: "ig",
    body: [
      "Mulai dari tempat parkir di rumah hingga barang bawaan akhir pekan.",
      "Sebelum membandingkan angka jarak tempuh, tulis dulu rute rutin dan lokasi pengisian yang mudah dijangkau. Lalu coba masukkan barang bawaan ke bagasi.",
      "Pastikan varian dan metode pengujian setara saat menyandingkan spesifikasi.",
    ],
  },
  {
    id: "mg-malang",
    category: "Berita",
    title: "Melihat lebih dekat ruang pamer MG di Malang",
    cover: "assets/ig/mg.webp",
    kind: "ig",
    body: [
      "Dari mobil pajangan sampai layanan setelah pembelian.",
      "Saat mengunjungi ruang pamer, daftar pertanyaan sebaiknya mencakup jadwal perawatan, ketersediaan komponen, dan proses pemesanan servis.",
      "Catatan ini membantu pembeli menilai pengalaman memiliki kendaraan setelah keluar dari diler.",
    ],
  },
  {
    id: "dashcam",
    category: "Drive Safely",
    title: "Apa yang luput dari rekaman dashcam?",
    cover: "assets/ig/dashcam.webp",
    kind: "ig",
    body: [
      "Satu sudut kamera menyimpan banyak informasi sekaligus menyisakan pertanyaan.",
      "Gambar dari kaca depan sering kali tidak memperlihatkan kondisi di belakang mobil. Cuplikan singkat juga bisa menghilangkan peristiwa sebelum rekaman dimulai.",
      "Dalam liputan kejadian di jalan, pisahkan hal yang terlihat dari dugaan. Hindari menyebarkan identitas pribadi dan beri ruang untuk koreksi.",
    ],
  },
];

const storyById = Object.fromEntries(stories.map((s) => [s.id, s]));
