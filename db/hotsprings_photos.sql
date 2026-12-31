-- Zdjecia od uzytkownikow (projekt Supabase "rabaty"). Zapis tylko przez funkcje brzegowa hotsprings-photo (service role).
-- Czekajace pliki leza w prywatnym koszyku hotsprings-wait, przyjete w publicznym hotsprings-photos.
-- km / lat / lon widzi tylko telefon z hotsprings_trusted; lat i lon zapisujemy najwyzej 2 km od miejsca.
create table public.hotsprings_photos (
  id uuid primary key, place text not null check (place ~ '^[a-z0-9-]{1,60}$'), device uuid not null,
  status text not null check (status in ('wait','ok','no')), own boolean not null default false,
  cam boolean not null default false, taken date, km real check (km >= 0), lat double precision, lon double precision,
  created_at timestamptz not null default now(), decided_at timestamptz,
  check ((lat is null) = (lon is null)), check (lat is null or (lat between 63 and 67 and lon between -25 and -13)));
create index hotsprings_photos_status_idx on public.hotsprings_photos (status, created_at);
create index hotsprings_photos_device_idx on public.hotsprings_photos (device, created_at);
create table public.hotsprings_photo_flags (
  photo uuid not null references public.hotsprings_photos (id) on delete cascade, device uuid not null,
  created_at timestamptz not null default now(), primary key (photo, device));
create index hotsprings_photo_flags_device_idx on public.hotsprings_photo_flags (device, created_at);
alter table public.hotsprings_photos enable row level security;
alter table public.hotsprings_photo_flags enable row level security;
revoke all on public.hotsprings_photos, public.hotsprings_photo_flags from anon, authenticated;
grant select, insert, update, delete on public.hotsprings_photos, public.hotsprings_photo_flags to service_role;
-- lista dla wszystkich; zdjecie zgloszone przez 2 osoby znika do czasu decyzji
create function public.hotsprings_photos_ok() returns table (id uuid, place text, own boolean)
language sql stable security definer set search_path = '' as $$
  select p.id, p.place, p.own from public.hotsprings_photos p
  where p.status = 'ok' and (select count(*) from public.hotsprings_photo_flags f where f.photo = p.id) < 2
  order by p.own desc, p.decided_at desc limit 3000 $$;
revoke all on function public.hotsprings_photos_ok() from public;
grant execute on function public.hotsprings_photos_ok() to anon, authenticated, service_role;
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types) values
  ('hotsprings-wait', 'hotsprings-wait', false, 1000000, array['image/jpeg']),
  ('hotsprings-photos', 'hotsprings-photos', true, 1000000, array['image/jpeg']);

-- 0.1.18: dobrowolny podpis i link; first = pierwsze przyjete zdjecie miejsca
alter table public.hotsprings_photos add column credit text check (char_length(credit) between 1 and 40),
  add column link text check (char_length(link) <= 150 and link ~ '^https://');
drop function public.hotsprings_photos_ok();
create function public.hotsprings_photos_ok() returns table (id uuid, place text, own boolean, credit text, link text, day date, first boolean)
language sql stable security definer set search_path = '' as $$
  select p.id, p.place, p.own, p.credit, p.link, coalesce(p.taken, p.created_at::date),
    row_number() over (partition by p.place order by p.created_at, p.id) = 1
  from public.hotsprings_photos p
  where p.status = 'ok' and (select count(*) from public.hotsprings_photo_flags f where f.photo = p.id) < 2
  order by p.own desc, p.decided_at desc limit 3000 $$;
revoke all on function public.hotsprings_photos_ok() from public;
grant execute on function public.hotsprings_photos_ok() to anon, authenticated, service_role;

-- 1.0.0: author = skrot numeru instalacji (nie da sie go odwrocic), zeby apka mogla ukryc wszystkie zdjecia jednej osoby
drop function public.hotsprings_photos_ok();
create function public.hotsprings_photos_ok() returns table (id uuid, place text, own boolean, credit text, link text, day date, first boolean, author text)
language sql stable security definer set search_path = '' as $$
  select p.id, p.place, p.own, p.credit, p.link, coalesce(p.taken, p.created_at::date),
    row_number() over (partition by p.place order by p.created_at, p.id) = 1,
    left(encode(sha256(convert_to('hotsprings-author:' || p.device::text, 'UTF8')), 'hex'), 16)
  from public.hotsprings_photos p
  where p.status = 'ok' and (select count(*) from public.hotsprings_photo_flags f where f.photo = p.id) < 2
  order by p.own desc, p.decided_at desc limit 3000 $$;
revoke all on function public.hotsprings_photos_ok() from public;
grant execute on function public.hotsprings_photos_ok() to anon, authenticated, service_role;
