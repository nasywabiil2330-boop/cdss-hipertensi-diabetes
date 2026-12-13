"use client";
/**
 * Panel samping CDSS. Pemilik: Anggota 2 (modul CDSS).
 * Dokter harus memilih "Terima" atau "Abaikan" untuk tiap skor; pilihan disimpan ke penilaian_risiko.
 */
import { LABEL_KATEGORI, type HasilCdss } from "@/lib/cdss/hitung";
import { persen } from "@/lib/klinis";

type Tanggapan = Record<string, "diterima" | "diabaikan" | null>;

export default function PanelCdss({ hasil, catatan, tanggapan, onTanggap, terkunci }: {
  hasil: HasilCdss[]; catatan: string[]; tanggapan: Tanggapan;
  onTanggap: (luaran: string, t: "diterima" | "diabaikan") => void; terkunci: boolean;
}) {
  return (
    <section aria-label="Saran CDSS" className="sorotan flex flex-col gap-5 rounded-3xl p-6 text-white">
      <div className="text-[11px] font-semibold tracking-[.18em] text-purple-100/80">CDSS · RISIKO BARU ± 6 TAHUN</div>
      {hasil.map((h) => (
        <div key={h.luaran} className="flex flex-col gap-2 border-b border-white/15 pb-5 last:border-0 last:pb-0">
          <div className="text-sm font-semibold capitalize text-purple-50">{h.luaran}</div>
          {!h.dihitung ? (
            <p className="text-sm text-purple-100/85">{h.pesan}</p>
          ) : (
            <>
              <div className="text-5xl font-extrabold leading-none tracking-tight">{persen(h.hasil.peluang)}</div>
              <div className="h-1.5 overflow-hidden rounded-full bg-white/15" aria-hidden="true">
                <div className="h-full rounded-full bg-gradient-to-r from-amber-300 to-pink-400" style={{ width: `${Math.min(h.hasil.peluang * 100, 100)}%` }} />
              </div>
              <div className="text-[13px] text-amber-200">
                {LABEL_KATEGORI[h.hasil.kategori]} · rata-rata populasi {persen(h.hasil.rataPopulasi)}
              </div>
              <p className="text-sm leading-relaxed text-purple-50/90">{h.alasan.naik}{h.alasan.turun ? ` ${h.alasan.turun}` : ""}</p>
              <div className="flex flex-wrap gap-2 pt-1">
                {(["diterima", "diabaikan"] as const).map((t) => (
                  <button key={t} type="button" disabled={terkunci} onClick={() => onTanggap(h.luaran, t)}
                    aria-pressed={tanggapan[h.luaran] === t}
                    className={`h-9 rounded-full px-4 text-sm disabled:opacity-60 ${tanggapan[h.luaran] === t
                      ? "bg-white text-purple-900 font-semibold" : t === "diterima" ? "bg-white/15 ring-1 ring-white/30" : "border border-white/30"}`}>
                    {t === "diterima" ? "Terima saran" : "Abaikan"}
                  </button>
                ))}
              </div>
            </>
          )}
        </div>
      ))}
      {catatan.map((c) => <p key={c} className="text-xs text-amber-200">{c}</p>)}
      <p className="text-xs leading-relaxed text-purple-100/75">
        Alat bantu keputusan, bukan diagnosis. Model dilatih pada data Framingham dan belum divalidasi pada pasien Indonesia.
      </p>
    </section>
  );
}
