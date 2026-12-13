"""
Ekspor basis pengetahuan obat (obat.py) ke JSON untuk versi web, tanpa mengubah angka apa pun.

Jalankan dari folder utama repo:
    python ml/ekspor_obat.py
Hasil: web/src/lib/obat/obat.json
Jalankan ulang setiap kali obat.py diubah.
"""
import json
import os
import sys

AKAR = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sys.path.insert(0, AKAR)
import obat as ob  # noqa: E402

TUJUAN = os.path.join(AKAR, "web", "src", "lib", "obat", "obat.json")

data = {
    "status_validasi": ob.STATUS_VALIDASI,
    "obat_dewasa": ob.OBAT_DEWASA,
    "obat_anak": ob.OBAT_ANAK,
    "kondisi": ob.KONDISI,
    "saran_kondisi": ob.SARAN_KONDISI,
    "keluhan": ob.KELUHAN,
    "keluhan_bahaya": sorted(ob.KELUHAN_BAHAYA),
    "keluhan_klasik_dm": sorted(ob.KELUHAN_KLASIK_DM),
    "strategi": ob.STRATEGI,
    "opsi_alergi": ob.opsi_alergi(),
}
os.makedirs(os.path.dirname(TUJUAN), exist_ok=True)
with open(TUJUAN, "w", encoding="utf-8") as f:
    json.dump(data, f, ensure_ascii=False, indent=1)
print("Tersimpan:", os.path.relpath(TUJUAN, AKAR))
