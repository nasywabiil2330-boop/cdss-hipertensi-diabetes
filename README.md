# Prototype CDSS Hipertensi dan Diabetes (versi VS Code, tanpa Colab)

> **Tim:** pembagian tugas dan versi 2 (SIMRS web, Next.js + Supabase) ada di [`TUGAS_TIM.md`](TUGAS_TIM.md).


Isi folder:
- `latih_model.py`: tahap 1-7 dalam satu script (dataset -> model_cdss.joblib + tabel/grafik laporan)
- `app.py`: aplikasi Streamlit (tahap 8, fitur 1-8)
- `requirements.txt`: daftar pustaka
- `frmgham2.csv`: **belum ada**, salin dataset Framingham kamu ke folder ini

## Langkah 1. Siapkan folder
1. Ekstrak zip, lalu salin `frmgham2.csv` ke folder ini (sejajar dengan `app.py`).
   Kalau nama berkasnya beda, ubah `NAMA_DATASET` di baris atas `latih_model.py`.
2. Di VS Code: File > Open Folder > pilih folder `cdss_prototype`.
3. Buka terminal: Terminal > New Terminal.

## Langkah 2. Virtual environment dan install (sekali saja)
Windows:
    python -m venv .venv
    .venv\Scripts\activate
    pip install -r requirements.txt

macOS / Linux:
    python3 -m venv .venv
    source .venv/bin/activate
    pip install -r requirements.txt

Kalau Windows menolak `activate` (error execution policy), jalankan sekali:
    Set-ExecutionPolicy -Scope CurrentUser RemoteSigned

## Langkah 3. Latih model (tahap 1-7)
    python latih_model.py

Butuh beberapa menit (paling lama di tahap 4). Hasil:
- `model_cdss.joblib` -> dipakai aplikasi
- folder `hasil/` -> tabel CSV dan grafik PNG untuk laporan

## Langkah 4. Jalankan aplikasi (tahap 8)
    streamlit run app.py

Browser terbuka di http://localhost:8501. Berhenti: Ctrl + C.
Lain kali cukup: aktifkan .venv, lalu `streamlit run app.py` (tidak perlu latih ulang).

## Yang wajib diisi sebelum validasi dokter
- `DOSIS_ANAK` di atas `app.py`: angka dari formularium/pedoman resmi.
- Semua angka di bagian `KONFIGURASI` di `app.py`: konfirmasi ke dokter mitra.
