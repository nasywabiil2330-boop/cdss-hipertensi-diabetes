/** Kartu identitas pasien di bagian atas halaman. Pemilik: Anggota 1 (portal dokter). */
import type { Pasien } from "@/types/simrs";
import { KONDISI } from "@/lib/obat/aturan";
import { usiaDari } from "@/lib/klinis";
import { Chip } from "@/components/ui";

const inisial = (n: string) => n.split(/\s+/).filter(Boolean).slice(0, 2).map((s) => s[0]!.toUpperCase()).join("");

export default function KartuPasien({ p, keterangan, aksi }: { p: Pasien; keterangan?: string; aksi?: React.ReactNode }) {
  return (
    <section className="sorotan flex flex-wrap items-center justify-between gap-5 rounded-3xl px-7 py-6 text-white">
      <div className="flex items-center gap-5">
        <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-2xl bg-white/15 text-xl font-bold ring-1 ring-white/25">{inisial(p.nama)}</div>
        <div>
          <div className="text-[11px] font-semibold tracking-[.18em] text-purple-100/80">{p.no_rm}{keterangan ? ` · ${keterangan.toUpperCase()}` : ""}</div>
          <h1 className="text-[32px] font-extrabold leading-tight tracking-tight">{p.nama}</h1>
          <div className="text-sm text-purple-100/90">
            {p.jenis_kelamin === "L" ? "Laki-laki" : "Perempuan"} · {usiaDari(p.tanggal_lahir)} tahun · {p.penjamin}
            {p.nik ? ` · NIK ${p.nik.slice(0, 4)}••••${p.nik.slice(-4)}` : ""}
          </div>
        </div>
      </div>
      <div className="flex max-w-[560px] flex-wrap items-center justify-end gap-2">
        {p.alergi ? <Chip warna="merah">Alergi: {p.alergi}</Chip> : <Chip warna="navy">Tidak ada alergi tercatat</Chip>}
        {p.riwayat_ht && <Chip warna="navy">Riwayat hipertensi</Chip>}
        {p.riwayat_dm && <Chip warna="navy">Riwayat diabetes</Chip>}
        {p.kondisi.map((k) => <Chip key={k} warna="oranye">{KONDISI[k] ?? k}</Chip>)}
        {aksi}
      </div>
    </section>
  );
}
