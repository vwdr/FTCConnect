create extension if not exists "pgcrypto";

create table if not exists public.teams (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  team_number text not null,
  description text not null,
  address text not null,
  apply_link text not null,
  lat double precision not null,
  lng double precision not null,
  user_id uuid not null references auth.users(id) on delete cascade,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.teams
  add column if not exists team_number text;

create index if not exists teams_user_id_idx on public.teams(user_id);

alter table public.teams enable row level security;

drop policy if exists "Teams are viewable by everyone" on public.teams;
drop policy if exists "Users can insert their own teams" on public.teams;
drop policy if exists "Users can update their own teams" on public.teams;
drop policy if exists "Users can delete their own teams" on public.teams;

create policy "Teams are viewable by everyone"
  on public.teams for select
  using (true);

create policy "Users can insert their own teams"
  on public.teams for insert
  with check (auth.uid() = user_id);

create policy "Users can update their own teams"
  on public.teams for update
  using (auth.uid() = user_id);

create policy "Users can delete their own teams"
  on public.teams for delete
  using (auth.uid() = user_id);

create or replace function public.set_updated_at()
returns trigger as $$
begin
  new.updated_at = now();
  return new;
end;
$$ language plpgsql;

drop trigger if exists set_teams_updated_at on public.teams;
create trigger set_teams_updated_at
before update on public.teams
for each row execute function public.set_updated_at();

-- Seeded (unclaimed) team listings have no owner. RLS still blocks edits/deletes
-- on them because auth.uid() = null is never true.
alter table public.teams
  alter column user_id drop not null;

create unique index if not exists teams_seeded_team_number_idx
  on public.teams(team_number)
  where user_id is null;


-- Optional, team-managed public profile information.
-- A profile is visible to the public only after an administrator verifies it.
create table if not exists public.team_profiles (
  team_number text primary key,
  team_name text not null,
  claimed_by uuid not null references auth.users(id) on delete cascade,
  verification_status text not null default 'pending'
    check (verification_status in ('pending', 'verified', 'rejected')),
  representative_attestation boolean not null default false,
  public_email text,
  contact_form_url text,
  website_url text,
  instagram_url text,
  facebook_url text,
  youtube_url text,
  discord_url text,
  github_url text,
  cad_url text,
  recruitment_status text not null default 'not_listed'
    check (recruitment_status in ('not_listed', 'accepting', 'not_accepting', 'ask_first')),
  seeking_mentors boolean not null default false,
  seeking_sponsors boolean not null default false,
  open_to_collaboration boolean not null default false,
  public_description text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  verified_at timestamptz
);

-- Extend verified profiles with actionable, structured opportunity information.
-- These ADD COLUMN statements are safe to run against an existing project.
alter table public.team_profiles
  add column if not exists recruitment_details text,
  add column if not exists mentor_skills text[] not null default '{}',
  add column if not exists mentor_details text,
  add column if not exists sponsor_needs text[] not null default '{}',
  add column if not exists sponsor_details text,
  add column if not exists collaboration_interests text[] not null default '{}',
  add column if not exists collaboration_details text,
  add column if not exists team_offers text[] not null default '{}';

create index if not exists team_profiles_verification_status_idx
  on public.team_profiles(verification_status);

alter table public.team_profiles enable row level security;

drop policy if exists "Verified profiles and owners can view team profiles" on public.team_profiles;
drop policy if exists "Authorized representatives can submit team profiles" on public.team_profiles;
drop policy if exists "Representatives can edit pending team profiles" on public.team_profiles;
drop policy if exists "Representatives can resubmit team profiles for review" on public.team_profiles;

create policy "Verified profiles and owners can view team profiles"
  on public.team_profiles for select
  using (verification_status = 'verified' or auth.uid() = claimed_by);

create policy "Authorized representatives can submit team profiles"
  on public.team_profiles for insert to authenticated
  with check (
    auth.uid() = claimed_by
    and verification_status = 'pending'
    and representative_attestation = true
  );

create policy "Representatives can resubmit team profiles for review"
  on public.team_profiles for update to authenticated
  using (auth.uid() = claimed_by and verification_status in ('pending', 'verified'))
  with check (
    auth.uid() = claimed_by
    and verification_status = 'pending'
    and representative_attestation = true
  );

drop trigger if exists set_team_profiles_updated_at on public.team_profiles;
create trigger set_team_profiles_updated_at
before update on public.team_profiles
for each row execute function public.set_updated_at();

-- Manual verification: review a claim in Supabase, then set verification_status='verified'
-- and verified_at=now() only after confirming the representative's authority.
