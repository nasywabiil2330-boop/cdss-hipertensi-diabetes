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

## Siapa mengerjakan apa (pengembangan)

Tugas di bawah adalah **target minimum**. Boleh menambah fitur di dalam folder milikmu.

| Peran | Nama | Cabang | Folder / berkas milikmu |
|---|---|---|---|
| Rancangan & tampilan | Wawa | `desain-tampilan` | `web/src/app/globals.css`, `web/src/components/ui/`, `web/src/app/masuk/` |
| Lead | _isi_ | `main` | `supabase/`, `web/src/lib/data/`, `web/src/lib/supabase.ts`, `web/src/types/`, `web/src/components/KerangkaAplikasi.tsx`, `web/src/app/(app)/beranda/`, halaman baru `web/src/app/(app)/audit/` |
| Anggota 1 · Portal dokter | _isi_ | `portal-dokter` | `web/src/app/(app)/periksa/`, `web/src/app/(app)/pasien/[id]/`, `web/src/components/periksa/BagianDiagnosis.tsx`, `web/src/components/pasien/` |
| Anggota 2 · Modul CDSS | _isi_ | `modul-cdss` | `web/src/lib/cdss/`, `web/src/components/cdss/`, `web/src/components/GrafikTren.tsx`, halaman baru `web/src/app/(app)/laporan-cdss/` |
| Anggota 3 · Resep & dosis | _isi_ | `resep-dosis` | `web/src/lib/obat/`, `web/src/components/periksa/BagianRencana.tsx`, halaman baru `web/src/app/(app)/resep/` |
| Anggota 4 · Pendaftaran & SATUSEHAT | _isi_ | `pendaftaran-satusehat` | `web/src/app/(app)/pasien/page.tsx`, `web/src/app/(app)/pasien/baru/`, `web/src/app/(app)/antrean/`, `web/src/app/api/satusehat/`, folder baru `web/src/lib/fhir/` |
| ML & evaluasi | _isi_ | `ml-evaluasi` | `ml/`, `latih_model.py`, `MODEL_CARD.md`, `.github/workflows/` |

Berkas bersama (`supabase/schema.sql`, `web/src/types/simrs.ts`, `web/src/lib/data/index.ts`) hanya diubah Lead.
Butuh kolom atau fungsi data baru? Tulis permintaannya ke Lead, atau tambahkan fungsi baru di bagian bawah
`web/src/lib/data/index.ts` lewat pull request yang dicek Lead.

## Daftar tugas per peran

### Rancangan & tampilan (Wawa)
- [ ] Pilih gaya (navy Manrope atau gelap cyan Poppins) dan terapkan lewat token di `globals.css`
- [ ] Pastikan semua halaman rapi di HP (lebar 390 px)
- [ ] Tangkapan layar tiap halaman untuk laporan Bab 4 dan slide

### Lead
- [ ] Deploy `web/` ke Vercel (Root Directory `web`, isi Environment Variables)
- [ ] Peran pengguna: perawat boleh mengisi tanda vital, hanya dokter yang boleh menandatangani
- [ ] Halaman log audit (`/audit`): siapa mengubah apa dan kapan, dari tabel `log_audit`
- [ ] Alur koreksi setelah 2×24 jam (permintaan koreksi + alasan)

### Anggota 1 · Portal dokter
- [ ] Cetak resume medis kunjungan (halaman siap cetak / PDF)
- [ ] Ubah data pasien dari halaman profil (alergi, kondisi penyerta, riwayat)
- [ ] Simpan draf otomatis setiap beberapa detik
- [ ] Template anamnesis cepat (kontrol rutin, keluhan baru)

### Anggota 2 · Modul CDSS
- [ ] Halaman `/laporan-cdss`: jumlah skor per kategori, persentase saran diterima/diabaikan dokter
- [ ] Grafik kontribusi faktor (batang) di panel CDSS
- [ ] Grafik tren diastolik dan gula darah di halaman pemeriksaan
- [ ] Filter daftar prioritas skrining di beranda (hipertensi/diabetes, 7/30 hari)

### Anggota 3 · Resep & dosis
- [ ] Halaman cetak e-resep (`/resep/[id kunjungan]`)
- [ ] "Ulangi resep sebelumnya" dari kunjungan terakhir
- [ ] Peringatan duplikasi kelas obat (dua obat kelas sama)
- [ ] Uji perhitungan dosis anak dibanding `hitung_dosis_anak()` di `obat.py`

### Anggota 4 · Pendaftaran & SATUSEHAT
- [ ] `web/src/lib/fhir/`: ubah kunjungan menjadi Bundle FHIR R4 (Patient, Encounter, Observation TD, Condition ICD-10)
- [ ] Tombol "Kirim ke SATUSEHAT (simulator)" di halaman pemeriksaan yang sudah ditandatangani
- [ ] Nomor antrean dan tombol "Panggil"
- [ ] Kartu pasien yang bisa dicetak

### ML & evaluasi
- [ ] Uji kesetaraan otomatis Python vs TypeScript + GitHub Actions
- [ ] `MODEL_CARD.md`
- [ ] Analisis ambang diabetes
- [ ] Hilangkan peringatan SHAP `max_samples` di `app.py`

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
Untuk Supabase: buat `web/.env.local` berisi `NEXT_PUBLIC_SUPABASE_URL` dan `NEXT_PUBLIC_SUPABASE_ANON_KEY`.

## Menyiapkan Supabase (sekali, oleh Lead)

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
