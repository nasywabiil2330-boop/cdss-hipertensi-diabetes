/**
 * Penyimpanan mode demo (tanpa Supabase): data disimpan di localStorage browser ini saja.
 * Isi awal dari awal.json (hasil python ml/buat_data_awal.py), tanggal relatif terhadap hari ini.
 */
import awal from "./awal.json";
import type { Diagnosis, Icd10, Kunjungan, Pasien, PenilaianRisiko, Resep } from "@/types/simrs";

export type DbLokal = {
  pasien: Pasien[]; kunjungan: Kunjungan[]; diagnosis: Diagnosis[]; resep: Resep[];
  penilaian: PenilaianRisiko[]; icd10: Icd10[]; urutRm: number;
};

const KUNCI = "cdss-demo-v2";
export const idBaru = () =>
  typeof crypto !== "undefined" && "randomUUID" in crypto ? crypto.randomUUID() : Math.random().toString(36).slice(2) + Date.now();

export const tanggalHariIni = () => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
};
const mundur = (hari: number) => {
  const d = new Date(); d.setDate(d.getDate() - hari);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
};

export const kunjunganKosong = (pasienId: string, tanggal: string): Kunjungan => ({
  id: idBaru(), pasien_id: pasienId, dokter_id: null, tanggal, status: "menunggu",
  keluhan: [], anamnesis: null, sistolik1: null, diastolik1: null, sistolik2: null, diastolik2: null,
  nadi: null, suhu: null, napas: null, spo2: null, berat_kg: null, tinggi_cm: null, antropometri_diukur: false,
  gula_sewaktu: null, merokok: false, pemeriksaan_fisik: null, edukasi: [], kontrol_ulang: null, rujukan: null,
  ditandatangani_oleh: null, ditandatangani_pada: null,
});

function buatAwal(): DbLokal {
  const pasien: Pasien[] = awal.pasien.map((p) => ({
    ...p, id: idBaru(), nik: null, persetujuan_umum: true,
    jenis_kelamin: p.jenis_kelamin as "L" | "P", penjamin: p.penjamin as Pasien["penjamin"],
  }));
  const idRm = Object.fromEntries(pasien.map((p) => [p.no_rm, p.id]));
  const kunjungan: Kunjungan[] = [], diagnosis: Diagnosis[] = [];
  for (const k of awal.kunjungan) {
    const tanggal = mundur(k.hari_lalu);
    const baru: Kunjungan = {
      ...kunjunganKosong(idRm[k.no_rm], tanggal), status: "selesai", keluhan: k.keluhan,
      sistolik1: k.sistolik1, diastolik1: k.diastolik1, sistolik2: k.sistolik2, diastolik2: k.diastolik2,
      berat_kg: k.berat_kg, tinggi_cm: k.tinggi_cm, antropometri_diukur: k.antropometri_diukur,
      gula_sewaktu: k.gula_sewaktu, merokok: k.merokok, ditandatangani_pada: `${tanggal}T10:00:00`,
    };
    kunjungan.push(baru);
    k.diagnosis.forEach((kode, i) =>
      diagnosis.push({ id: idBaru(), kunjungan_id: baru.id, kode_icd10: kode, jenis: i === 0 ? "utama" : "sekunder", kasus: "lama" }));
  }
  for (const rm of awal.antrean) kunjungan.push(kunjunganKosong(idRm[rm], tanggalHariIni()));
  return { pasien, kunjungan, diagnosis, resep: [], penilaian: [], icd10: awal.icd10, urutRm: 200 };
}

let cache: DbLokal | null = null;
export function db(): DbLokal {
  if (cache) return cache;
  try {
    const s = localStorage.getItem(KUNCI);
    cache = s ? (JSON.parse(s) as DbLokal) : buatAwal();
  } catch {
    cache = buatAwal();
  }
  return cache;
}
export function simpan() {
  try { localStorage.setItem(KUNCI, JSON.stringify(cache)); } catch { /* penyimpanan tidak tersedia */ }
}
export function aturUlang() {
  cache = buatAwal(); simpan();
}
