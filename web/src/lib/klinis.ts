/**
 * Aturan klinis tampilan, dipindahkan dari app.py (ATURAN, status_td, status_imt, status_gula,
 * penanda_ukur_ulang, penanda_antropometri, peringatan_tren, hitung_kemiringan).
 */
export const ATURAN = {
  naik_berturut: 3, jumlah_titik_tren: 6, kemiringan_min: 1.0, rata_kunjungan_model: 3,
  antropometri_maks_hari: 30, td_ukur_ulang_sis: 140, td_ukur_ulang_dia: 90, td_selisih_maks: 10,
  usia_model_min: 35, usia_model_maks: 80,
};

export type Warna = "merah" | "oranye" | "hijau";

export function statusTd(s: number, d: number): [string, Warna] {
  if (s >= 180 || d >= 120) return ["Krisis", "merah"];
  if (s >= 140 || d >= 90) return ["Tinggi", "merah"];
  if (s >= 130 || d >= 85) return ["Normal-tinggi", "oranye"];
  return ["Normal", "hijau"];
}
/** Kriteria Asia-Pasifik */
export function statusImt(v: number): [string, Warna] {
  if (v >= 25) return ["Obesitas", "merah"];
  if (v >= 23) return ["Berat lebih", "oranye"];
  if (v >= 18.5) return ["Normal", "hijau"];
  return ["Kurang", "oranye"];
}
export function statusGula(g: number): [string, Warna] {
  if (g >= 200) return ["Sangat tinggi", "merah"];
  if (g >= 140) return ["Perlu cek lanjut", "oranye"];
  if (g < 70) return ["Rendah", "merah"];
  return ["Normal", "hijau"];
}

export function penandaUkurUlang(sys1: number | null, dia1: number | null, sys2: number | null): string[] {
  const a: string[] = [];
  if (sys1 === null || dia1 === null) return a;
  if (sys1 >= ATURAN.td_ukur_ulang_sis || dia1 >= ATURAN.td_ukur_ulang_dia) a.push("pengukuran pertama tinggi");
  if (sys2 !== null && Math.abs(sys1 - sys2) > ATURAN.td_selisih_maks)
    a.push(`selisih dua pengukuran sistolik ${Math.abs(sys1 - sys2)} mmHg`);
  return a;
}

const hari = (a: string, b: string) => Math.round((new Date(b).getTime() - new Date(a).getTime()) / 86400000);

export function penandaAntropometri(riwayat: { tanggal: string; antropometri_diukur: boolean }[]): string | null {
  if (!riwayat.length) return null;
  const urut = [...riwayat].sort((a, b) => a.tanggal.localeCompare(b.tanggal));
  const diukur = urut.filter((k) => k.antropometri_diukur);
  if (!diukur.length) return "Berat dan tinggi badan belum pernah diukur.";
  const lama = hari(diukur[diukur.length - 1].tanggal, urut[urut.length - 1].tanggal);
  return lama > ATURAN.antropometri_maks_hari ? `Berat dan tinggi badan terakhir diukur ${lama} hari lalu. Mohon ukur ulang.` : null;
}

/** Kemiringan garis regresi (sama dengan np.polyfit(x, y, 1)[0]) */
export function hitungKemiringan(x: number[], y: number[]) {
  const n = x.length;
  if (n < 2 || Math.max(...x) === Math.min(...x)) return 0;
  const mx = x.reduce((a, b) => a + b, 0) / n, my = y.reduce((a, b) => a + b, 0) / n;
  let sxy = 0, sxx = 0;
  for (let i = 0; i < n; i++) { sxy += (x[i] - mx) * (y[i] - my); sxx += (x[i] - mx) ** 2; }
  return sxy / sxx;
}

/** riwayat: urut menurut tanggal, sys = rata-rata dua pengukuran */
export function peringatanTren(riwayat: { tanggal: string; sys: number }[]): string[] {
  const pesan: string[] = [], s = riwayat.map((r) => r.sys), n = ATURAN.naik_berturut;
  if (s.length >= n + 1) {
    const akhir = s.slice(-(n + 1));
    if (akhir.every((v, i) => i === 0 || v > akhir[i - 1])) pesan.push(`Tekanan sistolik naik pada ${n} kunjungan berturut-turut.`);
  }
  const k = ATURAN.jumlah_titik_tren;
  if (riwayat.length >= k) {
    const akhir = riwayat.slice(-k), t0 = akhir[0].tanggal;
    const km = hitungKemiringan(akhir.map((r) => hari(t0, r.tanggal) / 7), akhir.map((r) => r.sys));
    if (km > ATURAN.kemiringan_min) pesan.push(`Tren sistolik ${k} kunjungan terakhir naik ${km >= 0 ? "+" : ""}${km.toFixed(1)} mmHg per minggu.`);
  }
  return pesan;
}

export function usiaDari(tanggalLahir: string, pada = new Date()) {
  const l = new Date(tanggalLahir);
  let u = pada.getFullYear() - l.getFullYear();
  if (pada.getMonth() < l.getMonth() || (pada.getMonth() === l.getMonth() && pada.getDate() < l.getDate())) u--;
  return u;
}

export const koma = (v: number, d = 1) => v.toFixed(d).replace(".", ",");
export const persen = (p: number) => koma(p * 100, p < 0.1 ? 1 : 0) + "%";
