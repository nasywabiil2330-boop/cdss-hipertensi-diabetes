"use client";
/** Profil & riwayat pasien. Pemilik pengembangan: Anggota 1 (portal dokter) dan Anggota 2 (grafik/CDSS). */
import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import { ambilPasien, daftarkanKunjungan, diagnosisPasien, kunjunganPasien } from "@/lib/data";
import type { Diagnosis, Kunjungan, Pasien } from "@/types/simrs";
import { Chip, Kartu, Kosong, Memuat, tombol } from "@/components/ui";
import KartuPasien from "@/components/pasien/KartuPasien";
import GrafikTren from "@/components/GrafikTren";
import { imt, kunjunganTerukur, tdRata } from "@/lib/cdss/fitur";
import { jalankanCdss, LABEL_KATEGORI, WARNA_KATEGORI } from "@/lib/cdss/hitung";
import { koma, persen, peringatanTren, statusTd } from "@/lib/klinis";

export default function ProfilPasien() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const [d, setD] = useState<{ p: Pasien; kunj: Kunjungan[]; dx: Diagnosis[] } | null | undefined>(undefined);

  useEffect(() => {
    (async () => {
      const p = await ambilPasien(id);
      if (!p) return setD(null);
      const kunj = await kunjunganPasien(id);
      setD({ p, kunj, dx: await diagnosisPasien(kunj.map((k) => k.id)) });
    })();
  }, [id]);

  if (d === undefined) return <Memuat />;
  if (d === null) return <Kosong>Pasien tidak ditemukan.</Kosong>;
  const terukur = kunjunganTerukur(d.kunj.filter((k) => k.status === "selesai"));
  const cdss = jalankanCdss(d.p, terukur);
  const tren = peringatanTren(terukur.map((k) => ({ tanggal: k.tanggal, sys: tdRata(k).sys! })));

  async function mulai() {
    const k = await daftarkanKunjungan(id);
    router.push(`/periksa/${k.id}`);
  }

  return (
    <>
      <KartuPasien p={d.p} keterangan={`${terukur.length} kunjungan tercatat`}
        aksi={<button type="button" onClick={mulai} className="ml-2 h-10 rounded-full bg-white px-5 text-sm font-semibold text-purple-900 hover:bg-purple-50">Mulai kunjungan hari ini</button>} />
      <div className="flex flex-wrap items-start gap-5">
        <Kartu label="TREN" className="min-w-0 flex-[2_1_520px]">
          <div className="grid gap-6 md:grid-cols-3">
            <GrafikTren judul="Sistolik" satuan="mmHg" batas={140} titik={terukur.map((k) => ({ tanggal: k.tanggal, nilai: tdRata(k).sys! }))} />
            <GrafikTren judul="Gula darah sewaktu" satuan="mg/dL" batas={200} titik={terukur.filter((k) => k.gula_sewaktu !== null).map((k) => ({ tanggal: k.tanggal, nilai: k.gula_sewaktu! }))} />
            <GrafikTren judul="IMT" satuan="kg/m²" batas={25} desimal={1} titik={terukur.filter((k) => imt(k) !== null).map((k) => ({ tanggal: k.tanggal, nilai: imt(k)! }))} />
          </div>
          {tren.map((t) => <p key={t} className="text-sm text-amber-200">⚠ {t}</p>)}
        </Kartu>
        <Kartu label="RISIKO CDSS SAAT INI" className="min-w-0 flex-[1_1_300px]">
          {cdss.hasil.map((h) => (
            <div key={h.luaran} className="flex items-center justify-between gap-3 border-b border-garis pb-3 last:border-0">
              <span className="capitalize">{h.luaran}</span>
              {h.dihitung ? <span className="flex items-center gap-2"><span className="text-2xl font-extrabold">{persen(h.hasil.peluang)}</span><Chip warna={WARNA_KATEGORI[h.hasil.kategori]}>{LABEL_KATEGORI[h.hasil.kategori]}</Chip></span>
                : <span className="max-w-[60%] text-right text-sm text-redup">{h.pesan}</span>}
            </div>
          ))}
          <p className="text-xs text-redup">Dari rata-rata 3 kunjungan terakhir. Alat bantu keputusan, bukan diagnosis.</p>
        </Kartu>
      </div>
      <Kartu label="RIWAYAT KUNJUNGAN">
        {d.kunj.length === 0 ? <Kosong>Belum ada kunjungan.</Kosong> : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[640px] text-left text-[15px]">
              <thead><tr className="text-xs text-redup"><th className="py-2 font-normal">Tanggal</th><th className="font-normal">Tekanan darah</th><th className="font-normal">Gula</th><th className="font-normal">IMT</th><th className="font-normal">Diagnosis</th><th className="font-normal">Status</th><th /></tr></thead>
              <tbody>
                {[...d.kunj].reverse().map((k) => {
                  const td = tdRata(k), i = imt(k);
                  return (
                    <tr key={k.id} className="border-t border-garis">
                      <td className="py-3">{k.tanggal.split("-").reverse().join("/")}</td>
                      <td>{td.sys !== null ? <span className="flex items-center gap-2">{Math.round(td.sys)}/{Math.round(td.dia!)} <Chip warna={statusTd(td.sys, td.dia!)[1]}>{statusTd(td.sys, td.dia!)[0]}</Chip></span> : "–"}</td>
                      <td>{k.gula_sewaktu ?? "–"}</td>
                      <td>{i ? koma(i) : "–"}</td>
                      <td className="text-sm">{d.dx.filter((x) => x.kunjungan_id === k.id).map((x) => x.kode_icd10).join(", ") || "–"}</td>
                      <td><Chip warna={k.status === "selesai" ? "hijau" : "oranye"}>{k.status}</Chip></td>
                      <td className="text-right"><Link href={`/periksa/${k.id}`} className={tombol.kecil}>Buka</Link></td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </Kartu>
    </>
  );
}
