"use client";
/** Pendaftaran pasien baru. Pemilik pengembangan: Anggota 4 (pendaftaran). */
import { useState } from "react";
import { useRouter } from "next/navigation";
import { daftarkanKunjungan, tambahPasien } from "@/lib/data";
import type { Pasien } from "@/types/simrs";
import { KONDISI, OPSI_ALERGI } from "@/lib/obat/aturan";
import { Bidang, Chip, JudulHalaman, Kartu, Peringatan, masukan, tombol } from "@/components/ui";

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

  async function kirim(e: React.FormEvent) {
    e.preventDefault();
    setGalat("");
    if (!f.nama.trim()) return setGalat("Nama wajib diisi.");
    if (f.nik && !/^\d{16}$/.test(f.nik)) return setGalat("NIK harus 16 digit angka.");
    if (!f.tanggal_lahir) return setGalat("Tanggal lahir wajib diisi.");
    if (f.tanggal_lahir > new Date().toISOString().slice(0, 10)) return setGalat("Tanggal lahir tidak boleh di masa depan.");
    if (!setuju) return setGalat("Persetujuan umum (general consent) wajib dicentang.");
    setProses(true);
    try {
      const daftarAlergi = [...alergi, ...alergiLain.split(/[;,]/).map((s) => s.trim()).filter(Boolean)];
      const p = await tambahPasien({
        nama: f.nama.trim(), nik: f.nik || null, jenis_kelamin: f.jenis_kelamin, tanggal_lahir: f.tanggal_lahir,
        penjamin: f.penjamin, alergi: daftarAlergi.length ? daftarAlergi.join("; ") : null, persetujuan_umum: true,
        riwayat_ht: riwayat.ht, riwayat_dm: riwayat.dm, kondisi,
      });
      if (antre) { const k = await daftarkanKunjungan(p.id); router.push(`/periksa/${k.id}`); }
      else router.push(`/pasien/${p.id}`);
    } catch (err) {
      setGalat(err instanceof Error ? err.message : String(err)); setProses(false);
    }
  }

  return (
    <form onSubmit={kirim} className="flex flex-col gap-6">
      <JudulHalaman atas="No. RM dibuat otomatis" judul="Pendaftaran pasien baru" />
      <Kartu label="IDENTITAS">
        <div className="grid gap-4 md:grid-cols-2">
          <Bidang label="Nama lengkap" id="nama"><input id="nama" className={masukan} value={f.nama} onChange={(e) => ubah("nama", e.target.value)} required /></Bidang>
          <Bidang label="NIK (16 digit, boleh dikosongkan)" id="nik"><input id="nik" inputMode="numeric" maxLength={16} className={masukan} value={f.nik} onChange={(e) => ubah("nik", e.target.value.replace(/\D/g, ""))} /></Bidang>
          <Bidang label="Tanggal lahir" id="lahir"><input id="lahir" type="date" className={masukan} value={f.tanggal_lahir} onChange={(e) => ubah("tanggal_lahir", e.target.value)} required /></Bidang>
          <fieldset className="flex flex-col gap-1.5">
            <legend className="mb-1.5 text-[13px] text-redup">Jenis kelamin</legend>
            <div className="flex gap-2">
              {(["L", "P"] as const).map((j) => (
                <label key={j} className={`flex h-11 flex-1 cursor-pointer items-center justify-center rounded-full border ${f.jenis_kelamin === j ? "border-navy-900 bg-navy-900 text-white" : "border-baja-300 bg-white"}`}>
                  <input type="radio" name="jk" className="sr-only" checked={f.jenis_kelamin === j} onChange={() => ubah("jenis_kelamin", j)} />
                  {j === "L" ? "Laki-laki" : "Perempuan"}
                </label>
              ))}
            </div>
          </fieldset>
          <Bidang label="Penjamin" id="penjamin">
            <select id="penjamin" className={masukan} value={f.penjamin} onChange={(e) => ubah("penjamin", e.target.value)}>
              <option>BPJS</option><option>Umum</option><option>Asuransi lain</option>
            </select>
          </Bidang>
        </div>
      </Kartu>
      <Kartu label="RIWAYAT KESEHATAN">
        <div className="flex flex-wrap gap-4 text-[15px]">
          <label className="flex items-center gap-2"><input type="checkbox" checked={riwayat.ht} onChange={(e) => setRiwayat({ ...riwayat, ht: e.target.checked })} /> Sudah terdiagnosis hipertensi</label>
          <label className="flex items-center gap-2"><input type="checkbox" checked={riwayat.dm} onChange={(e) => setRiwayat({ ...riwayat, dm: e.target.checked })} /> Sudah terdiagnosis diabetes</label>
        </div>
        <fieldset>
          <legend className="mb-2 text-[13px] text-redup">Kondisi penyerta (memengaruhi pilihan obat)</legend>
          <div className="flex flex-wrap gap-2">
            {Object.entries(KONDISI).map(([k, l]) => (
              <label key={k} className={`cursor-pointer rounded-full border px-3 py-1.5 text-sm ${kondisi.includes(k) ? "border-navy-900 bg-navy-900 text-white" : "border-baja-300 bg-white"}`}>
                <input type="checkbox" className="sr-only" checked={kondisi.includes(k)} onChange={(e) => setKondisi(e.target.checked ? [...kondisi, k] : kondisi.filter((x) => x !== k))} />{l}
              </label>
            ))}
          </div>
        </fieldset>
        <div className="grid gap-4 md:grid-cols-2">
          <Bidang label="Alergi obat (pilih)" id="alergi">
            <select id="alergi" className={masukan} value="" onChange={(e) => e.target.value && !alergi.includes(e.target.value) && setAlergi([...alergi, e.target.value])}>
              <option value="">Pilih alergi…</option>
              {OPSI_ALERGI.map((a) => <option key={a}>{a}</option>)}
            </select>
          </Bidang>
          <Bidang label="Alergi lain (pisahkan dengan koma)" id="alergi-lain"><input id="alergi-lain" className={masukan} value={alergiLain} onChange={(e) => setAlergiLain(e.target.value)} placeholder="mis. udang, penisilin" /></Bidang>
        </div>
        {alergi.length > 0 && (
          <div className="flex flex-wrap gap-2">
            {alergi.map((a) => <button type="button" key={a} onClick={() => setAlergi(alergi.filter((x) => x !== a))} aria-label={`Hapus alergi ${a}`}><Chip warna="merah">{a} ×</Chip></button>)}
          </div>
        )}
      </Kartu>
      <Kartu label="PERSETUJUAN">
        <label className="flex items-start gap-3 text-[15px] leading-relaxed">
          <input type="checkbox" className="mt-1" checked={setuju} onChange={(e) => setSetuju(e.target.checked)} />
          Pasien/keluarga telah menerima penjelasan dan menyetujui persetujuan umum (general consent) pelayanan serta penggunaan data rekam medis.
        </label>
        <label className="flex items-center gap-3 text-[15px]">
          <input type="checkbox" checked={antre} onChange={(e) => setAntre(e.target.checked)} /> Langsung masukkan ke antrean hari ini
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
