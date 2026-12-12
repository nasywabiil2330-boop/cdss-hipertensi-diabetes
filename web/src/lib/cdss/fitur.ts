/**
 * Menyusun fitur model dari riwayat kunjungan (sama dengan fitur_model() di app.py):
 * rata-rata 3 kunjungan terakhir untuk tekanan darah, IMT dan gula darah.
 * SEX: 1 = laki-laki, 2 = perempuan (kode data Framingham).
 */
import type { Fitur } from "./risiko";

export type Kunjungan = {
  tanggal: string;
  sistolik1: number; diastolik1: number; sistolik2: number; diastolik2: number;
  berat_kg: number; tinggi_cm: number; gula_sewaktu: number | null; merokok: boolean;
};

export const JUMLAH_KUNJUNGAN_MODEL = 3;

const rata = (xs: (number | null)[]) => {
  const ada = xs.filter((v): v is number => v !== null && !Number.isNaN(v));
  return ada.length ? ada.reduce((a, b) => a + b, 0) / ada.length : null;
};

export function fiturDariKunjungan(kunjungan: Kunjungan[], jenisKelamin: "L" | "P", usia: number): Fitur {
  const urut = [...kunjungan].sort((a, b) => a.tanggal.localeCompare(b.tanggal));
  const akhir = urut.slice(-JUMLAH_KUNJUNGAN_MODEL);
  const terakhir = urut[urut.length - 1];
  const sys = rata(akhir.map((k) => (k.sistolik1 + k.sistolik2) / 2));
  const dia = rata(akhir.map((k) => (k.diastolik1 + k.diastolik2) / 2));
  return {
    SEX: jenisKelamin === "L" ? 1 : 2, AGE: usia, CURSMOKE: terakhir?.merokok ? 1 : 0,
    SYSBP: sys, DIABP: dia,
    BMI: rata(akhir.map((k) => k.berat_kg / (k.tinggi_cm / 100) ** 2)),
    GLUCOSE: rata(akhir.map((k) => k.gula_sewaktu)),
    PULSE_PRESS: sys !== null && dia !== null ? sys - dia : null,
    MAP: sys !== null && dia !== null ? dia + (sys - dia) / 3 : null,
  };
}

export const NAMA_FITUR: Record<string, string> = {
  SEX: "Jenis kelamin", AGE: "Usia", CURSMOKE: "Merokok", SYSBP: "Tekanan sistolik", DIABP: "Tekanan diastolik",
  BMI: "IMT", GLUCOSE: "Gula darah", PULSE_PRESS: "Tekanan nadi", MAP: "Tekanan arteri rata-rata",
};
