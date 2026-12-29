# Uji coba aplikasi · CDSS Hipertensi & Diabetes (versi 2, web)

| | |
|---|---|
| Tanggal | 14 Desember 2026 |
| Versi | cabang `main`, commit `b791054` |
| Mode | Demo (tanpa Supabase, data simulasi tersimpan di browser) |
| Cara uji | Uji fungsional (*black-box*) per halaman di Chrome, layar 1440 × 900 |
| Hasil | **23 dari 23 kasus lulus** |

## Hasil per kasus

| No | Halaman | Yang dicoba | Hasil yang diharapkan | Hasil | Status |
|---|---|---|---|---|---|
| 1 | Masuk | Buka /masuk, isi email `dokter@cdss.local` dan kata sandi apa saja, klik Masuk (mode demo) | Masuk ke beranda | Masuk ke beranda | ✅ Lulus |
| 2 | Beranda | Lihat ringkasan dan antrean hari ini | Jumlah pasien dan daftar antrean tampil | Ringkasan tampil; pasien yang terlihat: Budi, Rina | ✅ Lulus |
| 3 | Data pasien | Buka daftar pasien | 5 pasien simulasi tampil | 5 dari 5 pasien simulasi tampil | ✅ Lulus |
| 4 | Data pasien | Cari `RM-000125` | Hanya Andi Pratama yang tampil | Hanya Andi Pratama yang tampil | ✅ Lulus |
| 5 | Profil pasien | Buka profil Andi Pratama | Profil, alergi, grafik tren, dan riwayat kunjungan tampil | Profil tampil, alergi sulfonamid tercantum, grafik dan riwayat kunjungan tampil | ✅ Lulus |
| 6 | Pasien baru | Klik Simpan tanpa mengisi apa pun | Muncul pesan nama wajib diisi | Muncul pesan "Nama wajib diisi." | ✅ Lulus |
| 7 | Pasien baru | Isi NIK 12 digit | Muncul pesan NIK harus 16 digit | Muncul pesan "NIK harus 16 digit angka." | ✅ Lulus |
| 8 | Pasien baru | Ketik huruf di kolom NIK (`3578abc`) | Huruf tidak bisa masuk | Isi kolom menjadi `3578` | ✅ Lulus |
| 9 | Pasien baru | Tanggal lahir di masa depan (2030) | Ditolak | Ditolak; browser menampilkan pesan bahwa tanggal harus hari ini atau sebelumnya, data tidak tersimpan | ✅ Lulus |
| 10 | Pasien baru | Simpan tanpa mencentang persetujuan umum | Ditolak | Muncul pesan "Persetujuan umum (general consent) wajib dicentang." | ✅ Lulus |
| 11 | Pasien baru | Isi lengkap lalu Simpan pasien | Pasien tersimpan, No. RM dibuat, halaman pemeriksaan terbuka | Tersimpan; halaman pemeriksaan pasien "Dewi Anggraini" langsung terbuka | ✅ Lulus |
| 12 | Pemeriksaan | Klik Selesai & tanda tangani tanpa tekanan darah | Ditolak | Muncul pesan "Isi tekanan darah sebelum menandatangani." | ✅ Lulus |
| 13 | Pemeriksaan | Isi TD 185/125 dan 182/122 | Muncul peringatan merah tanda bahaya | Muncul kotak "Tanda bahaya" berwarna merah | ✅ Lulus |
| 14 | Pemeriksaan | Lihat panel CDSS setelah tanda vital terisi | Skor risiko dan alasan tampil | Panel CDSS menampilkan peluang dalam persen beserta alasannya | ✅ Lulus |
| 15 | Pemeriksaan | Tanda tangan dengan TD tapi tanpa diagnosis | Ditolak | Muncul pesan "Isi diagnosis utama (bagian A) sebelum menandatangani." | ✅ Lulus |
| 16 | Pemeriksaan | Cari diagnosis `I10` lalu klik hasilnya | I10 masuk sebagai diagnosis utama | I10 tercatat sebagai diagnosis utama | ✅ Lulus |
| 17 | Pemeriksaan | Lihat rekomendasi obat setelah diagnosis I10 | Rekomendasi obat hipertensi muncul | Daftar rekomendasi obat muncul dengan tombol "Pakai di resep" | ✅ Lulus |
| 18 | Pemeriksaan | Klik Pakai di resep lalu + Tambah ke resep | Obat masuk ke daftar resep | Kandesartan masuk ke daftar resep | ✅ Lulus |
| 19 | Pemeriksaan | Klik Selesai & tanda tangani (lengkap) | Diminta konfirmasi sekali lagi | Tombol berubah menjadi "Ya, tandatangani sebagai ..." | ✅ Lulus |
| 20 | Pemeriksaan | Konfirmasi tanda tangan | Rekam medis terkunci dan hanya bisa dibaca | Muncul keterangan sudah ditandatangani dan hanya bisa dibaca; kolom tidak bisa diubah | ✅ Lulus |
| 21 | Antrean | Cari `Andi`, klik Masukkan antrean | Andi Pratama masuk antrean hari ini | Andi Pratama masuk daftar antrean dengan status menunggu | ✅ Lulus |
| 22 | Pemeriksaan | Pasien alergi sulfonamid (Andi): ketik obat Glimepirid di resep | Muncul peringatan alergi | Muncul peringatan merah: "alergi sulfa (kemungkinan reaksi silang)." | ✅ Lulus |
| 23 | Semua halaman | Pantau galat JavaScript selama uji | Tidak ada galat | Tidak ada galat | ✅ Lulus |

## Catatan

- Di mode demo, isian login apa pun diterima dan halaman bisa dibuka tanpa login. Ini memang perilaku mode demo;
  pemeriksaan akun berlaku saat aplikasi tersambung ke Supabase.
- Kolom NIK hanya menerima angka, sehingga huruf yang diketik langsung terbuang (kasus 8).
- Tanggal lahir di masa depan ditolak oleh browser sebelum data dikirim (kasus 9).
- Pasien uji baru ("Dewi Anggraini") dengan TD 185/125 mendapat skor hipertensi 99% dan peringatan tanda bahaya,
  sesuai aturan krisis hipertensi (TD ≥ 180/120).
- Belum diuji: tampilan di layar HP, mode tersambung Supabase (login akun asli, jejak audit, kunci koreksi 2×24 jam).

## Tangkapan layar

Diperbarui 27 Desember 2026 mengikuti tampilan terbaru: masuk dengan email, panduan 3D, daftar akun, dan hak akses per dokter.
Pasien uji pada tangkapan layar bernama Dewi Anggraini.

| Berkas | Isi |
|---|---|
| `tangkapan-layar/00-panduan.png` | Panduan penggunaan 3D untuk dokter (langkah Panel CDSS) |
| `tangkapan-layar/01-masuk.png` | Halaman masuk |
| `tangkapan-layar/01b-daftar-akun.png` | Daftar akun dokter |
| `tangkapan-layar/02-beranda.png` | Beranda: ringkasan dan antrean hari ini |
| `tangkapan-layar/03-data-pasien.png` | Daftar pasien |
| `tangkapan-layar/04-profil-pasien.png` | Profil pasien (Andi Pratama): alergi, tren, riwayat kunjungan |
| `tangkapan-layar/05-pasien-baru.png` | Formulir pasien baru |
| `tangkapan-layar/05b-tanggal-lahir-ditolak.png` | Tanggal lahir di masa depan ditolak |
| `tangkapan-layar/06-antrean.png` | Antrean hari ini, menambah pasien lama |
| `tangkapan-layar/07-pemeriksaan.png` | Halaman pemeriksaan SOAP kosong |
| `tangkapan-layar/08-pemeriksaan-tanda-bahaya.png` | Peringatan tanda bahaya dan panel CDSS |
| `tangkapan-layar/09-pemeriksaan-diagnosis-resep.png` | Diagnosis I10 dan rekomendasi obat |
| `tangkapan-layar/10-pemeriksaan-ditandatangani.png` | Rekam medis sudah ditandatangani dan terkunci |
| `tangkapan-layar/11-peringatan-alergi.png` | Pasien alergi sulfa: peringatan saat Glimepirid diketik di resep |
| `tangkapan-layar/12-kunjungan-dokter-lain.png` | Kunjungan yang sedang diperiksa dokter lain: hanya bisa dilihat (mode Supabase) |

![Beranda](tangkapan-layar/02-beranda.png)
![Pemeriksaan dengan tanda bahaya](tangkapan-layar/08-pemeriksaan-tanda-bahaya.png)
