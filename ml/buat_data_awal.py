"""
Membuat data awal simulasi (5 pasien x 8 kunjungan mingguan + 2 antrean hari ini) yang sama
dengan data demo versi Streamlit (data_demo() di app.py), untuk:
  - supabase/data_awal.sql      (dijalankan di Supabase SQL Editor)
  - web/src/lib/data/awal.json  (mode demo tanpa Supabase)
Tanggal ditulis relatif terhadap hari ini, jadi data selalu terlihat baru.
Jalankan dari folder utama repo:  python ml/buat_data_awal.py
"""
import json
import os

import numpy as np

AKAR = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
HARI_INI_USIA = (2026, 12, 13)   # usia di bawah dihitung pada tanggal ini

ICD10 = [
    ("I10", "Hipertensi esensial (primer)"), ("I11.9", "Penyakit jantung hipertensif tanpa gagal jantung"),
    ("E11.9", "Diabetes melitus tipe 2 tanpa komplikasi"), ("E10.9", "Diabetes melitus tipe 1 tanpa komplikasi"),
    ("E78.5", "Hiperlipidemia, tidak spesifik"), ("E66.9", "Obesitas, tidak spesifik"),
    ("R03.0", "Tekanan darah meningkat tanpa diagnosis hipertensi"), ("R73.9", "Hiperglikemia, tidak spesifik"),
    ("R51", "Nyeri kepala"), ("R42", "Pusing dan rasa melayang"), ("R50.9", "Demam, tidak spesifik"),
    ("I20.9", "Angina pektoris, tidak spesifik"), ("J06.9", "Infeksi saluran napas atas akut, tidak spesifik"),
    ("J45.9", "Asma, tidak spesifik"), ("K29.7", "Gastritis, tidak spesifik"), ("A09", "Diare dan gastroenteritis"),
    ("N39.0", "Infeksi saluran kemih, lokasi tidak spesifik"), ("N18.9", "Penyakit ginjal kronik, tidak spesifik"),
    ("M79.1", "Mialgia"), ("Z72.0", "Penggunaan tembakau"), ("Z00.0", "Pemeriksaan kesehatan umum"),
]

PASIEN = [  # no_rm, nama, jk, usia, riwayat_ht, riwayat_dm, kondisi, alergi, penjamin
    ("RM-000123", "Budi Santoso", "L", 52, False, False, [], None, "BPJS"),
    ("RM-000124", "Sari Wulandari", "P", 47, False, False, [], None, "Umum"),
    ("RM-000125", "Andi Pratama", "L", 58, True, True, ["pgk"], "Sulfonamid (sulfa)", "BPJS"),
    ("RM-000126", "Rina Kusuma", "P", 55, False, False, [], None, "BPJS"),
    ("RM-000127", "Dimas Saputra", "L", 14, True, False, [], None, "Umum"),
]
POLA = {"RM-000123": lambda i: 128, "RM-000124": lambda i: 124 + 1.5 * i, "RM-000125": lambda i: 138 + 3.5 * i,
        "RM-000126": lambda i: 135 + (8 if i % 2 == 0 else -8), "RM-000127": lambda i: 132 + 0.5 * i}
TUBUH = {"RM-000123": (72, 168), "RM-000124": (63, 156), "RM-000125": (80, 165), "RM-000126": (66, 158), "RM-000127": (58, 160)}
GULA = {"RM-000123": 100, "RM-000124": 105, "RM-000125": 160, "RM-000126": 98, "RM-000127": 95}
DIAG = {"RM-000123": ["Z00.0"], "RM-000124": ["Z00.0"], "RM-000125": ["I10", "E11.9"], "RM-000126": ["R03.0"], "RM-000127": ["I10"]}
ANTREAN = ["RM-000123", "RM-000126"]   # kunjungan hari ini, status menunggu

rng = np.random.default_rng(7)
kunjungan = []
for rm, f in POLA.items():
    for i in range(8):
        s = f(i) + rng.normal(0, 1)
        d = s * 0.62 + rng.normal(0, 2)
        kunjungan.append({
            "no_rm": rm, "hari_lalu": 7 * (8 - i),
            "sistolik1": round(s + 4), "diastolik1": round(d + 2), "sistolik2": round(s), "diastolik2": round(d),
            "berat_kg": float(TUBUH[rm][0]), "tinggi_cm": float(TUBUH[rm][1]), "antropometri_diukur": i in (0, 1),
            "gula_sewaktu": round(GULA[rm] + rng.normal(0, 8) + (3 * i if rm == "RM-000125" else 0)),
            "merokok": rm in ("RM-000123", "RM-000125"),
            "keluhan": (["Sering haus", "Sering buang air kecil", "Kesemutan / kebas"] if rm == "RM-000125" and i == 7 else []),
            "diagnosis": DIAG[rm],
        })

y, m, dd = HARI_INI_USIA
pasien = [{"no_rm": p[0], "nama": p[1], "jenis_kelamin": p[2], "tanggal_lahir": f"{y - p[3]}-03-02",
           "riwayat_ht": p[4], "riwayat_dm": p[5], "kondisi": p[6], "alergi": p[7], "penjamin": p[8]} for p in PASIEN]

os.makedirs(os.path.join(AKAR, "web", "src", "lib", "data"), exist_ok=True)
with open(os.path.join(AKAR, "web", "src", "lib", "data", "awal.json"), "w", encoding="utf-8") as fp:
    json.dump({"icd10": [{"kode": k, "nama": n} for k, n in ICD10], "pasien": pasien,
               "kunjungan": kunjungan, "antrean": ANTREAN}, fp, ensure_ascii=False, indent=1)

q = lambda v: "null" if v is None else ("true" if v is True else "false" if v is False else
                                         f"'{v}'" if isinstance(v, str) else str(v))
arr = lambda xs: "'{" + ",".join('"' + x + '"' for x in xs) + "}'"
sql = ["-- Data awal simulasi (bukan pasien nyata). Dibuat oleh ml/buat_data_awal.py. Aman dijalankan berulang.",
       "insert into icd10 (kode, nama) values"]
sql.append(",\n".join(f"  ('{k}', '{n}')" for k, n in ICD10) + "\non conflict (kode) do update set nama = excluded.nama;\n")
sql.append("insert into pasien (no_rm, nama, jenis_kelamin, tanggal_lahir, penjamin, alergi, persetujuan_umum, riwayat_ht, riwayat_dm, kondisi) values")
sql.append(",\n".join(f"  ({q(p['no_rm'])}, {q(p['nama'])}, {q(p['jenis_kelamin'])}, {q(p['tanggal_lahir'])}, {q(p['penjamin'])}, "
                      f"{q(p['alergi'])}, true, {q(p['riwayat_ht'])}, {q(p['riwayat_dm'])}, {arr(p['kondisi'])})" for p in pasien)
           + "\non conflict (no_rm) do update set nama = excluded.nama, tanggal_lahir = excluded.tanggal_lahir, penjamin = excluded.penjamin,"
             " alergi = excluded.alergi, riwayat_ht = excluded.riwayat_ht, riwayat_dm = excluded.riwayat_dm, kondisi = excluded.kondisi;\n")
sql.append("-- Riwayat kunjungan (hanya diisi bila pasien belum punya kunjungan)")
sql.append("with baru (no_rm, hari_lalu, s1, d1, s2, d2, bb, tb, ukur, gula, rokok, keluhan, dx) as (values")
sql.append(",\n".join(f"  ({q(k['no_rm'])}, {k['hari_lalu']}, {k['sistolik1']}, {k['diastolik1']}, {k['sistolik2']}, {k['diastolik2']}, "
                      f"{k['berat_kg']}, {k['tinggi_cm']}, {q(k['antropometri_diukur'])}, {k['gula_sewaktu']}, {q(k['merokok'])}, "
                      f"{arr(k['keluhan'])}::text[], {arr(k['diagnosis'])}::text[])" for k in kunjungan) + "\n),")
sql.append("""masuk as (
  insert into kunjungan (pasien_id, tanggal, status, keluhan, sistolik1, diastolik1, sistolik2, diastolik2,
                         berat_kg, tinggi_cm, antropometri_diukur, gula_sewaktu, merokok, ditandatangani_pada)
  select p.id, current_date - b.hari_lalu, 'selesai', b.keluhan, b.s1, b.d1, b.s2, b.d2, b.bb, b.tb, b.ukur, b.gula, b.rokok,
         (current_date - b.hari_lalu) + time '10:00'
  from baru b join pasien p on p.no_rm = b.no_rm
  where not exists (select 1 from kunjungan k where k.pasien_id = p.id)
  returning id, pasien_id, tanggal
)
insert into diagnosis (kunjungan_id, kode_icd10, jenis, kasus)
select m.id, d.kode, case when d.urut = 1 then 'utama' else 'sekunder' end, 'lama'
from masuk m join pasien p on p.id = m.pasien_id
join baru b on b.no_rm = p.no_rm and current_date - b.hari_lalu = m.tanggal
cross join lateral unnest(b.dx) with ordinality as d(kode, urut);
""")
sql.append("-- Antrean hari ini")
for rm in ANTREAN:
    sql.append(f"insert into kunjungan (pasien_id, tanggal, status) select id, current_date, 'menunggu' from pasien p where no_rm = '{rm}'\n"
               f"  and not exists (select 1 from kunjungan k where k.pasien_id = p.id and k.tanggal = current_date);")
open(os.path.join(AKAR, "supabase", "data_awal.sql"), "w", encoding="utf-8").write("\n".join(sql) + "\n")
print("Tersimpan: supabase/data_awal.sql dan web/src/lib/data/awal.json")
