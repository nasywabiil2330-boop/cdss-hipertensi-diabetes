"""
Ekspor model_cdss.joblib ke JSON agar bisa dihitung di web (TypeScript) tanpa server Python.

Jalankan dari folder utama repo:
    python ml/ekspor_model.py
Hasil: web/src/lib/cdss/model_cdss.json

Isi JSON per luaran (hipertensi, diabetes):
- fitur            : urutan fitur
- median           : nilai pengganti data kosong (SimpleImputer)
- lipatan          : 5 model kalibrasi (CalibratedClassifierCV, sigmoid, cv=5). Tiap lipatan:
                     mean & skala (StandardScaler), koef & intersep (LogisticRegression),
                     a & b (sigmoid). Peluang = rata-rata 1 / (1 + exp(a*logit + b)).
- penjelas         : model dasar untuk alasan skor (SHAP linear):
                     kontribusi_i = koef_i * (z_i - rata_latar_i), z = nilai terstandar.
- ambang, rata_populasi, algoritma
"""
import json
import os
import sys

import joblib
import numpy as np

AKAR = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
TUJUAN = os.path.join(AKAR, "web", "src", "lib", "cdss", "model_cdss.json")


def bagian_pipeline(pipe):
    imp, sk, lr = pipe.named_steps["imputasi"], pipe.named_steps["skala"], pipe.named_steps["model"]
    return imp, sk, lr


def ekspor_luaran(m):
    fitur = list(m["fitur"])
    if m["algoritma"] != "Logistic Regression":
        sys.exit(f"Ekspor JSON hanya mendukung Logistic Regression, bukan {m['algoritma']}.")
    kal = m["model_kalibrasi"]
    if kal.method != "sigmoid":
        sys.exit("Ekspor JSON hanya mendukung kalibrasi sigmoid.")
    lipatan = []
    for cc in kal.calibrated_classifiers_:
        imp, sk, lr = bagian_pipeline(cc.estimator)
        cal = cc.calibrators[0]
        lipatan.append({
            "median": imp.statistics_.tolist(),
            "mean": sk.mean_.tolist(), "skala": sk.scale_.tolist(),
            "koef": lr.coef_[0].tolist(), "intersep": float(lr.intercept_[0]),
            "a": float(cal.a_), "b": float(cal.b_),
        })
    imp, sk, lr = bagian_pipeline(m["model_dasar"])
    latar = m["model_dasar"][:-1].transform(m["X_latar"][fitur])
    rata = float(kal.predict_proba(m["X_latar"][fitur])[:, 1].mean())
    return {
        "algoritma": m["algoritma"], "fitur": fitur,
        "ambang": {k: float(v) for k, v in m["ambang"].items()},
        "rata_populasi": rata,
        "lipatan": lipatan,
        "penjelas": {
            "median": imp.statistics_.tolist(), "mean": sk.mean_.tolist(), "skala": sk.scale_.tolist(),
            "koef": lr.coef_[0].tolist(), "rata_latar": np.asarray(latar).mean(axis=0).tolist(),
        },
    }


def main():
    paket = joblib.load(os.path.join(AKAR, "model_cdss.joblib"))
    hasil = {"versi": 1, "sumber": "model_cdss.joblib (latih_model.py, data Framingham)",
             "luaran": {k: ekspor_luaran(paket[k]) for k in ("hipertensi", "diabetes")}}
    os.makedirs(os.path.dirname(TUJUAN), exist_ok=True)
    with open(TUJUAN, "w", encoding="utf-8") as f:
        json.dump(hasil, f, indent=1)
    print("Tersimpan:", os.path.relpath(TUJUAN, AKAR))


if __name__ == "__main__":
    main()
