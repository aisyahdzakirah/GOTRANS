select 'enum' as jenis, t.typname::text as nama,
       string_agg(e.enumlabel, ', ' order by e.enumsortorder) as definisi
from pg_enum e
join pg_type t on t.oid = e.enumtypid
where t.typnamespace = 'public'::regnamespace
group by t.typname

union all
select 'kolom', (table_name || '.' || column_name)::text,
       data_type || coalesce(' default ' || column_default, '')
         || case when is_nullable = 'NO' then ' not null' else '' end
from information_schema.columns
where table_schema = 'public'

union all
select 'constraint', (conrelid::regclass::text || ' ' || conname)::text,
       pg_get_constraintdef(oid)
from pg_constraint
where connamespace = 'public'::regnamespace

union all
select 'index', (tablename || ' ' || indexname)::text, indexdef
from pg_indexes
where schemaname = 'public'

union all
select 'trigger', (tgrelid::regclass::text || ' ' || tgname)::text,
       pg_get_triggerdef(oid)
from pg_trigger
where not tgisinternal
  and (tgrelid in (select oid from pg_class where relnamespace = 'public'::regnamespace)
       or tgrelid = 'auth.users'::regclass)

union all
select 'fungsi', proname::text, pg_get_functiondef(oid)
from pg_proc
where pronamespace = 'public'::regnamespace

union all
select 'policy', (schemaname || '.' || tablename || ' ' || policyname)::text,
       cmd || ' | ' || coalesce(qual, '') || ' | ' || coalesce(with_check, '')
from pg_policies
where schemaname in ('public', 'storage')

order by 1, 2;