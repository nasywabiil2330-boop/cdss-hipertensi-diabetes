# Pembagian tugas tim · CDSS Hipertensi & Diabetes

| Folder | Isi | Status |
|---|---|---|
| (folder utama) `app.py`, `latih_model.py`, `obat.py` | Versi 1: Streamlit + model Python | Selesai, dipakai presentasi 15 Des |
| `web/` | Versi 2: SIMRS dokter (Next.js + Supabase) | **Fondasi berfungsi penuh**, tiap anggota mengembangkan modulnya |
| `ml/` | Ekspor model, ekspor obat, pembuat data awal | Siap |
| `supabase/` | `schema.sql` (tabel, audit, aturan) + `data_awal.sql` (data simulasi) | Siap, diuji di PostgreSQL |

Pakai asisten AI? Salin prompt peranmu dari [`TEAM_PROMPTS.md`](TEAM_PROMPTS.md). Konteks proyek untuk AI ada di
[`PROJECT_CONTEXT.md`](PROJECT_CONTEXT.md), aturannya di [`AGENTS.md`](AGENTS.md).

## Yang sudah berfungsi di fondasi

- Login dokter (Supabase Auth) + mode demo tanpa Supabase (data di browser)
- Beranda: jumlah antrean, antrean hari ini, daftar prioritas skrining dari CDSS
- Data pasien: cari, profil pasien, grafik tren sistolik/gula/IMT, riwayat kunjungan
- Pendaftaran pasien baru: No. RM otomatis, NIK 16 digit, penjamin, alergi, kondisi penyerta, persetujuan umum
- Antrean hari ini: tambah pasien lama ke antrean, status menunggu/diperiksa/selesai
- Pemeriksaan SOAP:
  - S: keluhan (tanda bahaya ditandai merah), anamnesis
  - O: TD 2×, nadi, suhu, napas, SpO₂, gula, BB/TB, merokok, pemeriksaan fisik, peringatan ukur ulang
  - A: diagnosis ICD-10 (utama/sekunder, kasus baru/lama)
  - P: rekomendasi obat dari `obat.py` (hanya setelah diagnosis HT/DM), e-resep dengan cek alergi dan
    larangan ACE-inhibitor + ARB, edukasi, kontrol ulang, rujukan
  - Panel CDSS: skor hipertensi & diabetes, alasan, tombol terima/abaikan (tersimpan)
  - Peringatan tanda bahaya (krisis hipertensi, gula ≥ 300 atau < 70)
  - Simpan draf, tanda tangan (wajib TD + diagnosis utama), terkunci setelah ditandatangani

## Siapa mengerjakan apa

Tim: 4 orang. Batas pull request: **Kamis 17 Des malam**. Pameran Jumat 18 Des.

| Nama | Peran | Cabang | Berkas milikmu |
|---|---|---|---|
| Wawa | Lead + rancangan tampilan | `main`, `desain-tampilan` | semua; memeriksa dan menggabungkan pull request |
| Mia | ML & evaluasi | `ml-evaluasi` | `ml/`, `MODEL_CARD.md`, `requirements.txt` |
| Rhenata | Edukasi & skenario demo | `edukasi-demo` | daftar `EDUKASI` di `web/src/components/periksa/BagianRencana.tsx`, `docs/SKENARIO_DEMO.md` |
| Ica | Uji coba aplikasi | `uji-coba` | `docs/UJI_COBA.md`, `docs/tangkapan-layar/` |

Jangan mengubah berkas milik orang lain. Kalau menemukan masalah di bagian lain, tulis di GitHub
(tab **Issues** → **New issue**).

## Daftar tugas

### Wawa · Lead + rancangan tampilan
- [ ] Undang Mia, Rhenata, Ica sebagai kolaborator (Settings → Collaborators → Add people)
- [ ] Deploy `web/` ke Vercel (Root Directory `web`, isi Environment Variables) untuk pameran
- [ ] Periksa tampilan tiap halaman di HP (lebar 390 px)
- [ ] Periksa dan gabungkan pull request anggota

### Mia · ML & evaluasi
Pelatihan yang kamu kerjakan kemarin belum tercatat di GitHub atas namamu, jadi tugas pertamamu adalah
memasukkannya.
- [ ] Masukkan berkas pelatihanmu (notebook/skrip dan catatan hasilnya) ke folder `ml/eksperimen_mia/`,
      plus `ml/eksperimen_mia/CATATAN.md`: data apa yang dipakai, langkahnya, hasilnya, dan bedanya dengan
      `latih_model.py` (kalau ada)
- [ ] Tulis `MODEL_CARD.md` (1–2 halaman): tujuan model, data latih, cara evaluasi, hasil, batasan, siapa
      yang boleh memakai. Angka ambil dari folder `hasil/` dan README bagian 6–9
- [ ] Kunci versi pustaka di `requirements.txt` (contoh `xgboost==2.1.4`). Cek versimu dengan
      `pip show xgboost scikit-learn shap`. Alasannya: hasil XGBoost berubah sedikit kalau versinya beda

### Rhenata · Edukasi & skenario demo
- [ ] Lengkapi daftar edukasi pasien (`EDUKASI` di `web/src/components/periksa/BagianRencana.tsx`, baris 15).
      Cukup mengubah teks di dalam tanda kutip. Contoh tambahan: batasi gula & minuman manis, tidur cukup,
      kelola stres, cek kaki rutin (untuk diabetes). Kalau bisa, tanyakan daftarnya ke dr. Nazhif
- [ ] Tulis `docs/SKENARIO_DEMO.md` untuk pameran: 2–3 cerita pasien (pakai pasien simulasi yang sudah ada),
      apa yang diklik berurutan, dan kalimat penjelasan singkat untuk pengunjung

### Ica · Uji coba aplikasi
- [ ] Jalankan aplikasi (mode demo cukup), coba setiap halaman, catat hasilnya di `docs/UJI_COBA.md`
      dalam tabel: No · Halaman · Yang dicoba · Hasil yang diharapkan · Hasil · Lulus/Gagal
- [ ] Simpan tangkapan layar tiap halaman ke `docs/tangkapan-layar/` (nama berkas contoh `01-masuk.png`).
      Dipakai untuk laporan Bab 4 dan poster
- [ ] Setiap yang gagal, buat Issue di GitHub (judul singkat + tangkapan layar)

## Cara kerja dengan Git (supaya tercatat sebagai kontributor)

GitHub hanya menghitungmu sebagai kontributor bila commit dibuat dengan **email yang terdaftar di akun GitHub-mu**.

```
git config --global user.name "Nama Kamu"
git config --global user.email "email-akun-github-kamu@contoh.com"
```

Sekali saja, ambil repo:
```
git clone https://github.com/nasywabiil2330-boop/cdss-hipertensi-diabetes.git
cd cdss-hipertensi-diabetes
```

Setiap mulai bekerja:
```
git checkout main
git pull
git checkout -b nama-cabangmu        # pertama kali; berikutnya cukup: git checkout nama-cabangmu
```

Setelah selesai sebagian:
```
git add .
git commit -m "Jelaskan singkat apa yang diubah"
git push -u origin nama-cabangmu
```
Lalu buka repo di GitHub, klik **Compare & pull request**, lalu **Create pull request**.

## Menjalankan versi 2 (web) di laptop

Butuh Node.js 20 atau lebih baru (https://nodejs.org, pilih LTS).
```
cd web
npm install
npm run dev
```
Buka http://localhost:3000. Tanpa `web/.env.local`, aplikasi berjalan dalam **mode demo** (data simulasi di browser).
Untuk Supabase: buat `web/.env.local` berisi `NEXT_PUBLIC_SUPABASE_URL` dan `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`.

## Menyiapkan Supabase (sekali, oleh Wawa)

Di Supabase > SQL Editor, jalankan berurutan (keduanya aman dijalankan ulang):
1. isi `supabase/schema.sql`
2. isi `supabase/data_awal.sql` (5 pasien simulasi, 8 kunjungan masing-masing, 2 antrean hari ini)
3. Buat akun di Authentication > Users > Add user > Create new user (centang Auto Confirm User).
   Login dengan ID tanpa "@" otomatis memakai email `ID@cdss.local`, jadi ID `dokter` = email `dokter@cdss.local`.
   Kata sandi minimal 6 karakter (aturan Supabase).
4. Daftarkan akun itu sebagai tenaga kesehatan dengan `supabase/tambah_dokter.sql` (ganti email dan nama).

## Kalau `obat.py` atau model diubah

Dari folder utama:
```
python ml/ekspor_obat.py      # obat.py  -> web/src/lib/obat/obat.json
python ml/ekspor_model.py     # model_cdss.joblib -> web/src/lib/cdss/model_cdss.json
python ml/buat_data_awal.py   # data simulasi -> supabase/data_awal.sql dan web/src/lib/data/awal.json
```
