/**
 * Halaman pemeriksaan pasien (SOAP). Pemilik: Anggota 1 (portal dokter).
 * Sekarang memakai data demo. TODO Anggota 1 (lihat TUGAS_TIM.md):
 *  - ambil pasien & kunjungan dari Supabase (tabel pasien, kunjungan)
 *  - form S (keluhan, anamnesis), O (tanda vital), A (diagnosis ICD-10 dari tabel icd10)
 *  - tombol "Selesai & tanda tangani" mengisi ditandatangani_oleh/pada
 * Bagian P (resep & dosis) milik Anggota 3, panel CDSS milik Anggota 2.
 */
import PanelCdss from "@/components/cdss/PanelCdss";
import { fiturDariKunjungan } from "@/lib/cdss/fitur";
import { kunjunganDemo, pasienDemo } from "@/lib/demo";

function Kartu({ label, judul, children }: { label: string; judul: string; children: React.ReactNode }) {
  return (
    <section className="flex flex-col gap-3 border border-garis bg-white p-6">
      <div className="text-xs tracking-[.08em] text-redup">{label}</div>
      <h2 className="text-[22px] font-normal">{judul}</h2>
      {children}
    </section>
  );
}

function Ttv({ nama, nilai, satuan }: { nama: string; nilai: string; satuan: string }) {
  return (
    <div className="flex flex-col gap-1 border border-garis px-4 py-3">
      <div className="text-xs text-redup">{nama}</div>
      <div><span className="text-3xl font-light">{nilai}</span> <span className="text-xs text-redup">{satuan}</span></div>
    </div>
  );
}

export default function Pemeriksaan() {
  const p = pasienDemo;
  const k = kunjunganDemo[kunjunganDemo.length - 1];
  const sys = Math.round((k.sistolik1 + k.sistolik2) / 2), dia = Math.round((k.diastolik1 + k.diastolik2) / 2);
  const imt = (k.berat_kg / (k.tinggi_cm / 100) ** 2).toFixed(1).replace(".", ",");
  const fitur = fiturDariKunjungan(kunjunganDemo, p.jenis_kelamin, p.usia);

  return (
    <main className="mx-auto flex max-w-[1360px] flex-col gap-5 p-8">
      <section className="flex flex-wrap items-end justify-between gap-4 bg-navy-900 px-8 py-7 text-white">
        <div>
          <div className="text-xs tracking-[.08em] text-baja-300">/ {p.no_rm} /</div>
          <h1 className="mt-2 text-[44px] font-light leading-tight tracking-tight">{p.nama}</h1>
          <div className="text-sm text-baja-100">{p.jenis_kelamin === "L" ? "Laki-laki" : "Perempuan"} · {p.usia} tahun · {p.penjamin}</div>
        </div>
        <div className="flex gap-2 text-[13px]">
          <span className="rounded-full bg-navy-800 px-4 py-2">{p.alergi ?? "Tidak ada alergi tercatat"}</span>
          {p.merokok && <span className="rounded-full bg-amber-100 px-4 py-2 text-amber-900">Perokok</span>}
        </div>
      </section>

      <div className="flex flex-wrap items-start gap-5">
        <div className="flex min-w-0 flex-[2_1_560px] flex-col gap-4">
          <Kartu label="S · SUBJEKTIF" judul="Keluhan dan anamnesis">
            <p className="text-sm text-redup">TODO Anggota 1: pilihan keluhan + catatan anamnesis.</p>
          </Kartu>
          <Kartu label="O · OBJEKTIF" judul="Tanda vital">
            <div className="grid grid-cols-2 gap-2 md:grid-cols-4">
              <Ttv nama="Tekanan darah" nilai={`${sys}/${dia}`} satuan="mmHg" />
              <Ttv nama="Gula darah sewaktu" nilai={`${k.gula_sewaktu ?? "–"}`} satuan="mg/dL" />
              <Ttv nama="IMT" nilai={imt} satuan="kg/m²" />
              <Ttv nama="BB / TB" nilai={`${k.berat_kg} / ${k.tinggi_cm}`} satuan="kg / cm" />
            </div>
            <p className="text-sm text-redup">TODO Anggota 1: form input (TD 2×, nadi, suhu, napas, SpO₂) + pemeriksaan fisik.</p>
          </Kartu>
          <Kartu label="A · ASESMEN" judul="Diagnosis (ICD-10)">
            <p className="text-sm text-redup">TODO Anggota 1: pencarian kode dari tabel icd10, diagnosis utama/sekunder.</p>
          </Kartu>
          <Kartu label="P · RENCANA" judul="Terapi dan tindak lanjut">
            <p className="text-sm text-redup">TODO Anggota 3: e-resep, dosis berbasis berat badan, peringatan alergi, edukasi, kontrol ulang.</p>
          </Kartu>
        </div>
        <aside className="flex min-w-0 flex-[1_1_320px] flex-col gap-4">
          <PanelCdss fitur={fitur} />
        </aside>
      </div>
    </main>
  );
}
