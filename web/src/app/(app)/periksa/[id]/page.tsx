"use client";
/**
 * Pemeriksaan pasien (rekam medis rawat jalan, format SOAP) + panel CDSS.
 * Pemilik pengembangan: Anggota 1 (S, O, tanda tangan). Bagian A: BagianDiagnosis.tsx,
 * bagian P: BagianRencana.tsx (Anggota 3), panel CDSS: PanelCdss.tsx (Anggota 2).
 */
import { useEffect, useMemo, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import {
  ambilKunjungan, diagnosisKunjungan, hapusDiagnosis, hapusResep, kunjunganPasien, modeDemo, namaTenagaKesehatan,
  resepKunjungan, risikoKunjungan, simpanKunjungan, simpanRisiko, tambahDiagnosis, tambahResep,
} from "@/lib/data";
import type { Diagnosis, Icd10, Kunjungan, Pasien, Resep } from "@/types/simrs";
import { Bidang, Chip, Kartu, Kosong, Memuat, Peringatan, Pil, kotakTeks, masukan, tombol } from "@/components/ui";
import { useProfil } from "@/components/KerangkaAplikasi";
import KartuPasien from "@/components/pasien/KartuPasien";
import PanelCdss from "@/components/cdss/PanelCdss";
import GrafikTren from "@/components/GrafikTren";
import BagianDiagnosis from "@/components/periksa/BagianDiagnosis";
import BagianRencana from "@/components/periksa/BagianRencana";
import { jalankanCdss } from "@/lib/cdss/hitung";
import { imt, kunjunganTerukur, tdRata } from "@/lib/cdss/fitur";
import { KELUHAN, KELUHAN_BAHAYA, KELUHAN_KLASIK_DM, peringatanDarurat } from "@/lib/obat/aturan";
import { koma, penandaAntropometri, penandaUkurUlang, peringatanTren, statusGula, statusImt, statusTd } from "@/lib/klinis";

type Tanggapan = Record<string, "diterima" | "diabaikan" | null>;
const angka = (v: string) => (v.trim() === "" ? null : Number(v.replace(",", ".")));

function Angka({ id, label, satuan, nilai, ubah, terkunci, langkah = 1 }: {
  id: string; label: string; satuan: string; nilai: number | null; ubah: (v: number | null) => void; terkunci: boolean; langkah?: number;
}) {
  return (
    <Bidang label={`${label} (${satuan})`} id={id}>
      <input id={id} type="number" inputMode="decimal" step={langkah} disabled={terkunci} className={`${masukan} text-lg`}
        value={nilai ?? ""} onChange={(e) => ubah(angka(e.target.value))} />
    </Bidang>
  );
}

export default function Pemeriksaan() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const profil = useProfil();
  const [pasien, setPasien] = useState<Pasien | null>(null);
  const [f, setF] = useState<Kunjungan | null>(null);
  const [riwayat, setRiwayat] = useState<Kunjungan[]>([]);
  const [dx, setDx] = useState<Diagnosis[]>([]);
  const [resep, setResep] = useState<Resep[]>([]);
  const [tanggapan, setTanggapan] = useState<Tanggapan>({});
  const [status, setStatus] = useState<{ pesan: string; warna: "biru" | "merah" } | null>(null);
  const [yakin, setYakin] = useState(false);
  const [tidakAda, setTidakAda] = useState(false);
  /** nama dokter pemeriksa bila kunjungan ini milik dokter lain (hanya baca) */
  const [pemeriksaLain, setPemeriksaLain] = useState<string | null>(null);

  useEffect(() => {
    (async () => {
      const k = await ambilKunjungan(id);
      if (!k) return setTidakAda(true);
      const { pasien: p, ...kunj } = k;
      const semua = await kunjunganPasien(p.id);
      const lalu = semua.filter((x) => x.id !== id && x.status === "selesai" && x.tanggal <= kunj.tanggal);
      let isi: Kunjungan = kunj;
      if (kunj.status === "menunggu") {
        // isi awal dari kunjungan terakhir: berat/tinggi & status merokok
        const terakhir = [...lalu].reverse().find((x) => x.berat_kg !== null);
        isi = { ...kunj, status: "diperiksa", dokter_id: modeDemo ? null : profil.id,
          berat_kg: terakhir?.berat_kg ?? null, tinggi_cm: terakhir?.tinggi_cm ?? null, merokok: lalu.at(-1)?.merokok ?? false };
        await simpanKunjungan(id, { status: isi.status, dokter_id: isi.dokter_id, berat_kg: isi.berat_kg, tinggi_cm: isi.tinggi_cm, merokok: isi.merokok });
      }
      if (!modeDemo && isi.dokter_id && isi.dokter_id !== profil.id) {
        setPemeriksaLain((await namaTenagaKesehatan(isi.dokter_id)) ?? "dokter lain");
      }
      const [d, r, nilai] = await Promise.all([diagnosisKunjungan(id), resepKunjungan(id), risikoKunjungan(id)]);
      setPasien(p); setF(isi); setRiwayat(lalu); setDx(d); setResep(r);
      setTanggapan(Object.fromEntries(nilai.map((n) => [n.luaran, n.tanggapan_dokter])));
    })().catch((e) => setStatus({ pesan: String(e.message ?? e), warna: "merah" }));
  }, [id, profil.id]);

  const terkunci = !!f?.ditandatangani_pada;
  const hanyaBaca = terkunci || pemeriksaLain !== null;
  const cdss = useMemo(() => (pasien && f ? jalankanCdss(pasien, [...riwayat, f]) : null), [pasien, f, riwayat]);

  if (tidakAda) return <Kosong>Kunjungan tidak ditemukan. <Link href="/antrean" className="underline">Kembali ke antrean</Link></Kosong>;
  if (!pasien || !f || !cdss) return status ? <Peringatan warna="merah">{status.pesan}</Peringatan> : <Memuat />;

  const ubah = (p: Partial<Kunjungan>) => { setF({ ...f, ...p }); setStatus(null); setYakin(false); };
  const td = tdRata(f), nilaiImt = imt(f);
  const darurat = [
    ...peringatanDarurat(td.sys, td.dia, f.gula_sewaktu),
    ...f.keluhan.filter((k) => KELUHAN_BAHAYA.has(k)).map((k) => `Keluhan tanda bahaya: ${k}. Pertimbangkan penanganan/rujukan segera.`),
  ];
  const ukurUlang = penandaUkurUlang(f.sistolik1, f.diastolik1, f.sistolik2);
  const antropometri = penandaAntropometri([...riwayat, f]);
  const semuaTerukur = kunjunganTerukur([...riwayat, f]);
  const tren = peringatanTren(semuaTerukur.map((k) => ({ tanggal: k.tanggal, sys: tdRata(k).sys! })));
  const klasikDm = f.keluhan.filter((k) => KELUHAN_KLASIK_DM.has(k));

  async function simpan(tandaTangan = false) {
    setStatus(null);
    if (tandaTangan) {
      if (td.sys === null) return setStatus({ pesan: "Isi tekanan darah sebelum menandatangani.", warna: "merah" });
      if (!dx.some((d) => d.jenis === "utama")) return setStatus({ pesan: "Isi diagnosis utama (bagian A) sebelum menandatangani.", warna: "merah" });
      if (!yakin) { setYakin(true); return; }
    }
    try {
      const { id: _i, pasien_id: _p, dibuat_pada: _d, ...isi } = f as Kunjungan;
      void _i; void _p; void _d;
      const patch: Partial<Kunjungan> = { ...isi };
      // kunjungan lama tanpa pemeriksa: dokter yang menyimpan menjadi pemeriksanya
      if (!modeDemo && !patch.dokter_id) patch.dokter_id = profil.id;
      if (tandaTangan) {
        patch.status = "selesai"; patch.ditandatangani_pada = new Date().toISOString();
        patch.ditandatangani_oleh = modeDemo ? null : profil.id;
      }
      await simpanKunjungan(id, patch);
      await simpanRisiko(id, cdss!.hasil.flatMap((h) => h.dihitung ? [{
        luaran: h.luaran, peluang: h.hasil.peluang, kategori: h.hasil.kategori, versi_model: "framingham-v1",
        alasan: h.alasan.naik, tanggapan_dokter: tanggapan[h.luaran] ?? null,
      }] : []));
      setF({ ...f, ...patch } as Kunjungan);
      setYakin(false);
      setStatus({ pesan: tandaTangan ? `Ditandatangani oleh ${profil.nama} pada ${new Date().toLocaleString("id-ID")}.` : `Draf tersimpan ${new Date().toLocaleTimeString("id-ID")}.`, warna: "biru" });
    } catch (e) {
      setStatus({ pesan: `Gagal menyimpan: ${e instanceof Error ? e.message : String(e)}`, warna: "merah" });
    }
  }

  async function tambahDx(i: Icd10, jenis: "utama" | "sekunder", kasus: "baru" | "lama") {
    await tambahDiagnosis({ kunjungan_id: id, kode_icd10: i.kode, jenis, kasus });
    setDx(await diagnosisKunjungan(id));
  }

  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-3 text-sm text-redup">
        <span><Link href="/antrean" className="hover:underline">Antrean</Link> / Pemeriksaan · {f.tanggal.split("-").reverse().join("/")}</span>
        <Link href={`/pasien/${pasien.id}`} className="hover:underline">Lihat profil & riwayat pasien →</Link>
      </div>
      <KartuPasien p={pasien} keterangan={`Kunjungan ke-${riwayat.length + 1}`} />
      {darurat.map((d) => <Peringatan key={d} warna="merah"><b>Tanda bahaya.</b> {d}</Peringatan>)}
      {pemeriksaLain && !terkunci && <Peringatan warna="biru">Kunjungan ini sedang diperiksa oleh {pemeriksaLain}. Anda hanya bisa melihat.</Peringatan>}
      {terkunci && <Peringatan warna="biru">Rekam medis ini sudah ditandatangani pada {new Date(f.ditandatangani_pada!).toLocaleString("id-ID")} dan hanya bisa dibaca.</Peringatan>}

      <div className="flex flex-wrap items-start gap-5">
        <div className="flex min-w-0 flex-[2_1_560px] flex-col gap-5">
          <Kartu label="S · SUBJEKTIF" judul="Keluhan dan anamnesis">
            <Bidang label="Keluhan utama dan riwayat penyakit sekarang" id="anamnesis">
              <textarea id="anamnesis" disabled={hanyaBaca} className={`${kotakTeks} min-h-32`} value={f.anamnesis ?? ""}
                onChange={(e) => ubah({ anamnesis: e.target.value || null })}
                placeholder="Tulis keluhan pasien dengan kata-kata sendiri, mis. sakit kepala tengkuk sejak 1 minggu, memberat pagi hari. Riwayat pengobatan: …" />
            </Bidang>
            <details open={f.keluhan.length > 0} className="group rounded-2xl border border-garis bg-white/[0.03] px-4 py-3">
              <summary className="cursor-pointer list-none text-sm font-medium text-redup marker:hidden">
                <span className="mr-2 inline-block transition group-open:rotate-90">›</span>
                Tandai gejala terkait <span className="font-normal">(opsional, untuk peringatan otomatis)</span>
                {f.keluhan.length > 0 && <span className="ml-2 rounded-full bg-purple-500/30 px-2 py-0.5 text-xs text-white">{f.keluhan.length} dipilih</span>}
              </summary>
              <div className="mt-4 grid gap-4 md:grid-cols-[1fr_auto]">
                <fieldset disabled={hanyaBaca} className="flex flex-col gap-2">
                  <legend className="mb-2 text-[11px] font-semibold tracking-[.16em] text-ungu">GEJALA UMUM</legend>
                  <div className="flex flex-wrap gap-2">
                    {KELUHAN.filter((k) => !KELUHAN_BAHAYA.has(k)).map((k) => (
                      <Pil key={k} aktif={f.keluhan.includes(k)} disabled={hanyaBaca}
                        onClick={() => ubah({ keluhan: f.keluhan.includes(k) ? f.keluhan.filter((x) => x !== k) : [...f.keluhan, k] })}>{k}</Pil>
                    ))}
                  </div>
                </fieldset>
                <fieldset disabled={hanyaBaca} className="flex flex-col gap-2 md:max-w-[260px]">
                  <legend className="mb-2 text-[11px] font-semibold tracking-[.16em] text-rose-300">TANDA BAHAYA</legend>
                  <div className="flex flex-wrap gap-2">
                    {KELUHAN.filter((k) => KELUHAN_BAHAYA.has(k)).map((k) => (
                      <Pil key={k} bahaya aktif={f.keluhan.includes(k)} disabled={hanyaBaca}
                        onClick={() => ubah({ keluhan: f.keluhan.includes(k) ? f.keluhan.filter((x) => x !== k) : [...f.keluhan, k] })}>{k}</Pil>
                    ))}
                  </div>
                </fieldset>
              </div>
            </details>
            {klasikDm.length >= 2 && <Peringatan>Ada {klasikDm.length} gejala klasik diabetes ({klasikDm.join(", ").toLowerCase()}). Pertimbangkan pemeriksaan gula darah puasa atau HbA1c.</Peringatan>}
          </Kartu>

          <Kartu label="O · OBJEKTIF" judul="Tanda vital dan pemeriksaan">
            <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
              <Angka id="s1" label="Sistolik ke-1" satuan="mmHg" nilai={f.sistolik1} ubah={(v) => ubah({ sistolik1: v })} terkunci={hanyaBaca} />
              <Angka id="d1" label="Diastolik ke-1" satuan="mmHg" nilai={f.diastolik1} ubah={(v) => ubah({ diastolik1: v })} terkunci={hanyaBaca} />
              <Angka id="s2" label="Sistolik ke-2" satuan="mmHg" nilai={f.sistolik2} ubah={(v) => ubah({ sistolik2: v })} terkunci={hanyaBaca} />
              <Angka id="d2" label="Diastolik ke-2" satuan="mmHg" nilai={f.diastolik2} ubah={(v) => ubah({ diastolik2: v })} terkunci={hanyaBaca} />
              <Angka id="nadi" label="Nadi" satuan="x/menit" nilai={f.nadi} ubah={(v) => ubah({ nadi: v })} terkunci={hanyaBaca} />
              <Angka id="suhu" label="Suhu" satuan="°C" langkah={0.1} nilai={f.suhu} ubah={(v) => ubah({ suhu: v })} terkunci={hanyaBaca} />
              <Angka id="napas" label="Napas" satuan="x/menit" nilai={f.napas} ubah={(v) => ubah({ napas: v })} terkunci={hanyaBaca} />
              <Angka id="spo2" label="SpO₂" satuan="%" nilai={f.spo2} ubah={(v) => ubah({ spo2: v })} terkunci={hanyaBaca} />
              <Angka id="gula" label="Gula darah sewaktu" satuan="mg/dL" nilai={f.gula_sewaktu} ubah={(v) => ubah({ gula_sewaktu: v })} terkunci={hanyaBaca} />
              <Angka id="bb" label="Berat badan" satuan="kg" langkah={0.1} nilai={f.berat_kg} ubah={(v) => ubah({ berat_kg: v, antropometri_diukur: true })} terkunci={hanyaBaca} />
              <Angka id="tb" label="Tinggi badan" satuan="cm" langkah={0.1} nilai={f.tinggi_cm} ubah={(v) => ubah({ tinggi_cm: v, antropometri_diukur: true })} terkunci={hanyaBaca} />
              <fieldset disabled={hanyaBaca} className="flex flex-col gap-1.5">
                <legend className="mb-1.5 text-[13px] text-redup">Merokok</legend>
                <div className="flex gap-2">
                  {[true, false].map((v) => (
                    <button key={String(v)} type="button" aria-pressed={f.merokok === v} onClick={() => ubah({ merokok: v })}
                      className={`h-11 flex-1 rounded-2xl border text-sm font-medium ${f.merokok === v ? "border-purple-400 bg-purple-500/35 text-white" : "border-garis-kuat bg-isian text-redup"}`}>{v ? "Ya" : "Tidak"}</button>
                  ))}
                </div>
              </fieldset>
            </div>
            <label className="flex items-center gap-2 text-sm">
              <input type="checkbox" disabled={hanyaBaca} checked={f.antropometri_diukur} onChange={(e) => ubah({ antropometri_diukur: e.target.checked })} />
              Berat & tinggi badan diukur ulang hari ini
            </label>
            <div className="flex flex-wrap gap-2">
              {td.sys !== null && <Chip warna={statusTd(td.sys, td.dia!)[1]}>TD rata-rata {Math.round(td.sys)}/{Math.round(td.dia!)} · {statusTd(td.sys, td.dia!)[0]}</Chip>}
              {nilaiImt !== null && <Chip warna={statusImt(nilaiImt)[1]}>IMT {koma(nilaiImt)} · {statusImt(nilaiImt)[0]} (Asia-Pasifik)</Chip>}
              {f.gula_sewaktu !== null && <Chip warna={statusGula(f.gula_sewaktu)[1]}>Gula {f.gula_sewaktu} · {statusGula(f.gula_sewaktu)[0]}</Chip>}
            </div>
            {ukurUlang.length > 0 && <Peringatan>Disarankan ukur ulang tekanan darah: {ukurUlang.join("; ")}.</Peringatan>}
            {antropometri && !f.antropometri_diukur && <Peringatan>{antropometri}</Peringatan>}
            <Bidang label="Pemeriksaan fisik" id="fisik">
              <textarea id="fisik" disabled={hanyaBaca} className={kotakTeks} value={f.pemeriksaan_fisik ?? ""} onChange={(e) => ubah({ pemeriksaan_fisik: e.target.value || null })} />
            </Bidang>
          </Kartu>

          <BagianDiagnosis diagnosis={dx} terkunci={hanyaBaca} onTambah={tambahDx}
            onHapus={async (dId) => { await hapusDiagnosis(dId); setDx(await diagnosisKunjungan(id)); }} />

          <BagianRencana pasien={pasien} f={f} ubah={ubah} diagnosis={dx} resep={resep} terkunci={hanyaBaca}
            onTambahResep={async (r) => { await tambahResep({ ...r, kunjungan_id: id }); setResep(await resepKunjungan(id)); }}
            onHapusResep={async (rId) => { await hapusResep(rId); setResep(await resepKunjungan(id)); }} />
        </div>

        <aside className="flex min-w-0 flex-[1_1_320px] flex-col gap-5 xl:sticky xl:top-6">
          <PanelCdss hasil={cdss.hasil} catatan={cdss.catatan} tanggapan={tanggapan} terkunci={hanyaBaca}
            onTanggap={(l, t) => setTanggapan({ ...tanggapan, [l]: t })} />
          <Kartu>
            <GrafikTren judul="Sistolik" satuan="mmHg" batas={140} titik={semuaTerukur.slice(-8).map((k) => ({ tanggal: k.tanggal, nilai: tdRata(k).sys! }))} />
            {tren.map((t) => <p key={t} className="text-sm text-amber-200">⚠ {t}</p>)}
          </Kartu>
        </aside>
      </div>

      <div className="sticky bottom-0 z-10 -mx-2 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-garis bg-[#140e2b]/85 backdrop-blur-xl px-5 py-4 backdrop-blur">
        <div className="text-sm text-redup">
          {status ? <span className={status.warna === "merah" ? "text-rose-300" : "text-tinta"}>{status.pesan}</span>
            : terkunci ? "Koreksi hanya dalam 2×24 jam setelah ditandatangani (Permenkes 24/2022)."
              : pemeriksaLain ? `Hanya baca · pemeriksa: ${pemeriksaLain}` : "Belum disimpan."}
        </div>
        {!hanyaBaca ? (
          <div className="flex flex-wrap gap-2">
            <button type="button" className={tombol.garis} onClick={() => simpan(false)}>Simpan draf</button>
            <button type="button" className={tombol.utama} onClick={() => simpan(true)}>{yakin ? `Ya, tandatangani sebagai ${profil.nama}` : "Selesai & tanda tangani"}</button>
          </div>
        ) : (
          <button type="button" className={tombol.garis} onClick={() => router.push("/antrean")}>Kembali ke antrean</button>
        )}
      </div>
    </>
  );
}
