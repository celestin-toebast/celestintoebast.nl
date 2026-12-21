-- Mijn (celestintoebast.nl): eigen gegevens. Alleen de eigenaar ziet en wijzigt zijn rijen.
create table if not exists public.mijn_items (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  kind text not null check (kind in ('keuze','optie','aankoop','klus','document','instelling')),
  data jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists mijn_items_user_kind on public.mijn_items (user_id, kind);
alter table public.mijn_items enable row level security;
drop policy if exists "mijn lezen" on public.mijn_items;
drop policy if exists "mijn toevoegen" on public.mijn_items;
drop policy if exists "mijn wijzigen" on public.mijn_items;
drop policy if exists "mijn wissen" on public.mijn_items;
create policy "mijn lezen" on public.mijn_items for select to authenticated using (user_id = auth.uid());
create policy "mijn toevoegen" on public.mijn_items for insert to authenticated with check (user_id = auth.uid());
create policy "mijn wijzigen" on public.mijn_items for update to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy "mijn wissen" on public.mijn_items for delete to authenticated using (user_id = auth.uid());
revoke all on public.mijn_items from anon, authenticated;
grant select, insert, update, delete on public.mijn_items to authenticated;

-- Privé bestandsopslag: elk bestand staat in een map met de eigen user-id.
insert into storage.buckets (id, name, public, file_size_limit)
values ('mijn-docs', 'mijn-docs', false, 52428800)
on conflict (id) do nothing;
drop policy if exists "mijn docs lezen" on storage.objects;
drop policy if exists "mijn docs uploaden" on storage.objects;
drop policy if exists "mijn docs wissen" on storage.objects;
create policy "mijn docs lezen" on storage.objects for select to authenticated
  using (bucket_id = 'mijn-docs' and (storage.foldername(name))[1] = auth.uid()::text);
create policy "mijn docs uploaden" on storage.objects for insert to authenticated
  with check (bucket_id = 'mijn-docs' and (storage.foldername(name))[1] = auth.uid()::text);
create policy "mijn docs wissen" on storage.objects for delete to authenticated
  using (bucket_id = 'mijn-docs' and (storage.foldername(name))[1] = auth.uid()::text);
