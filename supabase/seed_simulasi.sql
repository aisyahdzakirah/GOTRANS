insert into public.driver (nama, aktif)
select v.nama, true
from (values ('Sucipto'), ('Iqbal'), ('Anton'), ('Rayhan')) as v(nama)
where not exists (select 1 from public.driver d where d.nama = v.nama);

insert into public.kendaraan (jenis_id, nama, plat, kapasitas)
select j.id, v.nama, v.plat, v.kapasitas
from (values
  ('APV & LGX Travello', 'APV 1',        'AE 1101 GT', 7),
  ('APV & LGX Travello', 'APV 2',        'AE 1102 GT', 7),
  ('Elf',                'Elf 1',        'AE 7201 GT', 15),
  ('Elf',                'Elf 2',        'AE 7202 GT', 15),
  ('Innova Reborn',      'Innova Reborn','AE 1301 GT', 7),
  ('Pickup',             'Pickup 1',     'AE 8401 GT', 2)
) as v(jenis, nama, plat, kapasitas)
join public.jenis_kendaraan j on j.nama = v.jenis
where not exists (select 1 from public.kendaraan k where k.plat = v.plat);

select (select count(*) from public.driver)    as jumlah_driver,
       (select count(*) from public.kendaraan) as jumlah_kendaraan;