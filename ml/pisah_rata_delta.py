"""Tabel 4.6 laporan: pemisahan sumbangan fitur rata-rata dan fitur selisih (delta) pada luaran hipertensi.

Memakai kohort, fitur, pembagian data, model, dan validasi silang yang sama persis dengan latih_model.py
(random_state 42). Yang dibandingkan hanya kelompok fiturnya:
  A. Inti saja             : 9 fitur nilai kunjungan terakhir
  B. Inti + rata-rata saja : A + MEAN_SYSBP, MEAN_DIABP
  C. Inti + delta saja     : A + DELTA_SYSBP, DELTA_DIABP, DELTA_BMI, DELTA_GLUCOSE
  D. Inti + keduanya       : A + B + C (= kelompok "Inti, nilai dan delta" di latih_model.py)
Nilai yang dilaporkan adalah AUC out-of-fold pada data latih (validasi silang 5 lipatan).

Cara menjalankan (dari folder utama repo):
    pip install -r requirements.txt
    python ml/pisah_rata_delta.py
Hasil: hasil/8_pisah_rata_delta.csv
"""
import os
import warnings

import numpy as np
import pandas as pd
from sklearn.ensemble import RandomForestClassifier
from sklearn.impute import SimpleImputer
from sklearn.linear_model import LogisticRegression
from sklearn.metrics import roc_auc_score
from sklearn.model_selection import StratifiedKFold, cross_val_predict, train_test_split
from sklearn.pipeline import Pipeline
from sklearn.preprocessing import StandardScaler
from xgboost import XGBClassifier

warnings.filterwarnings("ignore")
RANDOM_STATE = 42
AKAR = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))

# --- Kohort hipertensi (sama dengan latih_model.py, tahap 1)
df = pd.read_csv(os.path.join(AKAR, "frmgham2.csv"))
fitur_asal = ["TIME", "SEX", "AGE", "SYSBP", "DIABP", "BMI", "HEARTRTE", "GLUCOSE",
              "TOTCHOL", "CURSMOKE", "CIGPDAY", "BPMEDS", "PREVHYP", "DIABETES"]
wide = df.pivot(index="RANDID", columns="PERIOD", values=fitur_asal)
wide.columns = [f"{c}_P{int(p)}" for c, p in wide.columns]
lengkap = wide.dropna(subset=["TIME_P1", "TIME_P2", "TIME_P3"])
sehat = (lengkap["PREVHYP_P1"] == 0) & (lengkap["PREVHYP_P2"] == 0)
k = lengkap[sehat & lengkap["PREVHYP_P3"].notna()].copy()
k["LABEL"] = k["PREVHYP_P3"].astype(int)

# --- Fitur (sama dengan latih_model.py, tahap 2)
d = pd.DataFrame(index=k.index)
for c in ["SEX", "AGE", "CURSMOKE", "SYSBP", "DIABP", "BMI", "GLUCOSE"]:
    d[c] = k[f"{c}_P2"]
d["PULSE_PRESS"] = k["SYSBP_P2"] - k["DIABP_P2"]
d["MAP"] = k["DIABP_P2"] + (k["SYSBP_P2"] - k["DIABP_P2"]) / 3
for c in ["SYSBP", "DIABP", "BMI", "GLUCOSE"]:
    d[f"DELTA_{c}"] = k[f"{c}_P2"] - k[f"{c}_P1"]
d["MEAN_SYSBP"] = (k["SYSBP_P1"] + k["SYSBP_P2"]) / 2
d["MEAN_DIABP"] = (k["DIABP_P1"] + k["DIABP_P2"]) / 2
d["LABEL"] = k["LABEL"]

INTI = ["SEX", "AGE", "CURSMOKE", "SYSBP", "DIABP", "BMI", "GLUCOSE", "PULSE_PRESS", "MAP"]
RATA = ["MEAN_SYSBP", "MEAN_DIABP"]
DELTA = ["DELTA_SYSBP", "DELTA_DIABP", "DELTA_BMI", "DELTA_GLUCOSE"]
KELOMPOK = {"A. Inti saja": INTI,
            "B. Inti + rata-rata saja": INTI + RATA,
            "C. Inti + delta saja": INTI + DELTA,
            "D. Inti + keduanya": INTI + DELTA + RATA}

# --- Pembagian data dan model (sama dengan latih_model.py, tahap 3)
idx_latih, _ = train_test_split(d.index, test_size=0.20, stratify=d["LABEL"], random_state=RANDOM_STATE)
y = d.loc[idx_latih, "LABEL"].values
cv = StratifiedKFold(n_splits=5, shuffle=True, random_state=RANDOM_STATE)


def buat_model(nama):
    imputer = ("imputasi", SimpleImputer(strategy="median"))
    if nama == "Logistic Regression":
        return Pipeline([imputer, ("skala", StandardScaler()),
                         ("model", LogisticRegression(class_weight="balanced", max_iter=2000,
                                                      random_state=RANDOM_STATE))])
    if nama == "Random Forest":
        return Pipeline([imputer, ("model", RandomForestClassifier(
            n_estimators=300, min_samples_leaf=5, class_weight="balanced",
            random_state=RANDOM_STATE, n_jobs=-1))])
    spw = (y == 0).sum() / (y == 1).sum()
    return Pipeline([imputer, ("model", XGBClassifier(
        n_estimators=300, max_depth=3, learning_rate=0.05, subsample=0.8,
        scale_pos_weight=spw, eval_metric="logloss", random_state=RANDOM_STATE, n_jobs=-1))])


ALGO = ["Logistic Regression", "Random Forest", "XGBoost"]
baris = []
for kel, kolom in KELOMPOK.items():
    X = d.loc[idx_latih, kolom]
    r = {"Kelompok fitur": kel}
    for a in ALGO:
        p = cross_val_predict(buat_model(a), X, y, cv=cv, method="predict_proba")[:, 1]
        r[a] = roc_auc_score(y, p)
    baris.append(r)

t = pd.DataFrame(baris).set_index("Kelompok fitur")
acuan = t.loc["A. Inti saja"]
t["Rata-rata kenaikan"] = (t[ALGO] - acuan[ALGO]).mean(axis=1)
t.loc["A. Inti saja", "Rata-rata kenaikan"] = np.nan
os.makedirs(os.path.join(AKAR, "hasil"), exist_ok=True)
t.round(3).to_csv(os.path.join(AKAR, "hasil", "8_pisah_rata_delta.csv"))
print(t.round(3).to_string())
