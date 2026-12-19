-- WORLDSTREAM admin access. Apply after 0001_worldstream.sql.
-- Create an auth user first, then grant the first owner role with the SQL in README.
create table if not exists public.user_roles (
  user_id uuid primary key references auth.users(id) on delete cascade,
  role text not null check (role in ('owner','admin','editor','reviewer')),
  created_at timestamptz not null default now()
);
alter table public.user_roles enable row level security;

create or replace function public.is_worldstream_admin()
returns boolean language sql stable security definer
set search_path = public, auth
as $$
  select exists (
    select 1 from public.user_roles
    where user_id = auth.uid() and role in ('owner','admin','editor','reviewer')
  );
$$;
revoke all on function public.is_worldstream_admin() from public;
grant execute on function public.is_worldstream_admin() to authenticated;

create policy "users can read own role" on public.user_roles
  for select to authenticated using (user_id = (select auth.uid()));
-- Role grants are intentionally not available through the client. Manage roles in the SQL editor.

grant select, update on public.channels, public.movies to authenticated;
grant select, update on public.streams, public.movie_availability, public.source_registry to authenticated;
grant select, insert, update, delete on public.user_roles to authenticated;

create policy "admins update channels" on public.channels
  for update to authenticated using (public.is_worldstream_admin())
  with check (public.is_worldstream_admin());
create policy "admins update movies" on public.movies
  for update to authenticated using (public.is_worldstream_admin())
  with check (public.is_worldstream_admin());
create policy "admins read all streams" on public.streams
  for select to authenticated using (public.is_worldstream_admin());
create policy "admins update streams" on public.streams
  for update to authenticated using (public.is_worldstream_admin())
  with check (public.is_worldstream_admin());
create policy "admins read all movie availability" on public.movie_availability
  for select to authenticated using (public.is_worldstream_admin());
create policy "admins update movie availability" on public.movie_availability
  for update to authenticated using (public.is_worldstream_admin())
  with check (public.is_worldstream_admin());
create policy "admins read source registry" on public.source_registry
  for select to authenticated using (public.is_worldstream_admin());
create policy "admins update source registry" on public.source_registry
  for update to authenticated using (public.is_worldstream_admin())
  with check (public.is_worldstream_admin());
