# Prompt siap pakai per peran

Cara pakai:
1. Pastikan sudah di cabangmu (lihat pojok kiri bawah VS Code/Antigravity, atau `git branch`).
2. Buka asisten AI dengan folder repo terbuka.
3. Salin **seluruh** prompt peranmu (isi kotak kode), tempel, kirim.
4. Kerjakan satu tugas dulu, cek hasilnya, lalu commit.
5. Kalau AI mengubah berkas di luar folder milikmu, tolak perubahan itu.

Fondasi sudah berfungsi. Tugas di bawah adalah pengembangan; daftar lengkapnya ada di `TUGAS_TIM.md`.

---

## 🧭 Wawa · Lead + rancangan tampilan

```
Baca AGENTS.md dan PROJECT_CONTEXT.md. Aku Lead dan pemegang rancangan tampilan; boleh mengubah semua berkas.
Bantu aku satu per satu (tunggu konfirmasiku tiap selesai):
1. Periksa semua halaman (/masuk, /beranda, /antrean, /pasien, /pasien/baru, /pasien/[id], /periksa/[id])
   di lebar 390 px. Perbaiki lewat web/src/components/ui/ atau token di web/src/app/globals.css.
2. Pandu aku deploy folder web/ ke Vercel (Root Directory "web", Environment Variables
   NEXT_PUBLIC_SUPABASE_URL dan NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY), langkah per klik.
Akhiri dengan npm run lint dan npm run build dari folder web/, keduanya harus lulus.
```

---

## 🤖 Mia · ML & evaluasi · cabang `ml-evaluasi`

```
Baca AGENTS.md, PROJECT_CONTEXT.md, dan README.md bagian 6-9. Aku Mia, peran ML & evaluasi.
Berkas milikku: folder ml/, MODEL_CARD.md, requirements.txt. Jangan ubah berkas lain, termasuk latih_model.py.

Tugas, satu per satu (tunggu konfirmasiku tiap selesai):
1. Aku akan menaruh berkas pelatihanku sendiri di ml/eksperimen_mia/. Baca berkasnya, lalu bantu aku menulis
   ml/eksperimen_mia/CATATAN.md: data yang dipakai, langkah, hasil, dan perbedaannya dengan latih_model.py.
   Jangan mengarang angka; ambil hanya dari berkasku.
2. Tulis MODEL_CARD.md (bahasa Indonesia, 1-2 halaman): tujuan, data latih, kohort & label, fitur,
   algoritma, evaluasi, hasil, kalibrasi, batasan, penggunaan yang tidak disarankan. Semua angka ambil dari
   folder hasil/ atau README.md, sebutkan sumbernya.
3. Kunci versi pustaka di requirements.txt sesuai versi di laptopku (aku jalankan
   pip show xgboost scikit-learn shap streamlit pandas numpy dan tempel hasilnya).
```

---

## 📝 Rhenata · Edukasi & skenario demo · cabang `edukasi-demo`

```
Baca AGENTS.md dan PROJECT_CONTEXT.md. Aku Rhenata. Berkas milikku hanya: daftar EDUKASI di
web/src/components/periksa/BagianRencana.tsx dan berkas baru docs/SKENARIO_DEMO.md. Jangan ubah yang lain.

Tugas, satu per satu (tunggu konfirmasiku tiap selesai):
1. Tambahkan pilihan edukasi pasien hipertensi dan diabetes ke array EDUKASI. Hanya ubah isi array,
   kalimat pendek (maks 5 kata), bahasa awam. Tunjukkan dulu daftarnya sebelum mengubah berkas.
2. Baca web/src/lib/data/awal.json, lalu bantu aku menulis docs/SKENARIO_DEMO.md untuk pameran:
   2-3 cerita pasien simulasi, urutan klik di aplikasi, dan 2-3 kalimat penjelasan untuk pengunjung awam.
Kalau mengubah BagianRencana.tsx, akhiri dengan npm run lint dan npm run build dari folder web/.
```

---

## 🧪 Ica · Uji coba aplikasi · cabang `uji-coba`

```
Baca AGENTS.md dan PROJECT_CONTEXT.md. Aku Ica, peran uji coba. Berkas milikku hanya docs/UJI_COBA.md dan
folder docs/tangkapan-layar/. Jangan ubah kode apa pun.

Bantu aku:
1. Buat daftar uji untuk setiap halaman (/masuk, /beranda, /antrean, /pasien, /pasien/baru, /pasien/[id],
   /periksa/[id]) dalam tabel: No | Halaman | Yang dicoba | Hasil yang diharapkan | Hasil | Lulus/Gagal.
   Termasuk kasus salah isi (NIK bukan 16 digit, tanda tangan tanpa tekanan darah, alergi obat).
2. Aku yang mencoba di aplikasi dan mengisi kolom Hasil. Setelah itu bantu aku merapikan docs/UJI_COBA.md
   dan menulis Issue GitHub untuk yang gagal.
```
