# Prompt siap pakai per peran

Cara pakai:
1. Pastikan sudah di cabangmu (lihat pojok kiri bawah VS Code, atau `git branch`).
2. Buka asisten AI di VS Code (Claude, Cursor, Antigravity, Copilot Chat) dengan folder repo terbuka.
3. Salin **seluruh** prompt peranmu di bawah (isi kotak kode), tempel, kirim.
4. Kerjakan satu bagian dulu. Setelah AI selesai, cek hasilnya di `npm run dev`, lalu commit.
5. Kalau AI mengubah berkas di luar folder milikmu, tolak perubahan itu.

---

## 🎨 Rancangan & tampilan (Wawa) · cabang `desain-tampilan`

```
Baca AGENTS.md dan PROJECT_CONTEXT.md di repo ini. Aku pemegang peran "Rancangan & tampilan".
Folderku: web/src/app/globals.css dan web/src/app/masuk/.

Tugas:
1. Rapikan halaman masuk (web/src/app/masuk/page.tsx) supaya sesuai rancangan layar yang aku pilih.
   Gaya rancangan: [TULIS: navy-teal huruf tipis Manrope / gelap hitam-cyan Poppins].
   Warna utama: [TULIS kode warna dari rancangan]. Tombol berbentuk pil.
2. Kalau ganti gaya, ubah token warna dan font di globals.css saja (nama token tetap sama:
   navy-900, navy-800, baja-100, baja-300, tinta, redup, garis, waspada) supaya halaman anggota lain
   ikut berubah tanpa disentuh.
3. Pastikan tampilan tetap rapi di layar HP (lebar 390 px).

Jangan ubah logika login dan berkas di luar folderku. Akhiri dengan npm run lint dan npm run build
dari folder web/, keduanya harus lulus.
```

---

## 🧭 Lead · cabang `main`

```
Baca AGENTS.md dan PROJECT_CONTEXT.md di repo ini. Aku Lead. Folderku: supabase/,
web/src/lib/supabase.ts, web/src/types/, web/src/app/layout.tsx, pengaturan deploy.

Tugas, kerjakan berurutan dan tunggu konfirmasiku di tiap langkah:
1. Jelaskan langkah klik demi klik membuat proyek Supabase gratis, menjalankan supabase/schema.sql
   di SQL Editor, membuat satu akun dokter di Authentication, dan menambah baris di tabel
   tenaga_kesehatan untuk akun itu.
2. Ubah web/src/app/masuk/page.tsx bagian logika saja (bukan tampilan): setelah signInWithPassword
   berhasil, cek baris di tenaga_kesehatan. Kalau tidak ada, keluarkan lagi dan tampilkan pesan
   "Akun belum terdaftar sebagai tenaga kesehatan".
3. Buat pelindung halaman: /dokter dan /pendaftaran hanya bisa dibuka setelah login (kecuali mode demo
   tanpa Supabase). Cek cara yang benar untuk Next.js 16 di web/node_modules/next/dist/docs/.
4. Buat menu navigasi bersama di layout (Antrean, Pemeriksaan, Pendaftaran, nama dokter, Keluar).
5. Jelaskan langkah deploy ke Vercel dengan Root Directory = web dan variabel lingkungan dari
   .env.example.

Jangan simpan kunci di berkas yang di-commit. Akhiri dengan npm run lint dan npm run build.
```

---

## 🩺 Anggota 1 · Portal dokter · cabang `portal-dokter`

```
Baca AGENTS.md dan PROJECT_CONTEXT.md di repo ini. Aku Anggota 1 (portal dokter).
Folderku: web/src/app/dokter/ (boleh membuat komponen di web/src/components/dokter/).
Bagian P (resep) milik Anggota 3 dan panel CDSS milik Anggota 2, jangan diubah.

Tugas, kerjakan satu per satu:
1. Ambil data pasien dan riwayat kunjungan dari Supabase (tabel pasien dan kunjungan, tipe di
   web/src/types/simrs.ts). Kalau supabase bernilai null, tetap pakai web/src/lib/demo.ts.
2. Form S: pilihan keluhan cepat (ambil daftar KELUHAN dari obat.py) + kotak catatan anamnesis.
3. Form O: tekanan darah 2x ukur (sistolik1, diastolik1, sistolik2, diastolik2), nadi, suhu, napas,
   SpO2, berat dan tinggi badan dengan centang "diukur ulang hari ini", gula darah sewaktu,
   pemeriksaan fisik. Tampilkan peringatan "ukur ulang" bila TD ≥ 140/90 atau selisih 2 ukuran
   sistolik > 10 mmHg (aturan dari penanda_ukur_ulang() di app.py).
4. Form A: kolom cari diagnosis dari tabel icd10 (kode atau nama), pilih utama/sekunder dan kasus
   baru/lama, simpan ke tabel diagnosis.
5. Tombol "Simpan draf" dan "Selesai & tanda tangani". Tanda tangan mengisi ditandatangani_oleh dan
   ditandatangani_pada, lalu form menjadi hanya-baca. Tampilkan pesan dari trigger kalau koreksi
   lewat 2x24 jam ditolak.
6. Halaman /dokter menampilkan antrean hari ini (kunjungan berstatus menunggu/diperiksa), klik nama
   membuka pemeriksaan.

Ikuti rancangan layar: kartu S-O-A-P di kiri, panel CDSS di kanan, tombol aksi di bawah.
Akhiri dengan npm run lint dan npm run build.
```

---

## 📊 Anggota 2 · Modul CDSS · cabang `modul-cdss`

```
Baca AGENTS.md dan PROJECT_CONTEXT.md di repo ini. Aku Anggota 2 (modul CDSS).
Folderku: web/src/lib/cdss/ dan web/src/components/cdss/.
JANGAN ubah perhitungan di risiko.ts dan isi model_cdss.json: keduanya sudah terbukti sama dengan
model Python.

Tugas, kerjakan satu per satu:
1. Jangan tampilkan skor bila usia < 18 tahun (tulis "Pasien anak, model dilatih pada orang dewasa")
   atau bila pasien sudah terdiagnosis hipertensi/diabetes (lihat hitung_risiko() di app.py).
2. Kalimat alasan yang mudah dibaca dokter, mengikuti kalimat_alasan() dan frasa() di app.py
   (contoh: "Skor naik terutama karena tekanan sistolik 138 mmHg dan merokok").
3. Simpan setiap hasil ke tabel penilaian_risiko (luaran, peluang, kategori) dan simpan tanggapan
   dokter (diterima/diabaikan) saat tombol diklik. Tanpa Supabase, cukup simpan di state.
4. Komponen grafik tren sistolik 8 kunjungan terakhir dengan garis batas 140 mmHg (SVG atau
   pustaka ringan; jelaskan kalau menambah paket).
5. Peringatan tren: sistolik naik 3 kunjungan berturut-turut (lihat peringatan_tren() di app.py).
6. Tampilkan "± 6 tahun" dan rata-rata populasi di samping skor, serta catatan "alat bantu
   keputusan, bukan diagnosis".

Akhiri dengan npm run lint dan npm run build.
```

---

## 💊 Anggota 3 · Resep & dosis · cabang `resep-dosis`

```
Baca AGENTS.md dan PROJECT_CONTEXT.md di repo ini. Aku Anggota 3 (resep & dosis).
Folderku: web/src/lib/obat/ dan komponen bagian P di web/src/components/resep/.

Tugas, kerjakan satu per satu:
1. Baca obat.py di folder utama. Pindahkan ke TypeScript di web/src/lib/obat/:
   daftar obat dewasa dan anak, hitung dosis anak berbasis berat badan (dengan batas maksimal),
   peringatan alergi, peringatan_darurat, dan daftar KELUHAN.
   PENTING: salin angka dosis apa adanya dari obat.py, jangan mengarang atau "memperbaiki" angka.
   Tulis di komentar baris asal tiap angka di obat.py.
2. Buat uji sederhana: untuk 3 contoh berat badan, hasil dosis TypeScript sama dengan fungsi di
   obat.py (tuliskan juga perintah Python untuk mengeceknya).
3. Komponen bagian P: tambah obat (pilih dari daftar, dosis terisi otomatis dan bisa diubah dokter),
   frekuensi, lama hari, catatan; simpan ke tabel resep. Tampilkan peringatan merah bila obat
   bertentangan dengan alergi pasien.
4. Pilihan edukasi (berhenti merokok, aktivitas fisik, kurangi garam, dll.) dan tanggal kontrol ulang,
   disimpan ke kolom edukasi dan kontrol_ulang di tabel kunjungan.

Komponen dipasang Anggota 1 di halaman dokter; beri tahu cara memasangnya.
Akhiri dengan npm run lint dan npm run build.
```

---

## 🏥 Anggota 4 · Pendaftaran & SATUSEHAT · cabang `pendaftaran-satusehat`

```
Baca AGENTS.md dan PROJECT_CONTEXT.md di repo ini. Aku Anggota 4 (pendaftaran & SATUSEHAT).
Folderku: web/src/app/pendaftaran/ dan web/src/app/api/satusehat/.

Tugas, kerjakan satu per satu:
1. Halaman /pendaftaran: form pasien baru (nama, NIK 16 digit dengan validasi, jenis kelamin,
   tanggal lahir, penjamin BPJS/Umum/Asuransi lain, alergi, centang persetujuan umum wajib).
   No. RM dibuat otomatis berurutan (RM-000125, dst.). Simpan ke tabel pasien.
2. Cari pasien lama (No. RM, NIK, atau nama), lalu tombol "Daftarkan kunjungan hari ini" yang membuat
   baris kunjungan berstatus menunggu.
3. /api/satusehat: terima id kunjungan, susun Bundle FHIR R4 berisi Encounter, Observation tekanan
   darah (LOINC 85354-9 dengan komponen sistolik 8480-6 dan diastolik 8462-4), dan Condition dari
   tabel diagnosis (sistem ICD-10). Tanpa SATUSEHAT_CLIENT_ID, kembalikan Bundle itu (mode
   simulator). Dengan kredensial, jelaskan langkah ke sandbox Kemenkes tanpa menyimpan kunci di kode.
4. Tombol "Kirim ke SATUSEHAT" yang memanggil API itu dan menampilkan hasilnya.

Cek format resource FHIR di dokumentasi resmi HL7 sebelum menulis. Jangan pakai NIK asli untuk uji.
Akhiri dengan npm run lint dan npm run build.
```

---

## 🤖 ML & evaluasi · cabang `ml-evaluasi`

```
Baca AGENTS.md dan PROJECT_CONTEXT.md di repo ini. Aku pemegang peran ML & evaluasi.
Folderku: ml/, MODEL_CARD.md, .github/workflows/. Jangan ubah web/src/lib/cdss/risiko.ts.

Tugas, kerjakan satu per satu:
1. Uji kesetaraan otomatis:
   a. ml/buat_kasus_uji.py: ambil 100 baris dari X_latar di model_cdss.joblib (5 baris dengan GLUCOSE
      kosong), hitung peluang model_kalibrasi.predict_proba, simpan ke web/src/lib/cdss/kasus_uji.json.
   b. web/scripts/uji-risiko.ts: hitung ulang dengan hitungRisiko() dan gagal (exit 1) bila selisih
      peluang > 1e-9. Jalankan dengan npx tsx.
   c. .github/workflows/uji-model.yml: setiap push, jalankan a dan b.
2. MODEL_CARD.md: tujuan, data (Framingham, kohort, label, jumlah kasus), fitur, metode, hasil
   (AUC, sensitivitas, spesifisitas, Brier, kalibrasi) dari folder hasil/, analisis per kelompok,
   kegunaan yang dimaksud dan yang tidak, keterbatasan.
3. ml/analisis_ambang_diabetes.py: untuk beberapa ambang, hitung sensitivitas, spesifisitas, dan
   jumlah pasien yang ditandai. Beri rekomendasi apakah skor diabetes cukup ditampilkan sebagai
   informasi saja.
4. Di app.py, hilangkan peringatan "Background dataset has 200 samples but max_samples=100" dengan
   shap.maskers.Independent(latar, max_samples=200) pada LinearExplainer. Hanya baris itu.

Jangan ubah angka hasil evaluasi; ambil dari berkas di hasil/ atau dari kode yang dijalankan.
```
