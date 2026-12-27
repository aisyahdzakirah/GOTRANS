create or replace function public.mahasiswa_tugas_saya()
returns setof uuid
language sql stable security definer set search_path = ''
as $$
  select p.mahasiswa_id
  from public.pemesanan p
  join public.driver d on d.id = p.driver_id
  where d.profile_id = auth.uid()
    and p.status in ('dijadwalkan', 'berjalan')
$$;

drop policy if exists profiles_driver_baca on public.profiles;

create policy profiles_driver_baca on public.profiles
  for select to authenticated
  using (id in (select public.mahasiswa_tugas_saya()));