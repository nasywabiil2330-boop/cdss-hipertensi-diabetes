# CDSS Hipertensi & Diabetes

Clinical Decision Support System (CDSS) untuk poli rawat jalan. Sistem ini memperkirakan **risiko seseorang
terdiagnosis hipertensi atau diabetes baru dalam ±6 tahun** dari riwayat kunjungannya, lalu menampilkannya di
halaman rekam medis elektronik bergaya SIMRS. Dokter tetap yang memutuskan; setiap saran bisa diterima atau
diabaikan, dan pilihannya tercatat.

Proyek kelompok MK Advanced Machine Learning, Teknologi Kedokteran, Fakultas Kedokteran dan Kesehatan (FKK) ITS.

> **Status:** prototipe akademik. Model dilatih pada data Framingham (Amerika Serikat). Data pasien di aplikasi adalah
> data simulasi. Bukan alat diagnosis.

## Daftar isi

1. [Isi repositori](#1-isi-repositori)
2. [Alur sistem (flowchart)](#2-alur-sistem-flowchart)
3. [Fitur untuk dokter](#3-fitur-untuk-dokter)
4. [Cara menjalankan](#4-cara-menjalankan)
5. [Cara memakai aplikasi](#5-cara-memakai-aplikasi)
6. [Dataset](#6-dataset)
7. [Pelatihan model](#7-pelatihan-model)
8. [Hasil evaluasi](#8-hasil-evaluasi)
9. [Dari model ke aplikasi](#9-dari-model-ke-aplikasi)
10. [Basis pengetahuan obat](#10-basis-pengetahuan-obat)
11. [Kesesuaian dengan Permenkes 24/2022](#11-kesesuaian-dengan-permenkes-242022)
12. [Keterbatasan](#12-keterbatasan)
13. [Lisensi dan sitasi](#13-lisensi-dan-sitasi)

---

## 1. Isi repositori

Ada dua versi aplikasi yang memakai model yang sama.

| Bagian | Isi | Teknologi |
|---|---|---|
| `latih_model.py` | Seluruh pelatihan: kohort, fitur, 16 kombinasi model, ambang, SHAP, kalibrasi → `model_cdss.joblib` dan folder `hasil/` | Python, scikit-learn, XGBoost, SHAP |
| `app.py`, `obat.py` | **Versi 1**: aplikasi CDSS sederhana | Streamlit |
| `web/` | **Versi 2**: SIMRS rawat jalan (panduan 3D, masuk & daftar akun, pendaftaran pasien, antrean, pemeriksaan SOAP, CDSS, e-resep, hak akses per dokter) | Next.js 16, React 19, Tailwind 4, Three.js |
| `supabase/` | Basis data versi 2: tabel, aturan keamanan, jejak audit, data awal simulasi | Supabase (PostgreSQL) |
| `ml/` | Ekspor model dan data obat ke JSON untuk versi 2, pembuat data simulasi | Python |
| `hasil/` | Tabel dan grafik hasil pelatihan (tabel fitur per pasien `2_fitur_*.csv` tidak diunggah) | CSV, PNG |
| `data/` | Cara memperoleh dataset latih (dataset **tidak** diunggah, lihat [bagian 6](#6-dataset)) | Markdown |
| `docs/` | Hasil uji coba versi 2, tangkapan layar, dan gambar beranotasi untuk laporan | Markdown, PNG |

```
cdss-hipertensi-diabetes/
├── latih_model.py          pelatihan model (tahap 1-7)
├── model_cdss.joblib       model terlatih
├── app.py, obat.py         versi 1 (Streamlit) + basis pengetahuan obat
├── data/README.md          cara memperoleh dataset (dataset tidak diunggah)
├── hasil/                  tabel & grafik evaluasi
├── docs/                   hasil uji coba versi 2 + gambar laporan (gambar-laporan/)
├── ml/
│   ├── siapkan_dataset.py  ubah framingham.rda -> frmgham2.csv dan periksa isinya
│   ├── ekspor_model.py     model_cdss.joblib -> web/src/lib/cdss/model_cdss.json
│   ├── ekspor_obat.py      obat.py           -> web/src/lib/obat/obat.json
│   └── buat_data_awal.py   data simulasi     -> supabase/data_awal.sql + web/src/lib/data/awal.json
├── supabase/
│   ├── schema.sql          tabel, RLS, audit, kunci koreksi 2x24 jam
│   ├── data_awal.sql       5 pasien simulasi, 8 kunjungan masing-masing
│   ├── tambah_dokter.sql   mendaftarkan akun dokter secara manual
│   ├── daftar_akun.sql     akun dari menu Daftar otomatis tercatat sebagai dokter
│   └── hak_akses.sql       semua dokter boleh melihat; hanya dokter pemeriksa yang boleh mengubah
└── web/                    versi 2 (Next.js)
    └── src/
        ├── app/(app)/      beranda, antrean, pasien, pasien/baru, pasien/[id], periksa/[id]
        ├── app/masuk/      halaman masuk (dengan panduan 3D untuk dokter)
        ├── app/daftar-akun/ halaman daftar akun dokter
        ├── components/     komponen tampilan, panel CDSS, bagian SOAP, panduan 3D
        ├── lib/cdss/       mesin risiko (TypeScript), fitur, alasan skor
        ├── lib/obat/       data & aturan obat
        ├── lib/data/       akses data (Supabase atau mode demo)
        └── lib/klinis.ts   aturan klinis tampilan
```

---

## 2. Alur sistem (flowchart)

### 2.1 Alur pelatihan model

```mermaid
flowchart TD
    A["frmgham2.csv<br/>11.627 baris · 4.434 peserta · 3 periode"] --> B["Ambil peserta dengan 3 periode lengkap<br/>3.206 peserta"]
    B --> C1["Kohort hipertensi<br/>belum hipertensi di P1 & P2<br/>1.703 peserta · 420 kasus baru"]
    B --> C2["Kohort diabetes<br/>belum diabetes di P1 & P2<br/>3.101 peserta · 146 kasus baru"]
    C1 --> D["Rekayasa fitur dari P1 & P2 saja<br/>4 kelompok fitur"]
    C2 --> D
    D --> E["Bagi data 80% latih / 20% uji<br/>bertingkat menurut label"]
    E --> F["4 algoritma × 4 kelompok fitur = 16 kombinasi per luaran<br/>LR · Random Forest · XGBoost · MLP"]
    F --> G["Validasi silang 5 lipatan pada data latih<br/>AUC OOF + ambang sensitivitas 85%"]
    G --> H["Evaluasi sekali pada data uji<br/>AUC, sensitivitas, spesifisitas, IK 95% bootstrap"]
    H --> I["Analisis ambang & per kelompok<br/>jenis kelamin, usia"]
    H --> J["SHAP: faktor paling berpengaruh"]
    H --> K["Model prototipe: Logistic Regression<br/>9 fitur nilai terakhir"]
    K --> L["Kalibrasi sigmoid 5 lipatan<br/>+ ambang kategori risiko"]
    L --> M["model_cdss.joblib"]
    M --> N["ml/ekspor_model.py → model_cdss.json"]
    M --> O["Versi 1: app.py Streamlit"]
    N --> P["Versi 2: web Next.js"]
```

### 2.2 Arsitektur versi 2

```mermaid
flowchart LR
    U["Dokter di browser"] --> W["Next.js<br/>halaman SIMRS"]
    W --> D["lib/data<br/>satu set fungsi data"]
    D -->|web/.env.local terisi| S[("Supabase<br/>Auth · PostgreSQL · RLS · log audit")]
    D -->|.env.local kosong| L[("Mode demo<br/>localStorage browser")]
    W --> C["lib/cdss<br/>model_cdss.json<br/>dihitung di browser"]
    W --> O["lib/obat<br/>obat.json"]
    W --> F["api/satusehat<br/>FHIR R4 · simulator"]
```

Skor risiko dihitung langsung di browser dari `model_cdss.json`, tanpa server Python. Hasilnya sama dengan
`predict_proba` scikit-learn (selisih ≈ 10⁻¹⁶).

### 2.3 Alur pelayanan pasien

```mermaid
flowchart TD
    A0["Buka aplikasi<br/>panduan singkat saat pertama kali, bisa dilewati"] --> A["Masuk dengan email & kata sandi<br/>dokter baru: Daftar akun"]
    A --> B{"Pasien sudah terdaftar?"}
    B -- Belum --> C["Pasien baru<br/>identitas · NIK · penjamin · alergi<br/>kondisi penyerta · persetujuan umum"]
    B -- Sudah --> D["Antrean hari ini<br/>cari nama / No. RM"]
    C --> E["Kunjungan masuk antrean<br/>status: menunggu"]
    D --> E
    E --> F["Pemeriksaan<br/>status: diperiksa<br/>dokter yang membuka = dokter pemeriksa<br/>dokter lain hanya bisa melihat"]
    F --> S["S · keluhan & anamnesis<br/>gejala terkait opsional"]
    S --> O["O · TD 2×, nadi, suhu, napas, SpO₂<br/>gula darah, BB/TB, merokok"]
    O --> R{"Tanda bahaya?<br/>TD ≥ 180/120 · gula ≥ 300 atau &lt; 70<br/>nyeri dada, sesak, lemah separuh badan"}
    R -- Ya --> R1["Peringatan merah<br/>pertimbangkan rujukan"]
    R -- Tidak --> X
    R1 --> X["Panel CDSS<br/>skor hipertensi & diabetes + alasan"]
    X --> X1["Dokter: Terima / Abaikan"]
    X1 --> A1["A · diagnosis ICD-10"]
    A1 --> P{"Diagnosis HT/DM<br/>atau riwayat?"}
    P -- Ya --> P1["Rekomendasi obat<br/>cek alergi & kondisi penyerta"]
    P -- Tidak --> P2
    P1 --> P2["P · resep, edukasi, kontrol, rujukan"]
    P2 --> T{"Ada TD & diagnosis utama?"}
    T -- Belum --> F
    T -- Ya --> Z["Selesai & tanda tangani<br/>status: selesai · catatan terkunci"]
    Z --> K["Koreksi hanya ≤ 2×24 jam"]
```

---

## 3. Fitur untuk dokter

| Halaman | Yang bisa dilakukan |
|---|---|
| **Masuk & panduan** | Panduan 3D enam langkah saat pertama membuka aplikasi (bisa dilewati, dibuka lagi lewat **Lihat panduan penggunaan**); masuk dengan email dan kata sandi |
| **Daftar akun** | Dokter membuat akun sendiri (nama, email, No. SIP, kata sandi), lalu diarahkan kembali ke halaman masuk |
| **Beranda** | Jumlah pasien menunggu, sedang diperiksa, dan selesai; antrean hari ini; daftar prioritas skrining dari CDSS |
| **Pasien baru** | No. RM otomatis, NIK 16 digit, penjamin, alergi obat, kondisi penyerta, riwayat hipertensi/diabetes, persetujuan umum |
| **Antrean hari ini** | Tambah pasien lama ke antrean, status menunggu → diperiksa → selesai |
| **Data pasien** | Cari pasien, profil, grafik tren sistolik/gula/IMT, skor CDSS terkini, riwayat kunjungan |
| **Pemeriksaan (SOAP)** | S: keluhan ditulis bebas + gejala opsional · O: tanda vital, peringatan ukur ulang TD · A: diagnosis ICD-10 · P: rekomendasi obat, e-resep dengan cek alergi, edukasi, kontrol, rujukan |
| **Panel CDSS** | Peluang hipertensi & diabetes baru, kategori, alasan dalam kalimat, tombol terima/abaikan yang tersimpan |
| **Tanda tangan** | Wajib ada TD dan diagnosis utama; setelah ditandatangani catatan hanya bisa dibaca |
| **Hak akses** | Semua dokter bisa melihat rekam medis; hanya dokter pemeriksa yang bisa mengubah dan menandatangani kunjungannya, dokter lain melihatnya dalam mode hanya baca |

---

## 4. Cara menjalankan

### 4.1 Yang perlu dipasang (sekali)

| Program | Untuk | Unduh |
|---|---|---|
| Git | mengambil repo | https://git-scm.com/download/win |
| Node.js versi LTS (20 atau lebih baru) | versi 2 (web) | https://nodejs.org |
| Python 3.12 atau lebih baru | versi 1 dan pelatihan model (shap 0.54.1 dan xgboost 3.4.1 butuh 3.12) | https://www.python.org/downloads |
| VS Code / Antigravity | membuka dan mengedit kode | |

Setelah memasang, tutup lalu buka lagi VS Code/Antigravity supaya terminal mengenali perintah barunya.

### 4.2 Ambil repo

```
git clone https://github.com/nasywabiil2330-boop/cdss-hipertensi-diabetes.git
cd cdss-hipertensi-diabetes
```

Di VS Code/Antigravity: **File → Open Folder** → pilih folder `cdss-hipertensi-diabetes`. Buka terminal dengan
**Ctrl + `**.

### 4.3 Versi 2 · SIMRS web (yang dipakai untuk pameran)

```
cd web
npm install          # sekali saja, beberapa menit
npm run dev
```

Buka http://localhost:3000. Untuk berhenti: **Ctrl + C** di terminal.

**Mode demo.** Tanpa berkas `web/.env.local`, aplikasi langsung bisa dipakai dengan data simulasi yang
tersimpan di browser. Masuk dengan email berformat apa saja (mis. `dokter@cdss.local`) dan kata sandi bebas.
Untuk mengembalikan data demo ke kondisi awal: **F12 → Application → Local Storage → http://localhost:3000** →
hapus kunci `cdss-demo-v2` → muat ulang halaman (**F5**).

**Tersambung ke Supabase.** Buat berkas `web/.env.local` berisi:

```
NEXT_PUBLIC_SUPABASE_URL=https://xxxx.supabase.co
NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=sb_publishable_xxxx
```

Ambil dari Supabase → tombol **Connect** → **App Frameworks** → **Next.js**. Jalankan ulang `npm run dev`
setiap kali berkas ini diubah. Jangan pernah memakai kunci *secret* / *service_role* di berkas ini, dan jangan
commit `.env.local`.

**Login tiba-tiba gagal?** Proyek Supabase gratis otomatis dijeda bila lama tidak dipakai. Buka dashboard
Supabase → **Resume project**, tunggu sampai statusnya aktif (beberapa menit), lalu coba lagi.

### 4.4 Menyiapkan Supabase (sekali, oleh Lead)

| No | Langkah |
|---|---|
| 1 | Buat proyek di https://supabase.com (region Singapore). |
| 2 | **SQL Editor** → tempel isi `supabase/schema.sql` → **Run** → **Run and enable RLS**. Skema ini sudah mencakup daftar akun mandiri dan hak akses per dokter. |
| 3 | Tempel isi `supabase/data_awal.sql` → **Run** (5 pasien simulasi, 8 kunjungan masing-masing, 2 antrean hari ini). |
| 4 | **Authentication → Sign In / Providers → Email** → matikan **Confirm email** → **Save**, agar akun baru langsung bisa dipakai tanpa konfirmasi email. |
| 5 | Buat akun dokter lewat menu **Daftar** di aplikasi. Cara manual: **Authentication → Users → Add user → Create new user** (centang **Auto Confirm User**), lalu jalankan `supabase/tambah_dokter.sql` (sesuaikan email & nama). |
| 6 | Login di aplikasi dengan email dan kata sandi akun tersebut. |

Proyek yang dibuat dengan skema versi lama: jalankan juga `supabase/daftar_akun.sql` dan `supabase/hak_akses.sql`.
Semua berkas SQL aman dijalankan berulang.

### 4.5 Versi 1 · Streamlit

Dari folder utama repo:

```
pip install -r requirements.txt
python -m streamlit run app.py
```

Buka http://localhost:8501. Login cadangan di laptop: `dokter` / `demo123` (atau buat
`.streamlit/secrets.toml` dari contoh `.streamlit/secrets.toml.example`). Gunakan `python -m streamlit`,
bukan tombol Run ▶ di editor.

### 4.6 Melatih ulang model (opsional)

`model_cdss.joblib` sudah ada di repo, jadi langkah ini hanya perlu bila kode pelatihan atau data diubah.
Dataset tidak ada di repo: siapkan dulu `frmgham2.csv` di folder utama mengikuti [`data/README.md`](data/README.md).

```
pip install -r requirements.txt
python ml/siapkan_dataset.py   # harus keluar: Dataset cocok: 11627 baris, 39 kolom, 4434 peserta.
python latih_model.py          # ±2 menit; menulis model_cdss.joblib dan folder hasil/
python ml/ekspor_model.py      # perbarui model untuk versi 2
```

Tabel pemisahan rata-rata dan delta: `python ml/pisah_rata_delta.py`. Bila `obat.py` diubah: `python ml/ekspor_obat.py`. Bila data simulasi diubah: `python ml/buat_data_awal.py`.

---

## 5. Cara memakai aplikasi

| No | Menu | Langkah |
|---|---|---|
| 1 | Masuk | Isi email dan kata sandi. Belum punya akun: klik **Daftar**, isi data, lalu masuk dengan email tersebut. Panduan singkat muncul saat pertama membuka halaman masuk; buka lagi lewat **Lihat panduan penggunaan** atau `/masuk?panduan=1`. |
| 2 | Beranda | Lihat ringkasan hari ini dan pasien prioritas skrining. |
| 3 | Pasien baru | Isi identitas, riwayat, alergi, centang persetujuan umum → **Simpan pasien**. Pasien langsung masuk antrean dan halaman pemeriksaan terbuka. |
| 4 | Antrean hari ini | Pasien lama: cari nama/No. RM → **Masukkan antrean** → **Periksa**. |
| 5 | Pemeriksaan · S | Tulis keluhan utama dan riwayatnya. Bila perlu, buka **Tandai gejala terkait**. |
| 6 | Pemeriksaan · O | Isi TD dua kali, nadi, suhu, napas, SpO₂, gula darah, BB/TB, status merokok. |
| 7 | Panel CDSS | Baca skor dan alasannya, pilih **Terima saran** atau **Abaikan**. |
| 8 | Pemeriksaan · A | Ketik kode/nama diagnosis (mis. `I10`) → klik hasilnya. |
| 9 | Pemeriksaan · P | Bila diagnosis HT/DM: **Pakai di resep** → isi aturan pakai → **+ Tambah ke resep**. Pilih edukasi, kontrol, rujukan. |
| 10 | Bawah layar | **Simpan draf**, atau **Selesai & tanda tangani** lalu klik sekali lagi untuk konfirmasi. |
| 11 | Kunjungan dokter lain | Terbuka dalam mode hanya baca, dengan nama dokter pemeriksanya. |

---

## 6. Dataset

**Framingham Heart Study, teaching dataset (longitudinal)**, berkas `frmgham2.csv`. Versi ajar yang
dipublikasikan NHLBI (BioLINCC) untuk keperluan pendidikan; dalam proyek ini diperoleh dari paket R
`riskCommunicator` (`framingham.rda`) lalu dikonversi ke CSV. **Dataset tidak diunggah ke repositori**;
cara memperoleh dan memeriksanya ada di [`data/README.md`](data/README.md).

| Karakteristik | Nilai |
|---|---|
| Baris | 11.627 (satu baris = satu peserta pada satu periode pemeriksaan) |
| Kolom | 39 |
| Peserta unik | 4.434 |
| Periode pemeriksaan | P1: 4.434 · P2: 3.930 · P3: 3.263 peserta |
| Jarak P1 ke P2 | median 6,0 tahun (4,7–7,0 tahun) |
| Peserta dengan ketiga periode | 3.206 |

Data hilang per periode (persen), dari `hasil/1_data_hilang.csv`:

| Variabel | P1 | P2 | P3 |
|---|---|---|---|
| GLUCOSE (gula darah) | 9,0 | 12,2 | 17,2 |
| TOTCHOL (kolesterol total) | 1,2 | 3,6 | 6,6 |
| BPMEDS (obat antihipertensi) | 1,4 | 2,2 | 13,7 |
| BMI | 0,4 | 0,4 | 0,5 |
| Tekanan darah, usia, jenis kelamin, merokok | 0,0 | 0,0 | 0,0 |

Catatan: dataset ajar ini sudah dimodifikasi oleh penyedianya untuk melindungi kerahasiaan peserta, sehingga
cocok untuk latihan metode, tetapi tidak untuk kesimpulan klinis.

### 6.1 Desain kohort dan label

Tujuannya memprediksi **penyakit baru**, jadi peserta yang sudah sakit di awal dikeluarkan.

| Luaran | Syarat masuk kohort | Label (dilihat di P3) | Jumlah | Kasus baru |
|---|---|---|---|---|
| Hipertensi | punya 3 periode, `PREVHYP = 0` di P1 dan P2 | `PREVHYP` di P3 | 1.703 | 420 (24,7%) |
| Diabetes | punya 3 periode, `DIABETES = 0` di P1 dan P2 | `DIABETES` di P3 | 3.101 | 146 (4,7%) |

Aturan agar tidak terjadi kebocoran data (*leakage*):

- Fitur hanya diambil dari P1 dan P2. Tidak ada nilai P3 yang dipakai sebagai fitur.
- Kolom `HYPERTEN` **tidak** dipakai. Nilainya sama di semua periode (0 peserta berubah), karena isinya kejadian
  hipertensi selama 24 tahun pemantauan, bukan status saat pemeriksaan. `PREVHYP` berubah untuk 1.201 peserta.
- Kolom waktu (`TIME*`) tidak dipakai.

---

## 7. Pelatihan model

Semua tahap ada di `latih_model.py` dengan `random_state = 42`.

### 7.1 Fitur

Arti singkatan: **SYSBP** = tekanan darah sistolik (angka atas, mmHg), **DIABP** = tekanan darah diastolik
(angka bawah, mmHg), **mmHg** = milimeter air raksa, satuan tekanan darah.

| Fitur | Arti | Satuan |
|---|---|---|
| SEX | jenis kelamin (1 = laki-laki, 2 = perempuan) | – |
| AGE | usia | tahun |
| CURSMOKE | merokok saat ini (1 = ya) | – |
| SYSBP, DIABP | tekanan darah sistolik dan diastolik | mmHg |
| BMI | indeks massa tubuh = berat (kg) ÷ [tinggi (m)]² | kg/m² |
| GLUCOSE | gula darah sewaktu | mg/dL |
| PULSE_PRESS | tekanan nadi = SYSBP − DIABP | mmHg |
| MAP | tekanan arteri rata-rata = DIABP + [(SYSBP − DIABP) ÷ 3] | mmHg |
| DELTA_x | perubahan = nilai P2 − nilai P1 | satuan variabelnya |
| MEAN_SYSBP, MEAN_DIABP | rata-rata P1 dan P2 = (P1 + P2) ÷ 2 | mmHg |

Empat kelompok fitur yang dibandingkan:

| Kelompok | Isi | Jumlah fitur |
|---|---|---|
| Inti, nilai terakhir | SEX, AGE, CURSMOKE, SYSBP, DIABP, BMI, GLUCOSE, PULSE_PRESS, MAP (nilai P2) | 9 |
| Inti, nilai dan delta | + DELTA_SYSBP, DELTA_DIABP, DELTA_BMI, DELTA_GLUCOSE, MEAN_SYSBP, MEAN_DIABP | 15 |
| Lengkap, nilai terakhir | Inti + TOTCHOL, HEARTRTE, CIGPDAY, BPMEDS | 13 |
| Lengkap, nilai dan delta | gabungan semuanya + DELTA_TOTCHOL, DELTA_HEARTRTE | 21 |

### 7.2 Pembagian data dan pipeline

- 80% latih, 20% uji, bertingkat menurut label. Hipertensi: 1.362 latih / 341 uji. Diabetes: 2.480 latih / 621 uji.
- Data hilang diisi median (di dalam pipeline, dihitung dari data latih saja), lalu distandardisasi untuk LR dan MLP.
- Ketidakseimbangan kelas ditangani di tiap algoritma (tabel di bawah).

| Algoritma | Pengaturan |
|---|---|
| Logistic Regression | `class_weight="balanced"`, `max_iter=2000` |
| Random Forest | 300 pohon, `min_samples_leaf=5`, `class_weight="balanced"` |
| XGBoost | 300 pohon, kedalaman 3, laju belajar 0,05, `subsample=0.8`, `scale_pos_weight` = negatif ÷ positif |
| MLP | lapisan tersembunyi (16, 8), *early stopping*; kelas minoritas digandakan (oversampling) **hanya di data latih** tiap lipatan, karena `MLPClassifier` tidak punya `class_weight` |

### 7.3 Pemilihan ambang dan evaluasi

1. **AUC OOF:** setiap kombinasi dinilai dengan validasi silang 5 lipatan di data latih (*out-of-fold*). Data uji
   tidak dipakai untuk memilih model.
2. **Ambang:** dipilih dari prediksi OOF agar sensitivitas ≥ 85%. Untuk skrining, melewatkan kasus dianggap lebih
   merugikan daripada alarm palsu.
3. **Data uji:** dipakai sekali untuk AUC, sensitivitas, spesifisitas, F1, dengan interval kepercayaan 95% dari
   1.000 kali *bootstrap*.
4. **Analisis per kelompok:** laki-laki/perempuan dan usia < 50 / ≥ 50 tahun.
5. **SHAP:** besarnya pengaruh tiap fitur pada prediksi.
6. **Kalibrasi:** `CalibratedClassifierCV` metode sigmoid, 5 lipatan, supaya angka peluang bisa dibaca sebagai
   persen risiko.

---

## 8. Hasil evaluasi

Sumber: `hasil/4_hasil_16_kombinasi.csv`, `hasil/5_*.csv`, `hasil/6_*.csv`, dan keluaran tahap 7
`latih_model.py`.

### 8.1 Hipertensi (5 kombinasi teratas menurut AUC OOF)

| Kelompok fitur | Algoritma | AUC OOF | AUC uji (IK 95%) | Sens | Spes |
|---|---|---|---|---|---|
| Inti, nilai dan delta | Random Forest | 0,827 | 0,785 (0,728–0,836) | 0,762 | 0,650 |
| Lengkap, nilai dan delta | Random Forest | 0,827 | 0,787 (0,729–0,839) | 0,762 | 0,661 |
| Inti, nilai dan delta | Logistic Regression | 0,825 | 0,777 (0,715–0,829) | 0,798 | 0,623 |
| Lengkap, nilai dan delta | Logistic Regression | 0,823 | 0,781 (0,718–0,835) | 0,821 | 0,611 |
| Inti, nilai dan delta | XGBoost | 0,810 | 0,778 (0,717–0,832) | 0,798 | 0,584 |
| **Inti, nilai terakhir** | **Logistic Regression (dipakai aplikasi)** | **0,807** | **0,782 (0,723–0,837)** | 0,869 | 0,529 |

Interval kepercayaan AUC uji keempat algoritma saling tumpang tindih, jadi tidak ada algoritma yang jelas
paling unggul. Fitur dari kunjungan sebelumnya (rata-rata dan delta) menaikkan AUC OOF sekitar 0,02.

### 8.2 Diabetes (5 kombinasi teratas menurut AUC OOF)

| Kelompok fitur | Algoritma | AUC OOF | AUC uji (IK 95%) | Sens | Spes |
|---|---|---|---|---|---|
| **Inti, nilai terakhir** | **Logistic Regression (dipakai aplikasi)** | **0,707** | **0,773 (0,670–0,870)** | 0,828 | 0,402 |
| Lengkap, nilai terakhir | Logistic Regression | 0,707 | 0,763 (0,653–0,867) | 0,828 | 0,360 |
| Lengkap, nilai dan delta | Logistic Regression | 0,699 | 0,770 (0,674–0,866) | 0,931 | 0,340 |
| Inti, nilai dan delta | Logistic Regression | 0,687 | 0,768 (0,660–0,867) | 0,828 | 0,348 |
| Inti, nilai dan delta | MLP | 0,680 | 0,612 (0,501–0,735) | 0,586 | 0,701 |

Hanya 29 kasus diabetes di data uji, sehingga interval kepercayaannya lebar. Spesifisitas 0,40 berarti, untuk
menangkap 24 dari 29 kasus, 378 dari 621 peserta ikut ditandai berisiko.

Semua angka di folder `hasil/` dihasilkan di Windows dengan versi pustaka di `requirements.txt`. Hasil XGBoost
dapat sedikit berbeda (hingga sekitar 0,02 AUC) bila dijalankan di sistem operasi lain (misalnya Linux atau Google
Colab) atau dengan versi `xgboost` lain. Hasil Logistic Regression dan Random Forest, termasuk model yang dipakai
aplikasi, tidak berubah.

**Rata-rata atau selisih?** Kelompok "nilai dan delta" berisi dua jenis tambahan sekaligus. Untuk memisahkannya,
`ml/pisah_rata_delta.py` menghitung AUC OOF hipertensi untuk tiap jenis (hasil: `hasil/8_pisah_rata_delta.csv`):

| Kelompok fitur | LR | RF | XGBoost | Rata-rata kenaikan |
|---|---|---|---|---|
| A. Inti saja | 0,807 | 0,792 | 0,789 | acuan |
| B. Inti + rata-rata saja | 0,827 | 0,828 | 0,816 | +0,028 |
| C. Inti + delta saja | 0,825 | 0,818 | 0,802 | +0,019 |
| D. Inti + keduanya | 0,825 | 0,827 | 0,810 | +0,025 |

Rata-rata dua kunjungan menyumbang lebih besar daripada selisihnya.

### 8.3 Pilihan ambang (model terbaik tiap luaran, data uji)

| Luaran | Target sens | Sens uji | Spes uji | Ditandai berisiko | Kasus terlewat | Alarm palsu per 100 pasien |
|---|---|---|---|---|---|---|
| Hipertensi | 0,80 | 0,702 | 0,712 | 133 dari 341 | 25 | 21,7 |
| Hipertensi | 0,85 | 0,762 | 0,650 | 154 dari 341 | 20 | 26,4 |
| Hipertensi | 0,90 | 0,821 | 0,568 | 180 dari 341 | 15 | 32,6 |
| Diabetes | 0,80 | 0,793 | 0,481 | 330 dari 621 | 6 | 49,4 |
| Diabetes | 0,85 | 0,828 | 0,402 | 378 dari 621 | 5 | 57,0 |
| Diabetes | 0,90 | 0,931 | 0,311 | 435 dari 621 | 2 | 65,7 |

### 8.4 Analisis per kelompok (ambang sensitivitas 85%)

| Luaran | Kelompok | Pasien | Kasus | Sensitivitas | Spesifisitas |
|---|---|---|---|---|---|
| Hipertensi | Laki-laki | 143 | 32 | 0,875 | 0,676 |
| Hipertensi | Perempuan | 198 | 52 | 0,692 | 0,630 |
| Hipertensi | Usia < 50 | 144 | 30 | 0,700 | 0,667 |
| Hipertensi | Usia ≥ 50 | 197 | 54 | 0,796 | 0,636 |
| Diabetes | Laki-laki | 265 | 12 | 0,833 | 0,344 |
| Diabetes | Perempuan | 356 | 17 | 0,824 | 0,445 |
| Diabetes | Usia < 50 | 204 | 6 | 0,667 | 0,672 |
| Diabetes | Usia ≥ 50 | 417 | 23 | 0,870 | 0,266 |

Model hipertensi lebih sering melewatkan kasus pada perempuan (sensitivitas 0,692 dibanding 0,875 pada
laki-laki). Hal ini perlu diperhatikan saat skor dipakai.

### 8.5 Faktor paling berpengaruh (SHAP)

| Hipertensi (Random Forest, fitur delta) | Diabetes (Logistic Regression) |
|---|---|
| 1. MEAN_SYSBP | 1. GLUCOSE |
| 2. SYSBP | 2. BMI |
| 3. MAP | 3. CURSMOKE |
| 4. PULSE_PRESS | 4. AGE |
| 5. MEAN_DIABP | 5. PULSE_PRESS |

<p>
<img src="hasil/6_shap_hipertensi.png" width="48%" alt="Grafik SHAP model hipertensi" />
<img src="hasil/6_shap_diabetes.png" width="48%" alt="Grafik SHAP model diabetes" />
</p>

### 8.6 Kalibrasi model prototipe

Brier score mengukur rata-rata kuadrat selisih antara peluang yang diprediksi dan kejadian sebenarnya
(0 = sempurna; makin kecil makin baik).

| Luaran | Brier sebelum | Brier sesudah | AUC sesudah | Rata-rata prediksi | Proporsi kasus nyata |
|---|---|---|---|---|---|
| Hipertensi | 0,1879 | 0,1475 | 0,782 | 0,246 | 0,246 |
| Diabetes | 0,2004 | 0,0406 | 0,771 | 0,046 | 0,047 |

Sebelum kalibrasi, `class_weight="balanced"` membuat peluang diabetes rata-rata jauh di atas 4,7%. Sesudah
kalibrasi, rata-rata prediksi sama dengan proporsi kasus nyata, sehingga angka persen di aplikasi bisa dibaca
langsung sebagai risiko.

<img src="hasil/7_kurva_kalibrasi.png" width="80%" alt="Kurva kalibrasi sebelum dan sesudah" />

---

## 9. Dari model ke aplikasi

**Kenapa model prototipe bukan model dengan AUC tertinggi.** Untuk hipertensi, Random Forest dengan fitur
delta sedikit lebih tinggi (AUC OOF 0,827 dibanding 0,807). Fitur delta di data latih berarti perubahan
selama ±6 tahun, sedangkan di poli kunjungan berjarak mingguan atau bulanan, sehingga makna "delta"-nya
berbeda. Aplikasi memakai **Logistic Regression dengan 9 fitur nilai terakhir** untuk kedua luaran, karena:

- semua fiturnya diukur di setiap kunjungan;
- AUC uji setara (0,782 dibanding 0,785, interval kepercayaannya tumpang tindih);
- rumusnya bisa dihitung persis di browser dan alasan skornya mudah dijelaskan.

**Cara skor dihitung di aplikasi:**

1. Tekanan darah tiap kunjungan = rata-rata dua pengukuran.
2. SYSBP, DIABP, BMI, dan GLUCOSE = rata-rata **3 kunjungan terakhir** yang punya tekanan darah.
3. Peluang = rata-rata 5 model terkalibrasi:
   p = rata-rata dari 1 ÷ [1 + e^(a × z + b)], dengan z = skor logistic regression tiap lipatan dan a, b =
   parameter kalibrasi sigmoid lipatan itu.
4. Kategori:

| Kategori di aplikasi | Hipertensi | Diabetes | Dasar ambang |
|---|---|---|---|
| Prioritas skrining | peluang ≥ 15,7% | peluang ≥ 3,1% | sensitivitas 85% (OOF) |
| Pantau | ≥ 8,0% | ≥ 2,1% | sensitivitas 95% (OOF) |
| Risiko rendah | di bawahnya | di bawahnya | |

5. Alasan skor = kontribusi SHAP linear tiap fitur, ditampilkan sebagai kalimat (mis. "Menaikkan risiko:
   tekanan sistolik 138 mmHg dan merokok").

Skor **tidak** dihitung untuk pasien < 18 tahun atau yang sudah terdiagnosis penyakit tersebut. Untuk usia di
luar 35–80 tahun (rentang data latih) muncul catatan agar skor dibaca hati-hati.

Kesetaraan dengan Python sudah diuji: peluang dari `web/src/lib/cdss/risiko.ts` sama dengan
`predict_proba` scikit-learn, termasuk saat gula darah kosong (selisih maksimum ≈ 10⁻¹⁶).

---

## 10. Basis pengetahuan obat

`obat.py` berisi daftar obat hipertensi dan diabetes untuk dewasa dan anak, dosis, batas maksimal, kondisi yang
harus dihindari, dan sumbernya (pedoman PERHI, PERKENI, AAP, ISPAD). Aturannya:

- Rekomendasi hanya muncul untuk diagnosis yang **sudah ditegakkan dokter** (ICD-10 I10–I15, E10–E14, atau
  riwayat), bukan dari skor model.
- Obat yang bertentangan dengan alergi atau kondisi penyerta (mis. hamil, gangguan ginjal, asma) dikeluarkan
  dari rekomendasi beserta alasannya.
- Dosis anak dihitung dari berat badan dengan batas atas.
- Peringatan bila ACE-inhibitor dan ARB diresepkan bersamaan.

Versi web memakai data yang sama (`ml/ekspor_obat.py` → `obat.json`). Hasil pemilihan obat dan dosis anak di
TypeScript sudah dibandingkan dengan `obat.py` pada 16 skenario pemilihan dan 24 skenario dosis, tanpa
perbedaan.

---

## 11. Kesesuaian dengan Permenkes 24/2022

| Ketentuan rekam medis elektronik | Penerapan |
|---|---|
| Isi minimum: identitas, pemeriksaan, diagnosis, pengobatan, rencana tindak lanjut, nama & tanda tangan tenaga kesehatan | Form SOAP + tanda tangan dengan nama dan waktu |
| Data pendaftaran: No. RM, nama, NIK | No. RM otomatis, NIK 16 digit |
| Koreksi maksimal 2×24 jam setelah ditandatangani | Dipaksa trigger basis data (`supabase/schema.sql`) |
| Kerahasiaan & hak akses (Pasal 29–30: hak melihat, input, dan perbaikan data) | Login Supabase; Row Level Security: semua dokter melihat, hanya dokter pemeriksa yang mengisi, mengubah, dan menandatangani (`supabase/hak_akses.sql`); jejak audit otomatis (`log_audit`) |
| Retensi minimal 25 tahun | Rekam medis tidak bisa dihapus; diagnosis/resep hanya bisa dihapus sebelum tanda tangan |
| Interoperabilitas dengan platform pemerintah (SATUSEHAT) | Jembatan FHIR R4 mode simulator (`web/src/app/api/satusehat/`) |

---

## 12. Keterbatasan

- **Populasi berbeda.** Framingham adalah kohort Amerika Serikat yang dimulai 1948, mayoritas berkulit putih.
  Hasilnya bisa berbeda pada pasien Indonesia; batas IMT orang Asia juga lebih rendah.
- **Jarak waktu.** Data latih berjarak ±6 tahun antarperiode, sedangkan aplikasi memakai kunjungan berjarak
  pendek. Skor berarti risiko ±6 tahun ke depan, bukan risiko dalam waktu dekat.
- **Diabetes.** Hanya 146 kasus, gula darah yang tersedia adalah gula sewaktu (tanpa HbA1c), dan spesifisitas
  rendah (0,40). Skor diabetes lebih tepat dipakai sebagai informasi pendamping, bukan peringatan otomatis.
- **Kesetaraan.** Sensitivitas model hipertensi lebih rendah pada perempuan.
- **Dataset ajar.** Data sudah dimodifikasi penyedia untuk kerahasiaan peserta.
- **Prototipe.** Data pasien adalah simulasi, dan di mode demo kata sandi tidak diperiksa.
- **Pendaftaran akun terbuka.** Siapa pun yang membuka web bisa mendaftar sebagai dokter. Di fasyankes sungguhan,
  akun baru perlu disetujui admin dan peran (dokter, perawat, pendaftaran) perlu dibedakan.

Langkah lanjutan yang disarankan: validasi eksternal dengan data Indonesia (mis. Indonesian Family Life Survey
atau data puskesmas dengan izin etik) dan uji kegunaan dengan dokter.

## 13. Lisensi dan sitasi

Kode dirilis dengan lisensi **MIT** (lihat [`LICENSE`](LICENSE)). Dataset Framingham tidak termasuk dalam lisensi
ini dan tunduk pada ketentuan penyedianya.

Cara mengutip proyek ini:

> Wijaya, A. R., Hudariyanti, N. A. N., Habibah, S. A. N., & Musyafak, M. Z. (2026). *CDSS peringatan dini
> hipertensi dan diabetes berbasis data lintas kunjungan* [Kode sumber]. Mata kuliah Pembelajaran Mesin untuk
> Data Medis, Teknologi Kedokteran, Institut Teknologi Sepuluh Nopember. https://github.com/nasywabiil2330-boop/cdss-hipertensi-diabetes

Dataset yang dipakai:

> National Heart, Lung, and Blood Institute. *Framingham Heart Study teaching dataset (longitudinal)*. Diakses
> melalui paket R riskCommunicator.

