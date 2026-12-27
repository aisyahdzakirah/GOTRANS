alter table public.profiles add column if not exists jabatan text;

create or replace function public.cegah_ubah_role()
returns trigger
language plpgsql security definer set search_path = ''
as $$
begin
  if new.role is distinct from old.role
     and auth.uid() is not null
     and public.current_role_name() is distinct from 'admin'::public.user_role then
    raise exception 'Hanya admin yang boleh mengubah role';
  end if;
  return new;
end $$;

drop trigger if exists profiles_cegah_ubah_role on public.profiles;
create trigger profiles_cegah_ubah_role
  before update on public.profiles
  for each row execute function public.cegah_ubah_role();

create or replace function public.cegah_ubah_kolom_pemesanan()
returns trigger
language plpgsql security definer set search_path = ''
as $$
begin
  if auth.uid() is not null
     and public.current_role_name() = 'mahasiswa'::public.user_role
     and (new.mahasiswa_id      is distinct from old.mahasiswa_id
       or new.jenis_id          is distinct from old.jenis_id
       or new.tujuan_id         is distinct from old.tujuan_id
       or new.tgl_berangkat     is distinct from old.tgl_berangkat
       or new.tgl_kembali       is distinct from old.tgl_kembali
       or new.kendaraan_id      is distinct from old.kendaraan_id
       or new.driver_id         is distinct from old.driver_id
       or new.estimasi_tarif    is distinct from old.estimasi_tarif
       or new.alasan_penolakan  is distinct from old.alasan_penolakan) then
    raise exception 'Mahasiswa hanya boleh membatalkan pengajuan';
  end if;
  return new;
end $$;

drop trigger if exists pemesanan_cegah_ubah_kolom on public.pemesanan;
create trigger pemesanan_cegah_ubah_kolom
  before update on public.pemesanan
  for each row execute function public.cegah_ubah_kolom_pemesanan();

create extension if not exists btree_gist;

alter table public.pemesanan drop constraint if exists pemesanan_tanggal_valid;
alter table public.pemesanan
  add constraint pemesanan_tanggal_valid check (tgl_kembali >= tgl_berangkat);

alter table public.pemesanan drop constraint if exists pemesanan_tanpa_bentrok_kendaraan;
alter table public.pemesanan
  add constraint pemesanan_tanpa_bentrok_kendaraan exclude using gist (
    kendaraan_id with =, tstzrange(tgl_berangkat, tgl_kembali) with &&
  ) where (kendaraan_id is not null and status in ('dijadwalkan', 'berjalan'));

alter table public.pemesanan drop constraint if exists pemesanan_tanpa_bentrok_driver;
alter table public.pemesanan
  add constraint pemesanan_tanpa_bentrok_driver exclude using gist (
    driver_id with =, tstzrange(tgl_berangkat, tgl_kembali) with &&
  ) where (driver_id is not null and status in ('dijadwalkan', 'berjalan'));

create index if not exists idx_pemesanan_mahasiswa   on public.pemesanan (mahasiswa_id, created_at desc);
create index if not exists idx_pemesanan_status_tgl  on public.pemesanan (status, tgl_berangkat);
create index if not exists idx_pemesanan_driver      on public.pemesanan (driver_id) where driver_id is not null;
create index if not exists idx_dokumen_pemesanan     on public.dokumen (pemesanan_id);
create index if not exists idx_tarif_tujuan_jenis    on public.tarif (tujuan_id, jenis_id);