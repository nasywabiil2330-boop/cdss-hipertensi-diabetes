"use client";
/** Bagian A · Asesmen: diagnosis ICD-10. Pemilik pengembangan: Anggota 1 (portal dokter). */
import { useEffect, useState } from "react";
import { cariIcd } from "@/lib/data";
import type { Diagnosis, Icd10 } from "@/types/simrs";
import { Kartu, masukan, tombol } from "@/components/ui";

export default function BagianDiagnosis({ diagnosis, onTambah, onHapus, terkunci }: {
  diagnosis: Diagnosis[]; onTambah: (i: Icd10, jenis: "utama" | "sekunder", kasus: "baru" | "lama") => void;
  onHapus: (id: string) => void; terkunci: boolean;
}) {
  const [cari, setCari] = useState("");
  const [hasil, setHasil] = useState<Icd10[]>([]);
  const [kasus, setKasus] = useState<"baru" | "lama">("baru");
  useEffect(() => {
    const t = setTimeout(() => cariIcd(cari).then(setHasil), 200);
    return () => clearTimeout(t);
  }, [cari]);
  const adaUtama = diagnosis.some((d) => d.jenis === "utama");

  return (
    <Kartu label="A · ASESMEN" judul="Diagnosis (ICD-10)">
      {diagnosis.length === 0 ? <p className="text-sm text-redup">Belum ada diagnosis. Diagnosis wajib diisi sebelum tanda tangan.</p> : (
        <ul className="flex flex-col gap-2">
          {diagnosis.map((d) => (
            <li key={d.id} className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-garis px-4 py-3">
              <div><b className="font-semibold">{d.kode_icd10}</b> · {d.nama ?? ""}</div>
              <div className="flex items-center gap-3 text-sm text-redup">
                {d.jenis === "utama" ? "Utama" : "Sekunder"} · kasus {d.kasus}
                {!terkunci && <button type="button" className={tombol.kecil} onClick={() => onHapus(d.id)}>Hapus</button>}
              </div>
            </li>
          ))}
        </ul>
      )}
      {!terkunci && (
        <div className="flex flex-col gap-2">
          <div className="flex flex-wrap items-center gap-3">
            <label htmlFor="cari-icd" className="sr-only">Cari diagnosis</label>
            <input id="cari-icd" className={`${masukan} flex-1`} placeholder="Cari kode atau nama, mis. I10 atau hipertensi" value={cari} onChange={(e) => setCari(e.target.value)} />
            <label className="flex items-center gap-2 text-sm"><input type="radio" name="kasus" checked={kasus === "baru"} onChange={() => setKasus("baru")} /> Kasus baru</label>
            <label className="flex items-center gap-2 text-sm"><input type="radio" name="kasus" checked={kasus === "lama"} onChange={() => setKasus("lama")} /> Kasus lama</label>
          </div>
          {hasil.length > 0 && (
            <ul className="flex flex-col divide-y divide-garis rounded-xl border border-garis">
              {hasil.map((i) => (
                <li key={i.kode}>
                  <button type="button" className="w-full px-4 py-2.5 text-left text-[15px] hover:bg-baja-50"
                    onClick={() => { onTambah(i, adaUtama ? "sekunder" : "utama", kasus); setCari(""); }}>
                    <b className="font-semibold">{i.kode}</b> · {i.nama} <span className="text-xs text-redup">→ {adaUtama ? "sekunder" : "utama"}</span>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
    </Kartu>
  );
}
