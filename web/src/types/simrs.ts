/** Tipe data bersama. Sama dengan tabel di supabase/schema.sql. Diubah hanya oleh Lead. */
export type Peran = "dokter" | "perawat" | "admisi" | "admin";

export type Pasien = {
  id: string; no_rm: string; nik: string | null; nama: string;
  jenis_kelamin: "L" | "P"; tanggal_lahir: string; penjamin: "BPJS" | "Umum" | "Asuransi lain";
  alergi: string | null; persetujuan_umum: boolean;
};

export type Kunjungan = {
  id: string; pasien_id: string; dokter_id: string | null; tanggal: string;
  status: "menunggu" | "diperiksa" | "selesai";
  // S
  keluhan: string[]; anamnesis: string | null;
  // O
  sistolik1: number; diastolik1: number; sistolik2: number; diastolik2: number;
  nadi: number | null; suhu: number | null; napas: number | null; spo2: number | null;
  berat_kg: number; tinggi_cm: number; gula_sewaktu: number | null; merokok: boolean;
  pemeriksaan_fisik: string | null;
  // P
  edukasi: string[]; kontrol_ulang: string | null; rujukan: string | null;
  ditandatangani_pada: string | null;
};

export type Diagnosis = { id: string; kunjungan_id: string; kode_icd10: string; nama: string; jenis: "utama" | "sekunder"; kasus: "baru" | "lama" };
export type Resep = { id: string; kunjungan_id: string; nama_obat: string; dosis: string; frekuensi: string; durasi_hari: number; catatan: string | null };
export type PenilaianRisiko = { id: string; kunjungan_id: string; luaran: "hipertensi" | "diabetes"; peluang: number; kategori: "rendah" | "sedang" | "tinggi"; tanggapan_dokter: "diterima" | "diabaikan" | null };
