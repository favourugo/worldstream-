-- WORLDSTREAM initial schema. Apply with Supabase CLI: supabase db push
create extension if not exists pgcrypto;

create table if not exists public.countries (
  code text primary key check (length(code)=2), name text not null, flag_emoji text,
  region text, languages text[] not null default '{}', is_active boolean not null default true,
  created_at timestamptz not null default now()
);
create table if not exists public.genres (
  id uuid primary key default gen_random_uuid(), name text not null unique,
  kind text not null check (kind in ('movie','channel','both'))
);
create table if not exists public.channels (
  id text primary key, name text not null, alt_names text[] not null default '{}',
  country text not null, country_code text references public.countries(code),
  category text, language text, logo_url text, website_url text, description text,
  rights_status text not null default 'unreviewed' check (rights_status in ('unreviewed','pending','approved','rejected','expired')),
  is_active boolean not null default true, source_name text, source_record jsonb,
  created_at timestamptz not null default now(), updated_at timestamptz not null default now()
);
create index if not exists channels_country_idx on public.channels(country_code);
create index if not exists channels_category_idx on public.channels(category);
create table if not exists public.streams (
  id uuid primary key default gen_random_uuid(), channel_id text not null references public.channels(id) on delete cascade,
  stream_url text not null, format text not null default 'hls', quality text, referrer text,
  geo_allow text[] not null default '{}', geo_deny text[] not null default '{}',
  rights_status text not null default 'unreviewed' check (rights_status in ('unreviewed','pending','approved','rejected','expired')),
  verified_at timestamptz, last_checked_at timestamptz, health_status text not null default 'unknown',
  is_enabled boolean not null default false, source_name text, created_at timestamptz not null default now(),
  unique(channel_id,stream_url)
);
create table if not exists public.programmes (
  id uuid primary key default gen_random_uuid(), channel_id text not null references public.channels(id) on delete cascade,
  title text not null, description text, starts_at timestamptz not null, ends_at timestamptz not null,
  category text, source_name text, created_at timestamptz not null default now(), check(ends_at>starts_at)
);
create index if not exists programmes_channel_time_idx on public.programmes(channel_id,starts_at);
create table if not exists public.movies (
  id text primary key, title text not null, original_title text, overview text,
  release_date date, release_year integer, runtime_minutes integer, country text,
  original_language text, genres text[] not null default '{}', poster_path text, backdrop_path text,
  tmdb_id bigint unique, source_name text, is_active boolean not null default true,
  availability_status text not null default 'metadata_only' check (availability_status in ('metadata_only','free_verified','geo_restricted','unavailable','rights_pending')),
  rights_status text not null default 'unreviewed' check (rights_status in ('unreviewed','pending','approved','rejected','expired')),
  created_at timestamptz not null default now(), updated_at timestamptz not null default now()
);
create index if not exists movies_release_year_idx on public.movies(release_year desc);
create index if not exists movies_genres_idx on public.movies using gin(genres);
create table if not exists public.movie_availability (
  id uuid primary key default gen_random_uuid(), movie_id text not null references public.movies(id) on delete cascade,
  provider_name text not null, watch_url text, countries text[] not null default '{}',
  access_type text not null check(access_type in ('free','free_with_ads','public_domain','library','other')),
  rights_status text not null default 'unreviewed' check(rights_status in ('unreviewed','pending','approved','rejected','expired')),
  verified_at timestamptz, expires_at timestamptz, notes text, created_at timestamptz not null default now()
);
create table if not exists public.source_registry (
  id uuid primary key default gen_random_uuid(), name text not null, source_type text not null,
  source_url text not null, terms_url text, attribution_text text,
  commercial_use_allowed boolean not null default false, redistribution_allowed boolean not null default false,
  review_status text not null default 'pending' check(review_status in ('pending','approved','rejected','expired')),
  reviewed_by text, reviewed_at timestamptz, notes text, created_at timestamptz not null default now()
);
create table if not exists public.watchlists (
  id uuid primary key default gen_random_uuid(), user_id uuid not null references auth.users(id) on delete cascade,
  item_type text not null check(item_type in ('movie','channel')), item_id text not null,
  created_at timestamptz not null default now(), unique(user_id,item_type,item_id)
);
create table if not exists public.viewing_history (
  id uuid primary key default gen_random_uuid(), user_id uuid not null references auth.users(id) on delete cascade,
  item_type text not null check(item_type in ('movie','channel')), item_id text not null,
  progress_seconds integer not null default 0, completed boolean not null default false,
  last_watched_at timestamptz not null default now(), unique(user_id,item_type,item_id)
);
create table if not exists public.ad_preferences (
  user_id uuid primary key references auth.users(id) on delete cascade,
  consent_status text not null default 'unknown' check(consent_status in ('unknown','accepted','rejected','withdrawn')),
  consent_region text, updated_at timestamptz not null default now()
);

-- Public catalogue reads. No public access to raw streams unless approved and enabled.
alter table public.countries enable row level security;
alter table public.genres enable row level security;
alter table public.channels enable row level security;
alter table public.streams enable row level security;
alter table public.programmes enable row level security;
alter table public.movies enable row level security;
alter table public.movie_availability enable row level security;
alter table public.source_registry enable row level security;
alter table public.watchlists enable row level security;
alter table public.viewing_history enable row level security;
alter table public.ad_preferences enable row level security;

create policy "public read active countries" on public.countries for select using(is_active);
create policy "public read genres" on public.genres for select using(true);
create policy "public read active channels" on public.channels for select using(is_active);
create policy "public read active movies" on public.movies for select using(is_active);
create policy "public read approved enabled streams" on public.streams for select using(is_enabled and rights_status='approved');
create policy "public read programmes" on public.programmes for select using(ends_at>now());
create policy "public read approved availability" on public.movie_availability for select using(rights_status='approved' and (expires_at is null or expires_at>now()));
create policy "users manage own watchlist" on public.watchlists for all to authenticated using((select auth.uid())=user_id) with check((select auth.uid())=user_id);
create policy "users manage own history" on public.viewing_history for all to authenticated using((select auth.uid())=user_id) with check((select auth.uid())=user_id);
create policy "users manage own ad preferences" on public.ad_preferences for all to authenticated using((select auth.uid())=user_id) with check((select auth.uid())=user_id);

-- Do not grant public read access to source_registry or stream URLs that failed rights review.
grant select on public.countries, public.genres, public.channels, public.movies, public.programmes, public.movie_availability to anon, authenticated;
grant select on public.streams to anon, authenticated;
grant select, insert, update, delete on public.watchlists, public.viewing_history, public.ad_preferences to authenticated;

insert into public.genres(name,kind) values
('Action','movie'),('Adventure','movie'),('Animation','movie'),('Comedy','movie'),('Crime','movie'),('Documentary','both'),('Drama','movie'),('Family','movie'),('Fantasy','movie'),('Horror','movie'),('Music','both'),('News','channel'),('Romance','movie'),('Sci-Fi','movie'),('Sports','channel'),('Thriller','movie')
on conflict(name) do nothing;
