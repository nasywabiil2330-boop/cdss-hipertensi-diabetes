-- Hak akses per dokter (Permenkes 24/2022 Pasal 30: hak melihat, input, dan perbaikan data).
-- Semua dokter yang login boleh MELIHAT seluruh rekam medis di fasyankes ini (kesinambungan perawatan).
-- Hanya dokter PEMERIKSA sebuah kunjungan yang boleh mengisi, mengubah, dan menandatanganinya,
-- termasuk diagnosis, resep, dan penilaian risikonya. Jalankan sekali di SQL Editor; aman dijalankan berulang.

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
