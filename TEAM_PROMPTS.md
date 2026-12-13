# Prompt siap pakai per peran

Cara pakai:
1. Pastikan sudah di cabangmu (lihat pojok kiri bawah VS Code/Antigravity, atau `git branch`).
2. Buka asisten AI dengan folder repo terbuka.
3. Salin **seluruh** prompt peranmu (isi kotak kode), tempel, kirim.
4. Kerjakan satu tugas dulu, cek di `npm run dev` (folder `web`), lalu commit.
5. Kalau AI mengubah berkas di luar folder milikmu, tolak perubahan itu.

Fondasi sudah berfungsi. Tugas di bawah adalah pengembangan; daftar lengkapnya ada di `TUGAS_TIM.md`.

---

## 🎨 Rancangan & tampilan (Wawa) · cabang `desain-tampilan`

```
Baca AGENTS.md dan PROJECT_CONTEXT.md. Aku pemegang peran "Rancangan & tampilan".
Berkas milikku: web/src/app/globals.css, web/src/components/ui/, web/src/app/masuk/.

Tugas, satu per satu (tunggu konfirmasiku tiap selesai):
1. Terapkan gaya [TULIS: navy-teal Manrope / gelap hitam-cyan Poppins] hanya dengan mengubah token di
   globals.css (nama token tetap: navy-950/900/800, baja-50/100/300, tinta, redup, garis, waspada,
   dan --font-sans). Kode warna: [TULIS dari rancangan]. Semua halaman lain harus ikut berubah sendiri.
2. Periksa tiap halaman (/masuk, /beranda, /antrean, /pasien, /pasien/baru, /pasien/[id], /periksa/[id])
   di lebar 390 px; perbaiki hanya lewat komponen di web/src/components/ui/ atau globals.css.
3. Kontras teks minimal 4,5:1.

Akhiri dengan npm run lint dan npm run build dari folder web/, keduanya harus lulus.
```

---

## 🧭 Lead · cabang `main`

```
Baca AGENTS.md dan PROJECT_CONTEXT.md. Aku Lead. Berkas milikku: supabase/, web/src/lib/data/,
web/src/lib/supabase.ts, web/src/types/, web/src/components/KerangkaAplikasi.tsx, web/src/app/(app)/beranda/,
dan halaman baru web/src/app/(app)/audit/.

Tugas, satu per satu:
1. Jelaskan langkah deploy web/ ke Vercel (Root Directory = web, Environment Variables dari .env.example).
2. Peran pengguna dari tabel tenaga_kesehatan: "perawat" boleh mengisi tanda vital (bagian O) tapi tombol
   "Selesai & tanda tangani" hanya untuk "dokter". Pakai useProfil() dari KerangkaAplikasi. Tambahkan juga
   pembatasan di Supabase (policy atau trigger) supaya bukan hanya disembunyikan di tampilan.
3. Halaman /audit: tabel dari log_audit (waktu, pengguna, tabel, aksi), filter per tabel, hanya untuk
   peran admin/dokter. Tambah menu di KerangkaAplikasi.
4. Alur koreksi setelah 2x24 jam: tabel baru permintaan_koreksi (kunjungan_id, alasan, diminta_oleh,
   disetujui_oleh, status). Tulis perubahan skema di supabase/schema.sql (idempoten: if not exists).

Fungsi data baru ditaruh di web/src/lib/data/index.ts dan harus jalan juga di mode demo (lokal.ts).
Akhiri dengan npm run lint dan npm run build.
```

---

## 🩺 Anggota 1 · Portal dokter · cabang `portal-dokter`

```
Baca AGENTS.md dan PROJECT_CONTEXT.md. Aku Anggota 1 (portal dokter).
Berkas milikku: web/src/app/(app)/periksa/, web/src/app/(app)/pasien/[id]/,
web/src/components/periksa/BagianDiagnosis.tsx, web/src/components/pasien/.
Jangan ubah BagianRencana.tsx (Anggota 3) dan PanelCdss.tsx (Anggota 2).

Tugas, satu per satu:
1. Halaman cetak resume medis: web/src/app/(app)/periksa/[id]/cetak/page.tsx berisi identitas pasien,
   S-O-A-P, diagnosis ICD-10, resep, nama dokter dan waktu tanda tangan. Pakai CSS @media print agar menu
   samping tidak ikut tercetak. Tambah tombol "Cetak resume" di halaman pemeriksaan yang sudah ditandatangani.
2. Ubah data pasien di halaman profil (alergi, kondisi penyerta, riwayat HT/DM, penjamin) memakai
   ubahPasien() dari web/src/lib/data.
3. Simpan draf otomatis 5 detik setelah dokter berhenti mengetik (hanya bila belum ditandatangani).
4. Tombol template anamnesis ("Kontrol rutin", "Keluhan baru") yang mengisi teks awal.

Pakai komponen dari web/src/components/ui. Akhiri dengan npm run lint dan npm run build.
```

---

## 📊 Anggota 2 · Modul CDSS · cabang `modul-cdss`

```
Baca AGENTS.md dan PROJECT_CONTEXT.md. Aku Anggota 2 (modul CDSS).
Berkas milikku: web/src/lib/cdss/, web/src/components/cdss/, web/src/components/GrafikTren.tsx,
dan halaman baru web/src/app/(app)/laporan-cdss/.
JANGAN ubah perhitungan di risiko.ts dan isi model_cdss.json: keduanya terbukti sama dengan model Python.

Tugas, satu per satu:
1. Halaman /laporan-cdss: jumlah penilaian per kategori (rendah/pantau/prioritas skrining) untuk
   hipertensi dan diabetes, dan persentase saran yang diterima vs diabaikan dokter (tabel penilaian_risiko).
   Minta Lead menambah fungsi data bila perlu. Tambah menu di KerangkaAplikasi lewat Lead.
2. Di PanelCdss, tampilkan grafik batang kecil kontribusi tiap faktor (hasil.kontribusi), merah untuk
   yang menaikkan dan biru untuk yang menurunkan, dengan nama dari NAMA_FITUR.
3. Grafik tren diastolik dan gula darah di samping grafik sistolik pada halaman pemeriksaan
   (komponen GrafikTren sudah ada; beri tahu Anggota 1 cara memasangnya).
4. Filter daftar prioritas skrining di beranda: luaran dan rentang 7/30 hari.

Akhiri dengan npm run lint dan npm run build.
```

---

## 💊 Anggota 3 · Resep & dosis · cabang `resep-dosis`

```
Baca AGENTS.md dan PROJECT_CONTEXT.md. Aku Anggota 3 (resep & dosis).
Berkas milikku: web/src/lib/obat/, web/src/components/periksa/BagianRencana.tsx,
dan halaman baru web/src/app/(app)/resep/.
Data obat ada di web/src/lib/obat/obat.json (hasil python ml/ekspor_obat.py dari obat.py).
JANGAN mengubah atau mengarang angka dosis. Kalau perlu ubah, ubah obat.py lalu ekspor ulang.

Tugas, satu per satu:
1. Halaman cetak e-resep /resep/[id kunjungan]: kop klinik, identitas pasien, daftar obat (nama, dosis,
   aturan pakai, lama), nama dokter, tanggal. CSS @media print.
2. Tombol "Ulangi resep sebelumnya" di BagianRencana: salin resep dari kunjungan terakhir pasien
   (tetap cek alergi untuk tiap obat).
3. Peringatan bila ada dua obat dengan kelas sama di resep (field "kelas" di obat.json).
4. Skrip uji: bandingkan hitungDosisAnak() di aturan.ts dengan hitung_dosis_anak() di obat.py untuk
   beberapa berat badan dan usia; tulis perintah menjalankannya di README folder obat.

Akhiri dengan npm run lint dan npm run build.
```

---

## 🏥 Anggota 4 · Pendaftaran & SATUSEHAT · cabang `pendaftaran-satusehat`

```
Baca AGENTS.md dan PROJECT_CONTEXT.md. Aku Anggota 4 (pendaftaran & SATUSEHAT).
Berkas milikku: web/src/app/(app)/pasien/page.tsx, web/src/app/(app)/pasien/baru/,
web/src/app/(app)/antrean/, web/src/app/api/satusehat/, dan folder baru web/src/lib/fhir/.

Tugas, satu per satu:
1. web/src/lib/fhir/bundle.ts: ubah satu kunjungan yang sudah ditandatangani menjadi Bundle FHIR R4
   (type "collection") berisi Patient, Encounter (class AMB), Observation tekanan darah (LOINC 85354-9,
   komponen sistolik 8480-6 dan diastolik 8462-4, satuan mm[Hg]), Observation gula darah, dan Condition
   tiap diagnosis (sistem http://hl7.org/fhir/sid/icd-10). Cek format di dokumentasi resmi HL7 FHIR R4.
2. Tombol "Kirim ke SATUSEHAT (simulator)" di halaman pemeriksaan yang sudah ditandatangani (minta
   Anggota 1 memasang tombolnya), yang menampilkan JSON Bundle dalam jendela pratinjau dan tombol unduh.
3. Nomor antrean (001, 002, …) dan tombol "Panggil" yang menandai pasien sedang dipanggil.
4. Kartu pasien siap cetak (nama, No. RM, tanggal lahir) dari halaman data pasien.

Jangan pakai NIK asli untuk uji. Akhiri dengan npm run lint dan npm run build.
```

---

## 🤖 ML & evaluasi · cabang `ml-evaluasi`

```
Baca AGENTS.md dan PROJECT_CONTEXT.md. Aku pemegang peran ML & evaluasi.
Berkas milikku: ml/, MODEL_CARD.md, .github/workflows/. Jangan ubah web/src/lib/cdss/risiko.ts.

Tugas, satu per satu:
1. Uji kesetaraan otomatis:
   a. ml/buat_kasus_uji.py: ambil 100 baris X_latar dari model_cdss.joblib (5 baris dengan GLUCOSE kosong),
      hitung predict_proba model_kalibrasi, simpan ke web/src/lib/cdss/kasus_uji.json.
   b. web/scripts/uji-risiko.ts: hitung ulang dengan hitungRisiko(), keluar dengan kode 1 bila selisih
      peluang > 1e-9. Jalankan dengan npx tsx.
   c. .github/workflows/uji-model.yml: setiap push, jalankan a dan b.
2. MODEL_CARD.md: tujuan, data (Framingham, kohort, label, jumlah kasus), fitur, metode, hasil
   (AUC, sensitivitas, spesifisitas, Brier, kalibrasi) dari folder hasil/, analisis per kelompok,
   kegunaan yang dimaksud dan yang tidak, keterbatasan.
3. ml/analisis_ambang_diabetes.py: sensitivitas, spesifisitas, dan jumlah pasien ditandai pada beberapa
   ambang; rekomendasi apakah skor diabetes cukup ditampilkan sebagai informasi.
4. Di app.py, hilangkan peringatan "Background dataset has 200 samples but max_samples=100" dengan
   shap.maskers.Independent(latar, max_samples=200) pada LinearExplainer. Hanya baris itu.

Jangan ubah angka hasil evaluasi; ambil dari berkas di hasil/ atau dari kode yang dijalankan.
```
