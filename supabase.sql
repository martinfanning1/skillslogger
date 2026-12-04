create table if not exists public.skill_assessments (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  player_name text not null,
  code text not null default 'hurling',
  skill_id text not null,
  scores jsonb not null,
  total_points integer not null,
  max_points integer not null default 2,
  updated_at timestamptz not null default now(),
  revision integer not null default 1
);

alter table public.skill_assessments
  add column if not exists code text not null default 'hurling';
alter table public.skill_assessments
  add column if not exists updated_at timestamptz not null default now();
alter table public.skill_assessments
  add column if not exists revision integer not null default 1 check (revision > 0);

alter table public.skill_assessments
  drop constraint if exists skill_assessments_skill_id_check;
alter table public.skill_assessments
  drop constraint if exists skill_assessments_scores_check;
alter table public.skill_assessments
  drop constraint if exists skill_assessments_total_points_check;
alter table public.skill_assessments
  drop constraint if exists skill_assessments_max_points_check;
alter table public.skill_assessments
  drop constraint if exists skill_assessments_check;
alter table public.skill_assessments
  drop constraint if exists skill_assessments_check1;
alter table public.skill_assessments
  drop constraint if exists skill_assessments_code_check;
alter table public.skill_assessments
  drop constraint if exists skill_assessments_score_range_check;
alter table public.skill_assessments
  drop constraint if exists skill_assessments_skill_shape_check;

alter table public.skill_assessments
  add constraint skill_assessments_code_check
  check (code in ('hurling', 'football'));
alter table public.skill_assessments
  add constraint skill_assessments_score_range_check
  check (total_points between 0 and max_points);
alter table public.skill_assessments
  add constraint skill_assessments_skill_shape_check
  check (
    (
      code = 'hurling' and max_points = 2 and
      (
        (skill_id = 'dribble' and jsonb_typeof(scores) = 'object'
          and scores ? 'dribble_out' and scores ? 'dribble_back'
          and scores - 'dribble_out' - 'dribble_back' = '{}'::jsonb)
        or (skill_id in ('ground_strike', 'chest_catch') and jsonb_typeof(scores) = 'object'
          and scores ? 'attempt_1' and scores ? 'attempt_2'
          and scores - 'attempt_1' - 'attempt_2' = '{}'::jsonb)
      )
    )
    or (
      code = 'football' and skill_id in ('football_punt_kick', 'football_body_catch', 'football_hand_pass')
      and max_points = 6 and jsonb_typeof(scores) = 'object'
      and scores ? 'attempt_1' and scores ? 'attempt_2' and scores ? 'attempt_3'
      and scores ? 'attempt_4' and scores ? 'attempt_5' and scores ? 'attempt_6'
      and scores - 'attempt_1' - 'attempt_2' - 'attempt_3'
        - 'attempt_4' - 'attempt_5' - 'attempt_6' = '{}'::jsonb
    )
  );

alter table public.skill_assessments enable row level security;

drop policy if exists "Signed-in assessors can view assessments" on public.skill_assessments;
create policy "Signed-in assessors can view assessments"
  on public.skill_assessments for select to authenticated
  using (true);

drop policy if exists "Signed-in assessors can add assessments" on public.skill_assessments;
create policy "Signed-in assessors can add assessments"
  on public.skill_assessments for insert to authenticated
  with check (true);

drop policy if exists "Signed-in assessors can update assessments" on public.skill_assessments;
create policy "Signed-in assessors can update assessments"
  on public.skill_assessments for update to authenticated
  using (true)
  with check (true);

grant select, insert on public.skill_assessments to authenticated;
grant update (player_name, code, skill_id, scores, total_points, max_points)
  on public.skill_assessments to authenticated;

create table if not exists public.skill_assessment_edits (
  id uuid primary key default gen_random_uuid(),
  assessment_id uuid not null references public.skill_assessments(id) on delete cascade,
  changed_at timestamptz not null default now(),
  changed_by uuid references auth.users(id) on delete set null,
  changed_by_email text,
  previous_player_name text not null,
  previous_code text not null default 'hurling',
  previous_skill_id text not null,
  previous_scores jsonb not null,
  previous_total_points integer not null,
  previous_max_points integer not null,
  new_player_name text not null,
  new_code text not null default 'hurling',
  new_skill_id text not null,
  new_scores jsonb not null,
  new_total_points integer not null,
  new_max_points integer not null
);

alter table public.skill_assessment_edits
  add column if not exists previous_code text not null default 'hurling';
alter table public.skill_assessment_edits
  add column if not exists new_code text not null default 'hurling';

alter table public.skill_assessment_edits enable row level security;

drop policy if exists "Signed-in assessors can view assessment edit history" on public.skill_assessment_edits;
create policy "Signed-in assessors can view assessment edit history"
  on public.skill_assessment_edits for select to authenticated
  using (true);

grant select on public.skill_assessment_edits to authenticated;

create table if not exists public.players (
  name text primary key,
  active boolean not null default true,
  created_at timestamptz not null default now()
);

alter table public.players enable row level security;

drop policy if exists "Signed-in assessors can view players" on public.players;
create policy "Signed-in assessors can view players"
  on public.players for select to authenticated
  using (true);

grant select on public.players to authenticated;

create table if not exists public.skill_logger_admins (
  user_id uuid primary key references auth.users(id) on delete cascade,
  created_at timestamptz not null default now()
);

alter table public.skill_logger_admins enable row level security;

drop policy if exists "Users can view their own admin status" on public.skill_logger_admins;
create policy "Users can view their own admin status"
  on public.skill_logger_admins for select to authenticated
  using (user_id = auth.uid());

revoke all on public.skill_logger_admins from public, anon, authenticated;
grant select on public.skill_logger_admins to authenticated;

create or replace function public.clear_skill_assessments()
returns integer
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  deleted_count integer;
begin
  if auth.uid() is null or not exists (
    select 1
    from public.skill_logger_admins
    where user_id = auth.uid()
  ) then
    raise exception 'Administrator access is required to clear assessments.';
  end if;

  delete from public.skill_assessments;
  get diagnostics deleted_count = row_count;
  return deleted_count;
end;
$$;

revoke all on function public.clear_skill_assessments() from public, anon, authenticated;
grant execute on function public.clear_skill_assessments() to authenticated;

create or replace function public.set_skill_assessment_updated_at()
returns trigger
language plpgsql
set search_path = public, pg_temp
as $$
begin
  if row(old.player_name, old.code, old.skill_id, old.scores, old.total_points, old.max_points)
     is distinct from
     row(new.player_name, new.code, new.skill_id, new.scores, new.total_points, new.max_points) then
    new.updated_at := now();
    new.revision := old.revision + 1;
  else
    new.updated_at := old.updated_at;
    new.revision := old.revision;
  end if;
  return new;
end;
$$;

create or replace function public.validate_skill_assessment_scores()
returns trigger
language plpgsql
set search_path = public, pg_temp
as $$
declare
  score record;
  calculated_total integer := 0;
begin
  for score in select value from jsonb_each_text(new.scores) loop
    if score.value not in ('0', '1') then
      raise exception 'Each assessment attempt must be scored 0 or 1.';
    end if;
    calculated_total := calculated_total + score.value::integer;
  end loop;

  if calculated_total <> new.total_points then
    raise exception 'The assessment total must match the attempt scores.';
  end if;
  return new;
end;
$$;

create or replace function public.audit_skill_assessment_change()
returns trigger
language plpgsql
security definer
set search_path = public, pg_temp
as $$
begin
  insert into public.skill_assessment_edits (
    assessment_id,
    changed_by,
    changed_by_email,
    previous_player_name,
    previous_code,
    previous_skill_id,
    previous_scores,
    previous_total_points,
    previous_max_points,
    new_player_name,
    new_code,
    new_skill_id,
    new_scores,
    new_total_points,
    new_max_points
  ) values (
    old.id,
    auth.uid(),
    auth.jwt() ->> 'email',
    old.player_name,
    old.code,
    old.skill_id,
    old.scores,
    old.total_points,
    old.max_points,
    new.player_name,
    new.code,
    new.skill_id,
    new.scores,
    new.total_points,
    new.max_points
  );
  return new;
end;
$$;

drop trigger if exists set_skill_assessment_updated_at on public.skill_assessments;
create trigger set_skill_assessment_updated_at
  before update on public.skill_assessments
  for each row execute function public.set_skill_assessment_updated_at();

drop trigger if exists validate_skill_assessment_scores on public.skill_assessments;
create trigger validate_skill_assessment_scores
  before insert or update on public.skill_assessments
  for each row execute function public.validate_skill_assessment_scores();

drop trigger if exists audit_skill_assessment_change on public.skill_assessments;
create trigger audit_skill_assessment_change
  after update on public.skill_assessments
  for each row
  when (
    old.player_name is distinct from new.player_name
    or old.code is distinct from new.code
    or old.skill_id is distinct from new.skill_id
    or old.scores is distinct from new.scores
    or old.total_points is distinct from new.total_points
    or old.max_points is distinct from new.max_points
  )
  execute function public.audit_skill_assessment_change();
