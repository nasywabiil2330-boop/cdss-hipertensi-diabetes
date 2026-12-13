/** Komponen tampilan bersama. Pemilik: Rancangan & tampilan (Wawa). */
import type { ReactNode } from "react";
import type { Warna } from "@/lib/klinis";

export function Kartu({ label, judul, aksi, children, className = "" }: {
  label?: string; judul?: string; aksi?: ReactNode; children: ReactNode; className?: string;
}) {
  return (
    <section className={`kaca flex flex-col gap-4 rounded-3xl p-6 ${className}`}>
      {(label || judul || aksi) && (
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="flex flex-col gap-1">
            {label && <div className="text-[11px] font-semibold tracking-[.18em] text-ungu">{label}</div>}
            {judul && <h2 className="text-xl font-bold">{judul}</h2>}
          </div>
          {aksi}
        </div>
      )}
      {children}
    </section>
  );
}

const WARNA_CHIP: Record<Warna | "netral" | "navy", string> = {
  merah: "bg-rose-500/15 text-rose-200 ring-1 ring-rose-400/30",
  oranye: "bg-amber-400/15 text-amber-200 ring-1 ring-amber-300/30",
  hijau: "bg-emerald-400/15 text-emerald-200 ring-1 ring-emerald-300/30",
  netral: "bg-white/8 text-tinta ring-1 ring-white/15",
  navy: "bg-white/12 text-white ring-1 ring-white/20",
};
export function Chip({ warna = "netral", children }: { warna?: Warna | "netral" | "navy"; children: ReactNode }) {
  return <span className={`inline-flex items-center gap-1 rounded-full px-3 py-1 text-[13px] font-medium ${WARNA_CHIP[warna]}`}>{children}</span>;
}

export const tombol = {
  utama: "tombol-gradasi inline-flex h-11 items-center justify-center gap-2 rounded-full px-6 text-sm font-semibold text-white shadow-lg shadow-purple-900/40 disabled:opacity-50",
  garis: "inline-flex h-11 items-center justify-center gap-2 rounded-full border border-garis-kuat bg-white/5 px-5 text-sm font-medium text-tinta hover:bg-white/10 disabled:opacity-50",
  kecil: "inline-flex h-9 items-center justify-center gap-1 rounded-full border border-garis-kuat bg-white/5 px-4 text-sm text-tinta hover:bg-white/10 disabled:opacity-50",
};
export const masukan = "h-11 w-full rounded-2xl border border-garis-kuat bg-isian px-4 text-[15px] outline-none focus:border-ungu focus:ring-2 focus:ring-purple-500/30 disabled:opacity-60";
export const kotakTeks = "min-h-24 w-full rounded-2xl border border-garis-kuat bg-isian px-4 py-3 text-[15px] leading-relaxed outline-none focus:border-ungu focus:ring-2 focus:ring-purple-500/30 disabled:opacity-60";

/** Tombol pilihan kecil (keluhan, edukasi, kondisi) */
export function Pil({ aktif, bahaya, onClick, children, disabled }: {
  aktif: boolean; bahaya?: boolean; onClick: () => void; children: ReactNode; disabled?: boolean;
}) {
  const gaya = aktif
    ? bahaya ? "border-rose-400 bg-rose-500/30 text-white" : "border-purple-400 bg-purple-500/35 text-white"
    : bahaya ? "border-rose-400/40 text-rose-200 hover:bg-rose-500/10" : "border-garis-kuat text-redup hover:bg-white/8 hover:text-tinta";
  return (
    <button type="button" aria-pressed={aktif} disabled={disabled} onClick={onClick}
      className={`inline-flex h-9 items-center rounded-full border px-3.5 text-[13px] font-medium transition disabled:opacity-60 ${gaya}`}>
      {children}
    </button>
  );
}

export function Bidang({ label, id, children, petunjuk }: { label: string; id: string; children: ReactNode; petunjuk?: string }) {
  return (
    <div className="flex min-w-0 flex-col gap-1.5">
      <label htmlFor={id} className="text-[13px] font-medium text-redup">{label}</label>
      {children}
      {petunjuk && <span className="text-xs text-redup">{petunjuk}</span>}
    </div>
  );
}

export function Peringatan({ warna = "oranye", children }: { warna?: "merah" | "oranye" | "biru"; children: ReactNode }) {
  const c = {
    merah: "border-rose-400/40 bg-rose-500/12 text-rose-100",
    oranye: "border-amber-300/40 bg-amber-400/10 text-amber-100",
    biru: "border-purple-300/30 bg-purple-500/12 text-tinta",
  }[warna];
  return <div role={warna === "merah" ? "alert" : undefined} className={`rounded-2xl border px-4 py-3 text-sm leading-relaxed ${c}`}>{children}</div>;
}

export function Kosong({ children }: { children: ReactNode }) {
  return <div className="rounded-2xl border border-dashed border-garis-kuat px-4 py-6 text-center text-sm text-redup">{children}</div>;
}

export function JudulHalaman({ atas, judul, sorot, aksi }: { atas?: string; judul: string; sorot?: string; aksi?: ReactNode }) {
  return (
    <div className="flex flex-wrap items-end justify-between gap-4">
      <div>
        {atas && <div className="mb-1 text-[11px] font-semibold tracking-[.18em] text-ungu">{atas.toUpperCase()}</div>}
        <h1 className="text-[34px] font-extrabold leading-tight tracking-tight">
          {judul}{sorot && <> <span className="teks-gradasi">{sorot}</span></>}
        </h1>
      </div>
      {aksi}
    </div>
  );
}

export function Memuat() {
  return <div className="py-16 text-center text-sm text-redup">Memuat…</div>;
}
