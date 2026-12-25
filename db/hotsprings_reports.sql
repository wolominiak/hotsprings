-- UWAGA: to stan do wersji 0.1.11. Nowsze zmiany (polozenie z GPS, tabela hotsprings_visits) sa w migracji Supabase "hotsprings_positions_and_visits".
-- Zgloszenia uzytkownikow (projekt Supabase "rabaty", tabela osobna). Podglad: select * from hotsprings_summary();
-- Tabela ma RLS bez polityk, wiec aplikacja dziala tylko przez dwie funkcje. Limit: 60 nowych na instalacje na dobe, 500 lacznie na godzine.
create table public.hotsprings_reports (
  place text not null check (place ~ '^s[0-9]{1,4}$'), device uuid not null, exists_ok boolean not null,
  temp_band text check (temp_band in ('<30','30-36','37-41','42-45','>45')),
  created_at timestamptz not null default now(), updated_at timestamptz not null default now(),
  primary key (place, device), check (exists_ok or temp_band is null));
create index hotsprings_reports_device_idx on public.hotsprings_reports (device, updated_at);
create index hotsprings_reports_updated_idx on public.hotsprings_reports (updated_at);
alter table public.hotsprings_reports enable row level security;
revoke all on public.hotsprings_reports from anon, authenticated;
create function public.hotsprings_report(p_place text, p_device uuid, p_exists boolean, p_temp text default null)
returns text language plpgsql security definer set search_path = '' as $$
begin
  if p_exists is null then delete from public.hotsprings_reports where place = p_place and device = p_device; return 'deleted'; end if;
  if (select count(*) from public.hotsprings_reports where device = p_device and created_at > now() - interval '1 day') >= 60
     or (select count(*) from public.hotsprings_reports where updated_at > now() - interval '1 hour') >= 500 then raise exception 'limit'; end if;
  insert into public.hotsprings_reports (place, device, exists_ok, temp_band) values (p_place, p_device, p_exists, case when p_exists then p_temp end)
  on conflict (place, device) do update set exists_ok = excluded.exists_ok, temp_band = excluded.temp_band, updated_at = now();
  return 'saved';
end $$;
-- telefony, ktorych zgloszenie od razu zmienia status
create table public.hotsprings_trusted (device uuid primary key, note text, created_at timestamptz not null default now());
alter table public.hotsprings_trusted enable row level security;
revoke all on public.hotsprings_trusted from anon, authenticated;
-- verdict: yes/no/null; prog liczby osob jest w "prog"
create function public.hotsprings_summary() returns table (place text, yes bigint, no bigint, temp text, last date, verdict text)
language sql stable security definer set search_path = '' as $$
  with prog as (select 2 as n),
  a as (select r.place, count(*) filter (where r.exists_ok) as yes, count(*) filter (where not r.exists_ok) as no,
               mode() within group (order by r.temp_band) as temp, max(r.updated_at)::date as last
        from public.hotsprings_reports r group by r.place),
  z as (select distinct on (r.place) r.place, r.exists_ok, r.temp_band
        from public.hotsprings_reports r join public.hotsprings_trusted d on d.device = r.device order by r.place, r.updated_at desc)
  select a.place, a.yes, a.no, coalesce(z.temp_band, a.temp), a.last,
         case when z.exists_ok then 'yes' when not z.exists_ok then 'no'
              when a.yes >= prog.n and a.yes > a.no then 'yes' when a.no >= prog.n and a.no > a.yes then 'no' end
  from a cross join prog left join z on z.place = a.place $$;
revoke all on function public.hotsprings_report(text, uuid, boolean, text), public.hotsprings_summary() from public, authenticated;
grant execute on function public.hotsprings_report(text, uuid, boolean, text), public.hotsprings_summary() to anon;
