"use client";
/**
 * Bagian P · Rencana: rekomendasi obat (dari obat.py), e-resep, edukasi, kontrol, rujukan.
 * Pemilik pengembangan: Anggota 3 (resep & dosis).
 * Sesuai obat.py: rekomendasi HANYA untuk diagnosis yang sudah dikonfirmasi dokter, tidak dipicu skor model.
 */
import { useState } from "react";
import type { Diagnosis, Kunjungan, Pasien, Resep } from "@/types/simrs";
import {
  OBAT, OPSI_ALERGI, SARAN_KONDISI, STATUS_VALIDASI, STRATEGI, alasanPilih, cekAlergi, hitungDosisAnak, pilihObat, type Obat,
} from "@/lib/obat/aturan";
import { usiaDari } from "@/lib/klinis";
import { Bidang, Chip, Kartu, Peringatan, Pil, masukan, tombol } from "@/components/ui";

export const EDUKASI = ["Berhenti merokok", "Aktivitas fisik 150 menit/minggu", "Kurangi garam", "Atur pola makan",
  "Turunkan berat badan", "Minum obat teratur", "Pantau tekanan darah di rumah", "Pantau gula darah",
  "Batasi gula dan minuman manis", "Perbanyak sayur dan buah", "Hindari alkohol", "Tidur cukup",
  "Kelola stres", "Periksa kaki setiap hari", "Kenali tanda gula darah rendah", "Kontrol sesuai jadwal"];

const semuaObat = [...OBAT.dewasa.hipertensi, ...OBAT.dewasa.diabetes, ...OBAT.anak.hipertensi, ...OBAT.anak.diabetes];
const cariObat = (nama: string) => semuaObat.find((o) => o.nama.toLowerCase() === nama.trim().toLowerCase());
const tanpaTebal = (s: string) => s.replace(/\*\*/g, "");

export function pecahAlergi(p: Pasien) {
  const semua = (p.alergi ?? "").split(";").map((s) => s.trim()).filter(Boolean);
  return { alergi: semua.filter((a) => OPSI_ALERGI.includes(a)), lain: semua.filter((a) => !OPSI_ALERGI.includes(a)).join(", ") };
}

export default function BagianRencana({ pasien, f, ubah, diagnosis, resep, onTambahResep, onHapusResep, terkunci }: {
  pasien: Pasien; f: Kunjungan; ubah: (p: Partial<Kunjungan>) => void; diagnosis: Diagnosis[]; resep: Resep[];
  onTambahResep: (r: Omit<Resep, "id" | "kunjungan_id">) => void; onHapusResep: (id: string) => void; terkunci: boolean;
}) {
  const usia = usiaDari(pasien.tanggal_lahir);
  const anak = usia < 18;
  const { alergi, lain } = pecahAlergi(pasien);
  const adaHt = pasien.riwayat_ht || diagnosis.some((d) => /^I1[0-5]/.test(d.kode_icd10));
  const adaDm = pasien.riwayat_dm || diagnosis.some((d) => /^E1[0-4]/.test(d.kode_icd10));
  const konteks = [...pasien.kondisi, ...(adaDm ? ["dm"] : []), ...((f.gula_sewaktu ?? 0) >= 300 ? ["gds_sangat_tinggi"] : [])];
  const [baru, setBaru] = useState({ nama_obat: "", dosis: "", frekuensi: "", durasi_hari: "30", catatan: "" });
  const [paksa, setPaksa] = useState(false);
  const bentrokBaru = (() => { const o = cariObat(baru.nama_obat); return o ? cekAlergi(o, alergi, lain) : null; })();

  const golonganResep = resep.map((r) => cariObat(r.nama_obat)?.golongan.split(" (")[0]);
  const aceArb = golonganResep.includes("ACE-inhibitor") && golonganResep.includes("ARB");

  function isiDariRekomendasi(o: Obat) {
    if (anak) {
      const d = hitungDosisAnak(o, f.berat_kg ?? 0, usia);
      setBaru({ nama_obat: o.nama, dosis: d.dosis ?? "", frekuensi: o.frekuensi ?? "", durasi_hari: "30", catatan: d.keterangan });
    } else {
      setBaru({ nama_obat: o.nama, dosis: o.dosis ?? "", frekuensi: "", durasi_hari: "30", catatan: `Maks ${o.maks}. ${o.catatan ?? ""}`.trim() });
    }
    setPaksa(false);
  }

  function tambah() {
    if (!baru.nama_obat.trim() || !baru.dosis.trim()) return;
    if (bentrokBaru && !paksa) { setPaksa(true); return; }
    onTambahResep({ nama_obat: baru.nama_obat.trim(), dosis: baru.dosis.trim(), frekuensi: baru.frekuensi.trim() || "-",
      durasi_hari: Number(baru.durasi_hari) || null, catatan: baru.catatan.trim() || null });
    setBaru({ nama_obat: "", dosis: "", frekuensi: "", durasi_hari: "30", catatan: "" }); setPaksa(false);
  }

  return (
    <Kartu label="P · RENCANA" judul="Terapi dan tindak lanjut">
      {(adaHt || adaDm) ? (
        <div className="flex flex-col gap-4 rounded-2xl border border-purple-400/25 bg-purple-500/[0.07] p-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="text-sm font-medium">Rekomendasi obat {anak ? "anak" : "dewasa"}</div>
            <Chip warna="oranye">Data obat {STATUS_VALIDASI}</Chip>
          </div>
          {pasien.kondisi.map((k) => SARAN_KONDISI[k] && <p key={k} className="text-sm text-amber-200">• {SARAN_KONDISI[k]}</p>)}
          {(["hipertensi", "diabetes"] as const).filter((l) => (l === "hipertensi" ? adaHt : adaDm)).map((l) => {
            const pil = pilihObat(OBAT[anak ? "anak" : "dewasa"][l], konteks, alergi, lain);
            return (
              <div key={l} className="flex flex-col gap-2">
                <div className="text-[11px] font-semibold tracking-[.16em] text-ungu">{l.toUpperCase()}</div>
                <ul className="flex flex-col gap-1 text-sm text-redup">
                  {(STRATEGI[`${l}_${anak ? "anak" : "dewasa"}`] ?? []).map((s) => <li key={s}>• {tanpaTebal(s)}</li>)}
                </ul>
                <div className="grid gap-2 md:grid-cols-3">
                  {pil.utama.map((o, i) => {
                    const dAnak = anak ? hitungDosisAnak(o, f.berat_kg ?? 0, usia) : null;
                    return (
                      <div key={`${o.nama}-${i}`} className="flex flex-col gap-1 rounded-2xl border border-garis bg-white/[0.04] p-4 text-sm">
                        <div className="font-medium">{o.nama} <span className="font-normal text-redup">· {o.golongan}</span></div>
                        <div>{anak ? (dAnak?.dosis ?? dAnak?.keterangan) : o.dosis}</div>
                        <div className="text-xs text-redup">{alasanPilih(o, konteks)} · {o.sumber}</div>
                        {!terkunci && <button type="button" className={`${tombol.kecil} mt-1 self-start`} onClick={() => isiDariRekomendasi(o)}>Pakai di resep</button>}
                      </div>
                    );
                  })}
                </div>
                {pil.tidak.length > 0 && (
                  <p className="text-xs text-rose-200">Tidak disarankan: {pil.tidak.map((t) => `${t.obat.nama} (${t.alasan})`).join("; ")}</p>
                )}
              </div>
            );
          })}
        </div>
      ) : (
        <p className="text-sm text-redup">Rekomendasi obat muncul setelah diagnosis hipertensi (I10–I15) atau diabetes (E10–E14) ditegakkan di bagian A, atau bila pasien punya riwayat terdiagnosis.</p>
      )}

      <div className="text-[11px] font-semibold tracking-[.16em] text-ungu">RESEP</div>
      {resep.length === 0 ? <p className="text-sm text-redup">Belum ada obat diresepkan.</p> : (
        <ul className="flex flex-col divide-y divide-garis rounded-2xl border border-garis">
          {resep.map((r) => (
            <li key={r.id} className="flex flex-wrap items-center justify-between gap-2 px-4 py-3 text-[15px]">
              <div><b className="font-medium">{r.nama_obat}</b> · {r.dosis} · {r.frekuensi}{r.durasi_hari ? ` · ${r.durasi_hari} hari` : ""}
                {r.catatan && <div className="text-xs text-redup">{r.catatan}</div>}</div>
              {!terkunci && <button type="button" className={tombol.kecil} onClick={() => onHapusResep(r.id)}>Hapus</button>}
            </li>
          ))}
        </ul>
      )}
      {aceArb && <Peringatan warna="merah">ACE-inhibitor dan ARB tidak boleh digabungkan (obat.py, strategi hipertensi dewasa).</Peringatan>}
      {!terkunci && (
        <div className="grid gap-3 rounded-2xl border border-dashed border-garis-kuat p-4 md:grid-cols-[2fr_2fr_1.5fr_1fr]">
          <Bidang label="Nama obat" id="r-nama">
            <input id="r-nama" list="daftar-obat" className={masukan} value={baru.nama_obat} onChange={(e) => { setBaru({ ...baru, nama_obat: e.target.value }); setPaksa(false); }} />
            <datalist id="daftar-obat">{[...new Set(semuaObat.map((o) => o.nama))].map((n) => <option key={n} value={n} />)}</datalist>
          </Bidang>
          <Bidang label="Dosis" id="r-dosis"><input id="r-dosis" className={masukan} value={baru.dosis} onChange={(e) => setBaru({ ...baru, dosis: e.target.value })} /></Bidang>
          <Bidang label="Aturan pakai" id="r-frek"><input id="r-frek" className={masukan} placeholder="mis. pagi sesudah makan" value={baru.frekuensi} onChange={(e) => setBaru({ ...baru, frekuensi: e.target.value })} /></Bidang>
          <Bidang label="Lama (hari)" id="r-lama"><input id="r-lama" type="number" min={1} className={masukan} value={baru.durasi_hari} onChange={(e) => setBaru({ ...baru, durasi_hari: e.target.value })} /></Bidang>
          <div className="md:col-span-4"><Bidang label="Catatan" id="r-cat"><input id="r-cat" className={masukan} value={baru.catatan} onChange={(e) => setBaru({ ...baru, catatan: e.target.value })} /></Bidang></div>
          {bentrokBaru && <div className="md:col-span-4"><Peringatan warna="merah">Peringatan: {bentrokBaru}. {paksa ? "Klik sekali lagi bila tetap ingin meresepkan." : ""}</Peringatan></div>}
          <div className="md:col-span-4"><button type="button" className={tombol.garis} onClick={tambah}>{paksa ? "Tetap tambahkan" : "+ Tambah ke resep"}</button></div>
        </div>
      )}

      <fieldset disabled={terkunci} className="flex flex-col gap-2">
        <legend className="mb-2 text-[11px] font-semibold tracking-[.16em] text-ungu">EDUKASI</legend>
        <div className="flex flex-wrap gap-2">
          {EDUKASI.map((e) => {
            const on = f.edukasi.includes(e);
            return <Pil key={e} aktif={on} disabled={terkunci} onClick={() => ubah({ edukasi: on ? f.edukasi.filter((x) => x !== e) : [...f.edukasi, e] })}>{e}</Pil>;
          })}
        </div>
      </fieldset>
      <div className="grid gap-4 md:grid-cols-2">
        <Bidang label="Kontrol ulang" id="kontrol"><input id="kontrol" type="date" disabled={terkunci} className={masukan} value={f.kontrol_ulang ?? ""} onChange={(e) => ubah({ kontrol_ulang: e.target.value || null })} /></Bidang>
        <Bidang label="Rujukan" id="rujukan"><input id="rujukan" disabled={terkunci} className={masukan} placeholder="Kosongkan bila tidak dirujuk" value={f.rujukan ?? ""} onChange={(e) => ubah({ rujukan: e.target.value || null })} /></Bidang>
      </div>
    </Kartu>
  );
}
