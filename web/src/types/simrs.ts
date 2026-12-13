/** Tipe data bersama. Sama dengan tabel di supabase/schema.sql. Diubah hanya oleh Lead. */
export type Peran = "dokter" | "perawat" | "admisi" | "admin";
export type Profil = { id: string; nama: string; peran: Peran };

export type Pasien = {
  id: string; no_rm: string; nik: string | null; nama: string;
  jenis_kelamin: "L" | "P"; tanggal_lahir: string; penjamin: "BPJS" | "Umum" | "Asuransi lain";
  alergi: string | null;              // dipisah titik koma, mis. "Sulfonamid (sulfa); udang"
  persetujuan_umum: boolean;
  riwayat_ht: boolean; riwayat_dm: boolean;
  kondisi: string[];                  // kode dari obat.py KONDISI: hamil, pgk, pjk, ...
  dibuat_pada?: string;
};

export type StatusKunjungan = "menunggu" | "diperiksa" | "selesai";

export type Kunjungan = {
  id: string; pasien_id: string; dokter_id: string | null; tanggal: string; status: StatusKunjungan;
  // S
  keluhan: string[]; anamnesis: string | null;
  // O
  sistolik1: number | null; diastolik1: number | null; sistolik2: number | null; diastolik2: number | null;
  nadi: number | null; suhu: number | null; napas: number | null; spo2: number | null;
  berat_kg: number | null; tinggi_cm: number | null; antropometri_diukur: boolean;
  gula_sewaktu: number | null; merokok: boolean; pemeriksaan_fisik: string | null;
  // P
  edukasi: string[]; kontrol_ulang: string | null; rujukan: string | null;
  // tanda tangan
  ditandatangani_oleh: string | null; ditandatangani_pada: string | null;
  dibuat_pada?: string;
};

export type KunjunganDenganPasien = Kunjungan & { pasien: Pasien };

export type Icd10 = { kode: string; nama: string };
export type Diagnosis = { id: string; kunjungan_id: string; kode_icd10: string; jenis: "utama" | "sekunder"; kasus: "baru" | "lama"; nama?: string };
export type Resep = { id: string; kunjungan_id: string; nama_obat: string; dosis: string; frekuensi: string; durasi_hari: number | null; catatan: string | null };
export type PenilaianRisiko = {
  id: string; kunjungan_id: string; luaran: "hipertensi" | "diabetes"; peluang: number;
  kategori: "rendah" | "sedang" | "tinggi"; versi_model: string; alasan: string | null;
  tanggapan_dokter: "diterima" | "diabaikan" | null; dibuat_pada?: string;
};
