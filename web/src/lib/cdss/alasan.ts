/** Kalimat alasan skor, sama dengan frasa() dan kalimat_alasan() di app.py */
import type { Fitur, HasilRisiko } from "./risiko";
import { NAMA_FITUR } from "./fitur";

export function frasa(f: string, v: number | null): string {
  if (v === null) return `${NAMA_FITUR[f] ?? f} (tidak ada data)`;
  const peta: Record<string, string> = {
    SYSBP: `tekanan sistolik ${v.toFixed(0)} mmHg`, DIABP: `tekanan diastolik ${v.toFixed(0)} mmHg`,
    MAP: `tekanan arteri rata-rata ${v.toFixed(0)} mmHg`, PULSE_PRESS: `tekanan nadi ${v.toFixed(0)} mmHg`,
    BMI: `IMT ${v.toFixed(1).replace(".", ",")} kg/m²`, GLUCOSE: `gula darah ${v.toFixed(0)} mg/dL`,
    AGE: `usia ${v.toFixed(0)} tahun`, SEX: "jenis kelamin " + (v === 1 ? "laki-laki" : "perempuan"),
    CURSMOKE: v === 1 ? "merokok" : "tidak merokok",
  };
  return peta[f] ?? `${NAMA_FITUR[f] ?? f} ${v.toFixed(1)}`;
}

const gabung = (b: string[]) => (b.length <= 1 ? b.join("") : b.slice(0, -1).join(", ") + " dan " + b[b.length - 1]);

export function kalimatAlasan(h: HasilRisiko, x: Fitur): { naik: string; turun: string | null } {
  const naik = h.kontribusi.filter((k) => k.nilai > 0).slice(0, 3);
  const turun = h.kontribusi.filter((k) => k.nilai < 0).sort((a, b) => a.nilai - b.nilai).slice(0, 2);
  return {
    naik: naik.length ? "Menaikkan risiko: " + gabung(naik.map((k) => frasa(k.fitur, x[k.fitur] ?? null))) + "."
      : "Tidak ada faktor yang menonjol menaikkan risiko.",
    turun: turun.length ? "Menurunkan: " + gabung(turun.map((k) => frasa(k.fitur, x[k.fitur] ?? null))) + "." : null,
  };
}
