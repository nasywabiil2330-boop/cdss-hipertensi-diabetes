# Aturan untuk asisten AI (Claude, Cursor, Antigravity, Copilot, dll.)

Baca `PROJECT_CONTEXT.md` lebih dulu. Untuk kode di `web/`, baca juga `web/AGENTS.md`: Next.js 16
berbeda dari versi lama, cek dokumentasi di `web/node_modules/next/dist/docs/` sebelum menulis kode.

1. Kerjakan hanya folder milik peran yang sedang dikerjakan (lihat `TUGAS_TIM.md`). Jangan mengubah
   berkas peran lain.
2. Jangan mengubah `supabase/schema.sql` atau `web/src/types/simrs.ts` kecuali pengguna adalah Lead (Wawa).
   Kalau butuh kolom baru, tulis usulannya untuk Wawa lewat Issue GitHub.
3. Jangan mengubah `web/src/lib/cdss/model_cdss.json` dengan tangan. Kalau model berubah, jalankan
   `python ml/ekspor_model.py`.
4. Jangan mengubah versi 1 (`app.py`, `latih_model.py`, `obat.py`) kecuali diminta secara jelas.
5. Jangan mengarang angka klinis: dosis obat, ambang, kode ICD-10. Ambil dari `obat.py`, `app.py`,
   tabel `icd10`, atau sumber resmi, dan tulis sumbernya di komentar.
6. Jangan menulis kunci atau sandi ke berkas yang di-commit. Kunci ada di `web/.env.local`.
7. Semua teks antarmuka dalam Bahasa Indonesia. Pakai token warna dari `globals.css`.
8. Semua akses data lewat `web/src/lib/data/index.ts`, dan harus tetap jalan di mode demo tanpa Supabase
   (`web/src/lib/data/lokal.ts`). Jangan memanggil `supabase` langsung dari halaman.
9. Sebelum selesai, jalankan dari folder `web/`: `npm run lint` dan `npm run build`. Keduanya harus lulus.
10. Akhiri dengan ringkasan singkat berkas yang diubah dan cara mengujinya.
