/**
 * Lapisan data. Semua halaman memakai fungsi di sini.
 * - Supabase dipakai bila web/.env.local terisi (NEXT_PUBLIC_SUPABASE_URL & NEXT_PUBLIC_SUPABASE_ANON_KEY).
 * - Bila kosong: mode demo, data tersimpan di browser (lokal.ts).
 * Pemilik: Lead. Anggota boleh menambah fungsi baru di bagian bawah berkas.
 */
import { supabase } from "@/lib/supabase";
import type { Diagnosis, Icd10, Kunjungan, KunjunganDenganPasien, Pasien, PenilaianRisiko, Profil, Resep } from "@/types/simrs";
import { aturUlang, db, idBaru, kunjunganKosong, simpan, tanggalHariIni } from "./lokal";

export const modeDemo = !supabase;
export { tanggalHariIni, aturUlang as aturUlangDemo };

/** buang karakter yang mengganggu filter Supabase */
const bersih = (s: string) => s.trim().toLowerCase().replace(/[,()%*\\]/g, " ").trim();

function cek<T>(r: { data: T | null; error: { message: string } | null }): T {
  if (r.error) throw new Error(r.error.message);
  return r.data as T;
}

// ---------------- Akun ----------------
/** Akun tanpa "@" (mis. "dokter") dianggap ID: dokter -> dokter@cdss.local */
export const emailDariId = (id: string) => (id.includes("@") ? id.trim() : `${id.trim().toLowerCase()}@cdss.local`);

export async function masuk(idAtauEmail: string, sandi: string): Promise<void> {
  if (!supabase) return;
  const { error } = await supabase.auth.signInWithPassword({ email: emailDariId(idAtauEmail), password: sandi });
  if (error) throw new Error("ID/email atau kata sandi salah.");
  let p: Profil | null;
  try {
    p = await profil();
  } catch (e) {
    await supabase.auth.signOut();
    throw new Error(`Login berhasil, tetapi data tenaga kesehatan tidak bisa dibaca (${e instanceof Error ? e.message : e}). Jalankan ulang supabase/schema.sql.`);
  }
  if (!p) { await supabase.auth.signOut(); throw new Error("Akun ini belum terdaftar sebagai tenaga kesehatan. Hubungi admin."); }
}
export async function keluar() { if (supabase) await supabase.auth.signOut(); }

const KUNCI_AKUN_DEMO = "cdss-demo-akun";
function namaAkunDemo() {
  try { return (JSON.parse(localStorage.getItem(KUNCI_AKUN_DEMO) ?? "null") as { nama?: string } | null)?.nama; } catch { return undefined; }
}

/**
 * Daftar akun dokter baru. Di Supabase, baris tenaga_kesehatan dibuat otomatis
 * oleh trigger (supabase/daftar_akun.sql) dari nama dan SIP yang dikirim di sini.
 * Hasil: perluKonfirmasi = true bila Supabase meminta konfirmasi lewat email dulu.
 */
export async function daftarAkun(d: { nama: string; email: string; sandi: string; sip?: string }): Promise<{ perluKonfirmasi: boolean }> {
  const nama = d.nama.trim();
  if (!nama) throw new Error("Nama lengkap wajib diisi.");
  if (d.sandi.length < 6) throw new Error("Kata sandi minimal 6 karakter.");
  if (!supabase) {
    try { localStorage.setItem(KUNCI_AKUN_DEMO, JSON.stringify({ nama, email: d.email.trim() })); } catch { /* abaikan */ }
    return { perluKonfirmasi: false };
  }
  const { data, error } = await supabase.auth.signUp({
    email: emailDariId(d.email),
    password: d.sandi,
    options: { data: { nama, sip: d.sip?.trim() || null } },
  });
  if (error) {
    if (/registered|exists/i.test(error.message)) throw new Error("Email ini sudah terdaftar. Silakan masuk.");
    throw new Error(error.message);
  }
  if (!data.session) return { perluKonfirmasi: true };
  const p = await profil();
  // keluar lagi: dokter masuk sendiri lewat halaman masuk
  await supabase.auth.signOut();
  if (!p) throw new Error("Akun dibuat, tetapi data tenaga kesehatan belum terbentuk. Minta admin menjalankan supabase/daftar_akun.sql.");
  return { perluKonfirmasi: false };
}

export async function profil(): Promise<Profil | null> {
  if (!supabase) return { id: "demo", nama: namaAkunDemo() ?? "dr. Demo", peran: "dokter" };
  const { data } = await supabase.auth.getUser();
  if (!data.user) return null;
  return cek(await supabase.from("tenaga_kesehatan").select("id, nama, peran").eq("id", data.user.id).maybeSingle()) as Profil | null;
}

// ---------------- Pasien ----------------
export async function daftarPasien(cari = ""): Promise<Pasien[]> {
  const q = bersih(cari);
  if (!supabase) {
    return db().pasien.filter((p) => !q || [p.nama, p.no_rm, p.nik ?? ""].some((v) => v.toLowerCase().includes(q)))
      .sort((a, b) => a.nama.localeCompare(b.nama));
  }
  let s = supabase.from("pasien").select("*").order("nama");
  if (q) s = s.or(`nama.ilike.%${q}%,no_rm.ilike.%${q}%,nik.ilike.%${q}%`);
  return cek(await s);
}
export async function ambilPasien(id: string): Promise<Pasien | null> {
  if (!supabase) return db().pasien.find((p) => p.id === id) ?? null;
  return cek(await supabase.from("pasien").select("*").eq("id", id).maybeSingle());
}
export async function tambahPasien(p: Omit<Pasien, "id" | "no_rm">): Promise<Pasien> {
  if (!supabase) {
    const d = db();
    const baru: Pasien = { ...p, id: idBaru(), no_rm: `RM-${String(d.urutRm++).padStart(6, "0")}` };
    d.pasien.push(baru); simpan(); return baru;
  }
  return cek(await supabase.from("pasien").insert(p).select().single());
}
export async function ubahPasien(id: string, patch: Partial<Pasien>) {
  if (!supabase) { Object.assign(db().pasien.find((p) => p.id === id)!, patch); simpan(); return; }
  cek(await supabase.from("pasien").update(patch).eq("id", id).select());
}

// ---------------- Kunjungan ----------------
export async function kunjunganPasien(pasienId: string): Promise<Kunjungan[]> {
  if (!supabase) return db().kunjungan.filter((k) => k.pasien_id === pasienId).sort((a, b) => a.tanggal.localeCompare(b.tanggal));
  return cek(await supabase.from("kunjungan").select("*").eq("pasien_id", pasienId).order("tanggal").order("dibuat_pada"));
}
export async function ambilKunjungan(id: string): Promise<KunjunganDenganPasien | null> {
  if (!supabase) {
    const k = db().kunjungan.find((x) => x.id === id);
    return k ? { ...k, pasien: db().pasien.find((p) => p.id === k.pasien_id)! } : null;
  }
  return cek(await supabase.from("kunjungan").select("*, pasien(*)").eq("id", id).maybeSingle());
}
/** Daftarkan kunjungan hari ini (status menunggu). Bila sudah ada yang belum selesai hari ini, kembalikan itu. */
export async function daftarkanKunjungan(pasienId: string): Promise<Kunjungan> {
  const hariIni = tanggalHariIni();
  if (!supabase) {
    const ada = db().kunjungan.find((k) => k.pasien_id === pasienId && k.tanggal === hariIni && k.status !== "selesai");
    if (ada) return ada;
    const baru = kunjunganKosong(pasienId, hariIni);
    db().kunjungan.push(baru); simpan(); return baru;
  }
  const ada = await supabase.from("kunjungan").select("*").eq("pasien_id", pasienId).eq("tanggal", hariIni).neq("status", "selesai").limit(1);
  if (ada.data?.length) return ada.data[0] as Kunjungan;
  return cek(await supabase.from("kunjungan").insert({ pasien_id: pasienId, tanggal: hariIni, status: "menunggu" }).select().single());
}
export async function simpanKunjungan(id: string, patch: Partial<Kunjungan>) {
  if (!supabase) { Object.assign(db().kunjungan.find((k) => k.id === id)!, patch); simpan(); return; }
  const baris = cek(await supabase.from("kunjungan").update(patch).eq("id", id).select()) as unknown[] | null;
  if (!baris?.length) throw new Error("Kunjungan ini diperiksa dokter lain; Anda hanya bisa melihat.");
}

/** Nama tenaga kesehatan (untuk menampilkan dokter pemeriksa sebuah kunjungan). */
export async function namaTenagaKesehatan(id: string): Promise<string | null> {
  if (!supabase) return null;
  const d = cek(await supabase.from("tenaga_kesehatan").select("nama").eq("id", id).maybeSingle()) as { nama: string } | null;
  return d?.nama ?? null;
}
export async function antrean(tanggal = tanggalHariIni()): Promise<KunjunganDenganPasien[]> {
  if (!supabase) {
    return db().kunjungan.filter((k) => k.tanggal === tanggal)
      .map((k) => ({ ...k, pasien: db().pasien.find((p) => p.id === k.pasien_id)! }));
  }
  return cek(await supabase.from("kunjungan").select("*, pasien(*)").eq("tanggal", tanggal).order("dibuat_pada"));
}
export async function kunjunganTerakhirSemua(): Promise<Record<string, string>> {
  const hasil: Record<string, string> = {};
  const isi = (k: { pasien_id: string; tanggal: string }) => { if (!hasil[k.pasien_id] || k.tanggal > hasil[k.pasien_id]) hasil[k.pasien_id] = k.tanggal; };
  if (!supabase) { db().kunjungan.filter((k) => k.status === "selesai").forEach(isi); return hasil; }
  (cek(await supabase.from("kunjungan").select("pasien_id, tanggal").eq("status", "selesai")) as { pasien_id: string; tanggal: string }[]).forEach(isi);
  return hasil;
}

// ---------------- Diagnosis (ICD-10) ----------------
export async function cariIcd(cari: string): Promise<Icd10[]> {
  const q = bersih(cari);
  if (!q) return [];
  if (!supabase) return db().icd10.filter((i) => i.kode.toLowerCase().startsWith(q) || i.nama.toLowerCase().includes(q)).slice(0, 8);
  return cek(await supabase.from("icd10").select("*").or(`kode.ilike.${q}%,nama.ilike.%${q}%`).limit(8));
}
export async function diagnosisKunjungan(kunjunganId: string): Promise<Diagnosis[]> {
  if (!supabase) {
    return db().diagnosis.filter((d) => d.kunjungan_id === kunjunganId)
      .map((d) => ({ ...d, nama: db().icd10.find((i) => i.kode === d.kode_icd10)?.nama }));
  }
  const r = cek(await supabase.from("diagnosis").select("*, icd10(nama)").eq("kunjungan_id", kunjunganId)) as (Diagnosis & { icd10: { nama: string } | null })[];
  return r.map(({ icd10, ...d }) => ({ ...d, nama: icd10?.nama }));
}
export async function tambahDiagnosis(d: Omit<Diagnosis, "id" | "nama">) {
  if (!supabase) { db().diagnosis.push({ ...d, id: idBaru() }); simpan(); return; }
  cek(await supabase.from("diagnosis").insert(d).select());
}
export async function hapusDiagnosis(id: string) {
  if (!supabase) { const d = db(); d.diagnosis = d.diagnosis.filter((x) => x.id !== id); simpan(); return; }
  cek(await supabase.from("diagnosis").delete().eq("id", id).select());
}
/** Diagnosis semua kunjungan seorang pasien, untuk riwayat */
export async function diagnosisPasien(kunjunganIds: string[]): Promise<Diagnosis[]> {
  if (!kunjunganIds.length) return [];
  if (!supabase) return db().diagnosis.filter((d) => kunjunganIds.includes(d.kunjungan_id));
  return cek(await supabase.from("diagnosis").select("*").in("kunjungan_id", kunjunganIds));
}

// ---------------- Resep ----------------
export async function resepKunjungan(kunjunganId: string): Promise<Resep[]> {
  if (!supabase) return db().resep.filter((r) => r.kunjungan_id === kunjunganId);
  return cek(await supabase.from("resep").select("*").eq("kunjungan_id", kunjunganId));
}
export async function tambahResep(r: Omit<Resep, "id">) {
  if (!supabase) { db().resep.push({ ...r, id: idBaru() }); simpan(); return; }
  cek(await supabase.from("resep").insert(r).select());
}
export async function hapusResep(id: string) {
  if (!supabase) { const d = db(); d.resep = d.resep.filter((x) => x.id !== id); simpan(); return; }
  cek(await supabase.from("resep").delete().eq("id", id).select());
}

// ---------------- Penilaian risiko (CDSS) ----------------
export async function risikoKunjungan(kunjunganId: string): Promise<PenilaianRisiko[]> {
  if (!supabase) return db().penilaian.filter((r) => r.kunjungan_id === kunjunganId);
  return cek(await supabase.from("penilaian_risiko").select("*").eq("kunjungan_id", kunjunganId));
}
/** Ganti penilaian risiko kunjungan (dipanggil saat menyimpan pemeriksaan) */
export async function simpanRisiko(kunjunganId: string, baris: Omit<PenilaianRisiko, "id" | "kunjungan_id">[]) {
  if (!supabase) {
    const d = db(); d.penilaian = d.penilaian.filter((r) => r.kunjungan_id !== kunjunganId);
    baris.forEach((b) => d.penilaian.push({ ...b, id: idBaru(), kunjungan_id: kunjunganId, dibuat_pada: new Date().toISOString() }));
    simpan(); return;
  }
  cek(await supabase.from("penilaian_risiko").delete().eq("kunjungan_id", kunjunganId).select());
  if (baris.length) cek(await supabase.from("penilaian_risiko").insert(baris.map((b) => ({ ...b, kunjungan_id: kunjunganId }))).select());
}
export async function tanggapiRisiko(kunjunganId: string, luaran: string, tanggapan: "diterima" | "diabaikan") {
  if (!supabase) {
    db().penilaian.filter((r) => r.kunjungan_id === kunjunganId && r.luaran === luaran).forEach((r) => (r.tanggapan_dokter = tanggapan));
    simpan(); return;
  }
  cek(await supabase.from("penilaian_risiko").update({ tanggapan_dokter: tanggapan }).eq("kunjungan_id", kunjunganId).eq("luaran", luaran).select());
}
/** Penilaian kategori tinggi dalam 30 hari terakhir, untuk beranda */
export async function risikoTinggiTerbaru(): Promise<(PenilaianRisiko & { pasien: Pasien; tanggal: string })[]> {
  if (!supabase) {
    const d = db();
    return d.penilaian.filter((r) => r.kategori === "tinggi").map((r) => {
      const k = d.kunjungan.find((x) => x.id === r.kunjungan_id)!;
      return { ...r, tanggal: k.tanggal, pasien: d.pasien.find((p) => p.id === k.pasien_id)! };
    });
  }
  const r = cek(await supabase.from("penilaian_risiko").select("*, kunjungan(tanggal, pasien(*))").eq("kategori", "tinggi")
    .order("dibuat_pada", { ascending: false }).limit(20)) as (PenilaianRisiko & { kunjungan: { tanggal: string; pasien: Pasien } })[];
  return r.map(({ kunjungan, ...x }) => ({ ...x, tanggal: kunjungan.tanggal, pasien: kunjungan.pasien }));
}
