/** Kartu identitas pasien di bagian atas halaman. Pemilik: Anggota 1 (portal dokter). */
import type { Pasien } from "@/types/simrs";
import { KONDISI } from "@/lib/obat/aturan";
import { usiaDari } from "@/lib/klinis";
import { Chip } from "@/components/ui";

export default function KartuPasien({ p, keterangan, aksi }: { p: Pasien; keterangan?: string; aksi?: React.ReactNode }) {
  return (
    <section className="flex flex-wrap items-end justify-between gap-4 rounded-2xl bg-navy-900 px-7 py-6 text-white">
      <div>
        <div className="text-xs tracking-[.08em] text-baja-300">/ {p.no_rm}{keterangan ? ` · ${keterangan}` : ""} /</div>
        <h1 className="mt-1 text-[38px] font-light leading-tight tracking-tight">{p.nama}</h1>
        <div className="text-sm text-baja-100">
          {p.jenis_kelamin === "L" ? "Laki-laki" : "Perempuan"} · {usiaDari(p.tanggal_lahir)} tahun · {p.penjamin}
          {p.nik ? ` · NIK ${p.nik.slice(0, 4)} •••• •••• ${p.nik.slice(-4)}` : ""}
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
