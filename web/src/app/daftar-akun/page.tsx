"use client";
/** Halaman daftar akun dokter baru. */
import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Activity } from "lucide-react";
import { daftarAkun } from "@/lib/data";

/** dibaca halaman masuk untuk menampilkan pesan berhasil dan mengisi email */
const KUNCI_BARU_DAFTAR = "cdss_baru_daftar";
import { masukan } from "@/components/ui";

export default function DaftarAkun() {
  const router = useRouter();
  const [nama, setNama] = useState("");
  const [email, setEmail] = useState("");
  const [sip, setSip] = useState("");
  const [sandi, setSandi] = useState("");
  const [ulang, setUlang] = useState("");
  const [galat, setGalat] = useState("");
  const [proses, setProses] = useState(false);
  const [cekEmail, setCekEmail] = useState(false);

  async function kirim(e: React.FormEvent) {
    e.preventDefault();
    setGalat("");
    if (sandi !== ulang) { setGalat("Kedua kata sandi tidak sama."); return; }
    setProses(true);
    try {
      const { perluKonfirmasi } = await daftarAkun({ nama, email, sandi, sip });
      if (perluKonfirmasi) { setCekEmail(true); setProses(false); return; }
      try { sessionStorage.setItem(KUNCI_BARU_DAFTAR, email.trim()); } catch { /* abaikan */ }
      router.push("/masuk");
    } catch (err) {
      setGalat(err instanceof Error ? err.message : String(err)); setProses(false);
    }
  }

  return (
    <main className="relative mx-auto flex min-h-screen max-w-[1240px] flex-col justify-between gap-10 overflow-hidden px-6 py-8 md:px-10">
      <div aria-hidden="true" className="pointer-events-none absolute -right-24 top-24 h-[420px] w-[420px] rounded-full bg-purple-500/30 blur-[100px]" />
      <div aria-hidden="true" className="pointer-events-none absolute right-40 top-72 h-[260px] w-[260px] rounded-full bg-pink-500/25 blur-[90px]" />

      <header className="relative flex items-center justify-between">
        <Link href="/masuk" className="flex items-center gap-2.5 text-xl font-extrabold">
          <span className="tombol-gradasi flex h-10 w-10 items-center justify-center rounded-xl"><Activity size={22} strokeWidth={2} aria-hidden="true" /></span>
          CDSS <span className="teks-gradasi">PTM</span>
        </Link>
      </header>

      <section className="relative grid items-center gap-10 lg:grid-cols-[1.15fr_1fr]">
        <div className="flex flex-col gap-6">
          <h1 className="text-5xl font-extrabold leading-[1.05] tracking-tight md:text-[64px]">
            Buat akun<br /><span className="teks-gradasi">dokter.</span>
          </h1>
          <p className="max-w-[520px] text-lg leading-relaxed text-redup">
            Isi data Anda sekali. Setelah itu masuk memakai email dan kata sandi yang sama.
          </p>
        </div>

        {cekEmail ? (
          <div className="kaca flex flex-col gap-4 rounded-[28px] p-8 shadow-2xl shadow-purple-950/50">
            <h2 className="text-2xl font-bold">Cek email Anda</h2>
            <p className="text-sm leading-relaxed text-redup">
              Kami mengirim tautan konfirmasi ke <span className="font-semibold text-tinta">{email}</span>. Buka tautan itu, lalu kembali ke halaman masuk.
            </p>
            <Link href="/masuk" className="tombol-gradasi mt-2 flex h-12 items-center justify-center rounded-full text-[15px] font-semibold text-white">Ke halaman masuk</Link>
          </div>
        ) : (
          <form onSubmit={kirim} className="kaca flex flex-col gap-3 rounded-[28px] p-8 shadow-2xl shadow-purple-950/50">
            <div className="mb-1">
              <h2 className="text-2xl font-bold">Daftar</h2>
              <p className="text-sm text-redup">Khusus tenaga kesehatan.</p>
            </div>
            <label htmlFor="nama" className="text-[13px] font-medium text-redup">Nama lengkap dengan gelar</label>
            <input id="nama" required autoComplete="name" placeholder="mis. dr. Sinta Lestari" value={nama} onChange={(e) => setNama(e.target.value)} className={masukan} />
            <label htmlFor="email" className="text-[13px] font-medium text-redup">Email</label>
            <input id="email" type="email" required autoComplete="email" autoCapitalize="none" placeholder="nama@email.com" value={email} onChange={(e) => setEmail(e.target.value)} className={masukan} />
            <label htmlFor="sip" className="text-[13px] font-medium text-redup">No. SIP <span className="text-redup/70">(boleh dikosongkan)</span></label>
            <input id="sip" value={sip} onChange={(e) => setSip(e.target.value)} className={masukan} />
            <div className="grid gap-3 sm:grid-cols-2">
              <div className="flex flex-col gap-2">
                <label htmlFor="sandi" className="text-[13px] font-medium text-redup">Kata sandi</label>
                <input id="sandi" type="password" required minLength={6} autoComplete="new-password" placeholder="min. 6 karakter" value={sandi} onChange={(e) => setSandi(e.target.value)} className={masukan} />
              </div>
              <div className="flex flex-col gap-2">
                <label htmlFor="ulang" className="text-[13px] font-medium text-redup">Ulangi kata sandi</label>
                <input id="ulang" type="password" required minLength={6} autoComplete="new-password" value={ulang} onChange={(e) => setUlang(e.target.value)} className={masukan} />
              </div>
            </div>
            {galat && <p role="alert" className="text-sm text-rose-300">{galat}</p>}
            <button disabled={proses} className="tombol-gradasi mt-2 h-12 rounded-full text-[15px] font-semibold text-white shadow-lg shadow-purple-900/40 disabled:opacity-60">
              {proses ? "Mendaftarkan…" : "Daftar →"}
            </button>
            <p className="text-center text-sm text-redup">
              Sudah punya akun? <Link href="/masuk" className="font-semibold text-ungu underline-offset-4 hover:underline">Masuk</Link>
            </p>
          </form>
        )}
      </section>
      <footer className="relative pb-2 text-xs text-redup">Alat bantu keputusan, bukan alat diagnosis.</footer>
    </main>
  );
}
