"use client";
/**
 * Panduan singkat penggunaan CDSS untuk dokter, tampil sebelum halaman masuk.
 * Gulir (scroll), sentuh-geser, panah keyboard, atau tombol menggerakkan satu nilai
 * kemajuan p (0..6). Setiap frame, p dihaluskan lalu dipakai untuk tablet 3D,
 * teks, dan cahaya latar sekaligus, sehingga semuanya bergerak menyatu.
 */
import { useCallback, useEffect, useRef, useState } from "react";
import { Activity, ArrowLeft, ArrowRight } from "lucide-react";
import type { Perangkat } from "./adegan";

export const KUNCI_PANDUAN = "cdss_panduan_dilihat";

type Bagian = { label: string; judul: string; isi: string; kanan?: boolean; warna: string };

const BAGIAN: Bagian[] = [
  {
    label: "Panduan untuk dokter",
    judul: "Cara memakai CDSS PTM",
    isi: "Enam bagian, kira-kira satu menit. Gulir ke bawah atau tekan Lanjut. Panduan ini bisa dilewati kapan saja.",
    warna: "#c4b5fd",
  },
  {
    label: "01 · Antrean",
    judul: "Mulai dari antrean",
    isi: "Pilih pasien di Antrean hari ini, lalu klik Periksa. Pasien yang belum terdaftar ditambahkan lewat menu Pasien baru.",
    warna: "#a78bfa",
  },
  {
    label: "02 · Riwayat",
    judul: "Cek riwayat kunjungan",
    isi: "Tekanan darah, gula darah, dan IMT ditampilkan per kunjungan. Jika tekanan darah naik tiga kali berturut-turut, muncul peringatan.",
    kanan: true,
    warna: "#f0abfc",
  },
  {
    label: "03 · Pemeriksaan",
    judul: "Isi catatan SOAP",
    isi: "Keluhan ditulis di Subjektif, tanda vital di Objektif. Tekanan darah dimasukkan dua kali. Jika hasilnya ≥ 180/120 mmHg, muncul tanda bahaya.",
    warna: "#c084fc",
  },
  {
    label: "04 · Panel CDSS",
    judul: "Baca skor risiko",
    isi: "Skor dihitung dari rata-rata tiga kunjungan terakhir untuk perkiraan sekitar enam tahun ke depan, beserta faktor yang paling berpengaruh. Pilih Terima atau Abaikan; pilihan Anda tersimpan.",
    kanan: true,
    warna: "#f9a8d4",
  },
  {
    label: "05 · Diagnosis & resep",
    judul: "Tetapkan diagnosis, lalu resep",
    isi: "Masukkan kode ICD-10. Daftar obat sesuai pedoman muncul sesudahnya, dan obat yang bentrok dengan alergi pasien diberi tanda merah.",
    warna: "#a5b4fc",
  },
  {
    label: "06 · Selesai",
    judul: "Tanda tangani rekam medis",
    isi: "Setelah ditandatangani, rekam medis hanya bisa dibaca. Koreksi masih bisa dilakukan dalam 2×24 jam, sesuai Permenkes 24/2022.",
    warna: "#d8b4fe",
  },
];
const AKHIR = BAGIAN.length - 1;

const batas = (v: number, a = 0, b = 1) => Math.max(a, Math.min(b, v));

function campurWarna(a: string, b: string, f: number) {
  const ha = parseInt(a.slice(1), 16), hb = parseInt(b.slice(1), 16);
  const k = (h: number, s: number) => (h >> s) & 255;
  const c = (s: number) => Math.round(k(ha, s) + (k(hb, s) - k(ha, s)) * f);
  return `rgb(${c(16)},${c(8)},${c(0)})`;
}

function adaWebGL() {
  try {
    const c = document.createElement("canvas");
    return !!(c.getContext("webgl2") || c.getContext("webgl"));
  } catch { return false; }
}

export default function PanduanIntro({ onKeluar, onSelesai }: { onKeluar?: () => void; onSelesai: () => void }) {
  const wadah = useRef<HTMLDivElement>(null);
  const cahaya = useRef<HTMLDivElement>(null);
  const isiBar = useRef<HTMLDivElement>(null);
  const bagianRef = useRef<(HTMLElement | null)[]>([]);
  const perangkat = useRef<Perangkat | null>(null);
  const poseRef = useRef<typeof import("./adegan").poseDi | null>(null);
  const gerak = useRef({ p: 0, tujuan: 0, arah: 1, jedaSnap: 0 as ReturnType<typeof setTimeout> | 0 });
  const aktifRef = useRef(0);
  const [aktif, setAktif] = useState(0);
  const [siap, setSiap] = useState(false);
  const [keluar, setKeluar] = useState(false);

  const selesai = useCallback(() => {
    try { localStorage.setItem(KUNCI_PANDUAN, "1"); } catch { /* penyimpanan peramban tidak tersedia */ }
    setKeluar(true);
    onKeluar?.();
    window.setTimeout(onSelesai, 1300);
  }, [onKeluar, onSelesai]);

  const ke = useCallback((n: number) => {
    const g = gerak.current;
    g.arah = n >= g.tujuan ? 1 : -1;
    g.tujuan = batas(n, 0, AKHIR);
  }, []);

  // muat adegan 3D (terpisah dari bundel utama)
  useEffect(() => {
    const el = wadah.current;
    if (!el || !adaWebGL()) return;
    let batal = false;
    import("./adegan").then((m) => {
      if (batal) return;
      perangkat.current = new m.Perangkat(el);
      poseRef.current = m.poseDi;
      window.setTimeout(() => !batal && setSiap(true), 80);
    });
    const ro = new ResizeObserver(() => perangkat.current?.ukur());
    ro.observe(el);
    return () => { batal = true; ro.disconnect(); perangkat.current?.hapus(); perangkat.current = null; };
  }, []);

  // satu loop untuk semua gerakan
  useEffect(() => {
    const tenang = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let raf = 0, lalu = performance.now();
    const frame = () => {
      const kini = performance.now();
      const g = gerak.current;
      const dt = Math.max(0, Math.min(0.05, (kini - lalu) / 1000)); lalu = kini;
      g.p += (g.tujuan - g.p) * (tenang ? 1 : 1 - Math.exp(-dt * 3.4));
      if (Math.abs(g.tujuan - g.p) < 1e-4) g.p = g.tujuan;
      const p = g.p;
      const lebar = window.innerWidth >= 768;

      perangkat.current?.render(p, kini / 1000, lebar, tenang);

      // teks: masuk dan keluar berlapis mengikuti jarak ke langkahnya
      BAGIAN.forEach((_, i) => {
        const el = bagianRef.current[i];
        if (!el) return;
        const d = p - i;
        const a = batas(1 - Math.abs(d) * 2.6);
        el.style.opacity = String(a);
        el.style.visibility = a < 0.01 ? "hidden" : "visible";
        el.style.pointerEvents = a > 0.6 ? "auto" : "none";
        el.querySelectorAll<HTMLElement>("[data-k]").forEach((c) => {
          const k = Number(c.dataset.k);
          c.style.transform = `translate3d(0, ${(-d * (60 + k * 34)).toFixed(1)}px, 0)`;
        });
      });

      // cahaya latar mengikuti posisi tablet dan berganti warna
      const i = Math.min(AKHIR - 1, Math.floor(p)), f = batas(p - i);
      if (cahaya.current) {
        const pose = poseRef.current?.(p, lebar);
        const tinggiSetengah = 24 * Math.tan((15 * Math.PI) / 180);
        const aspek = window.innerWidth / window.innerHeight;
        const x = pose ? 50 + (pose.x / (tinggiSetengah * aspek)) * 50 : 70;
        const y = pose ? 50 - (pose.y / tinggiSetengah) * 50 : 45;
        cahaya.current.style.background = `radial-gradient(42% 46% at ${x.toFixed(2)}% ${y.toFixed(2)}%, ${campurWarna(BAGIAN[i].warna, BAGIAN[i + 1].warna, f)} 0%, transparent 70%)`;
      }
      if (isiBar.current) isiBar.current.style.transform = `scaleX(${(p / AKHIR).toFixed(4)})`;

      const r = Math.round(p);
      if (r !== aktifRef.current) { aktifRef.current = r; setAktif(r); }
      raf = requestAnimationFrame(frame);
    };
    raf = requestAnimationFrame(frame);
    return () => cancelAnimationFrame(raf);
  }, []);

  // gulir, sentuh, keyboard
  useEffect(() => {
    const g = gerak.current;
    const tepatkan = () => {
      // maju/mundur satu langkah hanya jika sudah digulir lebih dari seperempat jalan
      g.tujuan = batas(g.arah > 0 ? Math.floor(g.tujuan + 0.75) : Math.ceil(g.tujuan - 0.75), 0, AKHIR);
    };
    const geser = (delta: number) => {
      if (delta === 0) return;
      g.arah = Math.sign(delta);
      g.tujuan = batas(g.tujuan + delta, 0, AKHIR);
      if (g.jedaSnap) clearTimeout(g.jedaSnap);
      g.jedaSnap = setTimeout(tepatkan, 220);
    };
    const roda = (e: WheelEvent) => {
      e.preventDefault();
      geser(e.deltaMode === 1 ? e.deltaY * 0.09 : e.deltaY / 380);
    };
    let ySentuh = 0;
    const mulaiSentuh = (e: TouchEvent) => { ySentuh = e.touches[0].clientY; };
    const geserSentuh = (e: TouchEvent) => {
      const y = e.touches[0].clientY;
      geser((ySentuh - y) / 320); ySentuh = y;
    };
    const tombol = (e: KeyboardEvent) => {
      if (["ArrowRight", "ArrowDown", "PageDown", " "].includes(e.key)) { e.preventDefault(); g.arah = 1; g.tujuan = batas(Math.round(g.tujuan) + 1, 0, AKHIR); }
      if (["ArrowLeft", "ArrowUp", "PageUp"].includes(e.key)) { e.preventDefault(); g.arah = -1; g.tujuan = batas(Math.round(g.tujuan) - 1, 0, AKHIR); }
      if (e.key === "Escape") selesai();
    };
    window.addEventListener("wheel", roda, { passive: false });
    window.addEventListener("touchstart", mulaiSentuh, { passive: true });
    window.addEventListener("touchmove", geserSentuh, { passive: true });
    window.addEventListener("keydown", tombol);
    return () => {
      window.removeEventListener("wheel", roda);
      window.removeEventListener("touchstart", mulaiSentuh);
      window.removeEventListener("touchmove", geserSentuh);
      window.removeEventListener("keydown", tombol);
      if (g.jedaSnap) clearTimeout(g.jedaSnap);
    };
  }, [selesai]);

  return (
    <div
      role="dialog" aria-modal="true" aria-label="Panduan penggunaan CDSS"
      className={`fixed inset-0 z-50 touch-none select-none overflow-hidden bg-[#f6f2fd] text-[#1d1438] transition-opacity duration-[900ms] ease-[cubic-bezier(.65,0,.35,1)] ${keluar ? "pointer-events-none opacity-0 delay-[280ms]" : "opacity-100"}`}
    >
      <div aria-hidden="true" className="absolute inset-0 bg-[radial-gradient(120%_80%_at_50%_0%,#ffffff_0%,#f3ecfd_45%,#e7dcf8_100%)]" />
      <div ref={cahaya} aria-hidden="true" className="absolute inset-0 opacity-80 blur-2xl" />
      <div className={`absolute inset-0 transition-[opacity,transform] duration-300 ease-out ${keluar ? "-translate-y-3 opacity-0" : ""}`}>
      <div ref={wadah} aria-hidden="true" className={`absolute inset-0 transition-opacity duration-1000 ${siap ? "opacity-100" : "opacity-0"}`} />

      <header className="absolute inset-x-0 top-0 z-10 flex items-center justify-between px-5 py-4 md:px-12 md:py-7">
        <div className="flex items-center gap-2.5 text-lg font-extrabold">
          <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-[#7c3aed] to-[#d946ef] text-white"><Activity size={20} aria-hidden="true" /></span>
          CDSS <span className="bg-gradient-to-r from-[#7c3aed] to-[#d946ef] bg-clip-text text-transparent">PTM</span>
        </div>
        <button onClick={selesai} className="rounded-full bg-white/70 px-4 py-2 text-sm font-semibold text-[#4c1d95] ring-1 ring-[#7c3aed]/15 backdrop-blur transition hover:bg-white">
          Lewati panduan
        </button>
      </header>

      {BAGIAN.map((b, i) => (
        <section
          key={b.label}
          ref={(el) => { bagianRef.current[i] = el; }}
          aria-hidden={aktif !== i}
          className={`invisible absolute inset-x-0 bottom-32 px-6 opacity-0 md:bottom-auto md:top-1/2 md:w-[min(500px,38vw)] md:-translate-y-1/2 md:px-0 ${b.kanan ? "md:left-auto md:right-[7vw]" : "md:left-[7vw] md:right-auto"}`}
        >
          <p data-k="1" className="mb-3 text-[11px] font-bold uppercase tracking-[.22em] text-[#7c3aed] will-change-transform">{b.label}</p>
          <h2 data-k="2" className={`font-extrabold leading-[1.02] tracking-[-0.035em] will-change-transform ${i === 0 ? "text-[40px] md:text-[64px]" : "text-[36px] md:text-[60px]"}`}>{b.judul}</h2>
          <p data-k="3" className="mt-4 max-w-[440px] text-[15px] leading-relaxed text-[#4a3f6b] will-change-transform md:text-[17px]">{b.isi}</p>
          {i === 0 && (
            <div data-k="4" className="mt-8 flex flex-wrap items-center gap-3 will-change-transform">
              <button onClick={() => ke(1)} className="rounded-full bg-gradient-to-r from-[#7c3aed] to-[#c026d3] px-6 py-3 text-[15px] font-semibold text-white shadow-lg shadow-purple-500/30">Mulai</button>
              <button onClick={selesai} className="rounded-full bg-white px-6 py-3 text-[15px] font-semibold text-[#4c1d95] ring-1 ring-[#7c3aed]/20">Langsung masuk</button>
            </div>
          )}
          {i === AKHIR && (
            <div data-k="4" className="mt-8 will-change-transform">
              <button onClick={selesai} className="rounded-full bg-gradient-to-r from-[#7c3aed] to-[#c026d3] px-7 py-3 text-[15px] font-semibold text-white shadow-lg shadow-purple-500/30">Masuk</button>
            </div>
          )}
        </section>
      ))}

      {aktif === 0 && (
        <div aria-hidden="true" className="absolute bottom-24 left-1/2 hidden -translate-x-1/2 flex-col items-center gap-2 text-xs font-medium text-[#6b5f8f] md:flex">
          <span className="flex h-9 w-6 justify-center rounded-full border-2 border-[#7c3aed]/40 pt-1.5">
            <span className="h-2 w-1 animate-bounce rounded-full bg-[#7c3aed]" />
          </span>
          Gulir untuk lanjut
        </div>
      )}

      <nav className="absolute inset-x-0 bottom-0 z-10 flex items-center justify-between gap-6 px-5 py-5 md:px-12 md:py-8" aria-label="Navigasi panduan">
        <div className="flex min-w-0 flex-1 items-center gap-4">
          <span className="shrink-0 whitespace-nowrap text-sm font-bold tabular-nums text-[#4c1d95]">{String(aktif).padStart(2, "0")}<span className="text-[#a99fcc]"> / {String(AKHIR).padStart(2, "0")}</span></span>
          <div className="h-[3px] w-full max-w-[260px] overflow-hidden rounded-full bg-[#7c3aed]/15">
            <div ref={isiBar} style={{ transform: "scaleX(0)" }} className="h-full origin-left rounded-full bg-gradient-to-r from-[#7c3aed] to-[#d946ef]" />
          </div>
        </div>
        <div className="flex items-center gap-2">
          <button onClick={() => ke(Math.round(gerak.current.tujuan) - 1)} disabled={aktif === 0} className="flex h-11 w-11 items-center justify-center rounded-full bg-white/80 text-[#4c1d95] ring-1 ring-[#7c3aed]/15 disabled:opacity-40" aria-label="Sebelumnya">
            <ArrowLeft size={18} aria-hidden="true" />
          </button>
          {aktif < AKHIR ? (
            <button onClick={() => ke(Math.round(gerak.current.tujuan) + 1)} className="flex h-11 items-center gap-2 rounded-full bg-[#1d1438] px-5 text-[15px] font-semibold text-white">
              Lanjut <ArrowRight size={18} aria-hidden="true" />
            </button>
          ) : (
            <button onClick={selesai} className="flex h-11 items-center gap-2 rounded-full bg-[#1d1438] px-5 text-[15px] font-semibold text-white">
              Masuk <ArrowRight size={18} aria-hidden="true" />
            </button>
          )}
        </div>
      </nav>
      </div>
    </div>
  );
}
