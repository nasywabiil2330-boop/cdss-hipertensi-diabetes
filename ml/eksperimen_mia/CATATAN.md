# Catatan eksperimen Mia

Berkas: `cbcb.ipynb` (dijalankan di Google Colab). Semua angka di catatan ini diambil dari output yang
tersimpan di notebook tersebut.

## Lingkungan

Google Colab, dengan pustaka: pandas 2.2.3, numpy 2.4.6, scikit-learn 1.6.1, xgboost 3.4.1, shap 0.54.1,
matplotlib 3.10.0, joblib 1.6.0. Data `.rda` dibaca dengan `pyreadr`.

## Data

Framingham Heart Study teaching dataset (longitudinal), berkas `framingham.rda` (paket R `riskCommunicator`).

| Hasil pemeriksaan | Nilai |
|---|---|
| Ukuran | 11.627 baris × 39 kolom |
| Peserta unik | 4.434 |
| Peserta per periode | P1: 4.434 · P2: 3.930 · P3: 3.263 |
| Peserta dengan ketiga periode | 3.206 |
| Selang P1 → P2 | median 6,0 tahun (4,7–7,0) |
| Data hilang GLUCOSE (P1/P2/P3) | 9,0% / 12,2% / 17,2% |
| Peserta dengan `HYPERTEN` berubah antarperiode | 0 (jadi tidak dipakai sebagai label) |
| Peserta dengan `PREVHYP` berubah antarperiode | 1.201 |

## Langkah (7 tahap, satu sel per tahap)

1. **Eksplorasi & kohort.** Data hilang, nilai ekstrem, bukti `HYPERTEN` tidak bisa jadi label, ubah ke format
   lebar, bentuk kohort. Hipertensi: 1.703 peserta, 420 kasus baru (24,7%). Diabetes: 3.101 peserta, 146 kasus
   baru (4,7%).
2. **Rekayasa fitur** dari P1 & P2 saja (nilai terakhir, PULSE_PRESS, MAP, DELTA_x, MEAN_SYSBP/DIABP).
   4 kelompok fitur: 9, 15, 13, 21 fitur. Cek kebocoran: tidak ada kolom P3/TIME/HYPERTEN.
3. **Pembagian data** 80/20 berstrata (`random_state = 42`). Hipertensi 1.362 latih / 341 uji;
   diabetes 2.480 / 621. Imputasi median di pipeline. `scale_pos_weight` XGBoost: 3,05 (HT), 20,20 (DM).
4. **16 kombinasi per luaran** (LR, RF, XGBoost, MLP × 4 kelompok fitur), AUC OOF 5 lipatan, ambang
   sensitivitas 85% dari OOF, evaluasi sekali di data uji dengan IK 95% (1.000 *bootstrap*).
5. **Model terpilih** (AUC OOF tertinggi), tabel pilihan ambang (target 0,80/0,85/0,90), analisis per kelompok.
6. **SHAP** + contoh kalimat alasan berbahasa Indonesia.
7. **Kalibrasi** sigmoid 5 lipatan untuk kelompok "Inti, nilai terakhir", ambang kategori, simpan
   `model_cdss.joblib`.

## Hasil utama

**Model terpilih per luaran (AUC OOF tertinggi):**

| Luaran | Model | AUC OOF | AUC uji (IK 95%) | Sens | Spes |
|---|---|---|---|---|---|
| Hipertensi | Random Forest, Lengkap nilai dan delta | 0,827 | 0,789 (0,734–0,841) | 0,774 | 0,646 |
| Diabetes | Logistic Regression, Inti nilai terakhir | 0,707 | 0,773 (0,670–0,870) | 0,828 | 0,402 |

**Model prototipe (LR, Inti nilai terakhir):**

| Luaran | AUC OOF | AUC uji | Brier sebelum → sesudah kalibrasi | Rata-rata prediksi vs kasus nyata | Ambang sedang / tinggi |
|---|---|---|---|---|---|
| Hipertensi | 0,807 | 0,782 | 0,1879 → 0,1475 | 0,246 vs 0,246 | 0,080 / 0,157 |
| Diabetes | 0,707 | 0,773 | 0,2004 → 0,0406 | 0,046 vs 0,047 | 0,021 / 0,031 |

**SHAP teratas:** hipertensi (RF): MEAN_SYSBP, SYSBP, MAP, PULSE_PRESS, MEAN_DIABP. Diabetes (LR): GLUCOSE,
BMI, CURSMOKE, AGE, PULSE_PRESS.

**Per kelompok (ambang 85%):** sensitivitas hipertensi laki-laki 0,906 vs perempuan 0,692; diabetes usia < 50
tahun 0,667 vs ≥ 50 tahun 0,870.

## Perbedaan dengan `latih_model.py` / README

Alurnya sama (tahap 1–7, pengaturan algoritma dan `random_state` sama). Bedanya:

- **Sumber data:** notebook membaca `framingham.rda` langsung dengan `pyreadr`; `latih_model.py` memakai
  `frmgham2.csv` hasil konversi. Angka kohort dan data hilang identik.
- **Bentuk:** notebook dijalankan per sel di Colab dan menyimpan berkas antara (`kohort_*.csv`,
  `fitur_*.csv`, `idx_*.csv`).
- **Hasil identik dengan README:** semua Logistic Regression, seluruh model diabetes, kalibrasi, dan ambang
  kategori (15,7% / 8,0% HT; 3,1% / 2,1% DM).
- **Hasil berbeda sedikit untuk Random Forest dan XGBoost hipertensi**, kemungkinan karena versi pustaka:

| Kombinasi hipertensi | README (AUC OOF / uji / sens / spes) | Notebook Mia |
|---|---|---|
| RF, Inti nilai dan delta | 0,827 / 0,785 / 0,762 / 0,650 | 0,826 / 0,778 / 0,762 / 0,661 |
| RF, Lengkap nilai dan delta | 0,827 / 0,787 / 0,762 / 0,661 | 0,827 / 0,789 / 0,774 / 0,646 |
| XGBoost, Inti nilai dan delta | 0,810 / 0,778 / 0,798 / 0,584 | 0,811 / 0,784 / 0,810 / 0,584 |

  Akibatnya model hipertensi "terbaik" di notebook adalah RF *Lengkap* nilai dan delta (README: RF *Inti*
  nilai dan delta), sehingga tabel pilihan ambang dan per kelompok hipertensi juga sedikit beda (mis. target
  sens 0,85: sens uji 0,774, spes 0,646, 156 dari 341 ditandai). Model aplikasi (LR) tidak terpengaruh.
