-- Apply once after the three base migrations. Keep the statements in one transaction.
create schema if not exists fliply_private;
revoke all on schema fliply_private from public, anon, authenticated;

create table public.fliply_history (
  id bigint generated always as identity primary key,
  owner uuid not null references auth.users(id) on delete cascade,
  saved_at timestamptz not null default clock_timestamp(),
  word_count integer generated always as (jsonb_array_length(words)) stored,
  words jsonb not null
);
create index fliply_history_owner_id on public.fliply_history(owner,id desc);
alter table public.fliply_history enable row level security;
revoke all on public.fliply_history from public, anon, authenticated;
grant select on public.fliply_history to authenticated;
create policy read_own_history on public.fliply_history for select to authenticated
using ((select auth.uid()) = owner);

-- This function runs only as a database trigger, never via the Data API.
create function fliply_private.record_book() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if tg_op = 'UPDATE' then
    if old.words = new.words then return new; end if;
  end if;
  insert into public.fliply_history(owner,words) values(new.owner,new.words);
  -- Most recent 20 revisions plus the last revision of each of 30 active UTC days.
  with ranked as (
    select id, row_number() over(order by id desc) as recent,
      dense_rank() over(order by (saved_at at time zone 'UTC')::date desc) as day_rank,
      row_number() over(partition by (saved_at at time zone 'UTC')::date order by id desc) as daily
    from public.fliply_history where owner=new.owner
  )
  delete from public.fliply_history h using ranked r
    where h.owner=new.owner and h.id=r.id and r.recent>20 and (r.day_rank>30 or r.daily>1);
  return new;
end $$;
revoke all on function fliply_private.record_book() from public,anon,authenticated;
create trigger fliply_record_book after insert or update of words on public.fliply_books
for each row execute function fliply_private.record_book();

-- Seed the current dictionary without rewriting any user data.
insert into public.fliply_history(owner,words) select owner,words from public.fliply_books;

-- Protect immutable photo objects even when an older offline client reconnects.
-- No automated remote deletion. Orphans can be audited separately before cleanup.
drop policy if exists fliply_photo_remove on storage.objects;
