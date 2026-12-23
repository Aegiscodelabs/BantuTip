# Demo frontend Sprint 2

Di direktori utama, jalankan `npm ci` saat pertama kali memasang dependensi, lalu `npm run dev`. Buka `http://localhost:3000/login`, pilih **Isi data contoh**, lalu **Masuk**. Untuk membandingkan dengan port 3023, jalankan server pembanding dari worktree terpisah.

1. Di dashboard, pilih **Lengkapi payout**. Simpan profil RakaLive, isi nama contoh **Raka Pratama**, pilih BCA dan masukkan empat digit **4831**. Pilih **Periksa tujuan · simulasi**, tinjau data, dan kirim.
2. Pilih **Buat link dukungan**. Buka link `/streamers/rakalive` lewat dashboard. **Tampilkan QR** menghasilkan QR yang membuka link profil ini. Saldo masih terkunci saat verifikasi akhir menunggu. Di **Pengaturan payout**, pilih **Simulasikan nama cocok** untuk membuka penarikan, atau pilih hasil tidak cocok untuk menguji pengiriman ulang.
3. Dari profil publik, pilih **Dukung RakaLive**. Gunakan Rp100.000, nama Maya, email contoh `maya@contoh.test`, pesan, dan **Sembunyikan nama saya**. Untuk menguji Media Share, pilih klip **Demo highlight · 20 detik**. Tinjau alert **Orang Baik**, setujui penggunaan data demo, lalu lanjut ke QRIS.
4. **Cek status** mempertahankan status menunggu. Pilih **Simulasikan berhasil** untuk mencatat pembayaran. Refresh halaman sukses, lalu kembali ke profil dan lihat Rp1.000.000, enam entri, dan peringkat seri 1, 2, 3, 4, 4, 6. Pembayaran gagal dan QR kedaluwarsa memberi kesempatan membuat percobaan baru tanpa menambah saldo.
5. Buka **OBS Studio** di tab streamer. **Uji Alert** langsung memutar animasi dan bunyi tiga nada di kanvas. Tombol speaker mengatur suara uji. Di **Tampilan**, pilih preset dan animasi untuk widget Alert donasi. **Simpan layout** menerapkan perubahan ke Browser Source. Buka **Buka output OBS** sebelum memilih **Tampilkan sekarang** pada antrean. **Lewati alert** menutup entri antrean. Setujui Media Share, pilih **Putar di stream**, lalu hentikan atau tunggu selesai.
6. Buka **Saldo & penarikan**, pilih **Tarik saldo**, lalu **Lainnya** dan masukkan 25%. Dari Rp1.000.000, konfirmasi menahan Rp250.000. Di **Kontrol hasil simulasi**, pilih gagal untuk mengembalikan saldo tersedia ke Rp1.000.000, atau berhasil untuk menyelesaikan penarikan. Jika saldo berubah sebelum konfirmasi, halaman meminta nominal ditinjau kembali.

## Data dan perilaku lokal

- Fixture awal DEMO-S2-01 mempunyai lima kontribusi dengan total Rp900.000. Pembayaran, kontribusi, antrean, dan status penarikan disimpan dalam transaksi IndexedDB. Percobaan checkout dan sesi streamer dirujuk lewat sessionStorage. Lanjutkan demo pada browser dan origin yang sama, termasuk nomor port. Gunakan profil browser baru untuk memulai dari awal.
- Email checkout dinormalisasi dan hanya sidik jari bersalt yang disimpan sebagai kunci internal. Entri publik bernama dapat digabung berdasarkan kunci internal; setiap kontribusi anonim berdiri sendiri. Checkout anonim, pratinjau, antrean, dan output menampilkan Orang Baik. Ranking publik tidak mengekspor kunci internal.
- QR profil memuat URL dukungan lokal. QRIS adalah tampilan simulasi tanpa payload pembayaran. Akun demo menerima email `.test`. Gunakan data contoh dan empat digit contoh saat menyiapkan payout.
- Output Sprint 2 ada di `/overlay/demo?mode=sprint2`, transparan dan tanpa sesi login. Layout berukuran dasar 1920 × 1080. IndexedDB dan BroadcastChannel bekerja di antara tab pada profil browser yang sama. OBS native memakai penyimpanan browser terpisah, sehingga demo lintas tab memakai Chrome atau browser biasa. `/overlay/demo` tetap menyediakan output sebelumnya. Editor sebelumnya tersedia di `/overlay-preview`. Alamat `/overlay/demo/customize` mengarah ke Studio Cengkring.
- Explore, leaderboard global, checkout charity, dan pengaturan akun memakai alur sebelumnya. Untuk membuka demo lama, gunakan `/login?mode=classic` atau `/streamers/rakalive/checkout?mode=classic`.
- Media Share memakai klip simulasi lokal dengan durasi 20 detik. Persetujuan tidak memulai pemutaran. Pembayaran dan Media Share memiliki status terpisah. Tidak ada akun donor atau VIP Queue.

## Desain

Rujukan desktop 1440 px dan mobile 390 px berasal dari bagian final **Sprint 2 — Streamer, Donasi & Payout** di Bisatip.pen. Sprint 2 memakai aset Lentur, avatar fiktif RakaLive, Winky Sans, panel netral, dan aksi ungu dari frame. Kontrol hasil simulasi dibuat eksplisit pada state yang relevan untuk pengujian browser.

Build produksi diuji di Chrome pada 1440, 390, dan 320 px, termasuk dialog dengan Tab dan Escape, pembayaran berhasil/gagal/kedaluwarsa, refresh, persetujuan dan penolakan media, output transparan 1920 × 1080, dan pengembalian saldo saat penarikan gagal. Demo Media Share menampilkan gambar klip dan linimasa simulasi. Pengujian OBS native dan pemindaian QR dari perangkat lain masih terpisah dari validasi browser ini.

## Tier Cengkring (simulasi)

Klik badge pendukung untuk melihat level dan rentang tier. Level 0–100 mengikuti total dukungan publik berhasil per identitas per kreator. Level di dalam setiap rentang dihitung proporsional, dibulatkan ke bawah. GOAT mulai Rp10 juta. Entri anonim berdiri sendiri. Ambang demo ada di src/lib/integrations/tiers.ts. OBS menyembunyikan tier saat nominal disembunyikan.

## Cengkring dan konsol Subathon

Di /login pilih Isi data contoh, lalu Masuk. Selesaikan onboarding sebelum mengaktifkan link dan mengunduh QR profil. Gunakan tab dalam profil browser dan origin yang sama untuk simulasi lintas halaman. Data lama dipertahankan. Profil browser baru menampilkan Bima Rp400.000, Citra Rp225.000 dan Aruna Rp125.000.

Buka /app/streamer/subathon dari menu Siaran. Atur menit awal, batas waktu tersisa (maksimal 12 jam), tarif, dan detik tambahan. Mulai sesi mengaktifkan widget timer. Dukungan berhasil saat timer berjalan dan widget terlihat menambah waktu per kelipatan utuh dalam satu transaksi. Uji nominal dan Uji Alert hanya pratinjau. Lihat hasil di /app/streamer/obs dan /overlay/demo?mode=sprint2. Riwayat konsol memuat maksimal 20 penambahan otomatis per sesi. Simpan perubahan tata letak sebelum berpindah ke konsol.

## Widget Media Share dan QR

Di Studio OBS pilih Media Share untuk melihat contoh video 16:9 dan kartu audio. Perbesar membuka kanvas lebih luas. Contoh audio menampilkan animasi dekoratif. Kiriman SoundCloud memakai pemutar resmi dan label dari URL publik. Angka hitung mundur menunjukkan jatah tayang simulasi (10, 20, 30 atau 45 detik, default 20) sejak moderator menekan Putar di stream, termasuk waktu muat penyedia. Konten eksternal mengikuti ketersediaan dan izin autoplay browser. Gunakan Periksa pemutar sebelum menyetujui.

Aktifkan ikon mata Media Share dan simpan layout. Buka output di tab kedua pada origin dan profil browser yang sama. Setujui kiriman lalu putar atau hentikan dari panel moderasi. Tinggi media disesuaikan otomatis dengan lebar. Ruang untuk video tetap dicadangkan saat kartu audio tampil. QR profil diatur 2:1 agar kode tetap persegi dan merek mudah dibaca. Tata letak lama disesuaikan saat ditampilkan.

## Pemeriksaan lanjutan Cengkring

- /app/streamer/links menampilkan link dan QR setelah aktivasi. /app/security hanya mengatur sesi lokal kreator.
- /app/streamer/subathon/settings mengatur target waktu, peringatan, durasi dan tarif. Jeda menghentikan progres waktu. Tarif baru berlaku untuk transaksi berikutnya. Perubahan durasi awal berlaku di sesi berikutnya.
- Di /app/streamer/obs pilih Leaderboard lalu pilih periode dan simpan layout. Semua waktu mencakup data awal. Bulan ini mengikuti kalender lokal. Sesi Subathon dihitung sejak Mulai sesi sampai sesi berakhir, termasuk dukungan saat jeda. Entri lama tanpa tanggal hanya muncul di Semua waktu. Filter profil publik tidak mengubah output. Peringkat global masih memakai data contoh yang terpisah.
- /app/streamer/media menyediakan pratinjau dan antrean moderasi. Atur visibilitas, penerimaan kiriman, durasi dan volume kemudian simpan layout. Durasi yang sedang berjalan tetap mengikuti nilai saat mulai diputar. Volume dikirim ke pemutar eksternal dan penerapannya bergantung pada penyedia. Di Studio, simpan perubahan yang belum tersimpan sebelum membuka halaman moderasi terpisah.
- Untuk pengujian anonim, pilih Sembunyikan nama saya saat checkout, kirim dukungan simulasi, refresh, lalu cocokkan saldo, peringkat dan antrean. Buka output sebelum menayangkan alert. Uji Alert hanya memutar contoh di kanvas.


### Pemeriksaan Studio dan peringkat Cengkring

- Di browser baru, `/streamers/rakalive/checkout` memakai profil contoh. Perubahan profil privat baru dipublikasikan setelah aktivasi. Slug kustom dan transaksi hanya tersedia di origin dan profil browser tempat demo dijalankan. OBS native memiliki penyimpanan sendiri.
- Di Studio, aktifkan semua widget dan pilih **Rapikan layout**. Periksa urutan lapisan dan kunci posisi. Magnet membantu merapatkan tepi. Jika posisi terkunci bertabrakan, buka kunci atau geser manual. Urungkan dan Ulangi berlaku selama editor terbuka. Simpan layout untuk menerapkan perubahan di output.
- **Mode siaran** menyembunyikan contoh, bingkai seleksi dan garis bantu. **Simulasi** menguji widget pilihan tanpa mencatat transaksi. Di ponsel gunakan **Semua widget**, pilih widget dan kembali ke kanvas untuk menyimpan.
- Untuk tautan publik YouTube dan SoundCloud, periksa judul dan progres ketika tersedia dari pemutar. Bar mengikuti informasi pemutar, sedangkan hitung mundur slot tetap berjalan saat buffering. Periksa peringatan bila pemutar tidak merespons setelah delapan detik.
- Bandingkan peringkat global semua waktu dengan rincian penerima pada profil. Hanya akun contoh yang punya tautan profil. Setiap transaksi anonim berdiri sendiri. Periode bulan dan sesi hanya menggunakan transaksi bertanggal. Badge mengikuti nominal per kreator.
- Di Konsol Subathon, coba mulai, jeda, lanjutkan, lalu akhiri sesi. Durasi siaran mengecualikan waktu jeda.

### Navigasi ruang kreator

Buka Ringkasan → Profil publik → Link dukungan → Pengaturan payout → Saldo & penarikan → Keamanan. Sesi dan data ruang kreator tetap aktif di antara rute /app. Pada browser dengan View Transitions, tampilan lama dan baru berbaur selama 300 ms. Uji klik beruntun, tombol kembali, dan menu ponsel. Dengan pengaturan kurangi gerakan, navigasi berlangsung tanpa animasi. Browser tanpa dukungan transisi menggunakan fade masuk singkat.

### Pemeriksaan tampilan Cengkring

- Di beranda, Jelajahi, dan checkout, periksa ikon tab Cengkring serta urutan Cari kreator, Untuk kreator, Aksi sosial, Peringkat. Di ponsel, buka menu dan tekan Escape untuk kembali ke tombol menu.
- Arahkan kursor ke Masuk, Daftar Streamer, Lanjut ke QRIS, Isi dukungan baru, Simpan profil, dan Keluar. Teks harus tetap gelap di atas madu muda. Gunakan Tab untuk memeriksa indikator fokus.
- Periksa filter aktif di Jelajahi, keterangan podium, ringkasan saldo, tautan transparansi, dan konsol Subathon. Teks kecil pada kartu kuning harus terbaca.
- Sebelum mengirim data payout, buka Link dukungan. Tahap yang ditandai harus sesuai dengan halaman yang terbuka saat memilih Lengkapi payout.
