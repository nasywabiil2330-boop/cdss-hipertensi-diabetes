-- Daftar akun mandiri: setiap akun baru di Supabase Auth otomatis tercatat
-- sebagai tenaga kesehatan (peran dokter), memakai nama dan No. SIP dari form Daftar.
-- Jalankan sekali di SQL Editor. Aman dijalankan berulang.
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
