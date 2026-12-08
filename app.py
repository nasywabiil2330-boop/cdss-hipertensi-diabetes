"""
Prototipe CDSS: peringatan dini risiko hipertensi dan diabetes melitus.
Jalankan:  python -m streamlit run app.py
Butuh di folder yang sama: model_cdss.joblib, obat.py.
Opsional (untuk halaman "Bukti model"): folder hasil/ dan frmgham2.csv.

Peta fitur ke rumusan masalah:
  RM1 (variabel paling berpengaruh) -> tab "Tren & faktor risiko" (per pasien) + tab "Bukti model" (global)
  RM2 (model terbaik)               -> tab "Bukti model"
  RM3 (penyajian untuk dokter)      -> tab "Ringkasan" (kartu risiko, alasan, peringatan, tindak lanjut)
"""
import datetime as dt
import hmac
import os

import altair as alt
import joblib
import numpy as np
import pandas as pd
import streamlit as st

import obat as ob

# =====================================================================
# KONFIGURASI - SEMUA ANGKA DI SINI WAJIB DIKONFIRMASI DOKTER MITRA
# =====================================================================
GARIS_AMBANG = {"Sistolik (mmHg)": 140, "Diastolik (mmHg)": 90,
                "IMT (kg/m²)": 25.0, "Gula darah sewaktu (mg/dL)": 200}
ATURAN = {
    "naik_berturut": 3,            # sistolik naik pada N kunjungan berturut-turut
    "jumlah_titik_tren": 6,        # kunjungan terakhir untuk kemiringan
    "kemiringan_min": 1.0,         # mmHg per minggu
    "rata_kunjungan_model": 3,     # skor model dari rata-rata N kunjungan terakhir
    "antropometri_maks_hari": 30,
    "td_ukur_ulang_sis": 140, "td_ukur_ulang_dia": 90, "td_selisih_maks": 10,
    "usia_model_min": 35, "usia_model_maks": 80,   # rentang usia data latih Framingham (P2: 39-76 th)
}
FILE_PASIEN, FILE_KUNJUNGAN, FOLDER_HASIL = "data_pasien.csv", "data_kunjungan.csv", "hasil"
DISCLAIMER = "Sistem ini adalah <b>alat bantu keputusan, bukan alat diagnosis</b>. Keputusan klinis tetap berada pada dokter."
NAMA_FITUR = {
    "SYSBP": "Tekanan sistolik", "DIABP": "Tekanan diastolik", "MAP": "Tekanan arteri rata-rata",
    "PULSE_PRESS": "Tekanan nadi", "BMI": "IMT", "GLUCOSE": "Gula darah", "AGE": "Usia",
    "SEX": "Jenis kelamin", "CURSMOKE": "Merokok", "DELTA_SYSBP": "Perubahan sistolik",
    "DELTA_DIABP": "Perubahan diastolik", "DELTA_BMI": "Perubahan IMT", "DELTA_GLUCOSE": "Perubahan gula darah",
    "MEAN_SYSBP": "Rata-rata sistolik", "MEAN_DIABP": "Rata-rata diastolik", "TOTCHOL": "Kolesterol total",
    "HEARTRTE": "Denyut jantung", "CIGPDAY": "Batang rokok/hari", "BPMEDS": "Obat tekanan darah",
    "DELTA_TOTCHOL": "Perubahan kolesterol", "DELTA_HEARTRTE": "Perubahan denyut jantung",
}
TEAL, TEAL_TUA, MERAH, ORANYE, HIJAU = "#1FA9A4", "#127C78", "#E5484D", "#F59E0B", "#22A06B"

st.set_page_config(page_title="CDSS Hipertensi & Diabetes", page_icon="🩺", layout="wide")

# =====================================================================
# GAYA TAMPILAN
# =====================================================================
st.markdown(f"""
<style>
@import url('https://fonts.googleapis.com/css2?family=Poppins:wght@400;500;600;700&display=swap');
html, body, [class*="css"], .stMarkdown, .stTextInput, button, input, select, textarea {{
  font-family: 'Poppins', sans-serif !important; }}
.stApp {{ background: #F3F9F9; }}
.block-container {{ padding-top: 1.6rem; max-width: 1250px; }}
[data-testid="stSidebar"] {{ background: #FFFFFF; border-right: 1px solid #E3EFEE; }}
.hero {{ background: linear-gradient(120deg, {TEAL} 0%, {TEAL_TUA} 100%); color: white;
  border-radius: 24px; padding: 26px 30px; margin-bottom: 18px; box-shadow: 0 10px 30px rgba(31,169,164,.25); }}
.hero h1 {{ color: white; font-size: 1.7rem; margin: 0; font-weight: 700; }}
.hero p {{ color: #E4FAF8; margin: 4px 0 0 0; }}
.hero .tgl {{ float: right; background: rgba(255,255,255,.18); padding: 6px 14px; border-radius: 999px; font-size: .85rem; }}
.kartu {{ background: white; border-radius: 20px; padding: 18px 20px; box-shadow: 0 4px 18px rgba(16,80,78,.07);
  border: 1px solid #E6F1F0; margin-bottom: 14px; }}
.pasien {{ display: flex; align-items: center; gap: 16px; }}
.avatar {{ width: 58px; height: 58px; border-radius: 50%; background: #DDF4F2; color: {TEAL_TUA};
  display: flex; align-items: center; justify-content: center; font-weight: 700; font-size: 1.3rem; }}
.pasien h3 {{ margin: 0; font-size: 1.2rem; }}
.abu {{ color: #6B7F7E; font-size: .88rem; }}
.chip {{ display: inline-block; padding: 3px 12px; border-radius: 999px; font-size: .78rem; font-weight: 600; margin: 4px 6px 0 0; }}
.chip-teal {{ background: #DDF4F2; color: {TEAL_TUA}; }}
.chip-merah {{ background: #FDE8E8; color: #B4232A; }}
.chip-oranye {{ background: #FEF3C7; color: #92400E; }}
.chip-hijau {{ background: #DCFCE7; color: #166534; }}
.chip-abu {{ background: #EEF2F2; color: #4B5B5A; }}
.tile {{ background: white; border-radius: 18px; padding: 16px 18px; border: 1px solid #E6F1F0;
  box-shadow: 0 4px 14px rgba(16,80,78,.06); height: 100%; }}
.tile .ikon {{ width: 40px; height: 40px; border-radius: 12px; background: #DDF4F2; display: flex;
  align-items: center; justify-content: center; font-size: 1.2rem; margin-bottom: 8px; }}
.tile .nilai {{ font-size: 1.45rem; font-weight: 700; color: #133B3A; }}
.tile .label {{ color: #6B7F7E; font-size: .82rem; }}
.risiko {{ border-radius: 20px; padding: 20px; color: #133B3A; border: 1px solid #E6F1F0; background: white;
  box-shadow: 0 4px 18px rgba(16,80,78,.07); margin-bottom: 14px; }}
.risiko .judul {{ font-weight: 600; font-size: 1rem; }}
.risiko .persen {{ font-size: 2.4rem; font-weight: 700; line-height: 1.1; }}
.bar {{ height: 10px; background: #EEF2F2; border-radius: 999px; overflow: hidden; margin: 10px 0 6px 0; }}
.bar > div {{ height: 100%; border-radius: 999px; }}
.peringatan {{ border-radius: 16px; padding: 12px 16px; margin-bottom: 10px; font-size: .92rem; }}
.p-merah {{ background: #FDECEC; border-left: 5px solid {MERAH}; }}
.p-oranye {{ background: #FFF6E5; border-left: 5px solid {ORANYE}; }}
.p-teal {{ background: #E6F6F5; border-left: 5px solid {TEAL}; }}
.obat {{ background: white; border-radius: 16px; padding: 14px 16px; border: 1px solid #E6F1F0; margin-bottom: 10px; }}
.obat.coret {{ opacity: .55; background: #FAFAFA; }}
.obat .nm {{ font-weight: 600; font-size: 1rem; }}
.disclaimer {{ background: #EAF6FF; color: #1E4E8C; border-radius: 14px; padding: 10px 16px; font-size: .88rem; margin: 6px 0 16px 0; }}
.stTabs [data-baseweb="tab-list"] {{ gap: 6px; background: white; padding: 6px; border-radius: 16px; border: 1px solid #E6F1F0; }}
.stTabs [data-baseweb="tab"] {{ border-radius: 12px; padding: 8px 16px; height: auto; }}
.stTabs [aria-selected="true"] {{ background: {TEAL}; color: white !important; }}
.stTabs [aria-selected="true"] p {{ color: white !important; }}
.stTabs [data-baseweb="tab-highlight"], .stTabs [data-baseweb="tab-border"] {{ display: none; }}
div[data-testid="stForm"] {{ background: white; border-radius: 20px; border: 1px solid #E6F1F0; padding: 20px; }}
.stButton > button, .stFormSubmitButton > button {{ border-radius: 12px; font-weight: 600; }}
.stFormSubmitButton > button {{ background: {TEAL}; color: white; border: none; padding: 8px 22px; }}
h2, h3, h4 {{ color: #133B3A; }}
.st-key-tindak [data-testid="stExpander"] details {{ background: white; border-radius: 20px; border: 1px solid #E6F1F0;
  box-shadow: 0 4px 18px rgba(16,80,78,.07); }}
.st-key-tindak [data-testid="stExpander"] summary {{ padding: 18px 18px; }}
.st-key-tindak [data-testid="stExpander"] summary p {{ font-size: 1rem; line-height: 1.5; }}
.st-key-tindak [data-testid="stExpander"] details[open] {{ border: 2px solid {TEAL}; }}
.st-key-tindak [data-testid="stExpander"] details:hover {{ border-color: {TEAL}; transform: translateY(-2px); transition: .15s; }}
</style>
""", unsafe_allow_html=True)


st.markdown("""
<style>
.stApp{background:#F4F8F8}
.block-container{padding-top:2.2rem;max-width:1280px}
header[data-testid="stHeader"]{background:transparent}
[data-testid="stSidebar"]{background:#fff;border-right:1px solid #E3EEED}
[data-testid="stSidebar"] [data-testid="stSidebarUserContent"]{padding-top:1.2rem}
h1.judul{margin:2px 0 0 0;padding:0;font-size:1.9rem;font-weight:700;color:#12302F;line-height:1.2}
h3.jdl{margin:0 0 8px 0;padding:0;font-size:1.1rem;font-weight:600;color:#12302F}
.kpi{background:#fff;border:1px solid #E3EEED;border-radius:20px;padding:20px 22px;box-shadow:0 2px 10px rgba(18,124,120,.06);min-height:172px}
.kpi .lbl{color:#5B6F6E;font-size:.9rem;font-weight:500}
.kpi .nilai{font-size:2.4rem;font-weight:700;line-height:1.2;color:#12302F}
.kpi .satuan{color:#5B6F6E;font-size:.9rem}
.kpi .chip{margin-top:6px}
.ph{display:flex;align-items:center;gap:12px;border-radius:14px;padding:12px 14px;margin-bottom:10px;font-weight:500;font-size:.95rem}
.ph .ik{flex:0 0 32px;height:32px;border-radius:10px;display:flex;align-items:center;justify-content:center}
.ph-oranye{background:#FFF6E5}.ph-oranye .ik{background:#FDE9B8;color:#7A4A06}
.ph-teal{background:#E6F6F5}.ph-teal .ik{background:#CDEDEA;color:#0E5F5B}
.ph-hijau{background:#DCFCE7}.ph-hijau .ik{background:#BBF7D0;color:#166534}
.tbl{width:100%;border-collapse:collapse;font-size:.95rem}
table.tbl,table.tbl th,table.tbl td{border:none;background:transparent}
table.tbl{margin:0}
table.tbl th{text-align:left;color:#5B6F6E;font-size:.82rem;font-weight:500;padding:8px 8px 10px 0}
table.tbl td{padding:13px 8px 13px 0;border-top:1px solid #EAF1F0}
table.tbl .tebal{font-weight:600}
h1.judul a,h3.jdl a{display:none !important}
div[data-testid="stVerticalBlockBorderWrapper"]{border-radius:20px;border:1px solid #E3EEED;background:#fff;box-shadow:0 2px 10px rgba(18,124,120,.06)}
.st-key-btn_baru{display:flex;justify-content:flex-end}
button[kind="primary"],.stFormSubmitButton>button[kind="primaryFormSubmit"]{background:#127C78;border:none;border-radius:14px;padding:.6rem 1.3rem;font-weight:600;color:#fff}
button[kind="primary"]:hover,.stFormSubmitButton>button[kind="primaryFormSubmit"]:hover{background:#0E5F5B;color:#fff}
[data-testid="stSidebar"] [role="radiogroup"]{gap:6px}
[data-testid="stSidebar"] [role="radiogroup"] label{padding:11px 14px;border-radius:14px;width:100%;margin:0;cursor:pointer}
[data-testid="stSidebar"] label[data-testid="stRadioOption"]>div>div:first-child{display:none}
[data-testid="stSidebar"] label[data-testid="stRadioOption"]:hover{background:#EEF6F5}
[data-testid="stSidebar"] label[data-testid="stRadioOption"][data-selected="true"]{background:#DDF4F2}
[data-testid="stSidebar"] label[data-testid="stRadioOption"] p{font-size:15px;color:#3F5755}
[data-testid="stSidebar"] label[data-testid="stRadioOption"][data-selected="true"] p{color:#0E5F5B;font-weight:600}
</style>
""", unsafe_allow_html=True)

# =====================================================================
# LOGIN DOKTER - isi aplikasi hanya tampil setelah masuk
# Akun diambil dari st.secrets["akun"] (lihat .streamlit/secrets.toml.example).
# Jika secrets belum dibuat (mis. dijalankan di laptop), dipakai akun demo.
# =====================================================================
def _daftar_akun():
    try:
        return {k.lower(): str(v) for k, v in dict(st.secrets["akun"]).items()}
    except Exception:
        return {"dokter": "demo123"}


def gerbang_login(panaskan=None):
    if st.session_state.get("masuk"):
        return
    _, tengah, _ = st.columns([1, 1.3, 1])
    with tengah:
        st.markdown(
            f'<div class="hero" style="text-align:center"><h1>🩺 CDSS PTM</h1>'
            f'<p>Peringatan dini risiko hipertensi &amp; diabetes<br>Khusus tenaga medis</p></div>',
            unsafe_allow_html=True)
        with st.form("form_login"):
            id_dokter = st.text_input("ID dokter")
            sandi = st.text_input("Kata sandi", type="password")
            kirim = st.form_submit_button("Masuk")
        if kirim:
            akun = _daftar_akun()
            kunci = id_dokter.strip().lower()
            if kunci in akun and hmac.compare_digest(akun[kunci], sandi):
                st.session_state["masuk"] = True
                st.session_state["nama_dokter"] = id_dokter.strip()
                st.rerun()
            else:
                st.error("ID atau kata sandi salah.")
        st.caption("Prototipe tugas Advanced Machine Learning. Hanya memuat data simulasi, bukan data pasien nyata.")
    if panaskan:
        try:
            panaskan()   # muat model & SHAP selagi dokter mengetik sandi
        except Exception:
            pass
    st.stop()




def html(s):
    st.markdown(s, unsafe_allow_html=True)


def peringatan(teks, jenis="merah", ikon="⚠️"):
    html(f'<div class="peringatan p-{jenis}">{ikon} {teks}</div>')


def md_ke_html(s):
    """Ubah **tebal** sederhana menjadi <b>."""
    bagian = s.split("**")
    return "".join(f"<b>{b}</b>" if i % 2 else b for i, b in enumerate(bagian))


# =====================================================================
# DATA PASIEN & KUNJUNGAN (disimpan ke CSV agar tidak hilang saat refresh)
# =====================================================================
def data_demo():
    rng = np.random.default_rng(7)
    pasien = pd.DataFrame([
        {"pasien_id": "P001", "nama": "Budi Santoso", "sex": 1, "usia": 52, "dx_ht": False, "dx_dm": False, "kondisi": ""},
        {"pasien_id": "P002", "nama": "Sari Wulandari", "sex": 2, "usia": 47, "dx_ht": False, "dx_dm": False, "kondisi": ""},
        {"pasien_id": "P003", "nama": "Andi Pratama", "sex": 1, "usia": 58, "dx_ht": True, "dx_dm": True, "kondisi": "pgk"},
        {"pasien_id": "P004", "nama": "Rina Kusuma", "sex": 2, "usia": 55, "dx_ht": False, "dx_dm": False, "kondisi": ""},
        {"pasien_id": "P005", "nama": "Dimas (anak)", "sex": 1, "usia": 14, "dx_ht": True, "dx_dm": False, "kondisi": ""},
    ])
    pola = {"P001": lambda i: 128, "P002": lambda i: 124 + 1.5 * i, "P003": lambda i: 138 + 3.5 * i,
            "P004": lambda i: 135 + (8 if i % 2 == 0 else -8), "P005": lambda i: 132 + 0.5 * i}
    tubuh = {"P001": (72, 168), "P002": (63, 156), "P003": (80, 165), "P004": (66, 158), "P005": (58, 160)}
    gula = {"P001": 100, "P002": 105, "P003": 160, "P004": 98, "P005": 95}
    baris, mulai = [], dt.date.today() - dt.timedelta(weeks=7)
    for pid, f in pola.items():
        for i in range(8):
            s = f(i) + rng.normal(0, 1)
            d = s * 0.62 + rng.normal(0, 2)
            baris.append({
                "pasien_id": pid, "tanggal": mulai + dt.timedelta(weeks=i),
                "sys1": round(s + 4), "dia1": round(d + 2), "sys2": round(s), "dia2": round(d),
                "berat": float(tubuh[pid][0]), "tinggi": float(tubuh[pid][1]), "antropometri_diukur": i in (0, 1),
                "glukosa": round(gula[pid] + rng.normal(0, 8) + (3 * i if pid == "P003" else 0)),
                "merokok": 1 if pid in ("P001", "P003") else 0, "obat_td": 1 if pid == "P003" else 0,
            })
    pasien["alergi"], pasien["alergi_lain"] = "", ""
    pasien.loc[pasien["pasien_id"] == "P003", "alergi"] = "Sulfonamid (sulfa)"
    k = pd.DataFrame(baris)
    k["keluhan"], k["catatan"] = "", ""
    k.loc[k.index[k["pasien_id"] == "P003"][-1], "keluhan"] = "Sering haus;Sering buang air kecil;Kesemutan / kebas"
    return pasien, k


def muat_data():
    if os.path.exists(FILE_PASIEN) and os.path.exists(FILE_KUNJUNGAN):
        p = pd.read_csv(FILE_PASIEN, dtype=str)
        for kol in ["kondisi", "alergi", "alergi_lain"]:
            p[kol] = p[kol].fillna("") if kol in p else ""
        p["sex"], p["usia"] = p["sex"].astype(int), p["usia"].astype(int)
        p["dx_ht"], p["dx_dm"] = p["dx_ht"] == "True", p["dx_dm"] == "True"
        k = pd.read_csv(FILE_KUNJUNGAN, dtype={"keluhan": str, "catatan": str})
        for kol in ["keluhan", "catatan"]:
            k[kol] = k[kol].fillna("") if kol in k else ""
        k["tanggal"] = pd.to_datetime(k["tanggal"]).dt.date
        return p, k
    p, k = data_demo()
    simpan_data(p, k)
    return p, k


def simpan_data(p, k):
    p.to_csv(FILE_PASIEN, index=False)
    k.to_csv(FILE_KUNJUNGAN, index=False)


if "pasien" not in st.session_state:
    st.session_state.pasien, st.session_state.kunjungan = muat_data()


def perbarui_pasien(pid, **nilai):
    p = st.session_state.pasien
    for kol, v in nilai.items():
        p.loc[p["pasien_id"] == pid, kol] = v
    simpan_data(p, st.session_state.kunjungan)


# =====================================================================
# MODEL & SHAP
# =====================================================================
@st.cache_resource
def muat_model():
    return joblib.load("model_cdss.joblib")


@st.cache_resource
def buat_explainer(luaran):
    import shap
    m = muat_model()[luaran]
    pra, est = m["model_dasar"][:-1], m["model_dasar"][-1]
    latar = pd.DataFrame(pra.transform(m["X_latar"][m["fitur"]]), columns=m["fitur"])
    if m["algoritma"] in ["Random Forest", "XGBoost"]:
        return shap.TreeExplainer(est), pra
    if m["algoritma"] == "Logistic Regression":
        return shap.LinearExplainer(est, latar), pra
    return shap.KernelExplainer(lambda x: est.predict_proba(x)[:, 1], shap.kmeans(latar, 10)), pra


@st.cache_data
def rata_populasi(luaran):
    """Rata-rata peluang terkalibrasi pada sampel data latih ≈ proporsi kasus di data Framingham."""
    m = muat_model()[luaran]
    return float(m["model_kalibrasi"].predict_proba(m["X_latar"][m["fitur"]])[:, 1].mean())


def nilai_shap(luaran, X):
    explainer, pra = buat_explainer(luaran)
    Xt = pd.DataFrame(pra.transform(X), columns=X.columns)
    if explainer.__class__.__name__ == "KernelExplainer":
        sv = np.array(explainer.shap_values(Xt, nsamples=100))
    else:
        sv = explainer(Xt).values
    if sv.ndim == 3:
        sv = sv[:, :, 1]
    return pd.Series(sv[0], index=X.columns)


def frasa(f, v):
    peta = {
        "SYSBP": f"tekanan sistolik {v:.0f} mmHg", "DIABP": f"tekanan diastolik {v:.0f} mmHg",
        "MAP": f"tekanan arteri rata-rata {v:.0f} mmHg", "PULSE_PRESS": f"tekanan nadi {v:.0f} mmHg",
        "BMI": f"IMT {v:.1f} kg/m²", "GLUCOSE": f"gula darah {v:.0f} mg/dL", "AGE": f"usia {v:.0f} tahun",
        "SEX": "jenis kelamin " + ("laki-laki" if v == 1 else "perempuan"),
        "CURSMOKE": "merokok" if v == 1 else "tidak merokok",
    }
    return peta.get(f, f"{NAMA_FITUR.get(f, f)} {v:.1f}")


def gabung(b):
    return b[0] if len(b) == 1 else ", ".join(b[:-1]) + " dan " + b[-1]


def kalimat_alasan(sv, x):
    naik = sv[sv > 0].sort_values(ascending=False).head(3)
    turun = sv[sv < 0].sort_values().head(2)
    teks = ("Faktor yang <b>menaikkan</b> risiko: " + gabung([frasa(f, x[f]) for f in naik.index]) + "."
            if not naik.empty else "Tidak ada faktor yang menonjol menaikkan risiko.")
    if not turun.empty:
        teks += " Faktor yang <b>menurunkan</b>: " + gabung([frasa(f, x[f]) for f in turun.index]) + "."
    return teks


def _panaskan():
    muat_model()
    buat_explainer("hipertensi")
    buat_explainer("diabetes")


gerbang_login(_panaskan)


# =====================================================================
# ATURAN KLINIS
# =====================================================================
def siapkan(k, profil):
    df = k.sort_values("tanggal").copy()
    df["sys"] = (df["sys1"] + df["sys2"]) / 2
    df["dia"] = (df["dia1"] + df["dia2"]) / 2
    df["imt"] = df["berat"] / (df["tinggi"] / 100) ** 2
    df["sex"], df["usia"] = profil["sex"], profil["usia"]
    return df


def hitung_kemiringan(x, y):
    x, y = np.asarray(x, dtype=float), np.asarray(y, dtype=float)
    ok = ~np.isnan(x) & ~np.isnan(y)
    x, y = x[ok], y[ok]
    if len(x) < 2 or np.ptp(x) == 0:
        return 0.0
    return np.polyfit(x, y, 1)[0]


def peringatan_tren(df):
    pesan, s, n = [], df["sys"].values, ATURAN["naik_berturut"]
    if len(s) >= n + 1 and all(np.diff(s[-(n + 1):]) > 0):
        pesan.append(f"Tekanan sistolik naik pada {n} kunjungan berturut-turut.")
    k = ATURAN["jumlah_titik_tren"]
    if len(df) >= k:
        akhir = df.tail(k)
        minggu = (pd.to_datetime(akhir["tanggal"]) - pd.to_datetime(akhir["tanggal"]).min()).dt.days / 7
        km = hitung_kemiringan(minggu, akhir["sys"])
        if km > ATURAN["kemiringan_min"]:
            pesan.append(f"Tren sistolik {k} kunjungan terakhir naik {km:+.1f} mmHg per minggu.")
    return pesan


def penanda_antropometri(df):
    diukur = df[df["antropometri_diukur"].astype(bool)]
    if diukur.empty:
        return "Berat dan tinggi badan belum pernah diukur."
    lama = (pd.to_datetime(df["tanggal"]).max() - pd.to_datetime(diukur["tanggal"]).max()).days
    if lama > ATURAN["antropometri_maks_hari"]:
        return f"Berat dan tinggi badan terakhir diukur {lama} hari lalu. Mohon ukur ulang."
    return None


def penanda_ukur_ulang(sys1, dia1, sys2):
    alasan = []
    if sys1 >= ATURAN["td_ukur_ulang_sis"] or dia1 >= ATURAN["td_ukur_ulang_dia"]:
        alasan.append("pengukuran pertama tinggi")
    if abs(sys1 - sys2) > ATURAN["td_selisih_maks"]:
        alasan.append(f"selisih dua pengukuran sistolik {abs(sys1 - sys2)} mmHg")
    return alasan


def fitur_model(df):
    akhir = df.tail(ATURAN["rata_kunjungan_model"])
    sys, dia, t = akhir["sys"].mean(), akhir["dia"].mean(), df.iloc[-1]
    return pd.DataFrame([{
        "SEX": t["sex"], "AGE": t["usia"], "CURSMOKE": t["merokok"], "SYSBP": sys, "DIABP": dia,
        "BMI": akhir["imt"].mean(), "GLUCOSE": akhir["glukosa"].mean(),
        "PULSE_PRESS": sys - dia, "MAP": dia + (sys - dia) / 3,
    }])


def status_td(s, d):
    if s >= 180 or d >= 120:
        return "Krisis", "merah"
    if s >= 140 or d >= 90:
        return "Tinggi", "merah"
    if s >= 130 or d >= 85:
        return "Normal-tinggi", "oranye"
    return "Normal", "hijau"


def status_imt(v):   # kriteria Asia-Pasifik
    return ("Obesitas", "merah") if v >= 25 else ("Berat lebih", "oranye") if v >= 23 else \
           ("Normal", "hijau") if v >= 18.5 else ("Kurang", "oranye")


def status_gula(g):
    return ("Sangat tinggi", "merah") if g >= 200 else ("Perlu cek lanjut", "oranye") if g >= 140 else \
           ("Rendah", "merah") if g < 70 else ("Normal", "hijau")


def hitung_risiko(df, profil):
    """Hasil per luaran: dict atau string alasan bila tidak dihitung."""
    hasil = {}
    paket = muat_model()
    X = fitur_model(df)
    for luaran, dx in [("hipertensi", "dx_ht"), ("diabetes", "dx_dm")]:
        if bool(profil[dx]):
            hasil[luaran] = "Sudah terdiagnosis. Skor risiko tidak ditampilkan; lihat menu Terapi & dosis."
            continue
        if profil["usia"] < 18:
            hasil[luaran] = "Pasien anak. Model dilatih pada orang dewasa sehingga skor tidak dihitung."
            continue
        m = paket[luaran]
        p = float(m["model_kalibrasi"].predict_proba(X[m["fitur"]])[0, 1])
        t = m["ambang"]
        kat = "tinggi" if p >= t["tinggi"] else "sedang" if p >= t["sedang"] else "rendah"
        sv = nilai_shap(luaran, X[m["fitur"]])
        hasil[luaran] = {"p": p, "kategori": kat, "ambang": t, "shap": sv, "x": X.iloc[0],
                         "rata": rata_populasi(luaran), "algoritma": m["algoritma"]}
    return hasil


LABEL_KAT = {"tinggi": ("Prioritas skrining", MERAH, "merah"),
             "sedang": ("Pantau", ORANYE, "oranye"),
             "rendah": ("Risiko rendah", HIJAU, "hijau")}


# =====================================================================
# DATA KOMPLIKASI DARI FRAMINGHAM (untuk edukasi)
# =====================================================================
@st.cache_data
def tabel_komplikasi():
    if not os.path.exists("frmgham2.csv"):
        return None
    d = pd.read_csv("frmgham2.csv")
    p1 = d[d["PERIOD"] == 1].copy()
    p1["kelompok"] = np.select(
        [(p1.PREVHYP == 1) & (p1.DIABETES == 1), p1.PREVHYP == 1, p1.DIABETES == 1],
        ["Hipertensi + DM", "Hipertensi saja", "DM saja"], "Tanpa keduanya")
    t = p1.groupby("kelompok")[["CVD", "STROKE", "HOSPMI", "ANYCHD"]].mean() * 100
    t.columns = ["Penyakit kardiovaskular", "Stroke", "Serangan jantung", "Penyakit jantung koroner"]
    return t.round(1), p1.groupby("kelompok").size()


# =====================================================================
# SIDEBAR & NAVIGASI
# =====================================================================
MENU = {"Ringkasan": ":material/home:", "Input kunjungan": ":material/edit_note:",
        "Tren": ":material/trending_up:", "Terapi & dosis": ":material/medication:",
        "Bukti model": ":material/analytics:"}
if "_pindah" in st.session_state:
    st.session_state["halaman"] = st.session_state.pop("_pindah")

with st.sidebar:
    html(f'<div style="display:flex;align-items:center;gap:12px;margin-bottom:14px">'
         f'<div style="width:42px;height:42px;border-radius:13px;background:{TEAL_TUA};color:#fff;display:flex;'
         f'align-items:center;justify-content:center"><svg width="22" height="22" viewBox="0 0 24 24" fill="none" '
         f'stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'
         f'<path d="M3 12h4l2-5 4 10 2-5h6"/></svg></div>'
         f'<div><div style="font-weight:700;font-size:17px;color:#0E5F5B">CDSS PTM</div>'
         f'<div style="font-size:13px;color:#5B6F6E">Hipertensi &amp; Diabetes</div></div></div>')
    P = st.session_state.pasien
    pid = st.selectbox("Pasien", P["pasien_id"],
                       format_func=lambda x: f"{x} · {P.set_index('pasien_id').at[x, 'nama']}")
    menu = ["Ringkasan", "Input kunjungan", "Tren", "Terapi & dosis"]
    if st.session_state.get("mode_peneliti"):
        menu.append("Bukti model")
    if st.session_state.get("halaman") not in menu:
        st.session_state["halaman"] = "Ringkasan"
    halaman = st.radio("Menu", menu, key="halaman", label_visibility="collapsed",
                       format_func=lambda k: f"{MENU[k]} {k}")
    with st.expander("➕ Tambah pasien baru"):
        with st.form("pasien_baru", clear_on_submit=True):
            nama_b = st.text_input("Nama")
            usia_b = st.number_input("Usia (tahun)", 1, 110, 45)
            sex_b = st.radio("Jenis kelamin", [1, 2], horizontal=True,
                             format_func=lambda x: "Laki-laki" if x == 1 else "Perempuan")
            bb_b = st.number_input("Berat (kg)", 3.0, 250.0, 65.0)
            tb_b = st.number_input("Tinggi (cm)", 50.0, 220.0, 160.0)
            if st.form_submit_button("Tambah") and nama_b:
                nid = f"P{len(P) + 1:03d}"
                while nid in set(P["pasien_id"]):
                    nid = f"P{int(nid[1:]) + 1:03d}"
                st.session_state.pasien = pd.concat([P, pd.DataFrame([{
                    "pasien_id": nid, "nama": nama_b, "sex": sex_b, "usia": usia_b,
                    "dx_ht": False, "dx_dm": False, "kondisi": "", "alergi": "", "alergi_lain": ""}])], ignore_index=True)
                st.session_state.kunjungan = pd.concat([st.session_state.kunjungan, pd.DataFrame([{
                    "pasien_id": nid, "tanggal": dt.date.today(), "sys1": 120, "dia1": 80, "sys2": 120, "dia2": 80,
                    "berat": bb_b, "tinggi": tb_b, "antropometri_diukur": True, "glukosa": 100,
                    "merokok": 0, "obat_td": 0, "keluhan": "", "catatan": ""}])], ignore_index=True)
                simpan_data(st.session_state.pasien, st.session_state.kunjungan)
                st.toast(f"Pasien {nama_b} ditambahkan ({nid}). Isi kunjungan pertamanya di menu Input kunjungan.")
                st.rerun()
    with st.expander("⚙️ Pengaturan lanjutan"):
        st.toggle("Mode peneliti (tampilkan menu Bukti model)", key="mode_peneliti",
                  help="Untuk presentasi dan penguji. Dokter tidak memerlukannya saat memeriksa pasien.")
        st.caption("Data tersimpan di data_pasien.csv & data_kunjungan.csv.")
        if st.button("↺ Kembalikan data demo"):
            p_demo, k_demo = data_demo()
            st.session_state.pasien, st.session_state.kunjungan = p_demo, k_demo
            simpan_data(p_demo, k_demo)
            st.rerun()
    dokter = st.session_state.get("nama_dokter", "dokter")
    st.markdown(f"**{dokter}**")
    if st.button("Keluar", icon=":material/logout:"):
        st.session_state.clear()
        st.rerun()

profil = st.session_state.pasien.set_index("pasien_id").loc[pid]
kunj = st.session_state.kunjungan
df = siapkan(kunj[kunj["pasien_id"] == pid], profil)
terakhir = df.iloc[-1]
kondisi_aktif = [k for k in str(profil["kondisi"]).split(";") if k in ob.KONDISI]
alergi_aktif = [a for a in str(profil["alergi"]).split(";") if a]
keluhan_akhir = [k for k in str(terakhir["keluhan"]).split(";") if k]
boleh_hamil = profil["sex"] == 2 and 10 <= profil["usia"] <= 55
anak = profil["usia"] < 18

try:
    risiko = hitung_risiko(df, profil)
except FileNotFoundError:
    st.error("Berkas model_cdss.joblib tidak ditemukan. Jalankan dulu: python latih_model.py")
    st.stop()

hari = ["Senin", "Selasa", "Rabu", "Kamis", "Jumat", "Sabtu", "Minggu"][dt.date.today().weekday()]


def koma(v, n=1):
    return f"{v:.{n}f}".replace(".", ",")


def persen(p):
    return koma(p * 100, 1 if p < 0.1 else 0) + "%"


def judul_halaman(judul, tombol=False):
    kiri, kanan = st.columns([3, 1], vertical_alignment="bottom")
    with kiri:
        html(f'<div class="abu">{hari}, {dt.date.today():%d/%m/%Y}</div><h1 class="judul">{judul}</h1>')
    if tombol:
        with kanan:
            with st.container(key="btn_baru"):
                if st.button("Kunjungan baru", icon=":material/add:", type="primary"):
                    st.session_state["_pindah"] = "Input kunjungan"
                    st.rerun()


IKON = {
    "tren": '<path d="M3 17l6-6 4 4 8-8"/><path d="M15 7h6v6"/>',
    "awas": '<path d="M10.3 3.9L1.8 18a2 2 0 001.7 3h17a2 2 0 001.7-3L13.7 3.9a2 2 0 00-3.4 0z"/><path d="M12 9v4M12 17h.01"/>',
    "info": '<circle cx="12" cy="12" r="9"/><path d="M12 8h.01M11 12h1v5h1"/>',
}


def baris_perhatian(jenis, ikon, teks):
    return (f'<div class="ph ph-{jenis}"><div class="ik"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" '
            f'stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'
            f'{IKON[ikon]}</svg></div><div>{teks}</div></div>')


# =====================================================================
# HALAMAN 1 - RINGKASAN (RM3: penyajian ringkas untuk dokter)
# =====================================================================
if halaman == "Ringkasan":
    judul_halaman("Ringkasan pasien", tombol=True)
    inisial = "".join(w[0] for w in str(profil["nama"]).split() if w[0].isalpha())[:2].upper()
    chips = []
    chips.append('<span class="chip chip-oranye">Perokok</span>' if terakhir["merokok"] else "")
    chips.append('<span class="chip chip-merah">Hipertensi (terdiagnosis)</span>' if profil["dx_ht"] else "")
    chips.append('<span class="chip chip-merah">Diabetes (terdiagnosis)</span>' if profil["dx_dm"] else "")
    chips.append('<span class="chip chip-oranye">Pasien anak</span>' if anak else "")
    chips += [f'<span class="chip chip-abu">{ob.KONDISI[k]}</span>' for k in kondisi_aktif]
    if alergi_aktif or profil["alergi_lain"]:
        chips.append(f'<span class="chip chip-merah">⚠ Alergi: {", ".join(alergi_aktif + ([profil["alergi_lain"]] if profil["alergi_lain"] else []))}</span>')
    html(f'<div class="kartu pasien"><div class="avatar">{inisial}</div><div style="flex:1">'
         f'<h3>{profil["nama"]}</h3><span class="abu">{pid} · {profil["usia"]} tahun · '
         f'{"Laki-laki" if profil["sex"] == 1 else "Perempuan"} · {len(df)} kunjungan · terakhir '
         f'{pd.to_datetime(terakhir["tanggal"]):%d/%m/%Y}</span><br>{"".join(chips)}</div></div>')
    s_td, w_td = status_td(terakhir["sys"], terakhir["dia"])
    s_imt, w_imt = status_imt(terakhir["imt"])

    # Tanda bahaya tetap di paling atas
    for p in ob.peringatan_darurat(terakhir["sys"], terakhir["dia"], terakhir["glukosa"]):
        peringatan(md_ke_html(p), "merah", "🚨")

    # Keluhan kunjungan terakhir
    if keluhan_akhir:
        html('<div class="kartu"><b>🗣️ Keluhan kunjungan terakhir</b><br>'
             + "".join(f'<span class="chip chip-{"merah" if k in ob.KELUHAN_BAHAYA else "teal"}">{k}</span>'
                       for k in keluhan_akhir)
             + (f'<p class="abu" style="margin:8px 0 0 0">📝 {terakhir["catatan"]}</p>' if terakhir["catatan"] else "")
             + "</div>")
        bahaya = [k for k in keluhan_akhir if k in ob.KELUHAN_BAHAYA]
        if bahaya:
            peringatan(f"<b>Keluhan tanda bahaya: {', '.join(bahaya).lower()}.</b> Evaluasi kemungkinan sindrom koroner "
                       "akut / stroke sebelum melanjutkan; rujuk bila perlu.", "merah", "🚨")
        klasik = [k for k in keluhan_akhir if k in ob.KELUHAN_KLASIK_DM]
        if klasik and terakhir["glukosa"] >= 200 and not profil["dx_dm"]:
            peringatan("<b>Gejala klasik DM + gula darah sewaktu ≥ 200 mg/dL</b> memenuhi kriteria diagnosis DM. "
                       "Pertimbangkan konfirmasi diagnosis.", "merah", "🩸")
        elif klasik and not profil["dx_dm"]:
            peringatan(f"Ada gejala yang mengarah ke DM ({', '.join(klasik).lower()}). Pertimbangkan cek gula darah puasa/HbA1c.",
                       "oranye", "🩸")

    # Tiga kartu angka
    k1, k2, k3 = st.columns(3)
    with k1:
        html(f'<div class="kpi"><div class="lbl">Tekanan darah terakhir</div>'
             f'<div><span class="nilai">{terakhir["sys"]:.0f}/{terakhir["dia"]:.0f}</span> '
             f'<span class="satuan">mmHg</span></div>'
             f'<span class="chip chip-{w_td}">{s_td}</span></div>')
    for kolom, luaran, nama in [(k2, "hipertensi", "Risiko hipertensi"), (k3, "diabetes", "Risiko diabetes")]:
        r = risiko[luaran]
        with kolom:
            if isinstance(r, str):
                html(f'<div class="kpi"><div class="lbl">{nama}</div><div class="abu" style="margin-top:10px">{r}</div></div>')
                continue
            lab, warna, w = LABEL_KAT[r["kategori"]]
            html(f'<div class="kpi"><div class="lbl">{nama}</div><div><span class="nilai">{persen(r["p"])}</span></div>'
                 f'<div class="bar"><div style="width:{min(r["p"] * 100, 100):.0f}%;background:{warna}"></div></div>'
                 f'<span class="chip chip-{w}">{lab}</span> <span class="abu" style="font-size:.8rem">± 6 tahun</span></div>')
            with st.expander("Kenapa skor ini?"):
                html(f'<p style="font-size:.92rem;margin:0">{kalimat_alasan(r["shap"], r["x"])}</p>'
                     f'<p class="abu" style="font-size:.8rem;margin:8px 0 0 0">Rata-rata populasi data {persen(r["rata"])} · '
                     f'pantau ≥ {persen(r["ambang"]["sedang"])} · prioritas skrining ≥ {persen(r["ambang"]["tinggi"])}</p>')
    st.write("")

    # Grafik tren sistolik + hal yang perlu diperhatikan
    kg, kp = st.columns([2, 1])
    with kg:
        with st.container(border=True):
            html('<h3 class="jdl">Tren tekanan sistolik</h3>')
            d = pd.DataFrame({"tanggal": pd.to_datetime(df["tanggal"]), "Sistolik": df["sys"]})
            skala = alt.Scale(domain=[min(d["Sistolik"].min() - 5, 110), max(d["Sistolik"].max() + 5, 150)])
            dasar = alt.Chart(d).encode(x=alt.X("tanggal:T", title=None, axis=alt.Axis(format="%d/%m")))
            area = dasar.mark_area(opacity=.12, color=TEAL, clip=True).encode(y=alt.Y("Sistolik:Q", title=None, scale=skala))
            garis = dasar.mark_line(color=TEAL_TUA, strokeWidth=3,
                                    point=alt.OverlayMarkDef(color=TEAL_TUA, fill="white", size=70, strokeWidth=2)).encode(
                y=alt.Y("Sistolik:Q", scale=skala),
                tooltip=[alt.Tooltip("tanggal:T", format="%d/%m/%Y"), alt.Tooltip("Sistolik:Q", format=".0f")])
            ambang = alt.Chart(pd.DataFrame({"y": [GARIS_AMBANG["Sistolik (mmHg)"]]})).mark_rule(
                color=MERAH, strokeDash=[6, 4], strokeWidth=1.5).encode(y="y:Q")
            label = alt.Chart(d.tail(1)).mark_text(dy=-14, fontWeight=700, fontSize=13, color="#12302F").encode(
                x="tanggal:T", y=alt.Y("Sistolik:Q", scale=skala), text=alt.Text("Sistolik:Q", format=".0f"))
            st.altair_chart((area + garis + ambang + label).properties(height=250, width="container")
                            .configure_view(strokeWidth=0).configure_axis(labelColor="#5B6F6E", gridColor="#E8F0EF"))
            st.caption("Garis merah putus-putus: batas 140 mmHg.")
    with kp:
        with st.container(border=True):
            html('<h3 class="jdl">Perlu diperhatikan</h3>')
            item = [("oranye", "tren", p) for p in peringatan_tren(df)]
            pb = penanda_antropometri(df)
            if pb:
                item.append(("oranye", "awas", pb))
            if terakhir["imt"] >= 23:
                item.append(("oranye", "awas", f"IMT {koma(terakhir['imt'])}, {s_imt.lower()}"))
            if terakhir["merokok"]:
                item.append(("teal", "info", "Saran: edukasi berhenti merokok"))
            if not item:
                item.append(("hijau", "info", "Tidak ada hal yang perlu diperhatikan"))
            html("".join(baris_perhatian(*x) for x in item))

    # Tindak lanjut: 3 kartu, detail muncul saat diklik
    html('<h3 class="jdl" style="margin-top:6px">Tindak lanjut</h3>')
    ada_ht = profil["dx_ht"] or terakhir["sys"] >= 140 or terakhir["dia"] >= 90
    ada_dm = profil["dx_dm"] or terakhir["glukosa"] >= 200
    kat = [r["kategori"] for r in risiko.values() if isinstance(r, dict)]
    if profil["dx_ht"] or profil["dx_dm"]:
        jadwal, isi_kontrol = "tiap bulan", ["Kontrol bulanan sampai target tercapai, lalu tiap 3 bulan.",
                                              "Evaluasi kepatuhan & efek samping obat."]
    elif "tinggi" in kat:
        jadwal, isi_kontrol = "2-4 minggu lagi", ["Ulang pengukuran tekanan darah (2x, jeda 1-2 menit).",
                                                  "Cek gula darah puasa atau HbA1c untuk konfirmasi."]
    elif "sedang" in kat:
        jadwal, isi_kontrol = "3 bulan lagi", ["Ukur ulang tekanan darah & gula darah saat kontrol."]
    else:
        jadwal, isi_kontrol = "6-12 bulan lagi", ["Skrining rutin tekanan darah, gula darah, IMT."]

    edukasi = ["🧂 Garam maksimal 1 sendok teh per hari"]
    if terakhir["imt"] >= 23:
        edukasi.append(f"⚖️ Turunkan berat badan 5-10% (± {terakhir['berat'] * 0.05:.0f}-{terakhir['berat'] * 0.1:.0f} kg)")
    edukasi.append("🚶 Jalan kaki 30 menit, 5 hari per minggu")
    if terakhir["merokok"]:
        edukasi.append("🚭 Berhenti merokok")
    if ada_dm or "Sering haus" in keluhan_akhir or terakhir["glukosa"] >= 140:
        edukasi.append("🥤 Kurangi minuman manis & nasi putih berlebih")
    if profil["dx_ht"] or profil["dx_dm"]:
        edukasi.append("💊 Minum obat teratur walau tidak ada keluhan")

    organ = []
    if ada_ht or ada_dm:
        organ += ["🫀 Jantung: EKG", "🫘 Ginjal: kreatinin, eGFR, albuminuria", "👁️ Mata: funduskopi"]
    if ada_dm:
        organ += ["🦶 Kaki: cek luka & rasa kebas", "🧪 Profil lipid"]
    jml_organ = f"{len(organ)} pemeriksaan" if organ else "belum perlu"

    with st.container(key="tindak"):
        k1, k2, k3 = st.columns(3)
        with k1.expander(f"📅  **Kontrol ulang**  \n{jadwal}"):
            for x in isi_kontrol:
                st.markdown(f"- {x}")
        with k2.expander(f"🥗  **Edukasi pasien**  \n{len(edukasi)} pesan singkat"):
            for x in edukasi:
                st.markdown(x)
        with k3.expander(f"🩺  **Cek komplikasi**  \n{jml_organ}"):
            if organ:
                for x in organ:
                    st.markdown(x)
            else:
                st.markdown("Belum ada tanda hipertensi/DM. Lanjutkan skrining rutin.")

    # Kunjungan terakhir
    baris = []
    for _, rw in df.sort_values("tanggal", ascending=False).head(4).iterrows():
        st_td, w_row = status_td(rw["sys"], rw["dia"])
        baris.append(f'<tr><td>{pd.to_datetime(rw["tanggal"]):%d/%m/%Y}</td>'
                     f'<td class="tebal">{rw["sys"]:.0f}/{rw["dia"]:.0f}</td><td>{koma(rw["imt"])}</td>'
                     f'<td>{rw["glukosa"]:.0f}</td><td><span class="chip chip-{w_row}">{st_td}</span></td></tr>')
    html('<div class="kartu"><h3 class="jdl">Kunjungan terakhir</h3><div style="overflow-x:auto">'
         '<table class="tbl"><thead><tr><th>Tanggal</th><th>Tekanan darah</th><th>IMT</th><th>Gula darah</th>'
         '<th>Status</th></tr></thead><tbody>' + "".join(baris) + '</tbody></table></div></div>')

    with st.expander("Cara membaca kategori risiko"):
        st.markdown(
            "- **Prioritas skrining**: peluang di atas ambang yang dipilih agar model menangkap ±85% kasus "
            "(sensitivitas 85%). Karena itu cukup banyak pasien masuk kategori ini, dan sebagian adalah *alarm palsu*.\n"
            "- **Pantau**: di atas ambang sensitivitas 95%.\n"
            "- Untuk diabetes, kasus baru di data hanya ±5%, sehingga ambangnya rendah (beberapa persen saja). "
            "Selalu baca **angka persen** dan perbandingannya dengan rata-rata, bukan hanya labelnya.")
    tk = tabel_komplikasi()
    if tk is not None:
        tabel, jumlah = tk
        kel = ("Hipertensi + DM" if ada_ht and ada_dm else "Hipertensi saja" if ada_ht
               else "DM saja" if ada_dm else None)
        with st.expander("📚 Data komplikasi di Framingham: mengapa hipertensi + diabetes berbahaya", expanded=False):
            dd = tabel.reset_index().melt("kelompok", var_name="Komplikasi", value_name="Persen")
            ch = alt.Chart(dd).mark_bar(cornerRadiusEnd=6).encode(
                y=alt.Y("kelompok:N", title=None, sort=["Tanpa keduanya", "DM saja", "Hipertensi saja", "Hipertensi + DM"]),
                x=alt.X("Persen:Q", title="% peserta yang mengalami selama pengamatan ±24 tahun"),
                color=alt.Color("kelompok:N", legend=None, scale=alt.Scale(
                    domain=["Tanpa keduanya", "DM saja", "Hipertensi saja", "Hipertensi + DM"],
                    range=["#9FD9D6", ORANYE, "#F08A8D", MERAH])),
                tooltip=["kelompok", "Komplikasi", "Persen"]).properties(height=110, width=230) \
                .facet(facet=alt.Facet("Komplikasi:N", title=None), columns=2)
            st.altair_chart(ch)
            if kel:
                st.markdown(f"Pasien ini masuk kelompok **{kel}** (berdasarkan diagnosis atau nilai kunjungan terakhir). "
                            f"Pada data Framingham, {tabel.at[kel, 'Penyakit kardiovaskular']:.0f}% kelompok ini mengalami "
                            f"penyakit kardiovaskular, dibanding {tabel.at['Tanpa keduanya', 'Penyakit kardiovaskular']:.0f}% "
                            "pada peserta tanpa keduanya.")
            st.caption(f"Jumlah peserta per kelompok (periode 1): {', '.join(f'{k} {v}' for k, v in jumlah.items())}. "
                       "Angka deskriptif untuk edukasi, bukan prediksi individu; belum disesuaikan usia.")

# =====================================================================
# HALAMAN 2 - INPUT KUNJUNGAN
# =====================================================================
if halaman == "Input kunjungan":
    judul_halaman("Kunjungan baru")
    html(f'<div class="abu" style="margin:-4px 0 12px 0">{profil["nama"]} · {pid} · {profil["usia"]} tahun</div>')
    with st.form("input"):
        st.markdown("##### Tekanan darah (mmHg)")
        a, b = st.columns(2)
        sys1 = a.number_input("Sistolik, ukur 1", 60, 260, int(terakhir["sys1"]))
        dia1 = b.number_input("Diastolik, ukur 1", 30, 160, int(terakhir["dia1"]))
        sys2 = a.number_input("Sistolik, ukur 2", 60, 260, int(terakhir["sys2"]))
        dia2 = b.number_input("Diastolik, ukur 2", 30, 160, int(terakhir["dia2"]))
        st.markdown("##### Gula darah sewaktu (mg/dL)")
        glukosa = st.number_input("Hasil pemeriksaan", 20, 800, int(terakhir["glukosa"]))
        c, e = st.columns(2)
        merokok = c.radio("Merokok", [0, 1], index=int(terakhir["merokok"]), horizontal=True,
                          format_func=lambda x: "Ya" if x else "Tidak")
        obat_td = e.radio("Minum obat tekanan darah", [0, 1], index=int(terakhir["obat_td"]), horizontal=True,
                          format_func=lambda x: "Ya" if x else "Tidak")
        with st.expander(f"Berat & tinggi badan · terakhir {terakhir['berat']:.0f} kg, {terakhir['tinggi']:.0f} cm"):
            ukur_bb = st.checkbox("Diukur ulang hari ini")
            f1, f2 = st.columns(2)
            berat = f1.number_input("Berat badan (kg)", 3.0, 250.0, float(terakhir["berat"]))
            tinggi = f2.number_input("Tinggi badan (cm)", 50.0, 220.0, float(terakhir["tinggi"]))
        keluhan = st.pills("Keluhan (opsional)", ob.KELUHAN, selection_mode="multi") or []
        catatan = st.text_input("Catatan / diagnosis kerja (opsional)", placeholder="mis. suspek hipertensi derajat 1")
        tanggal = st.date_input("Tanggal kunjungan", dt.date.today())
        simpan = st.form_submit_button("Simpan & lihat risiko", type="primary")

    alasan = penanda_ukur_ulang(sys1, dia1, sys2)
    if alasan:
        peringatan("<b>Disarankan ukur ulang tekanan darah</b>: " + "; ".join(alasan) + ".", "oranye", "🔁")
    if simpan:
        baru = {"pasien_id": pid, "tanggal": tanggal, "sys1": sys1, "dia1": dia1, "sys2": sys2, "dia2": dia2,
                "berat": berat, "tinggi": tinggi, "antropometri_diukur": ukur_bb, "glukosa": glukosa,
                "merokok": merokok, "obat_td": obat_td,
                "keluhan": ";".join(keluhan), "catatan": catatan}
        st.session_state.kunjungan = pd.concat([kunj, pd.DataFrame([baru])], ignore_index=True)
        simpan_data(st.session_state.pasien, st.session_state.kunjungan)
        st.toast("Kunjungan tersimpan ✅")
        st.session_state["_pindah"] = "Ringkasan"
        st.rerun()

    with st.expander("Riwayat kunjungan"):
        tampil = df[["tanggal", "sys", "dia", "glukosa", "imt", "merokok"]].rename(columns={
            "tanggal": "Tanggal", "sys": "Sistolik", "dia": "Diastolik", "glukosa": "Gula darah",
            "imt": "IMT", "merokok": "Merokok"}).sort_values("Tanggal", ascending=False)
        st.dataframe(tampil.round(1), hide_index=True)

# =====================================================================
# TAB 3 - TREN & FAKTOR RISIKO (RM1 per pasien)
# =====================================================================
if halaman == "Tren":
    judul_halaman("Tren dan faktor risiko")
    panjang = pd.DataFrame({
        "tanggal": pd.to_datetime(df["tanggal"]).tolist() * 4,
        "Variabel": sum([[v] * len(df) for v in GARIS_AMBANG], []),
        "Nilai": list(df["sys"]) + list(df["dia"]) + list(df["imt"]) + list(df["glukosa"]),
    })
    kol = st.columns(2)
    for i, var in enumerate(GARIS_AMBANG):
        d = panjang[panjang["Variabel"] == var]
        batas = GARIS_AMBANG[var]
        lo, hi = min(d["Nilai"].min(), batas), max(d["Nilai"].max(), batas)
        jarak = max((hi - lo) * 0.15, 1)
        skala = alt.Scale(domain=[lo - jarak, hi + jarak])
        dasar = alt.Chart(d).encode(x=alt.X("tanggal:T", title=None, axis=alt.Axis(format="%d %b")))
        area = dasar.mark_area(opacity=.15, color=TEAL, clip=True).encode(
            y=alt.Y("Nilai:Q", title=None, scale=skala))
        garis = dasar.mark_line(color=TEAL, strokeWidth=3, point=alt.OverlayMarkDef(color=TEAL_TUA, size=60)).encode(
            y=alt.Y("Nilai:Q", scale=skala),
            tooltip=[alt.Tooltip("tanggal:T", format="%d/%m/%Y"), alt.Tooltip("Nilai:Q", format=".1f")])
        ambang = alt.Chart(pd.DataFrame({"y": [batas]})).mark_rule(
            color=MERAH, strokeDash=[6, 4], strokeWidth=2).encode(y=alt.Y("y:Q", scale=skala))
        with kol[i % 2]:
            with st.container(border=True):
                st.altair_chart((area + garis + ambang).properties(height=200, title=var, width="container")
                                .configure_view(strokeWidth=0).configure_title(fontSize=14, anchor="start"))
    st.caption("Garis merah putus-putus = ambang klinis (dapat diubah di bagian KONFIGURASI app.py).")

    html('<h3 class="jdl" style="margin-top:8px">Faktor yang paling berpengaruh untuk pasien ini</h3>')
    st.caption("Nilai SHAP: batang merah menaikkan risiko, hijau menurunkan. Makin panjang, makin besar pengaruhnya.")
    kol = st.columns(2)
    for c, luaran in zip(kol, ["hipertensi", "diabetes"]):
        r = risiko[luaran]
        with c:
            with st.container(border=True):
                st.markdown(f"**{luaran.capitalize()}**")
                if isinstance(r, str):
                    st.caption(r)
                    continue
                sv = r["shap"]
                dd = pd.DataFrame({"Faktor": [frasa(f, r["x"][f]) for f in sv.index], "SHAP": sv.values})
                dd["Arah"] = np.where(dd["SHAP"] > 0, "Menaikkan", "Menurunkan")
                ch = alt.Chart(dd).mark_bar(cornerRadiusEnd=5).encode(
                    y=alt.Y("Faktor:N", sort=alt.EncodingSortField("SHAP", op="max", order="descending"), title=None),
                    x=alt.X("SHAP:Q", title="Pengaruh terhadap risiko"),
                    color=alt.Color("Arah:N", scale=alt.Scale(domain=["Menaikkan", "Menurunkan"], range=[MERAH, HIJAU]),
                                    legend=alt.Legend(orient="bottom", title=None)),
                    tooltip=["Faktor", alt.Tooltip("SHAP:Q", format=".3f")]).properties(height=260, width="container")
                st.altair_chart(ch)

# =====================================================================
# TAB 4 - TERAPI & DOSIS (anak dan dewasa, menyesuaikan komplikasi & alergi)
# =====================================================================
if halaman == "Terapi & dosis":
    judul_halaman("Terapi & dosis")
    with st.container(border=True):
        st.markdown("**Diagnosis, kondisi penyerta & alergi**")
        c1, c2 = st.columns([1, 2])
        dx_ht = c1.checkbox("Hipertensi dikonfirmasi dokter", bool(profil["dx_ht"]), key=f"dxht_{pid}")
        dx_dm = c1.checkbox("Diabetes dikonfirmasi dokter", bool(profil["dx_dm"]), key=f"dxdm_{pid}")
        hamil = False
        if boleh_hamil:
            hamil = c1.checkbox("🤰 Sedang hamil", "hamil" in kondisi_aktif, key=f"hamil_{pid}")
        pilihan_kondisi = [k for k in ob.KONDISI if k != "hamil"]
        kondisi = c2.multiselect("Komplikasi / penyakit penyerta", pilihan_kondisi,
                                 default=[k for k in kondisi_aktif if k != "hamil"],
                                 format_func=lambda k: ob.KONDISI[k], key=f"kond_{pid}", placeholder="Tidak ada")
        alergi = c2.multiselect("Alergi obat", ob.opsi_alergi(), default=[a for a in alergi_aktif if a in ob.opsi_alergi()],
                                key=f"alergi_{pid}", placeholder="Tidak ada alergi yang diketahui")
        alergi_lain = c2.text_input("Alergi lain (ketik nama obat/zat, pisahkan koma)", str(profil["alergi_lain"]),
                                    key=f"alergilain_{pid}")
        bb_anak = float(terakhir["berat"])
        if anak:
            bb_anak = c1.number_input("Berat badan (kg)", 3.0, 150.0, bb_anak, key=f"bb_{pid}")
        kondisi_simpan = kondisi + (["hamil"] if hamil else [])
        if (dx_ht, dx_dm, ";".join(kondisi_simpan), ";".join(alergi), alergi_lain) != (
                bool(profil["dx_ht"]), bool(profil["dx_dm"]), ";".join(kondisi_aktif), ";".join(alergi_aktif),
                str(profil["alergi_lain"])):
            perbarui_pasien(pid, dx_ht=dx_ht, dx_dm=dx_dm, kondisi=";".join(kondisi_simpan),
                            alergi=";".join(alergi), alergi_lain=alergi_lain)
            st.rerun()

    for p in ob.peringatan_darurat(terakhir["sys"], terakhir["dia"], terakhir["glukosa"]):
        peringatan(md_ke_html(p), "merah", "🚨")
    if dx_ht and dx_dm:
        peringatan("<b>Hipertensi + diabetes</b>: risiko komplikasi jantung & ginjal tinggi. Target TD &lt; 130/80 mmHg; "
                   "utamakan ACE-inhibitor/ARB.", "merah", "⚠️")
    if kondisi_simpan:
        html('<div class="peringatan p-oranye">🩺 ' + "<br>".join(
            f"<b>{ob.KONDISI[k]}</b>: {ob.SARAN_KONDISI[k]}" for k in kondisi_simpan) + "</div>")

    if not (dx_ht or dx_dm):
        html('<div class="kartu"><p style="margin:0">Belum ada diagnosis terkonfirmasi, jadi obat tidak ditampilkan. '
             'Fokus pada <b>pencegahan</b> dan konfirmasi diagnosis bila skor risiko atau nilai kunjungan tinggi.</p></div>')

    konteks = set(kondisi_simpan)
    if dx_ht and dx_dm:
        konteks |= {"dm"}
    if terakhir["glukosa"] >= 300:
        konteks |= {"gds_sangat_tinggi"}

    for aktif, luaran, judul in [(dx_ht, "hipertensi", "🫀 Hipertensi"), (dx_dm, "diabetes", "🩸 Diabetes melitus")]:
        if not aktif:
            continue
        kelompok = "anak" if anak else "dewasa"
        daftar = (ob.OBAT_ANAK if anak else ob.OBAT_DEWASA)[luaran]
        utama, alternatif, tidak = ob.pilih_obat(daftar, konteks, alergi, alergi_lain)
        html(f"<h3>{judul} · 3 pilihan utama</h3>")
        st.caption(f"Pasien {kelompok}, {profil['usia']} tahun. Urutan menyesuaikan pedoman, komplikasi, dan alergi.")
        kol = st.columns(3)
        for i, o in enumerate(utama):
            if anak:
                dosis, ket = ob.hitung_dosis_anak(o, bb_anak, profil["usia"])
                dosis = dosis or "Tidak dihitung"
            else:
                dosis, ket = o["dosis"], f"maks {o['maks']}"
            with kol[i]:
                html(f'<div class="obat" style="border-top:5px solid {TEAL};min-height:170px">'
                     f'<span class="chip chip-teal">#{i + 1} · {o["golongan"]}</span>'
                     f'<div class="nm" style="font-size:1.15rem;margin-top:6px">{o["nama"]}</div>'
                     f'<div style="font-size:1.1rem;font-weight:700;color:{TEAL_TUA};margin-top:4px">{dosis}</div>'
                     f'<div class="abu">{ket}</div>'
                     f'<div style="font-size:.82rem;margin-top:6px;color:#166534">✓ {ob.alasan_pilih(o, konteks)}</div></div>')
        if not utama:
            peringatan("Tidak ada obat dalam daftar yang aman untuk kondisi/alergi pasien. Rujuk dokter spesialis.", "merah")
        with st.expander("ℹ️ Catatan, sumber & alternatif"):
            for o in utama:
                st.markdown(f"**{o['nama']}**: {o.get('catatan') or o.get('teks', '')} _(Sumber: {o['sumber']})_")
            st.markdown("**Strategi pedoman:**\n" + "\n".join(f"- {x}" for x in ob.STRATEGI[f"{luaran}_{kelompok}"]))
            if alternatif:
                st.markdown("**Alternatif lain:** " + ", ".join(o["nama"] for o in alternatif))
            if tidak:
                st.markdown("**Tidak disarankan untuk pasien ini:**\n" + "\n".join(
                    f"- ~~{o['nama']}~~: {alasan}" for o, alasan in tidak))

    html(f'<p class="abu" style="font-size:.8rem;margin-top:12px">💊 Dosis dari pedoman PERHI, PERKENI, AAP, ISPAD · '
         f'Status: <b>{ob.STATUS_VALIDASI}</b> · Cek izin edar di '
         f'<a href="https://cekbpom.pom.go.id" target="_blank">cekbpom.pom.go.id</a></p>')

# =====================================================================
# TAB 5 - BUKTI MODEL (RM1 global + RM2)
# =====================================================================
if halaman == "Bukti model":
    judul_halaman("Bukti model")
    paket = muat_model()
    ada_hasil = os.path.isdir(FOLDER_HASIL)
    html("<h3>RM2 · Model mana yang terbaik?</h3>")
    f16 = os.path.join(FOLDER_HASIL, "4_hasil_16_kombinasi.csv")
    if ada_hasil and os.path.exists(f16):
        h = pd.read_csv(f16)
        for luaran in ["hipertensi", "diabetes"]:
            hl = h[h["Luaran"] == luaran]
            terbaik = hl.sort_values("AUC OOF (latih)", ascending=False).iloc[0]
            c1, c2 = st.columns([1, 2])
            with c1:
                html(f'<div class="kartu"><div class="abu">{luaran.capitalize()} · model terbaik</div>'
                     f'<div style="font-size:1.3rem;font-weight:700;color:{TEAL_TUA}">{terbaik["Algoritma"]}</div>'
                     f'<div class="abu">{terbaik["Kelompok fitur"]}</div><hr style="margin:8px 0">'
                     f'<p style="margin:2px 0">AUC uji <b>{terbaik["AUC uji"]:.3f}</b> ({terbaik["AUC 95% CI"]})</p>'
                     f'<p style="margin:2px 0">Sensitivitas <b>{terbaik["Sensitivitas"]:.2f}</b> · '
                     f'Spesifisitas <b>{terbaik["Spesifisitas"]:.2f}</b></p>'
                     f'<p class="abu" style="font-size:.8rem;margin-top:8px">Di app: {paket[luaran]["algoritma"]} '
                     f'(fitur "Inti, nilai terakhir", agar bisa diisi dari satu formulir kunjungan).</p></div>')
            with c2:
                dasar = alt.Chart(hl).encode(
                    x=alt.X("Algoritma:N", title=None, axis=alt.Axis(labelAngle=0)),
                    y=alt.Y("Kelompok fitur:N", title=None))
                kotak = dasar.mark_rect(cornerRadius=8).encode(
                    color=alt.Color("AUC uji:Q", scale=alt.Scale(range=["#E6F6F5", TEAL_TUA]), legend=None),
                    tooltip=["Algoritma", "Kelompok fitur", "AUC uji", "Sensitivitas", "Spesifisitas"])
                teks = dasar.mark_text(fontSize=14, fontWeight="bold").encode(
                    text=alt.Text("AUC uji:Q", format=".3f"),
                    color=alt.condition(alt.datum["AUC uji"] > hl["AUC uji"].median(), alt.value("white"), alt.value("#133B3A")))
                st.altair_chart((kotak + teks).properties(height=230, width="container",
                                title=f"AUC data uji · {luaran} (makin gelap makin baik)"))
        with st.expander("Tabel lengkap 16 kombinasi"):
            st.dataframe(h, hide_index=True)
    else:
        st.info("Folder hasil/ belum ada. Jalankan python latih_model.py untuk membuat tabel perbandingan model.")

    html("<h3>RM1 · Variabel apa yang paling berpengaruh?</h3>")
    kol = st.columns(2)
    for c, luaran in zip(kol, ["hipertensi", "diabetes"]):
        f = os.path.join(FOLDER_HASIL, f"6_shap_kepentingan_{luaran}.csv")
        with c:
            with st.container(border=True):
                if not os.path.exists(f):
                    st.caption(f"{f} belum ada.")
                    continue
                imp = pd.read_csv(f, index_col=0).head(8).reset_index()
                imp.columns = ["fitur", "nilai"]
                imp["Variabel"] = imp["fitur"].map(lambda x: NAMA_FITUR.get(x, x))
                st.altair_chart(alt.Chart(imp).mark_bar(cornerRadiusEnd=5, color=TEAL).encode(
                    y=alt.Y("Variabel:N", sort="-x", title=None), x=alt.X("nilai:Q", title="Rata-rata |SHAP|"),
                    tooltip=["Variabel", alt.Tooltip("nilai:Q", format=".3f")]
                ).properties(height=250, width="container", title=f"8 variabel teratas · {luaran}"))
                gb = os.path.join(FOLDER_HASIL, f"6_shap_{luaran}.png")
                if os.path.exists(gb):
                    with st.expander("Lihat grafik SHAP beeswarm"):
                        st.image(gb, width=520)
                        st.caption("Tiap titik = satu pasien. Merah = nilai variabel tinggi. "
                                   "Titik di kanan = menaikkan risiko.")

    html("<h3>Seberapa bisa dipercaya angkanya?</h3>")
    c1, c2 = st.columns(2)
    with c1:
        fa = os.path.join(FOLDER_HASIL, "5_pilihan_ambang.csv")
        if os.path.exists(fa):
            with st.container(border=True):
                st.markdown("**Pilihan ambang (trade-off kasus terlewat vs alarm palsu)**")
                st.dataframe(pd.read_csv(fa), hide_index=True)
        fg = os.path.join(FOLDER_HASIL, "5_analisis_per_kelompok.csv")
        if os.path.exists(fg):
            with st.container(border=True):
                st.markdown("**Performa per kelompok (keadilan model)**")
                st.dataframe(pd.read_csv(fg), hide_index=True)
    with c2:
        fk = os.path.join(FOLDER_HASIL, "7_kurva_kalibrasi.png")
        if os.path.exists(fk):
            with st.container(border=True):
                st.markdown("**Kurva kalibrasi**")
                st.image(fk, width=560)
                st.caption("Makin dekat ke garis diagonal, makin sesuai peluang prediksi dengan kejadian nyata.")

html(f'<div class="disclaimer">⚠️ {DISCLAIMER}</div>')
