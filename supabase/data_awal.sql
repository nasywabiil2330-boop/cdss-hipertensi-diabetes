-- Data awal simulasi (bukan pasien nyata). Dibuat oleh ml/buat_data_awal.py. Aman dijalankan berulang.
insert into icd10 (kode, nama) values
  ('I10', 'Hipertensi esensial (primer)'),
  ('I11.9', 'Penyakit jantung hipertensif tanpa gagal jantung'),
  ('E11.9', 'Diabetes melitus tipe 2 tanpa komplikasi'),
  ('E10.9', 'Diabetes melitus tipe 1 tanpa komplikasi'),
  ('E78.5', 'Hiperlipidemia, tidak spesifik'),
  ('E66.9', 'Obesitas, tidak spesifik'),
  ('R03.0', 'Tekanan darah meningkat tanpa diagnosis hipertensi'),
  ('R73.9', 'Hiperglikemia, tidak spesifik'),
  ('R51', 'Nyeri kepala'),
  ('R42', 'Pusing dan rasa melayang'),
  ('R50.9', 'Demam, tidak spesifik'),
  ('I20.9', 'Angina pektoris, tidak spesifik'),
  ('J06.9', 'Infeksi saluran napas atas akut, tidak spesifik'),
  ('J45.9', 'Asma, tidak spesifik'),
  ('K29.7', 'Gastritis, tidak spesifik'),
  ('A09', 'Diare dan gastroenteritis'),
  ('N39.0', 'Infeksi saluran kemih, lokasi tidak spesifik'),
  ('N18.9', 'Penyakit ginjal kronik, tidak spesifik'),
  ('M79.1', 'Mialgia'),
  ('Z72.0', 'Penggunaan tembakau'),
  ('Z00.0', 'Pemeriksaan kesehatan umum')
on conflict (kode) do update set nama = excluded.nama;

insert into pasien (no_rm, nama, jenis_kelamin, tanggal_lahir, penjamin, alergi, persetujuan_umum, riwayat_ht, riwayat_dm, kondisi) values
  ('RM-000123', 'Budi Santoso', 'L', '1974-03-02', 'BPJS', null, true, false, false, '{}'),
  ('RM-000124', 'Sari Wulandari', 'P', '1979-03-02', 'Umum', null, true, false, false, '{}'),
  ('RM-000125', 'Andi Pratama', 'L', '1968-03-02', 'BPJS', 'Sulfonamid (sulfa)', true, true, true, '{"pgk"}'),
  ('RM-000126', 'Rina Kusuma', 'P', '1971-03-02', 'BPJS', null, true, false, false, '{}'),
  ('RM-000127', 'Dimas Saputra', 'L', '2012-03-02', 'Umum', null, true, true, false, '{}')
on conflict (no_rm) do update set nama = excluded.nama, tanggal_lahir = excluded.tanggal_lahir, penjamin = excluded.penjamin, alergi = excluded.alergi, riwayat_ht = excluded.riwayat_ht, riwayat_dm = excluded.riwayat_dm, kondisi = excluded.kondisi;

-- Riwayat kunjungan (hanya diisi bila pasien belum punya kunjungan)
with baru (no_rm, hari_lalu, s1, d1, s2, d2, bb, tb, ukur, gula, rokok, keluhan, dx) as (values
  ('RM-000123', 56, 132, 82, 128, 80, 72.0, 168.0, true, 98, true, '{}'::text[], '{"Z00.0"}'::text[]),
  ('RM-000123', 49, 131, 80, 127, 78, 72.0, 168.0, true, 92, true, '{}'::text[], '{"Z00.0"}'::text[]),
  ('RM-000123', 42, 132, 84, 128, 82, 72.0, 168.0, false, 96, true, '{}'::text[], '{"Z00.0"}'::text[]),
  ('RM-000123', 35, 131, 82, 127, 80, 72.0, 168.0, false, 103, true, '{}'::text[], '{"Z00.0"}'::text[]),
  ('RM-000123', 28, 132, 80, 128, 78, 72.0, 168.0, false, 100, true, '{}'::text[], '{"Z00.0"}'::text[]),
  ('RM-000123', 21, 133, 79, 129, 77, 72.0, 168.0, false, 96, true, '{}'::text[], '{"Z00.0"}'::text[]),
  ('RM-000123', 14, 130, 78, 126, 76, 72.0, 168.0, false, 85, true, '{}'::text[], '{"Z00.0"}'::text[]),
  ('RM-000123', 7, 132, 79, 128, 77, 72.0, 168.0, false, 102, true, '{}'::text[], '{"Z00.0"}'::text[]),
  ('RM-000124', 56, 128, 79, 124, 77, 63.0, 156.0, true, 85, false, '{}'::text[], '{"Z00.0"}'::text[]),
  ('RM-000124', 49, 129, 79, 125, 77, 63.0, 156.0, true, 106, false, '{}'::text[], '{"Z00.0"}'::text[]),
  ('RM-000124', 42, 129, 79, 125, 77, 63.0, 156.0, false, 97, false, '{}'::text[], '{"Z00.0"}'::text[]),
  ('RM-000124', 35, 132, 83, 128, 81, 63.0, 156.0, false, 99, false, '{}'::text[], '{"Z00.0"}'::text[]),
  ('RM-000124', 28, 134, 84, 130, 82, 63.0, 156.0, false, 100, false, '{}'::text[], '{"Z00.0"}'::text[]),
  ('RM-000124', 21, 135, 84, 131, 82, 63.0, 156.0, false, 106, false, '{}'::text[], '{"Z00.0"}'::text[]),
  ('RM-000124', 14, 136, 84, 132, 82, 63.0, 156.0, false, 116, false, '{}'::text[], '{"Z00.0"}'::text[]),
  ('RM-000124', 7, 137, 86, 133, 84, 63.0, 156.0, false, 106, false, '{}'::text[], '{"Z00.0"}'::text[]),
  ('RM-000125', 56, 141, 91, 137, 89, 80.0, 165.0, true, 166, true, '{}'::text[], '{"I10","E11.9"}'::text[]),
  ('RM-000125', 49, 144, 89, 140, 87, 80.0, 165.0, true, 168, true, '{}'::text[], '{"I10","E11.9"}'::text[]),
  ('RM-000125', 42, 149, 93, 145, 91, 80.0, 165.0, false, 165, true, '{}'::text[], '{"I10","E11.9"}'::text[]),
  ('RM-000125', 35, 153, 97, 149, 95, 80.0, 165.0, false, 164, true, '{}'::text[], '{"I10","E11.9"}'::text[]),
  ('RM-000125', 28, 156, 95, 152, 93, 80.0, 165.0, false, 173, true, '{}'::text[], '{"I10","E11.9"}'::text[]),
  ('RM-000125', 21, 158, 97, 154, 95, 80.0, 165.0, false, 173, true, '{}'::text[], '{"I10","E11.9"}'::text[]),
  ('RM-000125', 14, 164, 103, 160, 101, 80.0, 165.0, false, 167, true, '{}'::text[], '{"I10","E11.9"}'::text[]),
  ('RM-000125', 7, 166, 104, 162, 102, 80.0, 165.0, false, 165, true, '{"Sering haus","Sering buang air kecil","Kesemutan / kebas"}'::text[], '{"I10","E11.9"}'::text[]),
  ('RM-000126', 56, 147, 90, 143, 88, 66.0, 158.0, true, 108, false, '{}'::text[], '{"R03.0"}'::text[]),
  ('RM-000126', 49, 132, 81, 128, 79, 66.0, 158.0, true, 95, false, '{}'::text[], '{"R03.0"}'::text[]),
  ('RM-000126', 42, 147, 94, 143, 92, 66.0, 158.0, false, 95, false, '{}'::text[], '{"R03.0"}'::text[]),
  ('RM-000126', 35, 131, 81, 127, 79, 66.0, 158.0, false, 97, false, '{}'::text[], '{"R03.0"}'::text[]),
  ('RM-000126', 28, 147, 88, 143, 86, 66.0, 158.0, false, 98, false, '{}'::text[], '{"R03.0"}'::text[]),
  ('RM-000126', 21, 131, 83, 127, 81, 66.0, 158.0, false, 103, false, '{}'::text[], '{"R03.0"}'::text[]),
  ('RM-000126', 14, 147, 92, 143, 90, 66.0, 158.0, false, 95, false, '{}'::text[], '{"R03.0"}'::text[]),
  ('RM-000126', 7, 132, 81, 128, 79, 66.0, 158.0, false, 103, false, '{}'::text[], '{"R03.0"}'::text[]),
  ('RM-000127', 56, 135, 84, 131, 82, 58.0, 160.0, true, 81, false, '{}'::text[], '{"I10"}'::text[]),
  ('RM-000127', 49, 134, 82, 130, 80, 58.0, 160.0, true, 88, false, '{}'::text[], '{"I10"}'::text[]),
  ('RM-000127', 42, 137, 89, 133, 87, 58.0, 160.0, false, 88, false, '{}'::text[], '{"I10"}'::text[]),
  ('RM-000127', 35, 137, 85, 133, 83, 58.0, 160.0, false, 99, false, '{}'::text[], '{"I10"}'::text[]),
  ('RM-000127', 28, 138, 85, 134, 83, 58.0, 160.0, false, 101, false, '{}'::text[], '{"I10"}'::text[]),
  ('RM-000127', 21, 139, 84, 135, 82, 58.0, 160.0, false, 94, false, '{}'::text[], '{"I10"}'::text[]),
  ('RM-000127', 14, 139, 84, 135, 82, 58.0, 160.0, false, 97, false, '{}'::text[], '{"I10"}'::text[]),
  ('RM-000127', 7, 139, 87, 135, 85, 58.0, 160.0, false, 97, false, '{}'::text[], '{"I10"}'::text[])
),
masuk as (
  insert into kunjungan (pasien_id, tanggal, status, keluhan, sistolik1, diastolik1, sistolik2, diastolik2,
                         berat_kg, tinggi_cm, antropometri_diukur, gula_sewaktu, merokok, ditandatangani_pada)
  select p.id, current_date - b.hari_lalu, 'selesai', b.keluhan, b.s1, b.d1, b.s2, b.d2, b.bb, b.tb, b.ukur, b.gula, b.rokok,
         (current_date - b.hari_lalu) + time '10:00'
  from baru b join pasien p on p.no_rm = b.no_rm
  where not exists (select 1 from kunjungan k where k.pasien_id = p.id)
  returning id, pasien_id, tanggal
)
insert into diagnosis (kunjungan_id, kode_icd10, jenis, kasus)
select m.id, d.kode, case when d.urut = 1 then 'utama' else 'sekunder' end, 'lama'
from masuk m join pasien p on p.id = m.pasien_id
join baru b on b.no_rm = p.no_rm and current_date - b.hari_lalu = m.tanggal
cross join lateral unnest(b.dx) with ordinality as d(kode, urut);

-- Antrean hari ini
insert into kunjungan (pasien_id, tanggal, status) select id, current_date, 'menunggu' from pasien p where no_rm = 'RM-000123'
  and not exists (select 1 from kunjungan k where k.pasien_id = p.id and k.tanggal = current_date);
insert into kunjungan (pasien_id, tanggal, status) select id, current_date, 'menunggu' from pasien p where no_rm = 'RM-000126'
  and not exists (select 1 from kunjungan k where k.pasien_id = p.id and k.tanggal = current_date);
