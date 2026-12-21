-- Mijn v2: notities en herinneringen erbij
alter table public.mijn_items drop constraint if exists mijn_items_kind_check;
alter table public.mijn_items add constraint mijn_items_kind_check
  check (kind in ('keuze','optie','aankoop','klus','document','instelling','notitie','herinnering'));
create index if not exists mijn_items_feedtoken on public.mijn_items ((data->>'feedToken')) where kind = 'instelling';
