# Versi 2 · SIMRS dokter (Next.js + Supabase)

Lihat `../TUGAS_TIM.md` untuk pembagian tugas dan cara menjalankan.

| Berkas | Isi |
|---|---|
| `src/app/masuk/` | Halaman masuk |
| `src/app/dokter/` | Pemeriksaan pasien SOAP + panel CDSS |
| `src/app/pendaftaran/` | Pendaftaran & antrean |
| `src/app/api/satusehat/` | Jembatan FHIR SATUSEHAT (simulator) |
| `src/lib/cdss/risiko.ts` | Mesin risiko. Hasil sama dengan sklearn (selisih ~1e-16) |
| `src/lib/cdss/fitur.ts` | Menyusun fitur dari 3 kunjungan terakhir |
| `src/lib/cdss/model_cdss.json` | Hasil `python ml/ekspor_model.py`. Jangan diedit tangan |
| `../supabase/schema.sql` | Tabel, jejak audit, aturan koreksi 2×24 jam |
