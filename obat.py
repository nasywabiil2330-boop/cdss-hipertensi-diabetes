"""
Basis pengetahuan terapi untuk prototipe CDSS (hipertensi & diabetes melitus).

PENTING
- Semua angka di file ini adalah DRAF dari pedoman yang umum dipakai dan
  WAJIB diperiksa ulang oleh dokter mitra sebelum prototipe dipakai/dipresentasikan.
- Rekomendasi HANYA ditampilkan untuk diagnosis yang sudah dikonfirmasi dokter,
  TIDAK dipicu langsung oleh skor risiko model ML.
- Ketersediaan produk & nomor izin edar di Indonesia dicek di https://cekbpom.pom.go.id
  (data produk terdaftar BPOM; BPOM tidak memuat pedoman dosis).

Sumber acuan (cek edisi terbaru):
  [PERHI]   Konsensus Penatalaksanaan Hipertensi 2019, Perhimpunan Dokter Hipertensi Indonesia
  [PERKENI] Pedoman Pengelolaan dan Pencegahan DM Tipe 2 Dewasa di Indonesia 2021
  [AAP]     Flynn et al., Clinical Practice Guideline for High Blood Pressure in Children
            and Adolescents, Pediatrics 2017
  [ISPAD]   ISPAD Clinical Practice Consensus Guidelines 2022
  [LABEL]   Informasi produk / label obat yang disetujui

Cara kerja pemilihan "3 obat utama":
  skor  : urutan dasar (makin kecil makin diutamakan, mengikuti lini pertama pedoman)
  naik  : kondisi yang membuat obat lebih diutamakan (skor dikurangi 2 per kondisi)
  hindari: kondisi yang membuat obat tidak disarankan
  kelas : obat dengan kelas sama tidak dipilih bersamaan (mis. ACE-inhibitor dan ARB = "RAAS")
  sulfa : True bila perlu hati-hati pada alergi sulfonamid
"""

STATUS_VALIDASI = "BELUM divalidasi dokter mitra"   # ganti setelah diperiksa dr. pembimbing

# ---------------------------------------------------------------------------
# DEWASA (>= 18 tahun)
# ---------------------------------------------------------------------------
OBAT_DEWASA = {
    "hipertensi": [
        {"nama": "Kandesartan", "golongan": "ARB", "kelas": "RAAS", "skor": 1.0,
         "naik": ["dm", "pgk", "pjk", "gagal_jantung", "stroke"], "hindari": ["hamil", "hiperkalemia"],
         "dosis": "8 mg 1x/hari", "maks": "32 mg/hari",
         "catatan": "Cek kalium & kreatinin 1-2 minggu setelah mulai.", "sumber": "PERHI 2019; LABEL"},
        {"nama": "Amlodipin", "golongan": "CCB", "kelas": "CCB", "skor": 1.1, "naik": ["stroke"], "hindari": [],
         "dosis": "5 mg 1x/hari", "maks": "10 mg/hari",
         "catatan": "Lansia/rapuh mulai 2,5 mg. Efek samping edema tungkai.", "sumber": "PERHI 2019; LABEL"},
        {"nama": "Hidroklorotiazid (HCT)", "golongan": "Diuretik tiazid", "kelas": "Diuretik", "skor": 2.0,
         "naik": [], "hindari": ["gout", "hamil"], "sulfa": True,
         "dosis": "12,5 mg 1x/hari pagi", "maks": "25 mg/hari",
         "catatan": "Pantau natrium, kalium, asam urat, gula darah.", "sumber": "PERHI 2019; LABEL"},
        {"nama": "Losartan", "golongan": "ARB", "kelas": "RAAS", "skor": 2.2,
         "naik": ["gout"], "hindari": ["hamil", "hiperkalemia"],
         "dosis": "50 mg 1x/hari", "maks": "100 mg/hari",
         "catatan": "Efek urikosurik ringan. Cek kalium & kreatinin.", "sumber": "PERHI 2019; LABEL"},
        {"nama": "Lisinopril", "golongan": "ACE-inhibitor", "kelas": "RAAS", "skor": 2.5,
         "naik": ["dm", "pgk", "pjk", "gagal_jantung"], "hindari": ["hamil", "hiperkalemia", "angioedema"],
         "dosis": "10 mg 1x/hari", "maks": "40 mg/hari",
         "catatan": "Mulai 5 mg bila gangguan ginjal/pakai diuretik. Batuk kering. Jangan dikombinasi dengan ARB.",
         "sumber": "PERHI 2019; LABEL"},
        {"nama": "Kaptopril", "golongan": "ACE-inhibitor", "kelas": "RAAS", "skor": 3.5,
         "naik": [], "hindari": ["hamil", "hiperkalemia", "angioedema"],
         "dosis": "12,5-25 mg 2-3x/hari", "maks": "150 mg/hari",
         "catatan": "Masa kerja pendek; banyak tersedia di FKTP.", "sumber": "PERHI 2019; LABEL"},
        {"nama": "Bisoprolol", "golongan": "Beta-bloker", "kelas": "BB", "skor": 4.0,
         "naik": ["pjk", "gagal_jantung", "pjk"], "hindari": ["asma"],
         "dosis": "2,5-5 mg 1x/hari", "maks": "10 mg/hari",
         "catatan": "Bukan lini pertama kecuali ada PJK, gagal jantung, atau AF.", "sumber": "PERHI 2019; LABEL"},
        {"nama": "Spironolakton", "golongan": "Antagonis mineralokortikoid", "kelas": "MRA", "skor": 5.0,
         "naik": ["gagal_jantung"], "hindari": ["hiperkalemia", "pgk_berat", "hamil"],
         "dosis": "25 mg 1x/hari", "maks": "50 mg/hari",
         "catatan": "Tambahan pada hipertensi resisten. Pantau kalium.", "sumber": "PERHI 2019"},
        {"nama": "Nifedipin lepas lambat", "golongan": "CCB", "kelas": "CCB", "skor": 6.0,
         "naik": ["hamil", "hamil", "hamil"], "hindari": [],
         "dosis": "30 mg 1x/hari", "maks": "90 mg/hari",
         "catatan": "Pilihan pada kehamilan. Jangan memakai sediaan kerja cepat.", "sumber": "PERHI 2019; LABEL"},
        {"nama": "Metildopa", "golongan": "Agonis alfa-2 sentral", "kelas": "Sentral", "skor": 6.0,
         "naik": ["hamil", "hamil", "hamil"], "hindari": [],
         "dosis": "250 mg 2-3x/hari", "maks": "3.000 mg/hari",
         "catatan": "Pilihan pada kehamilan. Efek samping mengantuk.", "sumber": "PERHI 2019; LABEL"},
    ],
    "diabetes": [
        {"nama": "Metformin", "golongan": "Biguanid", "kelas": "Biguanid", "skor": 1.0,
         "naik": [], "hindari": ["pgk_berat"],
         "dosis": "500 mg 1-2x/hari bersama makan", "maks": "2.000-3.000 mg/hari",
         "catatan": "Naikkan bertahap. eGFR 30-44: maks 1.000 mg/hari; eGFR < 30: kontraindikasi.",
         "sumber": "PERKENI 2021; LABEL"},
        {"nama": "Glimepirid", "golongan": "Sulfonilurea", "kelas": "SU", "skor": 2.2,
         "naik": [], "hindari": ["hamil"], "sulfa": True,
         "dosis": "1 mg 1x/hari sebelum makan pagi", "maks": "8 mg/hari",
         "catatan": "Risiko hipoglikemia, hati-hati pada lansia & gangguan ginjal.", "sumber": "PERKENI 2021; LABEL"},
        {"nama": "Empagliflozin", "golongan": "SGLT2-inhibitor", "kelas": "SGLT2", "skor": 2.5,
         "naik": ["pjk", "gagal_jantung", "pgk"], "hindari": ["hamil"],
         "dosis": "10 mg 1x/hari", "maks": "25 mg/hari",
         "catatan": "Melindungi jantung & ginjal. Risiko infeksi saluran kemih/genital.", "sumber": "PERKENI 2021; LABEL"},
        {"nama": "Gliklazid", "golongan": "Sulfonilurea", "kelas": "SU", "skor": 2.6,
         "naik": [], "hindari": ["hamil"], "sulfa": True,
         "dosis": "40-80 mg 1-2x/hari", "maks": "320 mg/hari",
         "catatan": "Risiko hipoglikemia.", "sumber": "PERKENI 2021; LABEL"},
        {"nama": "Akarbose", "golongan": "Penghambat alfa-glukosidase", "kelas": "AGI", "skor": 3.0,
         "naik": [], "hindari": ["hamil"],
         "dosis": "50 mg 3x/hari saat suapan pertama", "maks": "300 mg/hari",
         "catatan": "Efek samping kembung/flatulen.", "sumber": "PERKENI 2021; LABEL"},
        {"nama": "Insulin basal", "golongan": "Insulin", "kelas": "Insulin", "skor": 4.0,
         "naik": ["hamil", "hamil", "gds_sangat_tinggi", "pgk_berat"], "hindari": [],
         "dosis": "10 unit atau 0,1-0,2 unit/kg malam hari", "maks": "titrasi sesuai gula darah puasa",
         "catatan": "Untuk gula darah sangat tinggi/gejala dekompensasi, kehamilan, atau PGK berat.",
         "sumber": "PERKENI 2021"},
    ],
}

# ---------------------------------------------------------------------------
# ANAK (< 18 tahun) - dihitung per kg, dibatasi dosis maksimum
# ---------------------------------------------------------------------------
OBAT_ANAK = {
    "hipertensi": [
        {"nama": "Amlodipin", "golongan": "CCB", "kelas": "CCB", "skor": 1.0, "naik": [], "hindari": [],
         "usia_min": 6, "mg_per_kg": None, "dosis_tetap_mg": 2.5, "maks_mg_hari": 5.0, "frekuensi": "1x/hari",
         "teks": "2,5-5 mg 1x/hari (usia 6-17 tahun)", "sumber": "AAP 2017; LABEL"},
        {"nama": "Lisinopril", "golongan": "ACE-inhibitor", "kelas": "RAAS", "skor": 1.5,
         "naik": ["dm", "pgk"], "hindari": ["hamil", "hiperkalemia", "angioedema"],
         "usia_min": 6, "mg_per_kg": 0.07, "batas_awal_mg": 5.0, "maks_mg_per_kg": 0.6, "maks_mg_hari": 40.0,
         "frekuensi": "1x/hari", "teks": "awal 0,07 mg/kg (maks 5 mg); maks 0,6 mg/kg/hari (≤ 40 mg)",
         "sumber": "AAP 2017; LABEL"},
        {"nama": "Losartan", "golongan": "ARB", "kelas": "RAAS", "skor": 1.6,
         "naik": ["dm", "pgk"], "hindari": ["hamil", "hiperkalemia"],
         "usia_min": 6, "mg_per_kg": 0.7, "batas_awal_mg": 50.0, "maks_mg_per_kg": 1.4, "maks_mg_hari": 100.0,
         "frekuensi": "1x/hari", "teks": "awal 0,7 mg/kg (maks 50 mg); maks 1,4 mg/kg/hari (≤ 100 mg)",
         "sumber": "AAP 2017; LABEL"},
        {"nama": "Hidroklorotiazid (HCT)", "golongan": "Diuretik tiazid", "kelas": "Diuretik", "skor": 2.0,
         "naik": [], "hindari": ["gout"], "sulfa": True,
         "usia_min": 6, "mg_per_kg": 1.0, "batas_awal_mg": 25.0, "maks_mg_per_kg": 2.0, "maks_mg_hari": 37.5,
         "frekuensi": "1x/hari", "teks": "awal 1 mg/kg/hari; maks 2 mg/kg/hari (≤ 37,5 mg)", "sumber": "AAP 2017"},
    ],
    "diabetes": [
        {"nama": "Metformin", "golongan": "Biguanid (DM tipe 2)", "kelas": "Biguanid", "skor": 1.0,
         "naik": [], "hindari": ["pgk_berat"],
         "usia_min": 10, "mg_per_kg": None, "dosis_tetap_mg": 500.0, "maks_mg_hari": 2000.0, "frekuensi": "1-2x/hari",
         "teks": "500 mg 1-2x/hari, naik 500 mg tiap 1-2 minggu; maks 2.000 mg/hari", "sumber": "ISPAD 2022; LABEL"},
        {"nama": "Insulin", "golongan": "Insulin (DM tipe 1 / tipe 2 berat)", "kelas": "Insulin", "skor": 1.5,
         "naik": ["gds_sangat_tinggi"], "hindari": [],
         "usia_min": 0, "mg_per_kg": None, "dosis_tetap_mg": None, "maks_mg_hari": None, "frekuensi": "-",
         "teks": "Dosis individual oleh dokter spesialis anak.", "sumber": "ISPAD 2022"},
    ],
}

# ---------------------------------------------------------------------------
# KONDISI PENYERTA / KOMPLIKASI
# ---------------------------------------------------------------------------
KONDISI = {
    "hamil": "Sedang hamil",
    "pgk": "Gangguan ginjal (eGFR 30-59)",
    "pgk_berat": "Gangguan ginjal berat (eGFR < 30)",
    "pjk": "Penyakit jantung koroner",
    "gagal_jantung": "Gagal jantung",
    "stroke": "Riwayat stroke",
    "asma": "Asma / PPOK",
    "gout": "Asam urat / gout",
    "hiperkalemia": "Riwayat kalium tinggi",
    "angioedema": "Riwayat angioedema",
}

SARAN_KONDISI = {
    "hamil": "ACE-inhibitor & ARB dilarang. Pilih nifedipin lepas lambat atau metildopa; DM dengan insulin. Rujuk Sp.OG.",
    "pgk": "Utamakan ACE-inhibitor/ARB; pantau kreatinin & kalium. Metformin maks 1.000 mg/hari bila eGFR 30-44.",
    "pgk_berat": "Metformin & spironolakton dilarang. Rujuk Sp.PD.",
    "pjk": "Utamakan beta-bloker + ACE-inhibitor/ARB; untuk DM utamakan SGLT2-inhibitor.",
    "gagal_jantung": "Utamakan ACE-inhibitor/ARB, beta-bloker, SGLT2-inhibitor. Rujuk Sp.JP.",
    "stroke": "ACE-inhibitor/ARB + CCB atau diuretik; target tekanan darah lebih ketat.",
    "asma": "Hindari beta-bloker.",
    "gout": "Hindari diuretik tiazid; losartan bisa jadi pilihan.",
    "hiperkalemia": "Hati-hati ACE-inhibitor, ARB, spironolakton.",
    "angioedema": "ACE-inhibitor dilarang.",
}

KELUHAN = ["Sakit kepala / tengkuk berat", "Pusing", "Penglihatan kabur", "Sering haus", "Sering buang air kecil",
           "Sering lapar", "Berat badan turun tanpa sebab", "Kesemutan / kebas", "Luka sulit sembuh",
           "Mudah lelah", "Nyeri dada", "Sesak napas", "Lemah separuh badan / bicara pelo"]
KELUHAN_BAHAYA = {"Nyeri dada", "Sesak napas", "Lemah separuh badan / bicara pelo"}
KELUHAN_KLASIK_DM = {"Sering haus", "Sering buang air kecil", "Sering lapar", "Berat badan turun tanpa sebab"}

STRATEGI = {
    "hipertensi_dewasa": [
        "Gaya hidup untuk semua: kurangi garam, turunkan berat badan, aktif bergerak, berhenti merokok.",
        "Umumnya mulai **2 obat** (ACE-inhibitor/ARB + CCB atau diuretik), sebaiknya pil tunggal.",
        "Target < 140/90, idealnya < 130/80 mmHg bila dapat ditoleransi. Jangan gabungkan ACE-inhibitor dengan ARB.",
    ],
    "diabetes_dewasa": [
        "Edukasi, pengaturan makan, dan aktivitas fisik untuk semua.",
        "Metformin lini pertama; tambah obat kedua bila target belum tercapai dalam 3 bulan.",
        "Ada penyakit jantung/ginjal: utamakan SGLT2-inhibitor. Gula sangat tinggi dengan gejala: pertimbangkan insulin.",
    ],
    "hipertensi_anak": [
        "Usia < 13 tahun didiagnosis dengan **persentil** tekanan darah; usia ≥ 13 tahun bila ≥ 130/80 mmHg.",
        "Mulai dari gaya hidup; obat bila tetap tinggi, bergejala, atau ada DM/penyakit ginjal.",
        "Cari penyebab sekunder. **Rujuk dokter spesialis anak.**",
    ],
    "diabetes_anak": [
        "Pada anak, DM tipe 1 lebih sering → insulin. **Rujuk dokter spesialis anak.**",
        "DM tipe 2 pada remaja ≥ 10 tahun tanpa ketosis: metformin + gaya hidup.",
    ],
}


def opsi_alergi():
    """Pilihan alergi: zat aktif, golongan, dan sulfonamid."""
    nama, gol = set(), set()
    for kumpulan in (OBAT_DEWASA, OBAT_ANAK):
        for daftar in kumpulan.values():
            for o in daftar:
                nama.add(o["nama"])
                gol.add(o["golongan"].split(" (")[0])
    return ["Sulfonamid (sulfa)"] + sorted(gol) + sorted(nama)


def cek_alergi(o, alergi, alergi_lain=""):
    """Kembalikan alasan bila obat bentrok dengan alergi pasien, None bila aman."""
    if o["nama"] in alergi:
        return f"alergi {o['nama']}"
    if o["golongan"].split(" (")[0] in alergi:
        return f"alergi golongan {o['golongan'].split(' (')[0]}"
    if o.get("sulfa") and "Sulfonamid (sulfa)" in alergi:
        return "alergi sulfa (kemungkinan reaksi silang)"
    for kata in [k.strip().lower() for k in alergi_lain.replace(";", ",").split(",") if k.strip()]:
        if kata in o["nama"].lower() or kata in o["golongan"].lower():
            return f"alergi {kata}"
    return None


def pilih_obat(daftar, konteks, alergi, alergi_lain="", n=3):
    """Urutkan obat; kembalikan (utama, alternatif, tidak_disarankan[(obat, alasan)])."""
    tidak, kandidat = [], []
    for o in daftar:
        bentrok = [KONDISI.get(k, k) for k in o["hindari"] if k in konteks]
        al = cek_alergi(o, alergi, alergi_lain)
        if bentrok or al:
            tidak.append((o, ", ".join(([al] if al else []) + bentrok)))
            continue
        skor = o["skor"] - 2 * sum(1 for k in o["naik"] if k in konteks)
        kandidat.append((skor, o))
    kandidat.sort(key=lambda t: t[0])
    utama, kelas_dipakai, alternatif = [], set(), []
    for _, o in kandidat:
        if len(utama) < n and o["kelas"] not in kelas_dipakai:
            utama.append(o)
            kelas_dipakai.add(o["kelas"])
        else:
            alternatif.append(o)
    return utama, alternatif, tidak


def alasan_pilih(o, konteks):
    cocok = [k for k in dict.fromkeys(o["naik"]) if k in konteks]
    label = {"dm": "ada diabetes", "pgk": "ada gangguan ginjal", "pgk_berat": "ada gangguan ginjal berat",
             "pjk": "ada PJK", "gagal_jantung": "ada gagal jantung", "stroke": "riwayat stroke",
             "gout": "ada gout", "hamil": "aman untuk kehamilan", "gds_sangat_tinggi": "gula darah sangat tinggi"}
    if cocok:
        return "Diutamakan: " + ", ".join(label.get(k, k) for k in cocok)
    return "Lini pertama" if o["skor"] <= 2.5 else "Pilihan tambahan (obat lini pertama lain tidak cocok)"


def peringatan_darurat(sys, dia, glukosa):
    p = []
    if sys >= 180 or dia >= 120:
        p.append("**Tekanan darah ≥ 180/120 mmHg (krisis hipertensi).** Cek tanda kerusakan organ; bila ada, rujuk gawat darurat.")
    if glukosa >= 300:
        p.append("**Gula darah ≥ 300 mg/dL.** Cek dehidrasi, keton, kesadaran. Pertimbangkan rujukan.")
    if glukosa < 70:
        p.append("**Gula darah < 70 mg/dL (hipoglikemia).** Beri 15 g glukosa cepat serap segera.")
    return p


def hitung_dosis_anak(obat, bb, usia):
    """Kembalikan (teks dosis, keterangan) atau (None, alasan) bila tidak dihitung."""
    if usia < obat["usia_min"]:
        return None, f"Hanya untuk usia ≥ {obat['usia_min']} tahun. Rujuk dokter spesialis anak."
    if obat.get("mg_per_kg"):
        awal = min(obat["mg_per_kg"] * bb, obat["batas_awal_mg"])
        maks = min(obat["maks_mg_per_kg"] * bb, obat["maks_mg_hari"])
        return (f"{awal:.1f} mg {obat['frekuensi']}",
                f"{obat['mg_per_kg']} mg/kg × {bb:.1f} kg; batas atas {maks:.1f} mg/hari")
    if obat.get("dosis_tetap_mg"):
        return f"{obat['dosis_tetap_mg']:g} mg {obat['frekuensi']}", f"maks {obat['maks_mg_hari']:g} mg/hari"
    return None, obat["teks"]
