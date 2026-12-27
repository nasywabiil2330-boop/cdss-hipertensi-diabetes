"use client";
/**
 * Halaman masuk. Pemilik: Lead (autentikasi) + Wawa (tampilan).
 * Login lewat Supabase Auth; akun harus terdaftar di tabel tenaga_kesehatan.
 */
import { useState, useSyncExternalStore } from "react";
import dynamic from "next/dynamic";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Activity } from "lucide-react";
import { masuk } from "@/lib/data";
import { masukan } from "@/components/ui";
import { KUNCI_PANDUAN } from "@/components/panduan/PanduanIntro";

const KUNCI_BARU_DAFTAR = "cdss_baru_daftar";

const PanduanIntro = dynamic(() => import("@/components/panduan/PanduanIntro"), { ssr: false });

/** Panduan tampil bila belum pernah dilihat di peramban ini, atau bila alamat memuat ?panduan=1. */
function perluPanduan() {
  try {
    if (new URLSearchParams(window.location.search).get("panduan") === "1") return true;
    if (sessionStorage.getItem(KUNCI_BARU_DAFTAR)) return false;
    return localStorage.getItem(KUNCI_PANDUAN) !== "1";
  } catch { return false; }
}
/** email akun yang baru saja didaftarkan (kosong bila tidak ada) */
function emailBaruDaftar() {
  try { return sessionStorage.getItem(KUNCI_BARU_DAFTAR) ?? ""; } catch { return ""; }
}
const langganan = () => () => {};

export default function Masuk() {
  const router = useRouter();
  const emailBaru = useSyncExternalStore(langganan, emailBaruDaftar, () => "");
  const [isianEmail, setEmail] = useState<string | null>(null);
  const email = isianEmail ?? emailBaru;
  const [sandi, setSandi] = useState("");
  const [galat, setGalat] = useState("");
  const [proses, setProses] = useState(false);
  const awalPanduan = useSyncExternalStore(langganan, perluPanduan, () => false);
  const [panduan, setPanduan] = useState<boolean | null>(null);
  const tampilPanduan = panduan ?? awalPanduan;
  const [panduanKeluar, setPanduanKeluar] = useState(false);
  const loginTersembunyi = tampilPanduan && !panduanKeluar;

  async function kirim(e: React.FormEvent) {
    e.preventDefault();
    setGalat(""); setProses(true);
    try {
      await masuk(email, sandi);
      try { sessionStorage.removeItem(KUNCI_BARU_DAFTAR); } catch { /* abaikan */ }
      router.push("/beranda");
    } catch (err) {
      setGalat(err instanceof Error ? err.message : String(err)); setProses(false);
    }
  }

  return (
    <>
    {tampilPanduan && <PanduanIntro onKeluar={() => { setPanduan(true); setPanduanKeluar(true); }} onSelesai={() => setPanduan(false)} />}
    <main className={`relative mx-auto flex min-h-screen max-w-[1240px] flex-col justify-between gap-10 overflow-hidden px-6 py-8 transition-[opacity,transform] delay-[650ms] duration-[1000ms] ease-[cubic-bezier(.22,1,.36,1)] md:px-10 ${loginTersembunyi ? "translate-y-6 opacity-0" : "translate-y-0 opacity-100"}`}>
      {/* cahaya dekoratif */}
      <div aria-hidden="true" className="pointer-events-none absolute -right-24 top-24 h-[420px] w-[420px] rounded-full bg-purple-500/30 blur-[100px]" />
      <div aria-hidden="true" className="pointer-events-none absolute right-40 top-72 h-[260px] w-[260px] rounded-full bg-pink-500/25 blur-[90px]" />

      <header className="relative flex items-center justify-between">
        <div className="flex items-center gap-2.5 text-xl font-extrabold">
          <span className="tombol-gradasi flex h-10 w-10 items-center justify-center rounded-xl"><Activity size={22} strokeWidth={2} aria-hidden="true" /></span>
          CDSS <span className="teks-gradasi">PTM</span>
        </div>
      </header>

      <section className="relative grid items-center gap-10 lg:grid-cols-[1.15fr_1fr]">
        <div className="flex flex-col gap-6">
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
          {emailBaru && (
            <p role="status" className="rounded-2xl bg-emerald-400/10 px-4 py-3 text-sm text-emerald-200 ring-1 ring-emerald-300/30">
              Akun berhasil dibuat. Silakan masuk.
            </p>
          )}
          <label htmlFor="email" className="text-[13px] font-medium text-redup">Email</label>
          <input id="email" type="email" required autoComplete="email" autoCapitalize="none" placeholder="nama@email.com" value={email} onChange={(e) => setEmail(e.target.value)} className={masukan} />
          <label htmlFor="sandi" className="text-[13px] font-medium text-redup">Kata sandi</label>
          <input id="sandi" type="password" required autoComplete="current-password" value={sandi} onChange={(e) => setSandi(e.target.value)} className={masukan} />
          {galat && <p role="alert" className="text-sm text-rose-300">{galat}</p>}
          <button disabled={proses} className="tombol-gradasi mt-2 h-12 rounded-full text-[15px] font-semibold text-white shadow-lg shadow-purple-900/40 disabled:opacity-60">
            {proses ? "Memeriksa…" : "Masuk →"}
          </button>
          <p className="text-center text-sm text-redup">
            Belum punya akun? <Link href="/daftar-akun" className="font-semibold text-ungu underline-offset-4 hover:underline">Daftar</Link>
          </p>
          <button type="button" onClick={() => { setPanduanKeluar(false); setPanduan(true); }} className="text-sm font-semibold text-ungu underline-offset-4 hover:underline">
            Lihat panduan penggunaan
          </button>
        </form>
      </section>

      <footer className="relative pb-2 text-xs text-redup">Alat bantu keputusan, bukan alat diagnosis.</footer>
    </main>
    </>
  );
}
