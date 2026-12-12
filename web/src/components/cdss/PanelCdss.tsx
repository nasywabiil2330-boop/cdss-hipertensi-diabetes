"use client";
/**
 * Panel samping CDSS. Pemilik: Anggota 2 (modul CDSS).
 * Sudah berfungsi dengan data demo. TODO Anggota 2:
 *  - simpan hasil + tanggapan dokter ke tabel penilaian_risiko
 *  - kalimat alasan yang lebih manusiawi (lihat kalimat_alasan() di app.py)
 *  - jangan hitung skor bila pasien < 18 tahun atau sudah terdiagnosis (lihat hitung_risiko() di app.py)
 */
import { useState } from "react";
import { hitungRisiko, type Fitur, type Luaran } from "@/lib/cdss/risiko";
import { NAMA_FITUR } from "@/lib/cdss/fitur";

const LABEL = { tinggi: "Prioritas skrining", sedang: "Pantau", rendah: "Risiko rendah" } as const;
const persen = (p: number) => `${(p * 100).toFixed(p < 0.1 ? 1 : 0).replace(".", ",")}%`;

export default function PanelCdss({ fitur }: { fitur: Fitur }) {
  const [tanggapan, setTanggapan] = useState<"diterima" | "diabaikan" | null>(null);
  const hasil = (["hipertensi", "diabetes"] as Luaran[]).map((l) => ({ luaran: l, ...hitungRisiko(l, fitur) }));
  const alasan = hasil[0].kontribusi.filter((k) => k.nilai > 0).slice(0, 3);

  return (
    <section aria-label="Saran CDSS" className="flex flex-col gap-5 bg-navy-900 p-6 text-white">
      <div className="text-xs tracking-[.08em] text-baja-300">/ CDSS · RISIKO ± 6 TAHUN /</div>
      {hasil.map((h) => (
        <div key={h.luaran} className="border-b border-navy-800 pb-5">
          <div className="text-sm capitalize text-baja-100">{h.luaran}</div>
          <div className="text-6xl font-light leading-none tracking-tight">{persen(h.peluang)}</div>
          <div className="mb-2 mt-3 h-1 bg-navy-800">
            <div className="h-full bg-waspada" style={{ width: `${Math.min(h.peluang * 100, 100)}%` }} />
          </div>
          <div className="text-[13px] text-amber-200">{LABEL[h.kategori]} · rata-rata populasi {persen(h.rataPopulasi)}</div>
        </div>
      ))}
      <div className="flex flex-col gap-1 text-sm">
        <div className="text-xs tracking-[.08em] text-baja-300">PENYUMBANG RISIKO HIPERTENSI TERBESAR</div>
        {alasan.map((a) => <div key={a.fitur}>{NAMA_FITUR[a.fitur] ?? a.fitur}</div>)}
      </div>
      <div className="flex flex-wrap gap-2">
        <button onClick={() => setTanggapan("diterima")}
          className={`h-10 rounded-full px-5 text-sm ${tanggapan === "diterima" ? "bg-baja-300 text-navy-950" : "bg-white text-navy-900"}`}>Terima saran</button>
        <button onClick={() => setTanggapan("diabaikan")}
          className={`h-10 rounded-full border border-baja-300 px-5 text-sm ${tanggapan === "diabaikan" ? "bg-navy-800" : ""}`}>Abaikan</button>
      </div>
      <p className="text-xs text-baja-300">Alat bantu keputusan, bukan diagnosis. Pilihan dokter dicatat di log audit.</p>
    </section>
  );
}
