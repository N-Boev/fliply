create table public.fliply_templates (
 owner uuid not null default auth.uid() references auth.users(id) on delete cascade,
 id uuid not null, title text not null check(length(title) between 1 and 60),
 color text not null check(color ~ '^#[a-fA-F0-9]{6}$'),
 picture text not null check(length(picture)<600000 and picture like 'data:image/jpeg;base64,%'),
 created_at timestamptz not null default now(), primary key(owner,id)
);
alter table public.fliply_templates enable row level security;
revoke all on public.fliply_templates from public,anon,authenticated;
grant select,insert on public.fliply_templates to authenticated;
create policy personal_templates on public.fliply_templates for all to authenticated using ((select auth.uid())=owner) with check ((select auth.uid())=owner);
alter table public.fliply_templates add column rarity smallint not null default 0 check(rarity between 0 and 3);
