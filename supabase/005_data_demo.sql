update public.driver
set no_hp = '08xxxxxxxxxx'
where nama in ('Sucipto', 'Iqbal', 'Anton', 'Rayhan');

update public.profiles p
set role = 'staf',
    nama = 'Staf Transportasi',
    jabatan = 'Koordinator Transportasi'
from auth.users u
where u.id = p.id
  and u.email = 'staf@gotrans.test';

select nama, no_hp from public.driver order by nama;
select u.email, p.role, p.nama, p.jabatan
from public.profiles p join auth.users u on u.id = p.id
where u.email = 'staf@gotrans.test';