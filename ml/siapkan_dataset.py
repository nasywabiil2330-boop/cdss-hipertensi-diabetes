"""
Siapkan dan periksa dataset Framingham (frmgham2.csv).

Dataset tidak disimpan di repositori. Cara memperolehnya ada di data/README.md.

Pemakaian (dari folder utama repositori):
    python ml/siapkan_dataset.py framingham.rda   # ubah berkas .rda dari paket R riskCommunicator menjadi frmgham2.csv
    python ml/siapkan_dataset.py                  # hanya memeriksa frmgham2.csv yang sudah ada

Pemeriksaan mencocokkan jumlah baris, nama kolom, jumlah peserta, jumlah nilai, dan jumlah data hilang
per kolom dengan dataset yang dipakai untuk semua angka di laporan.
"""
import math
import os
import sys

import pandas as pd

AKAR = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
TUJUAN = os.path.join(AKAR, "frmgham2.csv")

BARIS = 11627
PESERTA = 4434
KOLOM = ["RANDID", "SEX", "TOTCHOL", "AGE", "SYSBP", "DIABP", "CURSMOKE", "CIGPDAY", "BMI", "DIABETES", "BPMEDS", "HEARTRTE", "GLUCOSE", "educ", "PREVCHD", "PREVAP", "PREVMI", "PREVSTRK", "PREVHYP", "TIME", "PERIOD", "HDLC", "LDLC", "DEATH", "ANGINA", "HOSPMI", "MI_FCHD", "ANYCHD", "STROKE", "CVD", "HYPERTEN", "TIMEAP", "TIMEMI", "TIMEMIFC", "TIMECHD", "TIMESTRK", "TIMECVD", "TIMEDTH", "TIMEHYP"]
JUMLAH = {"RANDID": 58190122637.0, "SEX": 18232.0, "TOTCHOL": 2705360.0, "AGE": 637076.0, "SYSBP": 1585040.5, "DIABP": 965480.0, "CURSMOKE": 5029.0, "CIGPDAY": 95275.0, "BMI": 299530.31, "DIABETES": 530.0, "BPMEDS": 944.0, "HEARTRTE": 892278.0, "GLUCOSE": 856980.0, "educ": 22553.0, "PREVCHD": 842.0, "PREVAP": 627.0, "PREVMI": 374.0, "PREVSTRK": 152.0, "PREVHYP": 5344.0, "TIME": 22754265.0, "PERIOD": 22083.0, "HDLC": 149427.0, "LDLC": 533989.0, "DEATH": 3527.0, "ANGINA": 1902.0, "HOSPMI": 1154.0, "MI_FCHD": 1788.0, "ANYCHD": 3158.0, "STROKE": 1061.0, "CVD": 2899.0, "HYPERTEN": 8642.0, "TIMEAP": 84197582.0, "TIMEMI": 88293656.0, "TIMEMIFC": 87702888.0, "TIMECHD": 81483802.0, "TIMESTRK": 89073052.0, "TIMECVD": 83320047.0, "TIMEDTH": 91319655.0, "TIMEHYP": 41845066.0}
KOSONG = {"RANDID": 0, "SEX": 0, "TOTCHOL": 409, "AGE": 0, "SYSBP": 0, "DIABP": 0, "CURSMOKE": 0, "CIGPDAY": 79, "BMI": 52, "DIABETES": 0, "BPMEDS": 593, "HEARTRTE": 6, "GLUCOSE": 1440, "educ": 295, "PREVCHD": 0, "PREVAP": 0, "PREVMI": 0, "PREVSTRK": 0, "PREVHYP": 0, "TIME": 0, "PERIOD": 0, "HDLC": 8600, "LDLC": 8601, "DEATH": 0, "ANGINA": 0, "HOSPMI": 0, "MI_FCHD": 0, "ANYCHD": 0, "STROKE": 0, "CVD": 0, "HYPERTEN": 0, "TIMEAP": 0, "TIMEMI": 0, "TIMEMIFC": 0, "TIMECHD": 0, "TIMESTRK": 0, "TIMECVD": 0, "TIMEDTH": 0, "TIMEHYP": 0}


def ubah_rda(berkas):
    import pyreadr  # pip install pyreadr
    df = list(pyreadr.read_r(berkas).values())[0]
    hilang = [k for k in KOLOM if k not in df.columns]
    if hilang:
        sys.exit(f"Kolom tidak ditemukan di {berkas}: {hilang}")
    df[KOLOM].to_csv(TUJUAN, index=False)
    print(f"Tersimpan: {TUJUAN}")


def periksa():
    if not os.path.exists(TUJUAN):
        sys.exit("frmgham2.csv belum ada. Lihat data/README.md.")
    df = pd.read_csv(TUJUAN)
    salah = []
    if len(df) != BARIS:
        salah.append(f"jumlah baris {len(df)}, seharusnya {BARIS}")
    if list(df.columns) != KOLOM:
        salah.append("nama atau urutan kolom berbeda")
    else:
        if df["RANDID"].nunique() != PESERTA:
            salah.append(f"jumlah peserta {df['RANDID'].nunique()}, seharusnya {PESERTA}")
        for k in KOLOM:
            if not math.isclose(float(df[k].sum()), JUMLAH[k], rel_tol=1e-9, abs_tol=1e-3):
                salah.append(f"jumlah nilai kolom {k} berbeda")
            if int(df[k].isna().sum()) != KOSONG[k]:
                salah.append(f"jumlah data hilang kolom {k} berbeda")
    if salah:
        print("Dataset BERBEDA dari yang dipakai di laporan:")
        for s in salah:
            print("  -", s)
        sys.exit(1)
    print(f"Dataset cocok: {BARIS} baris, {len(KOLOM)} kolom, {PESERTA} peserta.")


if __name__ == "__main__":
    if len(sys.argv) > 1:
        ubah_rda(sys.argv[1])
    periksa()
