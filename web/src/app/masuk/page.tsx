"use client";
/**
 * Halaman masuk. Pemilik: Lead (autentikasi) + Wawa (tampilan).
 * Login lewat Supabase Auth; akun harus terdaftar di tabel tenaga_kesehatan.
 */
import { useState } from "react";
import { useRouter } from "next/navigation";
import { Activity, ClipboardList, HeartPulse, Pill, ShieldCheck, Users } from "lucide-react";
import { masuk, modeDemo } from "@/lib/data";
import { masukan } from "@/components/ui";

const FITUR = [
  { ikon: ClipboardList, judul: "Rekam Medis SOAP", isi: "Subjektif, objektif, asesmen ICD-10, dan rencana dalam satu layar." },
  { ikon: HeartPulse, judul: "Skor Risiko CDSS", isi: "Peluang hipertensi & diabetes baru, lengkap dengan alasannya." },
  { ikon: Pill, judul: "Resep & Dosis", isi: "Rekomendasi obat sesuai kondisi, dengan cek alergi otomatis." },
  { ikon: ShieldCheck, judul: "Sesuai Permenkes", isi: "Tanda tangan, kunci 2×24 jam, dan jejak audit (PMK 24/2022)." },
];
const ANGKA = [
  { ikon: Users, nilai: "3.206", label: "Pasien kohort latih" },
  { ikon: Activity, nilai: "9", label: "Faktor klinis" },
  { ikon: HeartPulse, nilai: "2", label: "Penyakit dipantau" },
  { ikon: ShieldCheck, nilai: "±6 th", label: "Rentang prediksi" },
];

export default function Masuk() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [sandi, setSandi] = useState("");
  const [galat, setGalat] = useState("");
  const [proses, setProses] = useState(false);

  async function kirim(e: React.FormEvent) {
    e.preventDefault();
    setGalat(""); setProses(true);
    try {
      await masuk(email, sandi);
      router.push("/beranda");
    } catch (err) {
      setGalat(err instanceof Error ? err.message : String(err)); setProses(false);
    }
  }

  return (
    <main className="relative mx-auto flex min-h-screen max-w-[1240px] flex-col gap-14 overflow-hidden px-6 py-8 md:px-10">
      {/* cahaya dekoratif */}
      <div aria-hidden="true" className="pointer-events-none absolute -right-24 top-24 h-[420px] w-[420px] rounded-full bg-purple-500/30 blur-[100px]" />
      <div aria-hidden="true" className="pointer-events-none absolute right-40 top-72 h-[260px] w-[260px] rounded-full bg-pink-500/25 blur-[90px]" />

      <header className="relative flex items-center justify-between">
        <div className="flex items-center gap-2.5 text-xl font-extrabold">
          <span className="tombol-gradasi flex h-10 w-10 items-center justify-center rounded-xl"><Activity size={22} strokeWidth={2} aria-hidden="true" /></span>
          CDSS <span className="teks-gradasi">PTM</span>
        </div>
        <span className="hidden rounded-full border border-garis-kuat px-4 py-1.5 text-xs font-semibold tracking-[.16em] text-redup md:inline">SIMRS · RAWAT JALAN</span>
      </header>

      <section className="relative grid items-center gap-10 lg:grid-cols-[1.15fr_1fr]">
        <div className="flex flex-col gap-6">
          <span className="w-fit rounded-full border border-garis-kuat bg-white/5 px-4 py-1.5 text-[11px] font-semibold tracking-[.2em] text-ungu">
            CLINICAL · DECISION · SUPPORT
          </span>
          <h1 className="text-5xl font-extrabold leading-[1.05] tracking-tight md:text-[64px]">
            Peringatan Dini<br /><span className="teks-gradasi">Hipertensi &amp; Diabetes.</span>
          </h1>
          <p className="max-w-[520px] text-lg leading-relaxed text-redup">
            Rekam medis rawat jalan dengan skor risiko dari riwayat kunjungan pasien. Keputusan tetap di tangan dokter.
          </p>
        </div>

        <form onSubmit={kirim} className="kaca flex flex-col gap-4 rounded-[28px] p-8 shadow-2xl shadow-purple-950/50">
          <div>
            <h2 className="text-2xl font-bold">Masuk</h2>
            <p className="text-sm text-redup">Khusus tenaga kesehatan terdaftar.</p>
          </div>
          <label htmlFor="email" className="text-[13px] font-medium text-redup">Email</label>
          <input id="email" type="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} className={masukan} />
          <label htmlFor="sandi" className="text-[13px] font-medium text-redup">Kata sandi</label>
          <input id="sandi" type="password" autoComplete="current-password" value={sandi} onChange={(e) => setSandi(e.target.value)} className={masukan} />
          {galat && <p role="alert" className="text-sm text-rose-300">{galat}</p>}
          <button disabled={proses} className="tombol-gradasi mt-2 h-12 rounded-full text-[15px] font-semibold text-white shadow-lg shadow-purple-900/40 disabled:opacity-60">
            {proses ? "Memeriksa…" : "Masuk →"}
          </button>
          {modeDemo && (
            <p className="rounded-2xl bg-amber-400/10 px-4 py-3 text-xs leading-relaxed text-amber-100 ring-1 ring-amber-300/30">
              Mode demo: Supabase belum tersambung (web/.env.local belum terbaca). Tombol Masuk membuka aplikasi dengan data simulasi.
            </p>
          )}
        </form>
      </section>

      <section className="relative flex flex-col gap-6">
        <div>
          <div className="text-[11px] font-semibold tracking-[.2em] text-ungu">FITUR UTAMA</div>
          <h2 className="text-3xl font-extrabold">Apa yang <span className="teks-gradasi">Kami Bantu</span></h2>
        </div>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {FITUR.map(({ ikon: Ikon, judul, isi }) => (
            <div key={judul} className="kaca flex flex-col gap-3 rounded-3xl p-6">
              <span className="sorotan flex h-12 w-12 items-center justify-center rounded-2xl"><Ikon size={24} strokeWidth={1.8} aria-hidden="true" /></span>
              <div className="text-lg font-bold">{judul}</div>
              <p className="text-sm leading-relaxed text-redup">{isi}</p>
            </div>
          ))}
        </div>
        <div className="kaca grid grid-cols-2 gap-4 rounded-3xl p-6 md:grid-cols-4">
          {ANGKA.map(({ ikon: Ikon, nilai, label }) => (
            <div key={label} className="flex items-center gap-3">
              <Ikon size={28} strokeWidth={1.6} className="text-ungu" aria-hidden="true" />
              <div><div className="text-2xl font-extrabold">{nilai}</div><div className="text-xs text-redup">{label}</div></div>
            </div>
          ))}
        </div>
      </section>
      <footer className="relative pb-4 text-xs text-redup">Prototipe tugas Advanced Machine Learning · Teknologi Kedokteran ITS. Alat bantu keputusan, bukan alat diagnosis.</footer>
    </main>
  );
}
