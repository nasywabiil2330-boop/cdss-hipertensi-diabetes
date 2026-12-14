# Model Card · CDSS Hipertensi & Diabetes

Ringkasan model yang dipakai aplikasi CDSS (versi 1 Streamlit dan versi 2 web). Semua angka diambil dari
`README.md` bagian 6–9 dan folder `hasil/`; sumbernya ditulis di tiap bagian.

> **Status:** prototipe akademik, MK Advanced Machine Learning, Teknologi Kedokteran FKK ITS.
> Belum divalidasi pada pasien Indonesia. **Bukan alat diagnosis.**

## 1. Ringkasan

| | |
|---|---|
| Nama berkas | `model_cdss.joblib` (versi web: `web/src/lib/cdss/model_cdss.json`) |
| Tugas | Klasifikasi biner: risiko **hipertensi baru** dan **diabetes baru** dalam ±6 tahun |
| Algoritma | Logistic Regression (`class_weight="balanced"`), 9 fitur nilai terakhir, satu model per luaran |
| Kalibrasi | `CalibratedClassifierCV` sigmoid, 5 lipatan; peluang = rata-rata 5 model terkalibrasi |
| Kode pelatihan | `latih_model.py` (`random_state = 42`) |
| Pengguna | Dokter di poli rawat jalan, sebagai pendamping keputusan |

## 2. Tujuan dan penggunaan

**Untuk:** membantu dokter menandai pasien dewasa yang perlu skrining hipertensi/diabetes lebih awal.
Dokter tetap yang memutuskan; saran bisa diterima atau diabaikan dan pilihannya tercatat.

**Tidak disarankan untuk:**
- menegakkan diagnosis atau memilih obat (rekomendasi obat hanya muncul setelah diagnosis dokter);
- pasien < 18 tahun atau yang sudah terdiagnosis penyakit tersebut (skor tidak dihitung);
- usia di luar 35–80 tahun tanpa kehati-hatian (di luar rentang data latih; aplikasi memberi catatan);
- memprediksi risiko jangka pendek (skor berarti risiko ±6 tahun ke depan);
- keputusan klinis nyata sebelum validasi eksternal pada data Indonesia.

## 3. Data latih

*Sumber: README bagian 6, `hasil/1_data_hilang.csv`.*

Framingham Heart Study teaching dataset (longitudinal), `frmgham2.csv`, dari paket R `riskCommunicator`
(versi ajar NHLBI/BioLINCC). 11.627 baris, 39 kolom, 4.434 peserta, 3 periode pemeriksaan (jarak P1→P2 median
6,0 tahun). 3.206 peserta punya ketiga periode. Data hilang terbanyak: GLUCOSE (9,0% / 12,2% / 17,2% di P1/P2/P3).

**Kohort dan label** (hanya penyakit baru):

| Luaran | Syarat masuk | Label (P3) | Peserta | Kasus baru |
|---|---|---|---|---|
| Hipertensi | 3 periode, `PREVHYP = 0` di P1 & P2 | `PREVHYP` | 1.703 | 420 (24,7%) |
| Diabetes | 3 periode, `DIABETES = 0` di P1 & P2 | `DIABETES` | 3.101 | 146 (4,7%) |

Pencegahan kebocoran data: fitur hanya dari P1 & P2, kolom `HYPERTEN` dan `TIME*` tidak dipakai.

## 4. Fitur

*Sumber: README bagian 7.1.*

Model aplikasi memakai 9 fitur nilai terakhir: SEX, AGE, CURSMOKE, SYSBP, DIABP, BMI, GLUCOSE, PULSE_PRESS
(SYSBP − DIABP), MAP (DIABP + (SYSBP − DIABP) ÷ 3). Di aplikasi, SYSBP, DIABP, BMI, dan GLUCOSE = rata-rata
3 kunjungan terakhir yang punya tekanan darah (TD tiap kunjungan = rata-rata 2 pengukuran).

## 5. Cara evaluasi

*Sumber: README bagian 7.2–7.3.*

- Data dibagi 80% latih / 20% uji, bertingkat. Hipertensi 1.362 / 341; diabetes 2.480 / 621.
- Dibandingkan 16 kombinasi per luaran: 4 algoritma (LR, Random Forest, XGBoost, MLP) × 4 kelompok fitur.
- Pemilihan model dengan AUC *out-of-fold* (validasi silang 5 lipatan di data latih); data uji tidak dipakai
  untuk memilih.
- Ambang dipilih dari prediksi OOF agar sensitivitas ≥ 85%.
- Data uji dipakai sekali: AUC, sensitivitas, spesifisitas, F1, IK 95% dari 1.000 *bootstrap*.
- Tambahan: analisis per jenis kelamin & usia, SHAP, kalibrasi (Brier score).

## 6. Hasil

*Sumber: README bagian 8, `hasil/4_hasil_16_kombinasi.csv`, `hasil/5_*.csv`, `hasil/6_*.csv`.*

**Model aplikasi (LR, 9 fitur nilai terakhir), data uji:**

| Luaran | AUC OOF | AUC uji (IK 95%) | Sensitivitas | Spesifisitas |
|---|---|---|---|---|
| Hipertensi | 0,807 | 0,782 (0,723–0,837) | 0,869 | 0,529 |
| Diabetes | 0,707 | 0,773 (0,670–0,870) | 0,828 | 0,402 |

Pembanding: model hipertensi tertinggi adalah Random Forest dengan fitur delta (AUC OOF 0,827; AUC uji 0,785,
IK 0,728–0,836). IK keempat algoritma tumpang tindih. Untuk diabetes, model aplikasi juga yang tertinggi.

**Faktor paling berpengaruh (SHAP):** hipertensi (RF fitur delta): MEAN_SYSBP, SYSBP, MAP, PULSE_PRESS,
MEAN_DIABP. Diabetes (LR): GLUCOSE, BMI, CURSMOKE, AGE, PULSE_PRESS.

**Per kelompok** (ambang sensitivitas 85%, model terbaik tiap luaran, README 8.4): sensitivitas hipertensi pada
perempuan 0,692 vs laki-laki 0,875; diabetes usia < 50 tahun 0,667 vs ≥ 50 tahun 0,870.

## 7. Kalibrasi dan kategori risiko

*Sumber: README bagian 8.6 dan 9.*

| Luaran | Brier sebelum | Brier sesudah | AUC sesudah | Rata-rata prediksi | Proporsi kasus nyata |
|---|---|---|---|---|---|
| Hipertensi | 0,1879 | 0,1475 | 0,782 | 0,246 | 0,246 |
| Diabetes | 0,2004 | 0,0406 | 0,771 | 0,046 | 0,047 |

| Kategori | Hipertensi | Diabetes | Dasar ambang |
|---|---|---|---|
| Prioritas skrining | ≥ 15,7% | ≥ 3,1% | sensitivitas 85% (OOF) |
| Pantau | ≥ 8,0% | ≥ 2,1% | sensitivitas 95% (OOF) |
| Risiko rendah | di bawahnya | di bawahnya | |

Alasan skor di aplikasi = kontribusi SHAP linear tiap fitur, ditulis sebagai kalimat. Hasil di browser
(`risiko.ts`) sama dengan `predict_proba` scikit-learn (selisih ≈ 10⁻¹⁶).

## 8. Kenapa LR, bukan model dengan AUC tertinggi

*Sumber: README bagian 9.* Fitur delta di data latih berarti perubahan selama ±6 tahun, sedangkan di poli
kunjungan berjarak mingguan/bulanan. LR 9 fitur dipakai karena semua fiturnya diukur tiap kunjungan, AUC uji
setara (0,782 vs 0,785, IK tumpang tindih), dan rumusnya bisa dihitung persis di browser serta mudah dijelaskan.

## 9. Batasan

*Sumber: README bagian 12.*

- **Populasi berbeda:** kohort Amerika Serikat sejak 1948, mayoritas berkulit putih; batas IMT orang Asia lebih rendah.
- **Jarak waktu:** data latih berjarak ±6 tahun, aplikasi memakai kunjungan berjarak pendek.
- **Diabetes:** hanya 146 kasus (29 di data uji, IK lebar), gula darah sewaktu tanpa HbA1c, spesifisitas 0,40
  (378 dari 621 peserta uji ditandai berisiko). Lebih tepat sebagai informasi pendamping.
- **Kesetaraan:** sensitivitas hipertensi lebih rendah pada perempuan.
- **Dataset ajar:** sudah dimodifikasi penyedia demi kerahasiaan, tidak untuk kesimpulan klinis.
- **Reprodusibilitas:** hasil Random Forest dan XGBoost bisa berbeda sedikit (±0,02 AUC) antar lingkungan
  (lihat `ml/eksperimen_mia/CATATAN.md`); versi pustaka dikunci di `requirements.txt`. Hasil LR, termasuk
  model aplikasi, identik saat dijalankan ulang.

**Langkah lanjutan:** validasi eksternal dengan data Indonesia (mis. IFLS atau data puskesmas dengan izin etik)
dan uji kegunaan dengan dokter.
