-- Apply once to a dedicated Supabase project.
begin;
create table public.fliply_books (
  owner uuid primary key default auth.uid() references auth.users(id) on delete cascade,
  revision bigint not null default 1 check (revision>0),
  words jsonb not null default '[]'::jsonb check (jsonb_typeof(words)='array')
);
alter table public.fliply_books enable row level security;
revoke all on public.fliply_books from public, anon, authenticated;
grant select, insert, update (revision, words) on public.fliply_books to authenticated;
create policy own_book on public.fliply_books for all to authenticated
using ((select auth.uid()) = owner) with check ((select auth.uid()) = owner);
commit;
