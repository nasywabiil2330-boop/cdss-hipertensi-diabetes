"""
Tahap 1-7 dalam satu script: dari dataset Framingham sampai model_cdss.joblib.
Jalankan:  python latih_model.py
Butuh: frmgham2.csv di folder yang sama (tidak ada di repo; cara memperolehnya di data/README.md).
Semua tabel dan grafik untuk laporan disimpan di folder hasil/.
"""
import os
import time
import warnings

import joblib
import matplotlib
matplotlib.use("Agg")                      # simpan grafik ke file, tidak membuka jendela
import matplotlib.pyplot as plt
import numpy as np
import pandas as pd
import shap
from sklearn.base import BaseEstimator, ClassifierMixin
from sklearn.calibration import CalibratedClassifierCV, calibration_curve
from sklearn.ensemble import RandomForestClassifier
from sklearn.impute import SimpleImputer
from sklearn.linear_model import LogisticRegression
from sklearn.metrics import brier_score_loss, confusion_matrix, f1_score, roc_auc_score
from sklearn.model_selection import StratifiedKFold, cross_val_predict, train_test_split
from sklearn.neural_network import MLPClassifier
from sklearn.pipeline import Pipeline
from sklearn.preprocessing import StandardScaler
from xgboost import XGBClassifier

warnings.filterwarnings("ignore")
pd.set_option("display.width", 250)
pd.set_option("display.max_columns", 30)

NAMA_DATASET = "frmgham2.csv"
RANDOM_STATE = 42
TARGET_SENS = 0.85
N_BOOT = 1000
OUT = "hasil"
os.makedirs(OUT, exist_ok=True)
MULAI = time.time()


def judul(teks):
    print("\n" + "=" * 80 + f"\n{teks}  [{time.time() - MULAI:.0f} detik]\n" + "=" * 80)


# =============================================================================
# TAHAP 1. Eksplorasi data, kualitas data, pembentukan kohort (3.2 dan 3.3)
# =============================================================================
judul("TAHAP 1. EKSPLORASI DATA DAN KOHORT")
df = pd.read_csv(NAMA_DATASET)
print("Ukuran:", df.shape)
print("Jumlah pasien:", df["RANDID"].nunique())
print(df["PERIOD"].value_counts().sort_index().to_string())

kolom_cek = ["SEX", "AGE", "SYSBP", "DIABP", "BMI", "HEARTRTE", "GLUCOSE",
             "TOTCHOL", "CURSMOKE", "CIGPDAY", "BPMEDS", "PREVHYP", "DIABETES"]
missing = df.groupby("PERIOD")[kolom_cek].apply(lambda g: g.isna().mean() * 100).round(1).T
print("\nPersen data hilang per periode:\n", missing)
missing.to_csv(f"{OUT}/1_data_hilang.csv")

desk = df[["SYSBP", "DIABP", "BMI", "GLUCOSE", "TOTCHOL", "HEARTRTE"]].describe().round(1)
print("\nDistribusi:\n", desk)
desk.to_csv(f"{OUT}/1_distribusi.csv")

print("\nPasien dengan HYPERTEN berubah antar periode:",
      (df.groupby("RANDID")["HYPERTEN"].nunique() > 1).sum())
print("Pasien dengan PREVHYP berubah antar periode:",
      (df.groupby("RANDID")["PREVHYP"].nunique() > 1).sum())

fitur_asal = ["TIME", "SEX", "AGE", "SYSBP", "DIABP", "BMI", "HEARTRTE", "GLUCOSE",
              "TOTCHOL", "CURSMOKE", "CIGPDAY", "BPMEDS", "PREVHYP", "DIABETES"]
wide = df.pivot(index="RANDID", columns="PERIOD", values=fitur_asal)
wide.columns = [f"{c}_P{int(p)}" for c, p in wide.columns]
lengkap = wide.dropna(subset=["TIME_P1", "TIME_P2", "TIME_P3"])
print("\nPasien dengan ketiga periode:", len(lengkap))


def buat_kohort(d, kol):
    sehat = (d[f"{kol}_P1"] == 0) & (d[f"{kol}_P2"] == 0)
    k = d[sehat & d[f"{kol}_P3"].notna()].copy()
    k["LABEL"] = k[f"{kol}_P3"].astype(int)
    return k


kohort = {"hipertensi": buat_kohort(lengkap, "PREVHYP"),
          "diabetes": buat_kohort(lengkap, "DIABETES")}
for nama, k in kohort.items():
    print(f"{nama}: {len(k)} pasien, {k['LABEL'].sum()} kasus baru, {k['LABEL'].mean() * 100:.1f} persen")

selang = (lengkap["TIME_P2"] - lengkap["TIME_P1"]) / 365.25
print(f"Selang P1-P2: median {selang.median():.1f} th, rentang {selang.min():.1f}-{selang.max():.1f} th")

# =============================================================================
# TAHAP 2. Rekayasa fitur (3.4)
# =============================================================================
judul("TAHAP 2. REKAYASA FITUR")


def buat_fitur(d):
    f = pd.DataFrame(index=d.index)
    for c in ["SEX", "AGE", "CURSMOKE", "SYSBP", "DIABP", "BMI", "GLUCOSE",
              "TOTCHOL", "HEARTRTE", "CIGPDAY", "BPMEDS"]:
        f[c] = d[f"{c}_P2"]
    f["PULSE_PRESS"] = d["SYSBP_P2"] - d["DIABP_P2"]
    f["MAP"] = d["DIABP_P2"] + (d["SYSBP_P2"] - d["DIABP_P2"]) / 3
    for c in ["SYSBP", "DIABP", "BMI", "GLUCOSE", "TOTCHOL", "HEARTRTE"]:
        f[f"DELTA_{c}"] = d[f"{c}_P2"] - d[f"{c}_P1"]
    f["MEAN_SYSBP"] = (d["SYSBP_P1"] + d["SYSBP_P2"]) / 2
    f["MEAN_DIABP"] = (d["DIABP_P1"] + d["DIABP_P2"]) / 2
    f["LABEL"] = d["LABEL"]
    return f


INTI_TERAKHIR = ["SEX", "AGE", "CURSMOKE", "SYSBP", "DIABP", "BMI", "GLUCOSE", "PULSE_PRESS", "MAP"]
INTI_DELTA = INTI_TERAKHIR + ["DELTA_SYSBP", "DELTA_DIABP", "DELTA_BMI", "DELTA_GLUCOSE",
                              "MEAN_SYSBP", "MEAN_DIABP"]
LENGKAP_TERAKHIR = INTI_TERAKHIR + ["TOTCHOL", "HEARTRTE", "CIGPDAY", "BPMEDS"]
LENGKAP_DELTA = INTI_DELTA + ["TOTCHOL", "HEARTRTE", "CIGPDAY", "BPMEDS", "DELTA_TOTCHOL", "DELTA_HEARTRTE"]
KELOMPOK = {"Inti, nilai terakhir": INTI_TERAKHIR, "Inti, nilai dan delta": INTI_DELTA,
            "Lengkap, nilai terakhir": LENGKAP_TERAKHIR, "Lengkap, nilai dan delta": LENGKAP_DELTA}
for nama, kol in KELOMPOK.items():
    print(f"{nama}: {len(kol)} fitur")

data = {luaran: buat_fitur(k) for luaran, k in kohort.items()}
for luaran, f in data.items():
    terlarang = [c for c in f.columns if "_P3" in c or c.startswith("TIME") or c == "HYPERTEN"]
    print(f"\n{luaran}: kolom terlarang = {terlarang or 'tidak ada'}")
    print(f.groupby("LABEL")[["SYSBP", "DELTA_SYSBP", "BMI", "DELTA_BMI", "GLUCOSE", "DELTA_GLUCOSE"]]
          .mean().round(1))
    f.to_csv(f"{OUT}/2_fitur_{luaran}.csv")

# =============================================================================
# TAHAP 3. Pembagian data dan pipeline (3.5)
# =============================================================================
judul("TAHAP 3. PEMBAGIAN DATA DAN PIPELINE")
split = {}
for luaran, d in data.items():
    idx_latih, idx_uji = train_test_split(d.index, test_size=0.20, stratify=d["LABEL"],
                                          random_state=RANDOM_STATE)
    split[luaran] = (idx_latih, idx_uji)
    yl, yu = d.loc[idx_latih, "LABEL"], d.loc[idx_uji, "LABEL"]
    print(f"{luaran}: latih {len(yl)} ({yl.sum()} kasus, {yl.mean() * 100:.1f}%), "
          f"uji {len(yu)} ({yu.sum()} kasus, {yu.mean() * 100:.1f}%), "
          f"tumpang tindih {len(set(idx_latih) & set(idx_uji))}, "
          f"scale_pos_weight {(yl == 0).sum() / (yl == 1).sum():.2f}")


class MLPSeimbang(BaseEstimator, ClassifierMixin):
    """MLP dengan penyeimbangan kelas lewat oversampling kelas minoritas.

    MLPClassifier bawaan scikit-learn tidak punya parameter class_weight dan
    fit()-nya tidak menerima sample_weight. Tanpa pembungkus ini, MLP menjadi
    satu-satunya algoritma yang dilatih tanpa koreksi kelas tidak seimbang,
    dan pada diabetes (4,7 persen kasus) AUC-nya jatuh di bawah 0,5.
    Penggandaan contoh kelas minoritas hanya dilakukan pada data latih di
    dalam setiap lipatan validasi silang, sehingga data uji tidak tersentuh.
    """

    def __init__(self, hidden_layer_sizes=(16, 8), max_iter=1000, random_state=RANDOM_STATE):
        self.hidden_layer_sizes = hidden_layer_sizes
        self.max_iter = max_iter
        self.random_state = random_state

    def fit(self, X, y):
        X, y = np.asarray(X, dtype=float), np.asarray(y)
        rng = np.random.default_rng(self.random_state)
        pos, neg = np.where(y == 1)[0], np.where(y == 0)[0]
        if len(pos) and len(pos) < len(neg):
            tambah = rng.choice(pos, len(neg) - len(pos), replace=True)
            idx = np.concatenate([neg, pos, tambah])
        else:
            idx = np.arange(len(y))
        rng.shuffle(idx)
        self.model_ = MLPClassifier(hidden_layer_sizes=self.hidden_layer_sizes,
                                    max_iter=self.max_iter, early_stopping=True,
                                    n_iter_no_change=20, random_state=self.random_state)
        self.model_.fit(X[idx], y[idx])
        self.classes_ = self.model_.classes_
        return self

    def predict_proba(self, X):
        return self.model_.predict_proba(np.asarray(X, dtype=float))

    def predict(self, X):
        return self.model_.predict(np.asarray(X, dtype=float))


def buat_model(nama, y_latih):
    imputer = ("imputasi", SimpleImputer(strategy="median"))
    if nama == "Logistic Regression":
        return Pipeline([imputer, ("skala", StandardScaler()),
                         ("model", LogisticRegression(class_weight="balanced", max_iter=2000,
                                                      random_state=RANDOM_STATE))])
    if nama == "Random Forest":
        return Pipeline([imputer, ("model", RandomForestClassifier(
            n_estimators=300, min_samples_leaf=5, class_weight="balanced",
            random_state=RANDOM_STATE, n_jobs=-1))])
    if nama == "XGBoost":
        spw = (y_latih == 0).sum() / (y_latih == 1).sum()
        return Pipeline([imputer, ("model", XGBClassifier(
            n_estimators=300, max_depth=3, learning_rate=0.05, subsample=0.8,
            scale_pos_weight=spw, eval_metric="logloss", random_state=RANDOM_STATE, n_jobs=-1))])
    if nama == "MLP":
        return Pipeline([imputer, ("skala", StandardScaler()),
                         ("model", MLPSeimbang(hidden_layer_sizes=(16, 8),
                                               max_iter=1000, random_state=RANDOM_STATE))])


ALGORITMA = ["Logistic Regression", "Random Forest", "XGBoost", "MLP"]
cv = StratifiedKFold(n_splits=5, shuffle=True, random_state=RANDOM_STATE)

# =============================================================================
# TAHAP 4. 16 kombinasi, ambang, evaluasi (3.6 dan 3.7)
# =============================================================================
judul("TAHAP 4. PEMODELAN 16 KOMBINASI (paling lama)")


def pilih_ambang(y, p, target=TARGET_SENS):
    for t in np.sort(np.unique(p))[::-1]:
        if ((p >= t) & (y == 1)).sum() / (y == 1).sum() >= target:
            return t
    return 0.0


def sens_spec(y, pred):
    tn, fp, fn, tp = confusion_matrix(y, pred, labels=[0, 1]).ravel()
    return tp / (tp + fn), tn / (tn + fp), (tn, fp, fn, tp)


def bootstrap_ci(y, p, t):
    rng = np.random.default_rng(RANDOM_STATE)
    h = {"AUC": [], "Sens": [], "Spes": []}
    for _ in range(N_BOOT):
        i = rng.integers(0, len(y), len(y))
        yb, pb = y[i], p[i]
        if yb.min() == yb.max():
            continue
        s, sp, _ = sens_spec(yb, (pb >= t).astype(int))
        h["AUC"].append(roc_auc_score(yb, pb))
        h["Sens"].append(s)
        h["Spes"].append(sp)
    return {k: np.percentile(v, [2.5, 97.5]) for k, v in h.items()}


semua = []
for luaran, d in data.items():
    idx_latih, idx_uji = split[luaran]
    y_latih, y_uji = d.loc[idx_latih, "LABEL"].values, d.loc[idx_uji, "LABEL"].values
    for kel, kolom in KELOMPOK.items():
        X_latih, X_uji = d.loc[idx_latih, kolom], d.loc[idx_uji, kolom]
        for algo in ALGORITMA:
            p_oof = cross_val_predict(buat_model(algo, y_latih), X_latih, y_latih,
                                      cv=cv, method="predict_proba")[:, 1]
            t = pilih_ambang(y_latih, p_oof)
            p_uji = buat_model(algo, y_latih).fit(X_latih, y_latih).predict_proba(X_uji)[:, 1]
            pred = (p_uji >= t).astype(int)
            sens, spes, (tn, fp, fn, tp) = sens_spec(y_uji, pred)
            ci = bootstrap_ci(y_uji, p_uji, t)
            semua.append({
                "Luaran": luaran, "Kelompok fitur": kel, "Algoritma": algo,
                "AUC OOF (latih)": round(roc_auc_score(y_latih, p_oof), 3), "Ambang": round(t, 3),
                "AUC uji": round(roc_auc_score(y_uji, p_uji), 3),
                "AUC 95% CI": f"{ci['AUC'][0]:.3f}-{ci['AUC'][1]:.3f}",
                "Sensitivitas": round(sens, 3), "Sens 95% CI": f"{ci['Sens'][0]:.3f}-{ci['Sens'][1]:.3f}",
                "Spesifisitas": round(spes, 3), "Spes 95% CI": f"{ci['Spes'][0]:.3f}-{ci['Spes'][1]:.3f}",
                "F1": round(f1_score(y_uji, pred), 3), "TN": tn, "FP": fp, "FN": fn, "TP": tp})
            print(f"{luaran:10s} | {kel:25s} | {algo:20s} | AUC {semua[-1]['AUC uji']:.3f} "
                  f"| Sens {sens:.3f} | Spes {spes:.3f}  [{time.time() - MULAI:.0f} dtk]")

hasil = pd.DataFrame(semua)
hasil.to_csv(f"{OUT}/4_hasil_16_kombinasi.csv", index=False)
for luaran in data:
    print(f"\n--- {luaran.upper()} (urut AUC OOF)")
    print(hasil[hasil["Luaran"] == luaran].drop(columns="Luaran")
          .sort_values("AUC OOF (latih)", ascending=False).to_string(index=False))

# =============================================================================
# TAHAP 5. Model terpilih, pilihan ambang, analisis per kelompok (3.7)
# =============================================================================
judul("TAHAP 5. MODEL TERPILIH, PILIHAN AMBANG, ANALISIS PER KELOMPOK")
terpilih, pred_terpilih = {}, {}
for luaran, d in data.items():
    h = hasil[hasil["Luaran"] == luaran].sort_values("AUC OOF (latih)", ascending=False).iloc[0]
    kel, algo = h["Kelompok fitur"], h["Algoritma"]
    terpilih[luaran] = (kel, algo)
    print(f"{luaran}: {algo} + {kel} (AUC OOF {h['AUC OOF (latih)']}, AUC uji {h['AUC uji']} [{h['AUC 95% CI']}])")

    idx_latih, idx_uji = split[luaran]
    kolom = KELOMPOK[kel]
    y_latih = d.loc[idx_latih, "LABEL"].values
    p_oof = cross_val_predict(buat_model(algo, y_latih), d.loc[idx_latih, kolom], y_latih,
                              cv=cv, method="predict_proba")[:, 1]
    model = buat_model(algo, y_latih).fit(d.loc[idx_latih, kolom], y_latih)
    pred_terpilih[luaran] = {"y_latih": y_latih, "p_oof": p_oof, "model": model,
                             "y_uji": d.loc[idx_uji, "LABEL"].values,
                             "p_uji": model.predict_proba(d.loc[idx_uji, kolom])[:, 1],
                             "X_uji": d.loc[idx_uji, kolom]}

tab_ambang, tab_grup = [], []
for luaran, r in pred_terpilih.items():
    n = len(r["y_uji"])
    for target in [0.80, 0.85, 0.90]:
        t = pilih_ambang(r["y_latih"], r["p_oof"], target)
        sens, spes, (tn, fp, fn, tp) = sens_spec(r["y_uji"], (r["p_uji"] >= t).astype(int))
        tab_ambang.append({"Luaran": luaran, "Target sens": target, "Ambang": round(t, 3),
                           "Sens uji": round(sens, 3), "Spes uji": round(spes, 3),
                           "Ditandai berisiko": f"{tp + fp} dari {n}", "Kasus terlewat (FN)": fn,
                           "Alarm palsu (FP)": fp, "Alarm palsu per 100 pasien": round(fp / n * 100, 1)})
    t = pilih_ambang(r["y_latih"], r["p_oof"], TARGET_SENS)
    X = r["X_uji"]
    for nama, mask in {"Laki-laki": X["SEX"] == 1, "Perempuan": X["SEX"] == 2,
                       "Usia < 50": X["AGE"] < 50, "Usia >= 50": X["AGE"] >= 50}.items():
        m = mask.values
        y, p = r["y_uji"][m], r["p_uji"][m]
        sens, spes, _ = sens_spec(y, (p >= t).astype(int))
        tab_grup.append({"Luaran": luaran, "Kelompok": nama, "Jumlah pasien": int(m.sum()),
                         "Jumlah kasus": int(y.sum()),
                         "Sensitivitas": round(sens, 3) if y.sum() > 0 else None,
                         "Spesifisitas": round(spes, 3)})
tab_ambang, tab_grup = pd.DataFrame(tab_ambang), pd.DataFrame(tab_grup)
print("\nPilihan ambang:\n", tab_ambang.to_string(index=False))
print("\nAnalisis per kelompok:\n", tab_grup.to_string(index=False))
tab_ambang.to_csv(f"{OUT}/5_pilihan_ambang.csv", index=False)
tab_grup.to_csv(f"{OUT}/5_analisis_per_kelompok.csv", index=False)

# =============================================================================
# TAHAP 6. SHAP (3.8)
# =============================================================================
judul("TAHAP 6. SHAP")


def hitung_shap(model, X_latih, X_target, algo):
    pra, est = model[:-1], model[-1]
    Xl = pd.DataFrame(pra.transform(X_latih), columns=X_latih.columns)
    Xt = pd.DataFrame(pra.transform(X_target), columns=X_target.columns, index=X_target.index)
    if algo in ["Random Forest", "XGBoost"]:
        sv = shap.TreeExplainer(est)(Xt).values
    elif algo == "Logistic Regression":
        sv = shap.LinearExplainer(est, Xl)(Xt).values
    else:
        sv = np.array(shap.KernelExplainer(lambda x: est.predict_proba(x)[:, 1], shap.kmeans(Xl, 20))
                      .shap_values(Xt, nsamples=200))
    if sv.ndim == 3:
        sv = sv[:, :, 1]
    return pd.DataFrame(sv, columns=X_target.columns, index=X_target.index)


for luaran, (kel, algo) in terpilih.items():
    d = data[luaran]
    idx_latih, idx_uji = split[luaran]
    kolom = KELOMPOK[kel]
    X_uji = d.loc[idx_uji, kolom]
    if algo == "MLP":
        X_uji = X_uji.sample(min(150, len(X_uji)), random_state=RANDOM_STATE)
    model = pred_terpilih[luaran]["model"]
    sv = hitung_shap(model, d.loc[idx_latih, kolom], X_uji, algo)
    penting = sv.abs().mean().sort_values(ascending=False)
    print(f"\n{luaran} ({algo}) - 10 fitur teratas (rata-rata |SHAP|):\n{penting.head(10).round(4).to_string()}")
    penting.to_csv(f"{OUT}/6_shap_kepentingan_{luaran}.csv", header=["rata_abs_shap"])

    plt.figure()
    shap.summary_plot(sv.values, pd.DataFrame(model.named_steps["imputasi"].transform(X_uji), columns=kolom),
                      show=False, max_display=10)
    plt.title(f"SHAP {luaran} ({algo})")
    plt.tight_layout()
    plt.savefig(f"{OUT}/6_shap_{luaran}.png", dpi=200)
    plt.close("all")

# =============================================================================
# TAHAP 7. Kalibrasi dan simpan model untuk prototype (3.8)
# =============================================================================
judul("TAHAP 7. KALIBRASI DAN SIMPAN MODEL")
KEL_PROTO = "Inti, nilai terakhir"
FITUR_PROTO = KELOMPOK[KEL_PROTO]
paket = {}
fig, axes = plt.subplots(1, 2, figsize=(11, 5))
for ax, luaran in zip(axes, data):
    d = data[luaran]
    h = hasil[(hasil["Luaran"] == luaran) & (hasil["Kelompok fitur"] == KEL_PROTO)]
    algo = h.sort_values("AUC OOF (latih)", ascending=False).iloc[0]["Algoritma"]

    idx_latih, idx_uji = split[luaran]
    X_latih, X_uji = d.loc[idx_latih, FITUR_PROTO], d.loc[idx_uji, FITUR_PROTO]
    y_latih, y_uji = d.loc[idx_latih, "LABEL"].values, d.loc[idx_uji, "LABEL"].values

    dasar = buat_model(algo, y_latih).fit(X_latih, y_latih)
    p_dasar = dasar.predict_proba(X_uji)[:, 1]
    kal = CalibratedClassifierCV(buat_model(algo, y_latih), method="sigmoid", cv=5).fit(X_latih, y_latih)
    p_kal = kal.predict_proba(X_uji)[:, 1]

    print(f"\n{luaran} ({algo})")
    print(f"  Brier sebelum {brier_score_loss(y_uji, p_dasar):.4f} | sesudah {brier_score_loss(y_uji, p_kal):.4f}")
    print(f"  AUC sesudah kalibrasi {roc_auc_score(y_uji, p_kal):.3f}")
    print(f"  Rata-rata prediksi {p_kal.mean():.3f} vs proporsi kasus {y_uji.mean():.3f}")

    n_bin = 10 if luaran == "hipertensi" else 5
    for p, lbl in [(p_dasar, "Sebelum"), (p_kal, "Sesudah")]:
        frac, mean = calibration_curve(y_uji, p, n_bins=n_bin, strategy="quantile")
        ax.plot(mean, frac, marker="o", label=lbl)
    ax.plot([0, 1], [0, 1], "k--", label="Sempurna")
    ax.set(title=f"Kurva kalibrasi {luaran}", xlabel="Peluang yang diprediksi",
           ylabel="Proporsi kasus yang diamati")
    ax.legend()

    p_oof = cross_val_predict(CalibratedClassifierCV(buat_model(algo, y_latih), method="sigmoid", cv=5),
                              X_latih, y_latih, cv=cv, method="predict_proba")[:, 1]
    t_tinggi, t_sedang = pilih_ambang(y_latih, p_oof, 0.85), pilih_ambang(y_latih, p_oof, 0.95)
    kategori = np.where(p_kal >= t_tinggi, "tinggi", np.where(p_kal >= t_sedang, "sedang", "rendah"))
    print(f"  Ambang kategori: sedang >= {t_sedang:.3f}, tinggi >= {t_tinggi:.3f}")
    print(pd.crosstab(pd.Series(kategori, name="Kategori"), pd.Series(y_uji, name="Label asli")))

    paket[luaran] = {"model_kalibrasi": kal, "model_dasar": dasar, "fitur": FITUR_PROTO,
                     "algoritma": algo, "ambang": {"sedang": t_sedang, "tinggi": t_tinggi},
                     "X_latar": X_latih.sample(min(200, len(X_latih)), random_state=RANDOM_STATE)}

plt.tight_layout()
plt.savefig(f"{OUT}/7_kurva_kalibrasi.png", dpi=200)
plt.close("all")

joblib.dump(paket, "model_cdss.joblib")
judul("SELESAI. model_cdss.joblib tersimpan. Jalankan: streamlit run app.py")