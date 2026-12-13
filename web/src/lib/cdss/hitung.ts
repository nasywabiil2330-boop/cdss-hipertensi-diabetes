/**
 * Menjalankan CDSS untuk satu pasien, dengan aturan yang sama dengan hitung_risiko() di app.py:
 * skor tidak dihitung bila sudah terdiagnosis atau pasien anak.
 */
import type { Pasien } from "@/types/simrs";
import { ATURAN, usiaDari } from "@/lib/klinis";
import { fiturDariKunjungan, type KunjunganUkur } from "./fitur";
import { hitungRisiko, type Fitur, type HasilRisiko, type Luaran } from "./risiko";
import { kalimatAlasan } from "./alasan";

export type HasilCdss =
  | { luaran: Luaran; dihitung: true; hasil: HasilRisiko; alasan: { naik: string; turun: string | null } }
  | { luaran: Luaran; dihitung: false; pesan: string };

export const LABEL_KATEGORI = { tinggi: "Prioritas skrining", sedang: "Pantau", rendah: "Risiko rendah" } as const;
export const WARNA_KATEGORI = { tinggi: "merah", sedang: "oranye", rendah: "hijau" } as const;

export function jalankanCdss(pasien: Pasien, kunjungan: KunjunganUkur[]): { hasil: HasilCdss[]; fitur: Fitur | null; catatan: string[] } {
  const usia = usiaDari(pasien.tanggal_lahir);
  const fitur = fiturDariKunjungan(kunjungan, pasien.jenis_kelamin, usia);
  const catatan: string[] = [];
  if (usia >= 18 && (usia < ATURAN.usia_model_min || usia > ATURAN.usia_model_maks))
    catatan.push(`Usia ${usia} tahun di luar rentang data latih (${ATURAN.usia_model_min}-${ATURAN.usia_model_maks} tahun); baca skor dengan hati-hati.`);
  const hasil = (["hipertensi", "diabetes"] as Luaran[]).map((luaran): HasilCdss => {
    if (luaran === "hipertensi" ? pasien.riwayat_ht : pasien.riwayat_dm)
      return { luaran, dihitung: false, pesan: "Sudah terdiagnosis. Skor risiko tidak ditampilkan; gunakan bagian terapi." };
    if (usia < 18) return { luaran, dihitung: false, pesan: "Pasien anak. Model dilatih pada orang dewasa sehingga skor tidak dihitung." };
    if (!fitur) return { luaran, dihitung: false, pesan: "Belum ada tekanan darah. Isi tanda vital untuk melihat skor." };
    const h = hitungRisiko(luaran, fitur);
    return { luaran, dihitung: true, hasil: h, alasan: kalimatAlasan(h, fitur) };
  });
  return { hasil, fitur, catatan };
}
