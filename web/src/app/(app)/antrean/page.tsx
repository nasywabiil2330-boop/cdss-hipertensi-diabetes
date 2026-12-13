"use client";
/** Antrean hari ini. Pemilik pengembangan: Anggota 4 (pendaftaran). */
import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { antrean, daftarkanKunjungan, daftarPasien } from "@/lib/data";
import type { KunjunganDenganPasien, Pasien } from "@/types/simrs";
import { Chip, JudulHalaman, Kartu, Kosong, Memuat, masukan, tombol } from "@/components/ui";
import { usiaDari } from "@/lib/klinis";

const STATUS = { menunggu: ["Menunggu", "oranye"], diperiksa: ["Diperiksa", "netral"], selesai: ["Selesai", "hijau"] } as const;

export default function Antrean() {
  const router = useRouter();
  const [daftar, setDaftar] = useState<KunjunganDenganPasien[] | null>(null);
  const [cari, setCari] = useState("");
  const [hasilCari, setHasilCari] = useState<Pasien[]>([]);

  const muat = () => antrean().then(setDaftar);
  useEffect(() => { muat(); }, []);
  useEffect(() => {
    const t = setTimeout(() => {
      if (!cari.trim()) setHasilCari([]);
      else daftarPasien(cari).then((r) => setHasilCari(r.slice(0, 6)));
    }, 250);
    return () => clearTimeout(t);
  }, [cari]);

  async function tambah(p: Pasien) {
    await daftarkanKunjungan(p.id);
    setCari(""); muat();
  }

  if (!daftar) return <Memuat />;
  return (
    <>
      <JudulHalaman atas={new Date().toLocaleDateString("id-ID", { weekday: "long", day: "numeric", month: "long" })} judul="Antrean" sorot="Hari Ini"
        aksi={<Link href="/pasien/baru" className={tombol.garis}>+ Pasien baru</Link>} />
      <Kartu label="TAMBAH PASIEN LAMA KE ANTREAN">
        <label htmlFor="cari-antrean" className="sr-only">Cari pasien</label>
        <input id="cari-antrean" className={masukan} placeholder="Ketik nama, No. RM, atau NIK" value={cari} onChange={(e) => setCari(e.target.value)} />
        {hasilCari.length > 0 && (
          <ul className="flex flex-col divide-y divide-garis">
            {hasilCari.map((p) => (
              <li key={p.id} className="flex flex-wrap items-center justify-between gap-2 py-2">
                <span>{p.nama} <span className="text-sm text-redup">· {p.no_rm} · {usiaDari(p.tanggal_lahir)} th</span></span>
                <button type="button" className={tombol.kecil} onClick={() => tambah(p)}>Masukkan antrean</button>
              </li>
            ))}
          </ul>
        )}
      </Kartu>
      <Kartu label={`${daftar.length} PASIEN`}>
        {daftar.length === 0 ? <Kosong>Antrean masih kosong.</Kosong> : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[560px] text-left text-[15px]">
              <thead><tr className="text-xs text-redup"><th className="py-2 font-normal">No.</th><th className="font-normal">Pasien</th><th className="font-normal">Penjamin</th><th className="font-normal">Status</th><th /></tr></thead>
              <tbody>
                {daftar.map((k, i) => (
                  <tr key={k.id} className="border-t border-garis">
                    <td className="py-3">{String(i + 1).padStart(3, "0")}</td>
                    <td>{k.pasien.nama}<div className="text-xs text-redup">{k.pasien.no_rm} · {k.pasien.jenis_kelamin === "L" ? "L" : "P"} · {usiaDari(k.pasien.tanggal_lahir)} th</div></td>
                    <td>{k.pasien.penjamin}</td>
                    <td><Chip warna={STATUS[k.status][1]}>{STATUS[k.status][0]}</Chip></td>
                    <td className="text-right">
                      <button type="button" className={k.status === "selesai" ? tombol.kecil : tombol.utama} onClick={() => router.push(`/periksa/${k.id}`)}>
                        {k.status === "selesai" ? "Lihat" : k.status === "diperiksa" ? "Lanjutkan" : "Periksa"}
                      </button>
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
