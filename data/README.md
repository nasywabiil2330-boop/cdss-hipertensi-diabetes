# Data

Dataset pasien **tidak disimpan** di repositori ini. Ikuti langkah di bawah untuk memperolehnya sebelum
melatih ulang model. Aplikasi (versi 1 dan versi 2) tetap bisa dijalankan tanpa dataset ini karena model
terlatih `model_cdss.joblib` sudah tersedia.

## Sumber

| Hal | Keterangan |
|---|---|
| Nama | Framingham Heart Study, *teaching dataset* (longitudinal) |
| Penyedia | National Heart, Lung, and Blood Institute (NHLBI), melalui BioLINCC |
| Versi yang dipakai | Objek `framingham` dalam paket R **riskCommunicator** (CRAN) |
| Isi | 11.627 baris (satu baris = satu peserta pada satu periode), 39 kolom, 4.434 peserta, 3 periode |
| Izin | Versi ajar untuk keperluan pendidikan; data sudah dianonimkan dan dimodifikasi penyedia untuk kerahasiaan peserta, sehingga hasilnya tidak untuk publikasi ilmiah. Proyek ini memakainya sebagai tugas mata kuliah |

## Cara memperoleh

Hasil akhirnya satu berkas **`frmgham2.csv` di folder utama repositori** (sejajar dengan `latih_model.py`).
Pilih salah satu cara.

**Cara A: dengan R**

```r
install.packages("riskCommunicator")
data(framingham, package = "riskCommunicator")
write.csv(framingham, "frmgham2.csv", row.names = FALSE, na = "")
```

Pindahkan `frmgham2.csv` ke folder utama repositori.

**Cara B: tanpa R**

| No | Langkah |
|---|---|
| 1 | Buka halaman paket riskCommunicator di CRAN, unduh *Package source* (`riskCommunicator_x.y.z.tar.gz`) |
| 2 | Ekstrak, lalu ambil berkas `data/framingham.rda` dan letakkan di folder utama repositori |
| 3 | Dari folder utama repositori: `pip install pyreadr` lalu `python ml/siapkan_dataset.py framingham.rda` |

## Memeriksa dataset

```
python ml/siapkan_dataset.py
```

Skrip ini mencocokkan jumlah baris, nama dan urutan kolom, jumlah peserta, jumlah nilai, serta jumlah data
hilang per kolom dengan dataset yang dipakai untuk semua angka di laporan. Bila keluar
`Dataset cocok: 11627 baris, 39 kolom, 4434 peserta.`, hasil `latih_model.py` akan sama dengan laporan.

## Data simulasi

`data_pasien.csv` dan `data_kunjungan.csv` di folder utama berisi **pasien fiktif** untuk aplikasi versi 1
(Streamlit), bukan data pasien sungguhan. Data simulasi versi 2 dibuat oleh `ml/buat_data_awal.py`.
