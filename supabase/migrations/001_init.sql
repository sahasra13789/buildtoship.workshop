-- ============================================================
-- AgriPulse AI — Production Database Schema & RLS Policies
-- File: supabase/migrations/001_init.sql
-- ============================================================

create extension if not exists "pgcrypto";

-- Enums
do $$ begin
  create type public.user_persona as enum ('smallholder', 'commercial', 'student', 'consultant');
exception when duplicate_object then null; end $$;

do $$ begin
  create type public.advisory_domain as enum (
    'soil_health',
    'crop_recommendation',
    'pest_disease',
    'fertilizer',
    'irrigation',
    'weather_alert',
    'seasonal_plan',
    'assistant_chat'
  );
exception when duplicate_object then null; end $$;

do $$ begin
  create type public.risk_level as enum ('low', 'moderate', 'high', 'critical');
exception when duplicate_object then null; end $$;

-- updated_at trigger helper
create or replace function public.handle_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

-- 1. profiles
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text not null,
  persona public.user_persona not null default 'smallholder',
  organization_name text,
  region text,
  preferred_units text not null default 'metric' check (preferred_units in ('metric', 'imperial')),
  weather_alerts_enabled boolean not null default true,
  email_digest_enabled boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

drop trigger if exists trg_profiles_updated_at on public.profiles;
create trigger trg_profiles_updated_at
  before update on public.profiles
  for each row execute function public.handle_updated_at();

-- Auto-create profile row on Supabase Auth signup
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, full_name, persona, organization_name, region)
  values (
    new.id,
    coalesce(nullif(trim(new.raw_user_meta_data ->> 'full_name'), ''), split_part(new.email, '@', 1)),
    case
      when (new.raw_user_meta_data ->> 'persona') in ('smallholder', 'commercial', 'student', 'consultant')
      then (new.raw_user_meta_data ->> 'persona')::public.user_persona
      else 'smallholder'::public.user_persona
    end,
    nullif(trim(coalesce(new.raw_user_meta_data ->> 'organization_name', '')), ''),
    nullif(trim(coalesce(new.raw_user_meta_data ->> 'region', '')), '')
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- 2. farm_plots
create table if not exists public.farm_plots (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  name text not null,
  location_label text,
  latitude numeric(9,6) check (latitude is null or (latitude between -90 and 90)),
  longitude numeric(9,6) check (longitude is null or (longitude between -180 and 180)),
  area_hectares numeric(10,2) not null check (area_hectares > 0),
  soil_texture text not null default 'loam'
    check (soil_texture in ('clay', 'loam', 'sandy', 'silt', 'peat', 'chalky')),
  irrigation_method text not null default 'drip'
    check (irrigation_method in ('drip', 'sprinkler', 'furrow', 'flood', 'rainfed', 'subsurface')),
  water_availability text not null default 'moderate'
    check (water_availability in ('low', 'moderate', 'high')),
  notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

drop trigger if exists trg_farm_plots_updated_at on public.farm_plots;
create trigger trg_farm_plots_updated_at
  before update on public.farm_plots
  for each row execute function public.handle_updated_at();

-- 3. soil_readings
create table if not exists public.soil_readings (
  id uuid primary key default gen_random_uuid(),
  plot_id uuid not null references public.farm_plots(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  ph numeric(4,2) not null check (ph between 3.0 and 10.5),
  nitrogen_ppm numeric(8,2) check (nitrogen_ppm is null or nitrogen_ppm >= 0),
  phosphorus_ppm numeric(8,2) check (phosphorus_ppm is null or phosphorus_ppm >= 0),
  potassium_ppm numeric(8,2) check (potassium_ppm is null or potassium_ppm >= 0),
  organic_matter_pct numeric(5,2) check (organic_matter_pct is null or (organic_matter_pct between 0 and 100)),
  ec_ds_m numeric(6,2) check (ec_ds_m is null or ec_ds_m >= 0),
  moisture_pct numeric(5,2) check (moisture_pct is null or (moisture_pct between 0 and 100)),
  sampled_at timestamptz not null default now(),
  created_at timestamptz not null default now()
);

-- 4. pest_scans
create table if not exists public.pest_scans (
  id uuid primary key default gen_random_uuid(),
  plot_id uuid references public.farm_plots(id) on delete set null,
  user_id uuid not null references public.profiles(id) on delete cascade,
  storage_path text not null,
  mime_type text not null check (mime_type in ('image/jpeg', 'image/png', 'image/webp')),
  crop_name text,
  symptoms_note text,
  diagnosis_summary text not null,
  confidence numeric(4,3) check (confidence between 0 and 1),
  severity public.risk_level not null default 'moderate',
  ai_payload jsonb not null,
  created_at timestamptz not null default now()
);

-- 5. advisories
create table if not exists public.advisories (
  id uuid primary key default gen_random_uuid(),
  plot_id uuid references public.farm_plots(id) on delete set null,
  user_id uuid not null references public.profiles(id) on delete cascade,
  domain public.advisory_domain not null,
  title text not null,
  severity public.risk_level not null default 'low',
  input_snapshot jsonb not null default '{}'::jsonb,
  ai_output jsonb not null,
  model_used text not null,
  created_at timestamptz not null default now()
);

-- 6. seasonal_plans
create table if not exists public.seasonal_plans (
  id uuid primary key default gen_random_uuid(),
  plot_id uuid references public.farm_plots(id) on delete set null,
  user_id uuid not null references public.profiles(id) on delete cascade,
  crop_name text not null,
  season text not null check (season in ('kharif', 'rabi', 'zaid', 'spring', 'summer', 'autumn', 'winter', 'year_round')),
  sowing_date date not null,
  estimated_harvest_date date,
  completed_tasks jsonb not null default '[]'::jsonb,
  plan_json jsonb not null,
  created_at timestamptz not null default now()
);

-- 7. chat_messages
create table if not exists public.chat_messages (
  id uuid primary key default gen_random_uuid(),
  plot_id uuid references public.farm_plots(id) on delete set null,
  user_id uuid not null references public.profiles(id) on delete cascade,
  session_id uuid not null,
  role text not null check (role in ('user', 'assistant')),
  content text not null,
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

-- Indexes
create index if not exists idx_farm_plots_user on public.farm_plots(user_id);
create index if not exists idx_soil_readings_plot_time on public.soil_readings(plot_id, sampled_at desc);
create index if not exists idx_soil_readings_user on public.soil_readings(user_id);
create index if not exists idx_pest_scans_user_time on public.pest_scans(user_id, created_at desc);
create index if not exists idx_advisories_user_domain on public.advisories(user_id, domain, created_at desc);
create index if not exists idx_seasonal_plans_user on public.seasonal_plans(user_id, created_at desc);
create index if not exists idx_chat_messages_session on public.chat_messages(user_id, session_id, created_at asc);

-- ============================================================
-- Row Level Security (RLS)
-- ============================================================
alter table public.profiles enable row level security;
alter table public.farm_plots enable row level security;
alter table public.soil_readings enable row level security;
alter table public.pest_scans enable row level security;
alter table public.advisories enable row level security;
alter table public.seasonal_plans enable row level security;
alter table public.chat_messages enable row level security;

drop policy if exists "profiles_own" on public.profiles;
create policy "profiles_own" on public.profiles
  for all to authenticated
  using (auth.uid() = id)
  with check (auth.uid() = id);

drop policy if exists "plots_own" on public.farm_plots;
create policy "plots_own" on public.farm_plots
  for all to authenticated
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

drop policy if exists "soil_own" on public.soil_readings;
create policy "soil_own" on public.soil_readings
  for all to authenticated
  using (auth.uid() = user_id)
  with check (
    auth.uid() = user_id
    and exists (
      select 1 from public.farm_plots p
      where p.id = plot_id and p.user_id = auth.uid()
    )
  );

drop policy if exists "pest_scans_own" on public.pest_scans;
create policy "pest_scans_own" on public.pest_scans
  for all to authenticated
  using (auth.uid() = user_id)
  with check (
    auth.uid() = user_id
    and (plot_id is null or exists (
      select 1 from public.farm_plots p
      where p.id = plot_id and p.user_id = auth.uid()
    ))
  );

drop policy if exists "advisories_own" on public.advisories;
create policy "advisories_own" on public.advisories
  for all to authenticated
  using (auth.uid() = user_id)
  with check (
    auth.uid() = user_id
    and (plot_id is null or exists (
      select 1 from public.farm_plots p
      where p.id = plot_id and p.user_id = auth.uid()
    ))
  );

drop policy if exists "plans_own" on public.seasonal_plans;
create policy "plans_own" on public.seasonal_plans
  for all to authenticated
  using (auth.uid() = user_id)
  with check (
    auth.uid() = user_id
    and (plot_id is null or exists (
      select 1 from public.farm_plots p
      where p.id = plot_id and p.user_id = auth.uid()
    ))
  );

drop policy if exists "chat_own" on public.chat_messages;
create policy "chat_own" on public.chat_messages
  for all to authenticated
  using (auth.uid() = user_id)
  with check (
    auth.uid() = user_id
    and (plot_id is null or exists (
      select 1 from public.farm_plots p
      where p.id = plot_id and p.user_id = auth.uid()
    ))
  );

-- ============================================================
-- Private Storage Bucket & RLS for `plant-scans`
-- Path convention: <user_id>/<plot_id_or_general>/<uuid>.<ext>
-- ============================================================
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'plant-scans',
  'plant-scans',
  false,
  8388608, -- 8 MB
  array['image/jpeg', 'image/png', 'image/webp']
)
on conflict (id) do update
  set public = false,
      file_size_limit = 8388608,
      allowed_mime_types = array['image/jpeg', 'image/png', 'image/webp'];

drop policy if exists "plant_scans_select_own" on storage.objects;
create policy "plant_scans_select_own" on storage.objects
  for select to authenticated
  using (
    bucket_id = 'plant-scans'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

drop policy if exists "plant_scans_insert_own" on storage.objects;
create policy "plant_scans_insert_own" on storage.objects
  for insert to authenticated
  with check (
    bucket_id = 'plant-scans'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

drop policy if exists "plant_scans_delete_own" on storage.objects;
create policy "plant_scans_delete_own" on storage.objects
  for delete to authenticated
  using (
    bucket_id = 'plant-scans'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

