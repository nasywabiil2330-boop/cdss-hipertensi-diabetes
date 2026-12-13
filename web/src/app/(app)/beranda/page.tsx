"use client";
/** Beranda dokter: ringkasan hari ini. Pemilik pengembangan: Lead. */
import { useEffect, useState } from "react";
import Link from "next/link";
import { antrean, daftarPasien, risikoTinggiTerbaru } from "@/lib/data";
import type { KunjunganDenganPasien, Pasien, PenilaianRisiko } from "@/types/simrs";
import { Chip, JudulHalaman, Kartu, Kosong, Memuat, tombol } from "@/components/ui";
import { useProfil } from "@/components/KerangkaAplikasi";
import { persen } from "@/lib/klinis";
import { CheckCircle2, Clock, Stethoscope, Users } from "lucide-react";

const STATUS = { menunggu: ["Menunggu", "oranye"], diperiksa: ["Diperiksa", "netral"], selesai: ["Selesai", "hijau"] } as const;

export default function Beranda() {
  const p = useProfil();
  const [data, setData] = useState<{ ant: KunjunganDenganPasien[]; pasien: Pasien[]; tinggi: (PenilaianRisiko & { pasien: Pasien; tanggal: string })[] } | null>(null);
  const [galat, setGalat] = useState("");

  useEffect(() => {
    Promise.all([antrean(), daftarPasien(), risikoTinggiTerbaru()])
      .then(([ant, pasien, tinggi]) => setData({ ant, pasien, tinggi }))
      .catch((e) => setGalat(String(e.message ?? e)));
  }, []);

  if (galat) return <Kosong>Gagal memuat data: {galat}</Kosong>;
  if (!data) return <Memuat />;
  const hitung = (s: string) => data.ant.filter((k) => k.status === s).length;
  const tanggal = new Date().toLocaleDateString("id-ID", { weekday: "long", day: "numeric", month: "long", year: "numeric" });
  const unik = new Map(data.tinggi.map((r) => [r.pasien.id + r.luaran, r]));

  return (
    <>
      <JudulHalaman atas={tanggal} judul="Halo," sorot={`${p.nama}`}
        aksi={<Link href="/antrean" className={tombol.utama}>Buka antrean</Link>} />
      <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
        {([["Menunggu", hitung("menunggu"), Clock], ["Sedang diperiksa", hitung("diperiksa"), Stethoscope], ["Selesai hari ini", hitung("selesai"), CheckCircle2], ["Pasien terdaftar", data.pasien.length, Users]] as const).map(([l, n, Ikon]) => (
          <div key={l} className="kaca flex items-center gap-4 rounded-3xl p-5">
            <span className="sorotan flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl"><Ikon size={22} strokeWidth={1.8} aria-hidden="true" /></span>
            <div><div className="text-3xl font-extrabold leading-none">{n}</div><div className="mt-1 text-sm text-redup">{l}</div></div>
          </div>
        ))}
      </div>
      <div className="flex flex-wrap items-start gap-5">
        <Kartu label="ANTREAN HARI INI" className="min-w-0 flex-[2_1_480px]">
          {data.ant.length === 0 ? <Kosong>Belum ada pasien di antrean hari ini.</Kosong> : (
            <ul className="flex flex-col divide-y divide-garis">
              {data.ant.map((k, i) => (
                <li key={k.id} className="flex flex-wrap items-center justify-between gap-3 py-3">
                  <div><span className="mr-3 text-redup">{i + 1}.</span>{k.pasien.nama} <span className="text-sm text-redup">· {k.pasien.no_rm}</span></div>
                  <div className="flex items-center gap-3">
                    <Chip warna={STATUS[k.status][1]}>{STATUS[k.status][0]}</Chip>
                    <Link href={`/periksa/${k.id}`} className={tombol.kecil}>{k.status === "selesai" ? "Lihat" : "Periksa"}</Link>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </Kartu>
        <Kartu label="PRIORITAS SKRINING (CDSS)" className="min-w-0 flex-[1_1_320px]">
          {unik.size === 0 ? <Kosong>Belum ada pasien dengan skor kategori prioritas skrining.</Kosong> : (
            <ul className="flex flex-col divide-y divide-garis">
              {[...unik.values()].map((r) => (
                <li key={r.id} className="flex items-center justify-between gap-3 py-3">
                  <Link href={`/pasien/${r.pasien.id}`} className="hover:underline">{r.pasien.nama}</Link>
                  <span className="text-sm text-redup">{r.luaran} · {persen(r.peluang)}</span>
                </li>
              ))}
            </ul>
          )}
          <p className="text-xs text-redup">Diambil dari skor yang tersimpan saat pemeriksaan.</p>
        </Kartu>
      </div>
    </>
  );
}
