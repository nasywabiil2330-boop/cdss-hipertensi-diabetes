/**
 * Aturan obat, dipindahkan apa adanya dari obat.py (cek_alergi, pilih_obat, alasan_pilih,
 * peringatan_darurat, hitung_dosis_anak). Data dari obat.json (hasil python ml/ekspor_obat.py).
 * Pemilik pengembangan: Anggota 3. Jangan mengubah angka di sini; ubah obat.py lalu ekspor ulang.
 */
import data from "./obat.json";

export type Obat = {
  nama: string; golongan: string; kelas: string; skor: number; naik: string[]; hindari: string[];
  sulfa?: boolean; sumber: string;
  // dewasa
  dosis?: string; maks?: string; catatan?: string;
  // anak
  usia_min?: number; mg_per_kg?: number | null; batas_awal_mg?: number; maks_mg_per_kg?: number;
  dosis_tetap_mg?: number | null; maks_mg_hari?: number | null; frekuensi?: string; teks?: string;
};
type Kumpulan = Record<"hipertensi" | "diabetes", Obat[]>;

export const OBAT = {
  dewasa: data.obat_dewasa as unknown as Kumpulan,
  anak: data.obat_anak as unknown as Kumpulan,
};
export const STATUS_VALIDASI: string = data.status_validasi;
export const KONDISI: Record<string, string> = data.kondisi;
export const SARAN_KONDISI: Record<string, string> = data.saran_kondisi;
export const KELUHAN: string[] = data.keluhan;
export const KELUHAN_BAHAYA = new Set<string>(data.keluhan_bahaya);
export const KELUHAN_KLASIK_DM = new Set<string>(data.keluhan_klasik_dm);
export const STRATEGI: Record<string, string[]> = data.strategi;
export const OPSI_ALERGI: string[] = [...new Set(data.opsi_alergi)];  // "Insulin" muncul sebagai golongan dan nama obat

const golonganDasar = (o: Obat) => o.golongan.split(" (")[0];

export function cekAlergi(o: Obat, alergi: string[], alergiLain = ""): string | null {
  if (alergi.includes(o.nama)) return `alergi ${o.nama}`;
  if (alergi.includes(golonganDasar(o))) return `alergi golongan ${golonganDasar(o)}`;
  if (o.sulfa && alergi.includes("Sulfonamid (sulfa)")) return "alergi sulfa (kemungkinan reaksi silang)";
  for (const kata of alergiLain.replace(/;/g, ",").split(",").map((k) => k.trim().toLowerCase()).filter(Boolean)) {
    if (o.nama.toLowerCase().includes(kata) || o.golongan.toLowerCase().includes(kata)) return `alergi ${kata}`;
  }
  return null;
}

export function pilihObat(daftar: Obat[], konteks: string[], alergi: string[], alergiLain = "", n = 3) {
  const tidak: { obat: Obat; alasan: string }[] = [];
  const kandidat: { skor: number; obat: Obat }[] = [];
  for (const o of daftar) {
    const bentrok = o.hindari.filter((k) => konteks.includes(k)).map((k) => KONDISI[k] ?? k);
    const al = cekAlergi(o, alergi, alergiLain);
    if (bentrok.length || al) { tidak.push({ obat: o, alasan: [...(al ? [al] : []), ...bentrok].join(", ") }); continue; }
    kandidat.push({ skor: o.skor - 2 * o.naik.filter((k) => konteks.includes(k)).length, obat: o });
  }
  kandidat.sort((a, b) => a.skor - b.skor);   // stabil, sama dengan sort Python
  const utama: Obat[] = [], alternatif: Obat[] = [], kelasDipakai = new Set<string>();
  for (const { obat } of kandidat) {
    if (utama.length < n && !kelasDipakai.has(obat.kelas)) { utama.push(obat); kelasDipakai.add(obat.kelas); }
    else alternatif.push(obat);
  }
  return { utama, alternatif, tidak };
}

const LABEL_NAIK: Record<string, string> = {
  dm: "ada diabetes", pgk: "ada gangguan ginjal", pgk_berat: "ada gangguan ginjal berat", pjk: "ada PJK",
  gagal_jantung: "ada gagal jantung", stroke: "riwayat stroke", gout: "ada gout", hamil: "aman untuk kehamilan",
  gds_sangat_tinggi: "gula darah sangat tinggi",
};
export function alasanPilih(o: Obat, konteks: string[]) {
  const cocok = [...new Set(o.naik)].filter((k) => konteks.includes(k));
  if (cocok.length) return "Diutamakan: " + cocok.map((k) => LABEL_NAIK[k] ?? k).join(", ");
  return o.skor <= 2.5 ? "Lini pertama" : "Pilihan tambahan (obat lini pertama lain tidak cocok)";
}

export function peringatanDarurat(sys: number | null, dia: number | null, glukosa: number | null): string[] {
  const p: string[] = [];
  if ((sys ?? 0) >= 180 || (dia ?? 0) >= 120)
    p.push("Tekanan darah ≥ 180/120 mmHg (krisis hipertensi). Cek tanda kerusakan organ; bila ada, rujuk gawat darurat.");
  if (glukosa !== null && glukosa >= 300) p.push("Gula darah ≥ 300 mg/dL. Cek dehidrasi, keton, kesadaran. Pertimbangkan rujukan.");
  if (glukosa !== null && glukosa < 70) p.push("Gula darah < 70 mg/dL (hipoglikemia). Beri 15 g glukosa cepat serap segera.");
  return p;
}

const angka = (v: number, d = 1) => v.toFixed(d);
/** cara Python menulis float, mis. 1.0 dan 0.07 */
const pyFloat = (v: number) => (Number.isInteger(v) ? v.toFixed(1) : String(v));
export function hitungDosisAnak(o: Obat, bb: number, usia: number): { dosis: string | null; keterangan: string } {
  if (usia < (o.usia_min ?? 0)) return { dosis: null, keterangan: `Hanya untuk usia ≥ ${o.usia_min} tahun. Rujuk dokter spesialis anak.` };
  if (o.mg_per_kg) {
    const awal = Math.min(o.mg_per_kg * bb, o.batas_awal_mg!);
    const maks = Math.min(o.maks_mg_per_kg! * bb, o.maks_mg_hari!);
    return { dosis: `${angka(awal)} mg ${o.frekuensi}`, keterangan: `${pyFloat(o.mg_per_kg)} mg/kg × ${angka(bb)} kg; batas atas ${angka(maks)} mg/hari` };
  }
  if (o.dosis_tetap_mg) return { dosis: `${o.dosis_tetap_mg} mg ${o.frekuensi}`, keterangan: `maks ${o.maks_mg_hari} mg/hari` };
  return { dosis: null, keterangan: o.teks ?? "" };
}
