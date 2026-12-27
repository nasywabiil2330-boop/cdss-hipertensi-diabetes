# Skenario demo pameran · CDSS Hipertensi & Diabetes

Panduan menjalankan demo untuk pengunjung pameran (± 3–5 menit per pengunjung). Semua pasien di bawah adalah
**data simulasi** yang sudah ada di aplikasi.

## Persiapan sebelum pameran

| No | Langkah |
|---|---|
| 1 | Jalankan aplikasi: dari folder `web`, ketik `npm run dev`, lalu buka `localhost:3000/masuk` di Chrome. |
| 2 | Panduan singkat muncul saat pertama dibuka. Untuk menunjukkannya lagi ke pengunjung, buka `localhost:3000/masuk?panduan=1` atau klik **Lihat panduan penggunaan**. |
| 3 | Masuk dengan email dan kata sandi akun dokter. Mode demo (tanpa `web/.env.local`): email apa saja dengan format benar, mis. `dokter@cdss.local`, dan kata sandi bebas. Belum punya akun di mode Supabase: klik **Daftar**. |
| 4 | Kembalikan data ke kondisi awal sebelum pameran dan setiap kali data sudah berantakan. Mode demo: tekan `F12` → tab **Application** → **Local Storage** → `http://localhost:3000` → hapus kunci `cdss-demo-v2` → muat ulang halaman (`F5`). Mode Supabase: kunjungan yang sudah dibuat tidak terhapus otomatis (menjalankan ulang `supabase/data_awal.sql` hanya mengisi ulang data pasien), jadi untuk pameran lebih aman memakai mode demo. |
| 5 | Perbesar tampilan browser (Ctrl + tombol +) supaya tulisan terbaca dari jauh. |

## Pembukaan (untuk semua pengunjung)

> "Ini rekam medis elektronik untuk dokter di poli rawat jalan. Bedanya, setiap kali dokter mengisi tanda vital,
> sistem langsung menghitung peluang pasien terkena hipertensi atau diabetes baru dalam sekitar 6 tahun ke depan,
> lengkap dengan alasannya. Keputusan tetap di tangan dokter."

---

## Skenario 1 · Budi Santoso: pemeriksaan rutin dan skor risiko

**Cerita:** laki-laki 52 tahun, perokok, datang untuk pemeriksaan rutin. Belum punya diagnosis hipertensi atau
diabetes.

| No | Klik | Yang ditunjukkan ke pengunjung |
|---|---|---|
| 1 | **Antrean hari ini** → **Periksa** di baris Budi Santoso | Halaman pemeriksaan bentuk SOAP |
| 2 | Bagian **S**: ketik keluhan, mis. "Pemeriksaan rutin, tidak ada keluhan." | Keluhan ditulis bebas seperti catatan dokter biasa |
| 3 | Bagian **O**: isi tekanan darah 2 kali, gula darah, berat dan tinggi badan | Isian tanda vital |
| 4 | Lihat panel **CDSS** di kanan | Peluang hipertensi dan diabetes dalam persen, kategori, dan alasan dalam kalimat (mis. merokok, tekanan darah) |
| 5 | Klik **Terima saran** atau **Abaikan** | Pilihan dokter tercatat |

> "Angkanya dihitung dari model machine learning yang kami latih dengan data Framingham, dari rata-rata 3
> kunjungan terakhir. Yang paling berpengaruh untuk hipertensi adalah tekanan darah, untuk diabetes gula darah dan
> berat badan."

---

## Skenario 2 · Rina Kusuma: dari skor sampai resep dan tanda tangan

**Cerita:** perempuan 55 tahun, beberapa kali tercatat tekanan darah tinggi tetapi belum didiagnosis hipertensi.

| No | Klik | Yang ditunjukkan ke pengunjung |
|---|---|---|
| 1 | **Antrean hari ini** → **Periksa** di baris Rina Kusuma | |
| 2 | Isi tekanan darah tinggi, mis. 150/95 dan 148/94 | Grafik tren dan skor risiko berubah |
| 3 | Bagian **A**: ketik `I10` → klik **I10 · Hipertensi esensial (primer)** | Diagnosis memakai kode ICD-10 |
| 4 | Bagian **P**: lihat rekomendasi obat → klik **Pakai di resep** → isi aturan pakai → **+ Tambah ke resep** | Rekomendasi obat muncul hanya setelah dokter menegakkan diagnosis |
| 5 | Pilih edukasi, mis. **Kurangi garam** dan **Pantau tekanan darah di rumah** | |
| 6 | Klik **Selesai & tanda tangani** → klik sekali lagi untuk konfirmasi | Rekam medis terkunci, sesuai Permenkes 24/2022 (koreksi hanya 2×24 jam) |

> "Tanpa tekanan darah atau tanpa diagnosis utama, rekam medis tidak bisa ditandatangani."

---

## Skenario 3 · Andi Pratama: keamanan resep

**Cerita:** laki-laki 58 tahun, sudah hipertensi dan diabetes, punya gangguan ginjal, dan alergi obat golongan
sulfa.

| No | Klik | Yang ditunjukkan ke pengunjung |
|---|---|---|
| 1 | **Data pasien** → klik **Andi Pratama** | Label alergi dan kondisi penyerta di bagian atas profil |
| 2 | Lihat bagian skor CDSS | Skor tidak ditampilkan karena pasien sudah terdiagnosis |
| 3 | **Mulai kunjungan hari ini** → isi tekanan darah → diagnosis `E11` | |
| 4 | Lihat rekomendasi obat | Obat yang bertentangan dengan alergi atau kondisi ginjal disebut tidak disarankan beserta alasannya |
| 5 | Di kolom **Nama obat**, ketik `Glimepirid` | Muncul peringatan merah alergi sulfa |

> "Sistem tidak hanya menghitung risiko, tetapi juga mencegah kesalahan resep."

---

## Tambahan · Dimas Saputra (anak 14 tahun)

Dimas sudah didiagnosis hipertensi. Saat diperiksa, rekomendasi obatnya memakai daftar obat anak dengan dosis
menurut berat badan, dan skor CDSS tidak dihitung (pasien di bawah 18 tahun atau sudah terdiagnosis).

## Pertanyaan yang sering muncul

| Pertanyaan | Jawaban singkat |
|---|---|
| Datanya dari mana? | Framingham Heart Study (data ajar, Amerika Serikat), 4.434 peserta dengan 3 kali pemeriksaan. |
| Seberapa akurat? | AUC sekitar 0,78 untuk hipertensi dan 0,77 untuk diabetes pada data uji. |
| Apakah menggantikan dokter? | Tidak. Skor hanya saran; dokter yang memutuskan dan pilihannya tercatat. |
| Data pasien ini asli? | Tidak, semuanya data simulasi. |
