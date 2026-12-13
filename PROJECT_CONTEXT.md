# Konteks proyek (bacakan ke AI sebelum mulai bekerja)

## Apa ini
Clinical Decision Support System (CDSS) untuk dokter umum di poli rawat jalan. Sistem membantu
**memperkirakan risiko hipertensi dan diabetes baru** dari riwayat kunjungan pasien, ditempelkan pada
halaman rekam medis elektronik (RME) bergaya SIMRS. Tugas kelompok MK Advanced Machine Learning,
Teknologi Kedokteran ITS, bersama dokter mitra FKK.

CDSS adalah **alat bantu keputusan, bukan alat diagnosis**. Keputusan tetap di tangan dokter, dan
setiap saran harus bisa diterima atau diabaikan dokter, lalu tercatat.

## Dua versi aplikasi di repo ini
1. **Versi 1 · Streamlit** (folder utama: `app.py`, `latih_model.py`, `obat.py`). Selesai. Dipakai untuk
   presentasi 15 Des. Jangan diubah kecuali diminta.
2. **Versi 2 · SIMRS web** (folder `web/`, Next.js 16 + TypeScript + Tailwind 4, basis data Supabase).
   Dikerjakan tim untuk pameran 18 Des.

## Model
- Data latih: Framingham Heart Study (data ajar longitudinal, 3 periode berjarak ±6 tahun).
- Label: hipertensi baru (PREVHYP) dan diabetes baru (DIABETES) di periode 3, dari pasien yang belum
  sakit di periode 1 dan 2.
- Fitur (9): SEX (1 = laki-laki, 2 = perempuan), AGE, CURSMOKE, SYSBP, DIABP, BMI, GLUCOSE,
  PULSE_PRESS = SYSBP − DIABP, MAP = DIABP + [(SYSBP − DIABP) ÷ 3].
  Di aplikasi, tekanan darah, IMT, dan gula darah adalah rata-rata 3 kunjungan terakhir.
- Model: Logistic Regression + kalibrasi sigmoid (5 lipatan). Skor = peluang ±6 tahun ke depan.
- Kategori: `tinggi` (Prioritas skrining) ≥ ambang sensitivitas 85%, `sedang` (Pantau), `rendah`.
- Model diekspor ke `web/src/lib/cdss/model_cdss.json` oleh `python ml/ekspor_model.py`.
  Mesin TypeScript `web/src/lib/cdss/risiko.ts` sudah terbukti sama dengan sklearn (selisih ~1e-16).
- Skor **tidak** dihitung untuk pasien < 18 tahun atau yang sudah terdiagnosis.
- Keterbatasan: kohort Amerika, belum divalidasi pada data Indonesia, model diabetes spesifisitasnya
  rendah (±0,40).

## Aturan rekam medis (Permenkes 24/2022)
- Isi minimum: identitas pasien, hasil pemeriksaan fisik & penunjang, diagnosis, pengobatan, rencana
  tindak lanjut, nama dan tanda tangan tenaga kesehatan.
- Setiap entri mencatat nama, waktu, dan tanda tangan. Data pendaftaran memuat No. RM, nama, NIK.
- Koreksi hanya dalam 2×24 jam setelah ditandatangani (sudah dipaksa trigger di `supabase/schema.sql`).
- Rahasia: harus login, ada jejak audit. Rekam medis tidak boleh dihapus (retensi minimal 25 tahun).
- Tersambung ke platform pemerintah (SATUSEHAT, format HL7 FHIR R4).

## Basis data (supabase/schema.sql + supabase/data_awal.sql)
`tenaga_kesehatan`, `pasien` (termasuk riwayat_ht, riwayat_dm, kondisi, alergi), `kunjungan` (S, O, P,
tanda tangan), `icd10`, `diagnosis`, `resep`, `penilaian_risiko` (skor + alasan + tanggapan dokter),
`log_audit` (otomatis lewat trigger). Tipe TypeScript yang sama ada di `web/src/types/simrs.ts`.

## Struktur web/
- Semua akses data lewat `web/src/lib/data/index.ts`. Fungsi yang sama berjalan di Supabase (bila
  `web/.env.local` terisi) dan di mode demo (`web/src/lib/data/lokal.ts`, data di localStorage).
- Halaman SIMRS ada di `web/src/app/(app)/`: beranda, antrean, pasien, pasien/baru, pasien/[id], periksa/[id].
- Aturan klinis tampilan (status TD, IMT Asia-Pasifik, ukur ulang, tren): `web/src/lib/klinis.ts`
  (dipindahkan dari app.py). Aturan obat: `web/src/lib/obat/aturan.ts` (dipindahkan dari obat.py).
- Data obat `web/src/lib/obat/obat.json` dibuat oleh `python ml/ekspor_obat.py`; rekomendasi obat hanya
  muncul setelah diagnosis HT/DM dikonfirmasi dokter, bukan dari skor model.
- Data pasien di aplikasi adalah data simulasi (`python ml/buat_data_awal.py`), bukan Framingham dan bukan pasien nyata.

## Tampilan
Rancangan layar ada di kanvas Design milik Wawa (halaman "Versi 2"). Warna dan font sudah jadi token
Tailwind di `web/src/app/globals.css` (`navy-900`, `baja-100`, `redup`, `garis`, `waspada`, …).
Pakai token itu, jangan menulis kode warna baru. Bahasa antarmuka: Bahasa Indonesia.

## Siapa memegang apa
Lihat `TUGAS_TIM.md`. Prompt siap pakai per peran ada di `TEAM_PROMPTS.md`.
