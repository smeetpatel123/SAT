-- ============================================================
-- SAT Mastery Platform — Supabase Database Schema
-- Run this in your Supabase SQL Editor
-- ============================================================

-- Enable UUID generation
create extension if not exists "pgcrypto";

-- ============================================================
-- PROFILES TABLE
-- ============================================================
create table if not exists public.profiles (
  id           uuid references auth.users(id) on delete cascade primary key,
  email        text,
  full_name    text,
  subscription_status text not null default 'trial'
    check (subscription_status in ('trial', 'active', 'inactive', 'canceled')),
  trial_ends_at         timestamptz not null default (now() + interval '7 days'),
  stripe_customer_id    text,
  stripe_subscription_id text,
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now()
);

-- Row Level Security for profiles
alter table public.profiles enable row level security;

create policy "Users can view their own profile"
  on public.profiles for select
  using (auth.uid() = id);

create policy "Users can update their own profile"
  on public.profiles for update
  using (auth.uid() = id);

create policy "Users can insert their own profile"
  on public.profiles for insert
  with check (auth.uid() = id);

-- Auto-create profile on signup
create or replace function public.handle_new_user()
returns trigger as $$
begin
  insert into public.profiles (id, email, full_name, subscription_status, trial_ends_at)
  values (
    new.id,
    new.email,
    new.raw_user_meta_data->>'full_name',
    'trial',
    now() + interval '7 days'
  )
  on conflict (id) do nothing;
  return new;
end;
$$ language plpgsql security definer;

create or replace trigger on_auth_user_created
  after insert on auth.users
  for each row execute procedure public.handle_new_user();

-- ============================================================
-- CONCEPT PROGRESS TABLE
-- ============================================================
create table if not exists public.concept_progress (
  id                  uuid default gen_random_uuid() primary key,
  user_id             uuid references auth.users(id) on delete cascade not null,
  concept_id          text not null,
  section_id          text not null,
  status              text not null default 'not_started'
    check (status in ('not_started', 'in_progress', 'mastered')),
  mastery_percentage  integer not null default 0
    check (mastery_percentage >= 0 and mastery_percentage <= 100),
  questions_attempted integer not null default 0,
  questions_correct   integer not null default 0,
  last_session_at     timestamptz,
  created_at          timestamptz not null default now(),
  updated_at          timestamptz not null default now(),
  unique (user_id, concept_id)
);

-- Row Level Security for concept_progress
alter table public.concept_progress enable row level security;

create policy "Users can view their own progress"
  on public.concept_progress for select
  using (auth.uid() = user_id);

create policy "Users can insert their own progress"
  on public.concept_progress for insert
  with check (auth.uid() = user_id);

create policy "Users can update their own progress"
  on public.concept_progress for update
  using (auth.uid() = user_id);

-- Helpful index for faster lookups
create index if not exists concept_progress_user_id_idx
  on public.concept_progress (user_id);

-- ============================================================
-- UPDATED_AT trigger
-- ============================================================
create or replace function public.set_updated_at()
returns trigger as $$
begin
  new.updated_at = now();
  return new;
end;
$$ language plpgsql;

create trigger set_profiles_updated_at
  before update on public.profiles
  for each row execute procedure public.set_updated_at();

create trigger set_concept_progress_updated_at
  before update on public.concept_progress
  for each row execute procedure public.set_updated_at();
