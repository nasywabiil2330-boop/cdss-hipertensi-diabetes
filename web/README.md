# Versi 2 · SIMRS dokter (Next.js + Supabase)

Cara menjalankan dan menyiapkan Supabase ada di `../README.md` bagian 4.

| Berkas | Isi |
|---|---|
| `src/app/masuk/` | Halaman masuk |
| `src/app/(app)/beranda/` | Ringkasan hari ini + prioritas skrining |
| `src/app/(app)/antrean/` | Antrean hari ini |
| `src/app/(app)/pasien/`, `pasien/baru/`, `pasien/[id]/` | Data pasien, pendaftaran, profil & riwayat |
| `src/app/(app)/periksa/[id]/` | Pemeriksaan SOAP + panel CDSS + resep |
| `src/lib/data/` | Lapisan data (Supabase atau mode demo) |
| `src/lib/cdss/` | Mesin risiko (sama dengan sklearn), fitur, alasan |
| `src/lib/obat/` | Data & aturan obat dari obat.py |
| `src/lib/klinis.ts` | Aturan klinis tampilan dari app.py |
| `../supabase/` | Skema basis data dan data awal simulasi |
