/**
 * Mesin risiko CDSS (milik Anggota 2 · modul CDSS).
 * Menghitung peluang hipertensi/diabetes baru dari model_cdss.json,
 * hasil ekspor `python ml/ekspor_model.py`. Hasilnya sama dengan sklearn
 * (selisih ~1e-16, diuji pada data latar + data dengan gula darah kosong).
 */
import model from "./model_cdss.json";

export type Luaran = "hipertensi" | "diabetes";
export type Fitur = Record<string, number | null>;

type Lipatan = { median: number[]; mean: number[]; skala: number[]; koef: number[]; intersep: number; a: number; b: number };
type ModelLuaran = {
  algoritma: string; fitur: string[]; ambang: { sedang: number; tinggi: number }; rata_populasi: number;
  lipatan: Lipatan[];
  penjelas: { median: number[]; mean: number[]; skala: number[]; koef: number[]; rata_latar: number[] };
};

const M = (model as unknown as { luaran: Record<Luaran, ModelLuaran> }).luaran;

export type HasilRisiko = {
  peluang: number;
  kategori: "rendah" | "sedang" | "tinggi";
  ambang: { sedang: number; tinggi: number };
  rataPopulasi: number;
  /** kontribusi tiap fitur ke skor (SHAP linear); positif = menaikkan risiko */
  kontribusi: { fitur: string; nilai: number }[];
};

function isi(x: number | null | undefined, median: number) {
  return x === null || x === undefined || Number.isNaN(x) ? median : x;
}

export function hitungRisiko(luaran: Luaran, x: Fitur): HasilRisiko {
  const m = M[luaran];
  const nilai = m.fitur.map((f) => x[f] ?? null);
  const ps = m.lipatan.map((L) => {
    let logit = L.intersep;
    nilai.forEach((v, i) => { logit += L.koef[i] * ((isi(v, L.median[i]) - L.mean[i]) / L.skala[i]); });
    return 1 / (1 + Math.exp(L.a * logit + L.b));
  });
  const peluang = ps.reduce((a, b) => a + b, 0) / ps.length;
  const P = m.penjelas;
  const kontribusi = m.fitur
    .map((f, i) => ({ fitur: f, nilai: P.koef[i] * ((isi(nilai[i], P.median[i]) - P.mean[i]) / P.skala[i] - P.rata_latar[i]) }))
    .sort((a, b) => Math.abs(b.nilai) - Math.abs(a.nilai));
  const kategori = peluang >= m.ambang.tinggi ? "tinggi" : peluang >= m.ambang.sedang ? "sedang" : "rendah";
  return { peluang, kategori, ambang: m.ambang, rataPopulasi: m.rata_populasi, kontribusi };
}
