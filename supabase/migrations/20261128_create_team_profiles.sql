-- FTCConnect: verified, team-managed public profiles.
-- Public visibility is limited to profiles that have been manually verified.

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
