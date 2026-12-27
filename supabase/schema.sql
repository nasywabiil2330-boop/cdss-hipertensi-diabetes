-- =====================================================================
-- Skema basis data CDSS SIMRS (Supabase / PostgreSQL)
-- Pemilik: Lead. Jalankan sekali di Supabase > SQL Editor > New query > Run.
-- Mengikuti isi minimum rekam medis Permenkes 24/2022 (identitas, pemeriksaan,
-- diagnosis, pengobatan, rencana tindak lanjut, nama & waktu tanda tangan).
-- =====================================================================

create extension if not exists "pgcrypto";

-- Tenaga kesehatan (terhubung ke akun Supabase Auth)
create table if not exists tenaga_kesehatan (
  id uuid primary key references auth.users(id) on delete cascade,
  nama text not null,
  peran text not null check (peran in ('dokter','perawat','admisi','admin')),
  sip text,                                   -- nomor Surat Izin Praktik
  dibuat_pada timestamptz not null default now()
);

create table if not exists pasien (
  id uuid primary key default gen_random_uuid(),
  no_rm text unique not null,
  nik text,
  nama text not null,
  jenis_kelamin text not null check (jenis_kelamin in ('L','P')),
  tanggal_lahir date not null,
  penjamin text not null default 'Umum' check (penjamin in ('BPJS','Umum','Asuransi lain')),
  alergi text,
  persetujuan_umum boolean not null default false,   -- general consent
  riwayat_ht boolean not null default false,          -- sudah terdiagnosis hipertensi
  riwayat_dm boolean not null default false,          -- sudah terdiagnosis diabetes
  kondisi text[] not null default '{}',               -- kode kondisi penyerta (lihat obat.py KONDISI)
  dibuat_pada timestamptz not null default now()
);

create table if not exists kunjungan (
  id uuid primary key default gen_random_uuid(),
  pasien_id uuid not null references pasien(id),
  dokter_id uuid references tenaga_kesehatan(id),
  tanggal date not null default current_date,
  status text not null default 'menunggu' check (status in ('menunggu','diperiksa','selesai')),
  -- S
  keluhan text[] not null default '{}',
  anamnesis text,
  -- O
  sistolik1 int, diastolik1 int, sistolik2 int, diastolik2 int,
  nadi int, suhu numeric(4,1), napas int, spo2 int,
  berat_kg numeric(5,1), tinggi_cm numeric(5,1), antropometri_diukur boolean default false,
  gula_sewaktu int, merokok boolean default false,
  pemeriksaan_fisik text,
  -- P
  edukasi text[] not null default '{}',
  kontrol_ulang date,
  rujukan text,
  -- tanda tangan
  ditandatangani_oleh uuid references tenaga_kesehatan(id),
  ditandatangani_pada timestamptz,
  dibuat_pada timestamptz not null default now()
);

create table if not exists icd10 (kode text primary key, nama text not null);

create table if not exists diagnosis (
  id uuid primary key default gen_random_uuid(),
  kunjungan_id uuid not null references kunjungan(id) on delete cascade,
  kode_icd10 text not null references icd10(kode),
  jenis text not null default 'utama' check (jenis in ('utama','sekunder')),
  kasus text not null default 'baru' check (kasus in ('baru','lama'))
);

create table if not exists resep (
  id uuid primary key default gen_random_uuid(),
  kunjungan_id uuid not null references kunjungan(id) on delete cascade,
  nama_obat text not null, dosis text not null, frekuensi text not null,
  durasi_hari int, catatan text
);

-- Hasil CDSS dan tanggapan dokter (diterima / diabaikan)
create table if not exists penilaian_risiko (
  id uuid primary key default gen_random_uuid(),
  kunjungan_id uuid not null references kunjungan(id) on delete cascade,
  luaran text not null check (luaran in ('hipertensi','diabetes')),
  peluang numeric not null,
  kategori text not null check (kategori in ('rendah','sedang','tinggi')),
  versi_model text not null default 'framingham-v1',
  tanggapan_dokter text check (tanggapan_dokter in ('diterima','diabaikan')),
  dibuat_pada timestamptz not null default now()
);

-- Jejak audit: siapa mengubah apa, kapan
create table if not exists log_audit (
  id bigint generated always as identity primary key,
  waktu timestamptz not null default now(),
  pengguna uuid default auth.uid(),
  tabel text not null, aksi text not null, baris_id text, data jsonb
);


-- ---------------------------------------------------------------------
-- Penyesuaian untuk basis data yang dibuat dengan versi skema sebelumnya
-- (aman dijalankan berulang)
-- ---------------------------------------------------------------------
alter table pasien add column if not exists riwayat_ht boolean not null default false;
alter table pasien add column if not exists riwayat_dm boolean not null default false;
alter table pasien add column if not exists kondisi text[] not null default '{}';
alter table penilaian_risiko add column if not exists alasan text;
create sequence if not exists no_rm_urut start 200;
alter table pasien alter column no_rm set default 'RM-' || lpad(nextval('no_rm_urut')::text, 6, '0');
do $$ begin execute 'grant usage, select on sequence no_rm_urut to authenticated';
exception when undefined_object then null; end $$;

-- ---------------------------------------------------------------------
-- Aturan koreksi: catatan yang sudah ditandatangani hanya boleh diubah
-- dalam 2 x 24 jam (Permenkes 24/2022 Pasal 30).
-- ---------------------------------------------------------------------
create or replace function cegah_koreksi_lewat_waktu() returns trigger as $$
begin
  if old.ditandatangani_pada is not null
     and now() > old.ditandatangani_pada + interval '48 hours' then
    raise exception 'Rekam medis sudah lewat 2x24 jam sejak ditandatangani; koreksi perlu persetujuan.';
  end if;
  return new;
end $$ language plpgsql;

drop trigger if exists trg_koreksi_kunjungan on kunjungan;
create trigger trg_koreksi_kunjungan before update on kunjungan
  for each row execute function cegah_koreksi_lewat_waktu();

create or replace function catat_audit() returns trigger as $$
begin
  insert into log_audit (tabel, aksi, baris_id, data)
  values (tg_table_name, tg_op, coalesce(new.id, old.id)::text,
          case when tg_op = 'DELETE' then to_jsonb(old) else to_jsonb(new) end);
  return coalesce(new, old);
end $$ language plpgsql security definer;

do $$ declare t text; begin
  foreach t in array array['pasien','kunjungan','diagnosis','resep','penilaian_risiko'] loop
    execute format('drop trigger if exists trg_audit_%1$s on %1$s', t);
    execute format('create trigger trg_audit_%1$s after insert or update or delete on %1$s
                    for each row execute function catat_audit()', t);
  end loop;
end $$;

-- ---------------------------------------------------------------------
-- Izin dasar untuk pengguna yang sudah login. Proyek Supabase baru tidak lagi
-- memberikannya otomatis; batasan baris tetap diatur RLS di bawah.
-- ---------------------------------------------------------------------
do $$ begin
  execute 'grant usage on schema public to authenticated';
  execute 'grant select, insert, update, delete on all tables in schema public to authenticated';
  execute 'grant usage, select on all sequences in schema public to authenticated';
exception when undefined_object then null; end $$;

-- ---------------------------------------------------------------------
-- Keamanan baris (RLS): hanya pengguna yang sudah login.
-- Rekam medis tidak boleh dihapus (retensi minimal 25 tahun).
-- ---------------------------------------------------------------------
do $$ declare t text; begin
  foreach t in array array['tenaga_kesehatan','pasien','kunjungan','icd10','diagnosis','resep','penilaian_risiko','log_audit'] loop
    execute format('alter table %I enable row level security', t);
    execute format('drop policy if exists baca_%1$s on %1$s', t);
    execute format('create policy baca_%1$s on %1$s for select to authenticated using (true)', t);
  end loop;
  foreach t in array array['pasien','kunjungan','diagnosis','resep','penilaian_risiko'] loop
    execute format('drop policy if exists tulis_%1$s on %1$s', t);
    execute format('create policy tulis_%1$s on %1$s for insert to authenticated with check (true)', t);
    execute format('drop policy if exists ubah_%1$s on %1$s', t);
    execute format('create policy ubah_%1$s on %1$s for update to authenticated using (true)', t);
  end loop;
end $$;

-- Diagnosis, resep, dan penilaian risiko hanya boleh dihapus selama kunjungan belum ditandatangani
do $$ declare t text; begin
  foreach t in array array['diagnosis','resep','penilaian_risiko'] loop
    execute format('drop policy if exists hapus_%1$s on %1$s', t);
    execute format('create policy hapus_%1$s on %1$s for delete to authenticated using (
      exists (select 1 from kunjungan k where k.id = kunjungan_id and k.ditandatangani_pada is null))', t);
  end loop;
end $$;

-- Data awal (simulasi): jalankan supabase/data_awal.sql setelah berkas ini.

-- Daftar akun mandiri (sama dengan supabase/daftar_akun.sql)
create or replace function public.daftar_tenaga_kesehatan()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  insert into public.tenaga_kesehatan (id, nama, peran, sip)
  values (
    new.id,
    coalesce(nullif(trim(new.raw_user_meta_data->>'nama'), ''), split_part(new.email, '@', 1)),
    'dokter',
    nullif(trim(new.raw_user_meta_data->>'sip'), '')
  )
  on conflict (id) do nothing;
  return new;
end $$;

drop trigger if exists akun_baru_jadi_tenaga_kesehatan on auth.users;
create trigger akun_baru_jadi_tenaga_kesehatan
  after insert on auth.users
  for each row execute function public.daftar_tenaga_kesehatan();

-- Hak akses per dokter (sama dengan supabase/hak_akses.sql)

-- dokter yang login adalah pemeriksa kunjungan ini?
create or replace function public.dokter_pemeriksa(kid uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from kunjungan k where k.id = kid and k.dokter_id = auth.uid())
$$;

-- kunjungan: siapa pun boleh mendaftarkan; dokter pertama yang membuka kunjungan menjadi pemeriksanya
drop policy if exists tulis_kunjungan on kunjungan;
create policy tulis_kunjungan on kunjungan for insert to authenticated
  with check (dokter_id is null or dokter_id = auth.uid());
drop policy if exists ubah_kunjungan on kunjungan;
create policy ubah_kunjungan on kunjungan for update to authenticated
  using (dokter_id is null or dokter_id = auth.uid())
  with check (dokter_id = auth.uid());

-- diagnosis, resep, penilaian risiko: hanya dokter pemeriksa
do $$ declare t text; begin
  foreach t in array array['diagnosis','resep','penilaian_risiko'] loop
    execute format('drop policy if exists tulis_%1$s on %1$s', t);
    execute format('create policy tulis_%1$s on %1$s for insert to authenticated
      with check (public.dokter_pemeriksa(kunjungan_id))', t);
    execute format('drop policy if exists ubah_%1$s on %1$s', t);
    execute format('create policy ubah_%1$s on %1$s for update to authenticated
      using (public.dokter_pemeriksa(kunjungan_id))', t);
    execute format('drop policy if exists hapus_%1$s on %1$s', t);
    execute format('create policy hapus_%1$s on %1$s for delete to authenticated using (
      public.dokter_pemeriksa(kunjungan_id)
      and exists (select 1 from kunjungan k where k.id = kunjungan_id and k.ditandatangani_pada is null))', t);
  end loop;
end $$;

-- tanda tangan hanya oleh dokter pemeriksa (admin lewat SQL Editor tidak dibatasi)
create or replace function public.cek_penanda_tangan() returns trigger
language plpgsql as $$
begin
  if auth.uid() is not null
     and new.ditandatangani_pada is not null and old.ditandatangani_pada is null
     and (new.ditandatangani_oleh is distinct from auth.uid() or new.dokter_id is distinct from auth.uid()) then
    raise exception 'Hanya dokter pemeriksa yang boleh menandatangani rekam medis ini.';
  end if;
  return new;
end $$;
drop trigger if exists trg_penanda_tangan on kunjungan;
create trigger trg_penanda_tangan before update on kunjungan
  for each row execute function public.cek_penanda_tangan();
