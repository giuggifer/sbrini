-- Sbrini: profilo personale e chat 1 a 1. Da eseguire dopo schema.sql.

-- Profilo: descrizione, fino a 5 foto (la prima fa da avatar), tag dei gusti
alter table public.profiles add column if not exists bio text;
alter table public.profiles add column if not exists photos text[] not null default '{}';
alter table public.profiles add column if not exists tags text[] not null default '{}';
alter table public.profiles drop constraint if exists profiles_photos_max5;
alter table public.profiles add constraint profiles_photos_max5 check (cardinality(photos) <= 5);

-- Foto: ognuno puo cancellare le proprie
drop policy if exists "cancello le mie foto" on storage.objects;
create policy "cancello le mie foto" on storage.objects for delete to authenticated
  using (bucket_id = 'photos' and (storage.foldername(name))[1] = auth.uid()::text);

-- Messaggi privati tra due persone
create table if not exists public.messages (
  id uuid primary key default gen_random_uuid(),
  sender_id uuid not null default auth.uid() references public.profiles (id) on delete cascade,
  recipient_id uuid not null references public.profiles (id) on delete cascade,
  body text not null check (char_length(body) between 1 and 4000),
  created_at timestamptz not null default now(),
  read_at timestamptz,
  check (sender_id <> recipient_id)
);
create index if not exists messages_pair_idx on public.messages (least(sender_id, recipient_id), greatest(sender_id, recipient_id), created_at);
create index if not exists messages_unread_idx on public.messages (recipient_id) where read_at is null;

alter table public.messages enable row level security;

drop policy if exists "leggo i miei messaggi" on public.messages;
create policy "leggo i miei messaggi" on public.messages for select to authenticated
  using (auth.uid() in (sender_id, recipient_id));
drop policy if exists "scrivo a nome mio" on public.messages;
create policy "scrivo a nome mio" on public.messages for insert to authenticated
  with check (sender_id = auth.uid());
drop policy if exists "segno come letti i messaggi ricevuti" on public.messages;
create policy "segno come letti i messaggi ricevuti" on public.messages for update to authenticated
  using (recipient_id = auth.uid()) with check (recipient_id = auth.uid());

grant select, insert on public.messages to authenticated;
grant update (read_at) on public.messages to authenticated;

-- Messaggi in tempo reale
do $$ begin
  alter publication supabase_realtime add table public.messages;
exception when duplicate_object then null; end $$;
