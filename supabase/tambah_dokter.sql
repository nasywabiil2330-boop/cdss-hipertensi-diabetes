-- Mendaftarkan akun Supabase Auth sebagai tenaga kesehatan.
-- 1) Buat dulu akunnya: Authentication > Users > Add user > Create new user
--    (centang Auto Confirm User). Untuk login dengan ID "dokter", isi email: dokter@cdss.local
-- 2) Ganti email dan nama di bawah, lalu Run. Aman dijalankan berulang.
insert into tenaga_kesehatan (id, nama, peran)
select id, 'dr. Nazhif', 'dokter' from auth.users
where email = 'dokter@cdss.local'
on conflict (id) do update set nama = excluded.nama, peran = excluded.peran;

-- Cek hasil: harus muncul baris akunmu
select t.nama, t.peran, u.email from tenaga_kesehatan t join auth.users u on u.id = t.id;
