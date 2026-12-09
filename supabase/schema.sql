-- Sbrini: schema del database. Incollalo nell'SQL Editor di Supabase ed eseguilo una volta.

create extension if not exists "pgcrypto";

-- Profili: un nome visibile per ogni amico
create table if not exists public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  name text not null
);

create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles (id, name)
  values (new.id, coalesce(new.raw_user_meta_data ->> 'name', split_part(new.email, '@', 1)))
  on conflict (id) do nothing;
  return new;
end $$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created after insert on auth.users
  for each row execute function public.handle_new_user();

-- Ristoranti, condivisi tra tutti
create table if not exists public.restaurants (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  address text,
  lat double precision not null,
  lng double precision not null,
  coords_updated_at timestamptz,
  zone text,
  google_place_id text unique,
  price smallint check (price between 1 and 4),
  types text[] not null default '{}',
  moods text[] not null default '{}',
  photo_url text,
  google_photo_index smallint,
  created_by uuid not null default auth.uid() references public.profiles (id),
  created_at timestamptz not null default now()
);

-- Il rapporto di ogni persona con un ristorante: stato, voto, recensione
create table if not exists public.entries (
  user_id uuid not null default auth.uid() references public.profiles (id) on delete cascade,
  restaurant_id uuid not null references public.restaurants (id) on delete cascade,
  status text not null default 'tried' check (status in ('to_try', 'tried')),
  rating smallint check (rating between 1 and 5),
  note text,
  favorite boolean not null default false,
  updated_at timestamptz not null default now(),
  primary key (user_id, restaurant_id)
);

create index if not exists entries_restaurant_idx on public.entries (restaurant_id);

-- Accessi: solo utenti con login (amici invitati)
alter table public.profiles enable row level security;
alter table public.restaurants enable row level security;
alter table public.entries enable row level security;

drop policy if exists "profili leggibili" on public.profiles;
create policy "profili leggibili" on public.profiles for select to authenticated using (true);
drop policy if exists "modifico il mio profilo" on public.profiles;
create policy "modifico il mio profilo" on public.profiles for update to authenticated using (id = auth.uid());

drop policy if exists "ristoranti leggibili" on public.restaurants;
create policy "ristoranti leggibili" on public.restaurants for select to authenticated using (true);
drop policy if exists "aggiungo ristoranti" on public.restaurants;
create policy "aggiungo ristoranti" on public.restaurants for insert to authenticated with check (created_by = auth.uid());
drop policy if exists "correggo ristoranti" on public.restaurants;
create policy "correggo ristoranti" on public.restaurants for update to authenticated using (true);
drop policy if exists "cancello i miei ristoranti" on public.restaurants;
create policy "cancello i miei ristoranti" on public.restaurants for delete to authenticated using (created_by = auth.uid());

drop policy if exists "voti leggibili" on public.entries;
create policy "voti leggibili" on public.entries for select to authenticated using (true);
drop policy if exists "scrivo i miei voti" on public.entries;
create policy "scrivo i miei voti" on public.entries for all to authenticated
  using (user_id = auth.uid()) with check (user_id = auth.uid());

-- Foto caricate dal telefono
insert into storage.buckets (id, name, public) values ('photos', 'photos', true)
  on conflict (id) do nothing;

drop policy if exists "carico foto" on storage.objects;
create policy "carico foto" on storage.objects for insert to authenticated
  with check (bucket_id = 'photos' and (storage.foldername(name))[1] = auth.uid()::text);

-- Permessi per l'API: i progetti nuovi non li danno da soli
grant usage on schema public to authenticated;
grant select, update on public.profiles to authenticated;
grant select, insert, update, delete on public.restaurants to authenticated;
grant select, insert, update, delete on public.entries to authenticated;
