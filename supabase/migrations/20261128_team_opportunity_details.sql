-- FTCConnect: detailed team opportunity fields
-- Safe to run once or repeatedly in the Supabase SQL Editor.
alter table public.team_profiles
  add column if not exists recruitment_details text,
  add column if not exists mentor_skills text[] not null default '{}',
  add column if not exists mentor_details text,
  add column if not exists sponsor_needs text[] not null default '{}',
  add column if not exists sponsor_details text,
  add column if not exists collaboration_interests text[] not null default '{}',
  add column if not exists collaboration_details text,
  add column if not exists team_offers text[] not null default '{}';

comment on column public.team_profiles.mentor_skills is
  'Team-published skills areas where adult mentors are requested.';
comment on column public.team_profiles.sponsor_needs is
  'Team-published categories of support the team is seeking.';
comment on column public.team_profiles.collaboration_interests is
  'Team-published types of collaboration the team is open to.';
comment on column public.team_profiles.team_offers is
  'Team-published resources or activities the team can offer others.';
