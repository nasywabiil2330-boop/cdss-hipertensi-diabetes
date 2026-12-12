# Pembagian tugas tim · CDSS Hipertensi & Diabetes

Repo ini punya dua versi aplikasi:

| Folder | Isi | Status |
|---|---|---|
| (folder utama) `app.py`, `latih_model.py`, `obat.py` | Versi 1: Streamlit + model Python | **Selesai, dipakai untuk presentasi 15 Des** |
| `web/` | Versi 2: SIMRS dokter (Next.js + Supabase) | Kerangka siap, dikerjakan per anggota |
| `ml/` | Ekspor model ke JSON untuk versi 2 | Siap |
| `supabase/schema.sql` | Basis data versi 2 | Siap, sudah diuji di PostgreSQL |

Rancangan layar versi 2 (login + pemeriksaan SOAP + panel CDSS) ada di kanvas Design milik Wawa.

Pakai asisten AI? Salin prompt peranmu dari [`TEAM_PROMPTS.md`](TEAM_PROMPTS.md). Konteks proyek untuk AI ada di [`PROJECT_CONTEXT.md`](PROJECT_CONTEXT.md), aturannya di [`AGENTS.md`](AGENTS.md).

## Siapa mengerjakan apa

Isi nama di kolom kedua. Setiap orang bekerja di **cabang (branch) sendiri**, lalu membuat Pull Request ke `main`.

| Peran | Nama | Cabang | Folder / berkas milikmu |
|---|---|---|---|
| Rancangan layar & tampilan | Wawa | `desain-tampilan` | `web/src/app/globals.css`, `web/src/app/masuk/` (tampilan) |
| Lead / arsitek | _isi_ | `main` | `supabase/schema.sql`, `web/src/lib/supabase.ts`, `web/src/types/`, login Supabase Auth, deploy Vercel |
| Anggota 1 · Portal dokter | _isi_ | `portal-dokter` | `web/src/app/dokter/` (S, O, A, tanda tangan) |
| Anggota 2 · Modul CDSS | _isi_ | `modul-cdss` | `web/src/lib/cdss/`, `web/src/components/cdss/` |
| Anggota 3 · Resep & dosis | _isi_ | `resep-dosis` | `web/src/lib/obat/`, bagian P di halaman dokter |
| Anggota 4 · Pendaftaran & SATUSEHAT | _isi_ | `pendaftaran-satusehat` | `web/src/app/pendaftaran/`, `web/src/app/api/satusehat/` |
| ML & evaluasi | _isi (yang melatih model)_ | `ml-evaluasi` | `ml/`, `latih_model.py`, `MODEL_CARD.md`, `.github/workflows/` |

Jangan mengubah berkas milik orang lain tanpa bilang dulu. Berkas bersama (`types/simrs.ts`, `schema.sql`) hanya diubah Lead.

## Daftar tugas per peran

### Lead
- [ ] Buat proyek Supabase, jalankan `supabase/schema.sql` di SQL Editor
- [ ] Buat akun dokter di Authentication, lalu satu baris di tabel `tenaga_kesehatan`
- [ ] Bagikan URL dan anon key ke anggota (lewat chat pribadi, **jangan** di-commit)
- [ ] Halaman masuk memakai Supabase Auth dan menolak pengguna tanpa baris di `tenaga_kesehatan`
- [ ] Deploy `web/` ke Vercel (Root Directory: `web`)

### Anggota 1 · Portal dokter
- [ ] Ambil pasien dan riwayat kunjungan dari Supabase (ganti `lib/demo.ts`)
- [ ] Form S: pilihan keluhan + anamnesis
- [ ] Form O: TD 2×, nadi, suhu, napas, SpO₂, BB/TB (dengan pilihan "diukur ulang hari ini")
- [ ] Form A: cari diagnosis dari tabel `icd10`, utama/sekunder, kasus baru/lama
- [ ] Tombol "Selesai & tanda tangani" mengisi `ditandatangani_oleh` dan `ditandatangani_pada`
- [ ] Daftar antrean hari ini sebagai halaman awal dokter

### Anggota 2 · Modul CDSS
- [ ] Simpan hasil skor dan tanggapan dokter (diterima/diabaikan) ke `penilaian_risiko`
- [ ] Jangan hitung skor untuk pasien < 18 tahun atau yang sudah terdiagnosis (aturan di `hitung_risiko()` `app.py`)
- [ ] Kalimat alasan seperti `kalimat_alasan()` di `app.py`
- [ ] Grafik tren sistolik dan peringatan tren (`peringatan_tren()` di `app.py`)
- [ ] Peringatan ukur ulang TD (`penanda_ukur_ulang()` di `app.py`)

### Anggota 3 · Resep & dosis
- [ ] Pindahkan daftar obat dan perhitungan dosis dari `obat.py` ke `web/src/lib/obat/` (lihat README di sana)
- [ ] Form e-resep dan simpan ke tabel `resep`
- [ ] Peringatan alergi dan tanda bahaya
- [ ] Edukasi (berhenti merokok, aktivitas fisik, diet garam) dan tanggal kontrol ulang

### Anggota 4 · Pendaftaran & SATUSEHAT
- [ ] Form pasien baru: No. RM otomatis, NIK, penjamin, persetujuan umum
- [ ] Antrean: buat baris `kunjungan` berstatus `menunggu`
- [ ] `/api/satusehat`: ubah kunjungan menjadi resource FHIR Encounter, Observation (TD), Condition (ICD-10); mode simulator bila kredensial kosong

### ML & evaluasi (untuk teman yang melatih model)
- [ ] **Uji kesetaraan otomatis**: skrip Python yang membuat ±100 kasus uji dari `model_cdss.joblib`, skrip TypeScript yang menghitung ulang dengan `web/src/lib/cdss/risiko.ts`, dan GitHub Actions (`.github/workflows/uji-model.yml`) yang gagal bila selisih peluang > 1e-9. Tujuannya: kalau model dilatih ulang tapi JSON lupa diekspor ulang, ketahuan.
- [ ] **`MODEL_CARD.md`**: data (Framingham, kohort, label), fitur, hasil evaluasi (AUC, sensitivitas, spesifisitas, kalibrasi), analisis per kelompok, kegunaan yang dimaksud, dan keterbatasan (kohort AS, jarak kunjungan 6 tahun, belum divalidasi pada data Indonesia).
- [ ] **Analisis ambang diabetes**: tabel sensitivitas/spesifisitas/jumlah pasien ditandai pada beberapa ambang, dan rekomendasi apakah skor diabetes cukup ditampilkan sebagai informasi saja.
- [ ] Hilangkan peringatan `Background dataset has 200 samples but max_samples=100` di `app.py` (pakai `shap.maskers.Independent(latar, max_samples=200)`).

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
Lalu buka halaman repo di GitHub, klik **Compare & pull request**, lalu **Create pull request**. Lead atau Wawa memeriksa dan menekan **Merge**.

## Menjalankan versi 2 (web) di laptop

Butuh Node.js 20 atau lebih baru (https://nodejs.org, pilih LTS).
```
cd web
npm install
npm run dev
```
Buka http://localhost:3000. Tanpa `.env.local`, aplikasi berjalan dengan data demo.
Untuk Supabase: salin `web/.env.example` menjadi `web/.env.local`, isi URL dan anon key dari Lead.

Kalau model dilatih ulang, ekspor ulang ke JSON (dari folder utama):
```
python ml/ekspor_model.py
```
