"use client";
/** Menu samping + pemeriksaan login untuk semua halaman SIMRS. Pemilik: Lead. */
import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { Activity, ClipboardList, Home, LogOut, UserPlus, Users } from "lucide-react";
import { aturUlangDemo, keluar, modeDemo, profil as ambilProfil } from "@/lib/data";
import type { Profil } from "@/types/simrs";
import { Memuat } from "@/components/ui";

const KonteksProfil = createContext<Profil | null>(null);
export const useProfil = () => useContext(KonteksProfil)!;

const MENU = [
  { href: "/beranda", label: "Beranda", ikon: Home },
  { href: "/antrean", label: "Antrean hari ini", ikon: ClipboardList },
  { href: "/pasien", label: "Data pasien", ikon: Users },
  { href: "/pasien/baru", label: "Pasien baru", ikon: UserPlus },
];

export default function KerangkaAplikasi({ children }: { children: ReactNode }) {
  const router = useRouter();
  const jalur = usePathname();
  const [p, setP] = useState<Profil | null | undefined>(undefined);

  useEffect(() => {
    ambilProfil().catch(() => null).then((x) => { setP(x); if (!x) router.replace("/masuk"); });
  }, [router]);

  if (!p) return <Memuat />;
  const aktif = (href: string) => href === "/pasien" ? jalur === "/pasien" || (jalur.startsWith("/pasien/") && jalur !== "/pasien/baru") : jalur.startsWith(href);

  return (
    <KonteksProfil.Provider value={p}>
      <div className="flex min-h-screen flex-wrap">
        <aside className="flex flex-[1_1_240px] flex-col gap-6 border-r border-garis bg-navy-950/70 px-4 py-6 text-white backdrop-blur-xl lg:sticky lg:top-0 lg:h-screen lg:max-w-[260px]">
          <Link href="/beranda" className="flex items-center gap-2.5 px-2 text-[18px] font-extrabold">
            <span className="tombol-gradasi flex h-9 w-9 items-center justify-center rounded-xl"><Activity size={20} strokeWidth={2} aria-hidden="true" /></span> CDSS <span className="teks-gradasi">PTM</span>
          </Link>
          <nav aria-label="Menu utama" className="flex flex-col gap-1">
            {MENU.map(({ href, label, ikon: Ikon }) => (
              <Link key={href} href={href} aria-current={aktif(href) ? "page" : undefined}
                className={`flex items-center gap-3 rounded-2xl px-3 py-2.5 text-[15px] font-medium ${aktif(href) ? "bg-purple-500/25 text-white ring-1 ring-purple-400/40" : "text-redup hover:bg-white/8 hover:text-white"}`}>
                <Ikon size={19} strokeWidth={1.5} aria-hidden="true" /> {label}
              </Link>
            ))}
          </nav>
          <div className="mt-auto flex flex-col gap-3 border-t border-garis pt-4">
            {modeDemo && (
              <div className="rounded-2xl bg-amber-400/10 p-3 text-xs leading-relaxed text-amber-100 ring-1 ring-amber-300/30">
                Mode demo: data tersimpan di browser ini saja.
                <button type="button" className="mt-2 block underline" onClick={() => { aturUlangDemo(); location.reload(); }}>
                  Kembalikan data demo
                </button>
              </div>
            )}
            <div className="px-2">
              <div className="text-sm font-medium">{p.nama}</div>
              <div className="text-xs capitalize text-redup">{p.peran}</div>
            </div>
            <button type="button" onClick={async () => { await keluar(); router.replace("/masuk"); }}
              className="flex items-center gap-2 rounded-2xl px-3 py-2 text-sm text-redup hover:bg-white/8 hover:text-white">
              <LogOut size={17} strokeWidth={1.5} aria-hidden="true" /> Keluar
            </button>
          </div>
        </aside>
        <main className="min-w-0 flex-[999_1_640px] px-5 py-7 md:px-9">
          <div className="mx-auto flex max-w-[1240px] flex-col gap-6">{children}</div>
        </main>
      </div>
    </KonteksProfil.Provider>
  );
}
