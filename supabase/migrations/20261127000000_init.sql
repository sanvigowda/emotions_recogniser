-- Face Play: initial schema.
-- Stores accounts, chosen modes and goals, practice scores, stickers and
-- caregiver links. No images, video or raw face measurements are stored:
-- face processing and the neutral baseline stay on the user's device.

-- Profiles ------------------------------------------------------------------

create table public.profiles (
  id           uuid primary key references auth.users (id) on delete cascade,
  display_name text not null default '',
  role         text not null check (role in ('learner', 'caregiver')),
  mode         text check (mode in ('explore', 'steady', 'gentle', 'rebuild')),
  goals        text[] not null default '{}',
  share_code   text unique,
  created_at   timestamptz not null default now()
);

create or replace function public.make_share_code()
returns text
language sql
as $$
  select string_agg(substr('ABCDEFGHJKLMNPQRSTUVWXYZ23456789', 1 + floor(random() * 32)::int, 1), '')
  from generate_series(1, 6);
$$;

-- Create a profile when someone signs up, from the metadata sent by the app.
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer set search_path = public
as $$
declare
  user_role text := coalesce(new.raw_user_meta_data ->> 'role', 'learner');
begin
  if user_role not in ('learner', 'caregiver') then
    user_role := 'learner';
  end if;
  insert into public.profiles (id, display_name, role, share_code)
  values (
    new.id,
    coalesce(new.raw_user_meta_data ->> 'display_name', ''),
    user_role,
    case when user_role = 'learner' then public.make_share_code() end
  );
  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- Caregiver links -----------------------------------------------------------

create table public.caregiver_links (
  caregiver_id uuid not null references public.profiles (id) on delete cascade,
  learner_id   uuid not null references public.profiles (id) on delete cascade,
  created_at   timestamptz not null default now(),
  primary key (caregiver_id, learner_id)
);

-- Used inside RLS policies. security definer avoids recursive policy checks.
create or replace function public.is_caregiver_of(learner uuid)
returns boolean
language sql
stable
security definer set search_path = public
as $$
  select exists (
    select 1 from public.caregiver_links
    where caregiver_id = auth.uid() and learner_id = learner
  );
$$;

create or replace function public.is_learner_of(caregiver uuid)
returns boolean
language sql
stable
security definer set search_path = public
as $$
  select exists (
    select 1 from public.caregiver_links
    where learner_id = auth.uid() and caregiver_id = caregiver
  );
$$;

-- A caregiver links to a learner with the code the learner chose to share.
create or replace function public.link_with_share_code(code text)
returns void
language plpgsql
security definer set search_path = public
as $$
declare
  learner uuid;
begin
  if not exists (select 1 from profiles where id = auth.uid() and role = 'caregiver') then
    raise exception 'Only caregiver accounts can follow a learner';
  end if;
  select id into learner from profiles where share_code = upper(code) and role = 'learner';
  if learner is null then
    raise exception 'No learner found with that code';
  end if;
  insert into caregiver_links (caregiver_id, learner_id)
  values (auth.uid(), learner)
  on conflict do nothing;
end;
$$;

-- Practice and rewards ------------------------------------------------------

create table public.practice_attempts (
  id         uuid primary key default gen_random_uuid(),
  user_id    uuid not null references public.profiles (id) on delete cascade,
  expression text not null check (expression in ('happiness', 'surprise', 'sadness', 'anger', 'fear')),
  mode       text not null check (mode in ('explore', 'steady', 'gentle', 'rebuild')),
  peak_score real not null check (peak_score between 0 and 1),
  success    boolean not null,
  created_at timestamptz not null default now()
);
create index practice_attempts_user_idx on public.practice_attempts (user_id, created_at);

create table public.stickers (
  user_id    uuid not null references public.profiles (id) on delete cascade,
  sticker_id text not null,
  earned_at  timestamptz not null default now(),
  primary key (user_id, sticker_id)
);

-- Table privileges ----------------------------------------------------------
-- Granted explicitly rather than relying on project defaults. Signed-out
-- visitors (anon) get nothing; row level security below narrows what
-- signed-in users can reach.

revoke all on public.profiles, public.caregiver_links, public.practice_attempts, public.stickers
  from anon, authenticated;
grant select on public.profiles to authenticated;
grant select, delete on public.caregiver_links to authenticated;
grant select, insert on public.practice_attempts to authenticated;
grant select, insert on public.stickers to authenticated;

revoke execute on function public.link_with_share_code(text) from public, anon;
grant execute on function public.link_with_share_code(text) to authenticated;
grant execute on function public.is_caregiver_of(uuid), public.is_learner_of(uuid) to authenticated;

-- Row level security --------------------------------------------------------

alter table public.profiles          enable row level security;
alter table public.caregiver_links   enable row level security;
alter table public.practice_attempts enable row level security;
alter table public.stickers          enable row level security;

create policy "read own, followed learners, and my caregivers" on public.profiles
  for select using (id = auth.uid() or public.is_caregiver_of(id) or public.is_learner_of(id));
create policy "update own profile" on public.profiles
  for update using (id = auth.uid()) with check (id = auth.uid());
-- Users may change their name, mode and goals, but not their role or share code.
grant update (display_name, mode, goals) on public.profiles to authenticated;

create policy "see links I am part of" on public.caregiver_links
  for select using (caregiver_id = auth.uid() or learner_id = auth.uid());
create policy "either side can remove a link" on public.caregiver_links
  for delete using (caregiver_id = auth.uid() or learner_id = auth.uid());
-- Links are only created through link_with_share_code().

create policy "read own or followed attempts" on public.practice_attempts
  for select using (user_id = auth.uid() or public.is_caregiver_of(user_id));
create policy "add own attempts" on public.practice_attempts
  for insert with check (user_id = auth.uid());

create policy "read own or followed stickers" on public.stickers
  for select using (user_id = auth.uid() or public.is_caregiver_of(user_id));
create policy "add own stickers" on public.stickers
  for insert with check (user_id = auth.uid());
