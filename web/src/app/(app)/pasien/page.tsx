"use client";
/** Data pasien. Pemilik pengembangan: Anggota 4 (pendaftaran). */
import { useEffect, useState } from "react";
import Link from "next/link";
import { daftarPasien, kunjunganTerakhirSemua } from "@/lib/data";
import type { Pasien } from "@/types/simrs";
import { Chip, JudulHalaman, Kartu, Kosong, Memuat, masukan, tombol } from "@/components/ui";
import { usiaDari } from "@/lib/klinis";

export default function DataPasien() {
  const [cari, setCari] = useState("");
  const [daftar, setDaftar] = useState<Pasien[] | null>(null);
  const [terakhir, setTerakhir] = useState<Record<string, string>>({});

  useEffect(() => { kunjunganTerakhirSemua().then(setTerakhir); }, []);
  useEffect(() => {
    const t = setTimeout(() => daftarPasien(cari).then(setDaftar), 200);
    return () => clearTimeout(t);
  }, [cari]);

  return (
    <>
      <JudulHalaman atas="Rekam medis" judul="Data" sorot="Pasien" aksi={<Link href="/pasien/baru" className={tombol.utama}>+ Pasien baru</Link>} />
      <Kartu>
        <label htmlFor="cari-pasien" className="sr-only">Cari pasien</label>
        <input id="cari-pasien" className={masukan} placeholder="Cari nama, No. RM, atau NIK" value={cari} onChange={(e) => setCari(e.target.value)} />
        {!daftar ? <Memuat /> : daftar.length === 0 ? <Kosong>Pasien tidak ditemukan.</Kosong> : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[620px] text-left text-[15px]">
              <thead><tr className="text-xs text-redup"><th className="py-2 font-normal">No. RM</th><th className="font-normal">Nama</th><th className="font-normal">JK / Usia</th><th className="font-normal">Penjamin</th><th className="font-normal">Kunjungan terakhir</th><th className="font-normal">Catatan</th></tr></thead>
              <tbody>
                {daftar.map((p) => (
                  <tr key={p.id} className="border-t border-garis">
                    <td className="py-3 text-redup">{p.no_rm}</td>
                    <td><Link href={`/pasien/${p.id}`} className="font-medium hover:underline">{p.nama}</Link></td>
                    <td>{p.jenis_kelamin} · {usiaDari(p.tanggal_lahir)} th</td>
                    <td>{p.penjamin}</td>
                    <td>{terakhir[p.id] ? terakhir[p.id].split("-").reverse().join("/") : "–"}</td>
                    <td className="flex flex-wrap gap-1 py-3">
                      {p.riwayat_ht && <Chip>Hipertensi</Chip>}{p.riwayat_dm && <Chip>DM</Chip>}
                      {p.alergi && <Chip warna="merah">Alergi</Chip>}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Kartu>
    </>
  );
}
