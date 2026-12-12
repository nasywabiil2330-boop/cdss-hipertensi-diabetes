/** Data simulasi untuk dipakai sebelum Supabase tersambung. Bukan data pasien nyata. */
import type { Kunjungan as KunjunganFitur } from "./cdss/fitur";

export const pasienDemo = {
  no_rm: "RM-000123", nama: "Budi Santoso", jenis_kelamin: "L" as const, usia: 52,
  penjamin: "BPJS", alergi: null as string | null, merokok: true,
};

export const kunjunganDemo: KunjunganFitur[] = [
  { tanggal: "2026-11-22", sistolik1: 133, diastolik1: 81, sistolik2: 129, diastolik2: 79, berat_kg: 72, tinggi_cm: 168, gula_sewaktu: 100, merokok: true },
  { tanggal: "2026-11-29", sistolik1: 134, diastolik1: 80, sistolik2: 130, diastolik2: 78, berat_kg: 72, tinggi_cm: 168, gula_sewaktu: 96, merokok: true },
  { tanggal: "2026-12-06", sistolik1: 130, diastolik1: 78, sistolik2: 128, diastolik2: 77, berat_kg: 72, tinggi_cm: 168, gula_sewaktu: 85, merokok: true },
];
