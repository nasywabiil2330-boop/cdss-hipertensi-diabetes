/**
 * Menyusun fitur model dari riwayat kunjungan (sama dengan fitur_model() di app.py):
 * rata-rata 3 kunjungan terakhir yang berisi tekanan darah; tekanan darah tiap kunjungan
 * = rata-rata dua pengukuran. SEX: 1 = laki-laki, 2 = perempuan (kode data Framingham).
 */
import type { Fitur } from "./risiko";
import { ATURAN } from "@/lib/klinis";

export type KunjunganUkur = {
  tanggal: string;
  sistolik1: number | null; diastolik1: number | null; sistolik2: number | null; diastolik2: number | null;
  berat_kg: number | null; tinggi_cm: number | null; gula_sewaktu: number | null; merokok: boolean;
};

const rata = (xs: (number | null)[]) => {
  const ada = xs.filter((v): v is number => v !== null && !Number.isNaN(v));
  return ada.length ? ada.reduce((a, b) => a + b, 0) / ada.length : null;
};
export const tdRata = (k: KunjunganUkur) => ({
  sys: rata([k.sistolik1, k.sistolik2]), dia: rata([k.diastolik1, k.diastolik2]),
});
export const imt = (k: { berat_kg: number | null; tinggi_cm: number | null }) =>
  k.berat_kg && k.tinggi_cm ? k.berat_kg / (k.tinggi_cm / 100) ** 2 : null;

/** Kunjungan yang punya tekanan darah, urut menurut tanggal */
export function kunjunganTerukur<T extends KunjunganUkur>(kunjungan: T[]): T[] {
  return [...kunjungan].filter((k) => tdRata(k).sys !== null).sort((a, b) => a.tanggal.localeCompare(b.tanggal));
}

export function fiturDariKunjungan(kunjungan: KunjunganUkur[], jenisKelamin: "L" | "P", usia: number): Fitur | null {
  const urut = kunjunganTerukur(kunjungan);
  if (!urut.length) return null;
  const akhir = urut.slice(-ATURAN.rata_kunjungan_model);
  const sys = rata(akhir.map((k) => tdRata(k).sys)), dia = rata(akhir.map((k) => tdRata(k).dia));
  return {
    SEX: jenisKelamin === "L" ? 1 : 2, AGE: usia, CURSMOKE: urut[urut.length - 1].merokok ? 1 : 0,
    SYSBP: sys, DIABP: dia, BMI: rata(akhir.map(imt)), GLUCOSE: rata(akhir.map((k) => k.gula_sewaktu)),
    PULSE_PRESS: sys !== null && dia !== null ? sys - dia : null,
    MAP: sys !== null && dia !== null ? dia + (sys - dia) / 3 : null,
  };
}

export const NAMA_FITUR: Record<string, string> = {
  SEX: "Jenis kelamin", AGE: "Usia", CURSMOKE: "Merokok", SYSBP: "Tekanan sistolik", DIABP: "Tekanan diastolik",
  BMI: "IMT", GLUCOSE: "Gula darah", PULSE_PRESS: "Tekanan nadi", MAP: "Tekanan arteri rata-rata",
};
