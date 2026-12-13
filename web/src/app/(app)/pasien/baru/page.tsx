"use client";
/** Pendaftaran pasien baru. Pemilik pengembangan: Anggota 4 (pendaftaran). */
import { useState } from "react";
import { useRouter } from "next/navigation";
import { daftarkanKunjungan, tambahPasien } from "@/lib/data";
import type { Pasien } from "@/types/simrs";
import { KONDISI, OPSI_ALERGI } from "@/lib/obat/aturan";
import { tanggalHariIni } from "@/lib/data";
import { Bidang, Chip, JudulHalaman, Kartu, Peringatan, Pil, masukan, tombol } from "@/components/ui";

const KONDISI_PEREMPUAN = ["hamil"];

export default function PasienBaru() {
  const router = useRouter();
  const [f, setF] = useState({ nama: "", nik: "", jenis_kelamin: "L" as "L" | "P", tanggal_lahir: "", penjamin: "BPJS" as Pasien["penjamin"] });
  const [alergi, setAlergi] = useState<string[]>([]);
  const [alergiLain, setAlergiLain] = useState("");
  const [kondisi, setKondisi] = useState<string[]>([]);
  const [riwayat, setRiwayat] = useState({ ht: false, dm: false });
  const [setuju, setSetuju] = useState(false);
  const [antre, setAntre] = useState(true);
  const [galat, setGalat] = useState("");
  const [proses, setProses] = useState(false);

  const ubah = (k: keyof typeof f, v: string) => setF((x) => ({ ...x, [k]: v }));
  const pilihanKondisi = Object.entries(KONDISI).filter(([k]) => f.jenis_kelamin === "P" || !KONDISI_PEREMPUAN.includes(k));

  async function kirim(e: React.FormEvent) {
    e.preventDefault();
    setGalat("");
    if (!f.nama.trim()) return setGalat("Nama wajib diisi.");
    if (f.nik && !/^\d{16}$/.test(f.nik)) return setGalat("NIK harus 16 digit angka.");
    if (!f.tanggal_lahir) return setGalat("Tanggal lahir wajib diisi.");
    if (f.tanggal_lahir > tanggalHariIni()) return setGalat("Tanggal lahir tidak boleh setelah hari ini.");
    if (!setuju) return setGalat("Persetujuan umum (general consent) wajib dicentang.");
    setProses(true);
    try {
      const daftarAlergi = [...alergi, ...alergiLain.split(/[;,]/).map((s) => s.trim()).filter(Boolean)];
      const p = await tambahPasien({
        nama: f.nama.trim(), nik: f.nik || null, jenis_kelamin: f.jenis_kelamin, tanggal_lahir: f.tanggal_lahir,
        penjamin: f.penjamin, alergi: daftarAlergi.length ? daftarAlergi.join("; ") : null, persetujuan_umum: true,
        riwayat_ht: riwayat.ht, riwayat_dm: riwayat.dm,
        kondisi: kondisi.filter((k) => f.jenis_kelamin === "P" || !KONDISI_PEREMPUAN.includes(k)),
      });
      if (antre) { const k = await daftarkanKunjungan(p.id); router.push(`/periksa/${k.id}`); }
      else router.push(`/pasien/${p.id}`);
    } catch (err) {
      setGalat(err instanceof Error ? err.message : String(err)); setProses(false);
    }
  }

  return (
    <form onSubmit={kirim} className="flex flex-col gap-6">
      <JudulHalaman atas="Pendaftaran · No. RM dibuat otomatis" judul="Pasien" sorot="Baru" />

      <Kartu label="1 · IDENTITAS">
        <div className="grid gap-4 md:grid-cols-12">
          <div className="md:col-span-8">
            <Bidang label="Nama lengkap *" id="nama"><input id="nama" className={masukan} value={f.nama} onChange={(e) => ubah("nama", e.target.value)} /></Bidang>
          </div>
          <fieldset className="md:col-span-4">
            <legend className="mb-1.5 text-[13px] font-medium text-redup">Jenis kelamin *</legend>
            <div className="grid h-11 grid-cols-2 gap-1 rounded-2xl border border-garis-kuat bg-isian p-1">
              {(["L", "P"] as const).map((j) => (
                <label key={j} className={`flex cursor-pointer items-center justify-center rounded-xl text-sm font-medium ${f.jenis_kelamin === j ? "tombol-gradasi text-white" : "text-redup hover:text-tinta"}`}>
                  <input type="radio" name="jk" className="sr-only" checked={f.jenis_kelamin === j} onChange={() => ubah("jenis_kelamin", j)} />
                  {j === "L" ? "Laki-laki" : "Perempuan"}
                </label>
              ))}
            </div>
          </fieldset>
          <div className="md:col-span-4">
            <Bidang label="NIK (16 digit)" id="nik" petunjuk="Boleh dikosongkan">
              <input id="nik" inputMode="numeric" maxLength={16} className={masukan} value={f.nik} onChange={(e) => ubah("nik", e.target.value.replace(/\D/g, ""))} />
            </Bidang>
          </div>
          <div className="md:col-span-4">
            <Bidang label="Tanggal lahir *" id="lahir"><input id="lahir" type="date" max={tanggalHariIni()} className={masukan} value={f.tanggal_lahir} onChange={(e) => ubah("tanggal_lahir", e.target.value)} /></Bidang>
          </div>
          <div className="md:col-span-4">
            <Bidang label="Penjamin *" id="penjamin">
              <select id="penjamin" className={masukan} value={f.penjamin} onChange={(e) => ubah("penjamin", e.target.value)}>
                <option>BPJS</option><option>Umum</option><option>Asuransi lain</option>
              </select>
            </Bidang>
          </div>
        </div>
      </Kartu>

      <Kartu label="2 · RIWAYAT KESEHATAN">
        <div className="grid gap-3 md:grid-cols-2">
          {([["ht", "Sudah terdiagnosis hipertensi"], ["dm", "Sudah terdiagnosis diabetes"]] as const).map(([k, l]) => (
            <label key={k} className={`flex cursor-pointer items-center gap-3 rounded-2xl border px-4 py-3 text-[15px] ${riwayat[k] ? "border-purple-400/60 bg-purple-500/15" : "border-garis-kuat bg-isian"}`}>
              <input type="checkbox" checked={riwayat[k]} onChange={(e) => setRiwayat({ ...riwayat, [k]: e.target.checked })} /> {l}
            </label>
          ))}
        </div>
        <fieldset className="flex flex-col gap-2">
          <legend className="mb-2 text-[13px] font-medium text-redup">Kondisi penyerta <span className="font-normal">(memengaruhi pilihan obat)</span></legend>
          <div className="flex flex-wrap gap-2">
            {pilihanKondisi.map(([k, l]) => (
              <Pil key={k} aktif={kondisi.includes(k)} onClick={() => setKondisi(kondisi.includes(k) ? kondisi.filter((x) => x !== k) : [...kondisi, k])}>{l}</Pil>
            ))}
          </div>
        </fieldset>
      </Kartu>

      <Kartu label="3 · ALERGI OBAT">
        <div className="grid gap-4 md:grid-cols-2">
          <Bidang label="Pilih dari daftar" id="alergi">
            <select id="alergi" className={masukan} value="" onChange={(e) => e.target.value && !alergi.includes(e.target.value) && setAlergi([...alergi, e.target.value])}>
              <option value="">Pilih alergi…</option>
              {OPSI_ALERGI.map((a) => <option key={a}>{a}</option>)}
            </select>
          </Bidang>
          <Bidang label="Alergi lain" id="alergi-lain" petunjuk="Pisahkan dengan koma">
            <input id="alergi-lain" className={masukan} value={alergiLain} onChange={(e) => setAlergiLain(e.target.value)} placeholder="mis. udang, penisilin" />
          </Bidang>
        </div>
        {alergi.length > 0 ? (
          <div className="flex flex-wrap gap-2">
            {alergi.map((a) => (
              <button type="button" key={a} onClick={() => setAlergi(alergi.filter((x) => x !== a))} aria-label={`Hapus alergi ${a}`}>
                <Chip warna="merah">{a} ✕</Chip>
              </button>
            ))}
          </div>
        ) : <p className="text-sm text-redup">Belum ada alergi dipilih. Kosongkan bila tidak ada.</p>}
      </Kartu>

      <Kartu label="4 · PERSETUJUAN">
        <label className={`flex cursor-pointer items-start gap-3 rounded-2xl border px-4 py-3 text-[15px] leading-relaxed ${setuju ? "border-purple-400/60 bg-purple-500/15" : "border-garis-kuat bg-isian"}`}>
          <input type="checkbox" className="mt-1" checked={setuju} onChange={(e) => setSetuju(e.target.checked)} />
          <span>Pasien/keluarga telah menerima penjelasan dan menyetujui <b>persetujuan umum (general consent)</b> pelayanan serta penggunaan data rekam medis. *</span>
        </label>
        <label className="flex items-center gap-3 px-1 text-[15px]">
          <input type="checkbox" checked={antre} onChange={(e) => setAntre(e.target.checked)} /> Langsung masukkan ke antrean hari ini dan buka pemeriksaan
        </label>
      </Kartu>

      {galat && <Peringatan warna="merah">{galat}</Peringatan>}
      <div className="flex flex-wrap gap-3">
        <button className={tombol.utama} disabled={proses}>{proses ? "Menyimpan…" : "Simpan pasien"}</button>
        <button type="button" className={tombol.garis} onClick={() => router.back()}>Batal</button>
      </div>
    </form>
  );
}
