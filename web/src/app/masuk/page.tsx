"use client";
/**
 * Halaman masuk. Pemilik: Lead (autentikasi) + Wawa (tampilan, dari rancangan layar).
 * TODO Lead: sambungkan ke Supabase Auth dan cek peran di tabel tenaga_kesehatan.
 */
import { useState } from "react";
import { useRouter } from "next/navigation";
import { supabase } from "@/lib/supabase";

export default function Masuk() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [sandi, setSandi] = useState("");
  const [galat, setGalat] = useState("");

  async function kirim(e: React.FormEvent) {
    e.preventDefault();
    setGalat("");
    if (!supabase) { router.push("/dokter"); return; }          // mode demo tanpa Supabase
    const { error } = await supabase.auth.signInWithPassword({ email, password: sandi });
    if (error) setGalat("Email atau kata sandi salah.");
    else router.push("/dokter");
  }

  return (
    <main className="flex min-h-screen flex-wrap bg-navy-950">
      <section className="flex flex-[1_1_520px] flex-col gap-10 bg-baja-100 px-14 py-10">
        <div className="text-[17px] font-semibold">CDSS PTM</div>
        <div className="flex max-w-[520px] flex-col gap-5 border border-white/80 bg-white/55 p-10">
          <div className="text-xs tracking-[.08em] text-redup">/ ALAT BANTU KEPUTUSAN KLINIS /</div>
          <h1 className="text-[56px] font-light leading-[1.08] tracking-tight">Peringatan dini hipertensi &amp; diabetes</h1>
          <p className="max-w-[400px] text-[15px] leading-relaxed text-redup">
            Rekam medis rawat jalan dengan skor risiko dari riwayat kunjungan pasien. Keputusan tetap di tangan dokter.
          </p>
          <form onSubmit={kirim} className="flex flex-col gap-3 border-t border-baja-300 pt-6">
            <label htmlFor="email" className="text-[13px] text-redup">Email</label>
            <input id="email" type="email" value={email} onChange={(e) => setEmail(e.target.value)}
              className="h-12 rounded-full border border-baja-300 bg-white px-5" />
            <label htmlFor="sandi" className="text-[13px] text-redup">Kata sandi</label>
            <input id="sandi" type="password" value={sandi} onChange={(e) => setSandi(e.target.value)}
              className="h-12 rounded-full border border-baja-300 bg-white px-5" />
            {galat && <p className="text-sm text-red-700">{galat}</p>}
            <button className="mt-2 h-12 w-fit rounded-full bg-navy-900 px-7 text-white">Masuk</button>
            {!supabase && <p className="text-xs text-redup">Mode demo: Supabase belum diatur, tombol Masuk langsung membuka halaman dokter.</p>}
          </form>
        </div>
      </section>
      <section className="flex flex-[1_1_560px] flex-col justify-end gap-3 overflow-hidden bg-navy-900 p-14 text-white">
        <div className="text-[88px] font-light leading-none tracking-tight">3.206</div>
        <div className="max-w-[320px] text-[15px] text-baja-300">pasien kohort longitudinal Framingham yang dipakai untuk melatih model</div>
      </section>
    </main>
  );
}
