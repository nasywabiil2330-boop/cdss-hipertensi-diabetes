/** Komponen tampilan bersama. Pemilik: Rancangan & tampilan (Wawa). */
import type { ReactNode } from "react";
import type { Warna } from "@/lib/klinis";

export function Kartu({ label, judul, aksi, children, className = "" }: {
  label?: string; judul?: string; aksi?: ReactNode; children: ReactNode; className?: string;
}) {
  return (
    <section className={`flex flex-col gap-3 rounded-2xl border border-garis bg-white p-6 ${className}`}>
      {(label || judul || aksi) && (
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            {label && <div className="text-xs tracking-[.08em] text-redup">{label}</div>}
            {judul && <h2 className="text-xl font-normal">{judul}</h2>}
          </div>
          {aksi}
        </div>
      )}
      {children}
    </section>
  );
}

const WARNA_CHIP: Record<Warna | "netral" | "navy", string> = {
  merah: "bg-red-50 text-red-800", oranye: "bg-amber-50 text-amber-900", hijau: "bg-emerald-50 text-emerald-800",
  netral: "bg-baja-50 text-tinta", navy: "bg-navy-800 text-white",
};
export function Chip({ warna = "netral", children }: { warna?: Warna | "netral" | "navy"; children: ReactNode }) {
  return <span className={`inline-flex items-center gap-1 rounded-full px-3 py-1 text-[13px] ${WARNA_CHIP[warna]}`}>{children}</span>;
}

export const tombol = {
  utama: "inline-flex h-11 items-center justify-center gap-2 rounded-full bg-navy-900 px-6 text-sm font-medium text-white hover:bg-navy-800 disabled:opacity-50",
  garis: "inline-flex h-11 items-center justify-center gap-2 rounded-full border border-navy-900 bg-white px-5 text-sm text-navy-900 hover:bg-baja-50 disabled:opacity-50",
  kecil: "inline-flex h-9 items-center justify-center gap-1 rounded-full border border-garis bg-white px-4 text-sm hover:bg-baja-50 disabled:opacity-50",
};
export const masukan = "h-11 w-full rounded-full border border-baja-300 bg-white px-4 text-[15px] disabled:bg-baja-50";
export const kotakTeks = "min-h-20 w-full rounded-2xl border border-baja-300 bg-white px-4 py-3 text-[15px] disabled:bg-baja-50";

export function Bidang({ label, id, children, petunjuk }: { label: string; id: string; children: ReactNode; petunjuk?: string }) {
  return (
    <div className="flex min-w-0 flex-col gap-1.5">
      <label htmlFor={id} className="text-[13px] text-redup">{label}</label>
      {children}
      {petunjuk && <span className="text-xs text-redup">{petunjuk}</span>}
    </div>
  );
}

export function Peringatan({ warna = "oranye", children }: { warna?: "merah" | "oranye" | "biru"; children: ReactNode }) {
  const c = { merah: "border-red-300 bg-red-50 text-red-900", oranye: "border-amber-300 bg-amber-50 text-amber-950", biru: "border-baja-300 bg-baja-100 text-tinta" }[warna];
  return <div role={warna === "merah" ? "alert" : undefined} className={`rounded-2xl border px-4 py-3 text-sm leading-relaxed ${c}`}>{children}</div>;
}

export function Kosong({ children }: { children: ReactNode }) {
  return <div className="rounded-2xl border border-dashed border-baja-300 px-4 py-6 text-center text-sm text-redup">{children}</div>;
}

export function JudulHalaman({ atas, judul, aksi }: { atas?: string; judul: string; aksi?: ReactNode }) {
  return (
    <div className="flex flex-wrap items-end justify-between gap-4">
      <div>
        {atas && <div className="text-sm text-redup">{atas}</div>}
        <h1 className="text-[34px] font-light leading-tight tracking-tight">{judul}</h1>
      </div>
      {aksi}
    </div>
  );
}

export function Memuat() {
  return <div className="py-16 text-center text-sm text-redup">Memuat…</div>;
}
