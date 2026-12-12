-- OG FITNESS - full Supabase snapshot for a NEW project.
-- Includes base tables, secure functions, and all migrations in one transaction.
-- Existing projects: apply only unapplied files in supabase/migrations.
-- Do not run this full snapshot to upgrade an existing database.
-- Includes deleting old time records before restoring the new time-only punch flow.

begin;

-- OG FITNESS - SCHEMA COMPLETO SUPABASE
-- ==============================================================================

-- 1. Tabela de Colaboradores / Professores (com Usuário e PIN de 6 dígitos)
create table if not exists public.staff (
  id text primary key,
  name text not null,
  username text unique,
  pin text,
  role text not null default 'Professor' check (role = 'Professor'),
  email text,
  phone text,
  color text not null default '#10B981',
  active boolean not null default true,
  scheduled_shift text not null default '',
  created_at timestamptz not null default now()
);

-- Garantir colunas e restrições para bancos já criados anteriormente
alter table public.staff add column if not exists username text;
alter table public.staff add column if not exists pin text;
alter table public.staff drop constraint if exists staff_role_check;
alter table public.staff add constraint staff_role_check check (role = 'Professor');
create unique index if not exists staff_username_idx
  on public.staff (lower(trim(username)))
  where username is not null;

-- 2. Perfis de Usuários do Supabase Auth (máximo 2 Gestores)
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  role text not null default 'professor' check (role in ('manager', 'professor')),
  staff_id text references public.staff(id) on delete set null,
  created_at timestamptz not null default now()
);

create unique index if not exists profiles_one_user_per_staff_idx
  on public.profiles (staff_id)
  where staff_id is not null and role = 'professor';

-- 3. Tabela de Valor por Hora de cada Professor (Staff Payroll)
create table if not exists public.staff_payroll (
  staff_id text primary key references public.staff(id) on delete cascade,
  hourly_rate numeric(10, 2) not null check (hourly_rate > 0),
  updated_at timestamptz not null default now()
);

-- 4. Tabela de Batidas de Ponto Eletrônico (Apenas Entrada e Saída)
create table if not exists public.time_records (
  id text primary key,
  staff_id text not null,
  staff_name text not null,
  staff_role text not null,
  date date not null,
  time text not null,
  timestamp bigint not null,
  type text not null check (type in ('ENTRADA', 'SAIDA')),
  location text not null,
  notes text,
  code text not null,
  created_at timestamptz not null default now()
);

-- Garantir restrição estrita de batidas (somente ENTRADA e SAIDA) para bancos existentes
alter table public.time_records drop constraint if exists time_records_type_check;
alter table public.time_records add constraint time_records_type_check check (type in ('ENTRADA', 'SAIDA'));

-- Preserve the employee ID on historical punches after personnel deletion.
alter table public.time_records drop constraint if exists time_records_staff_id_fkey;

create index if not exists time_records_staff_date_idx
  on public.time_records (staff_id, date, timestamp);

-- 5. Feriados e Datas com Adicional de 100% (2x Dobrado)
create table if not exists public.holidays (
  date date primary key,
  name text not null check (length(trim(name)) > 0),
  created_at timestamptz not null default now()
);

-- 6. Configurações da Aplicação
create table if not exists public.app_config (
  key text primary key,
  value jsonb not null default 'false'::jsonb,
  updated_at timestamptz not null default now()
);

-- Secure base functions and policies. All protected manager actions require MFA (aal2).
create or replace function public.is_manager()
returns boolean
language sql stable security definer set search_path = ''
as $$
  select coalesce(auth.jwt() ->> 'aal' = 'aal2', false)
    and exists (
      select 1 from public.profiles
      where id = auth.uid() and role = 'manager'
    );
$$;
revoke all on function public.is_manager() from public;
grant execute on function public.is_manager() to anon, authenticated;

create or replace function public.limit_manager_accounts()
returns trigger
language plpgsql security definer set search_path = ''
as $$
declare
  v_manager_count integer;
begin
  if new.role <> 'manager' then return new; end if;
  if tg_op = 'INSERT' then
    perform pg_catalog.pg_advisory_xact_lock(732010);
  elsif old.role is distinct from new.role then
    perform pg_catalog.pg_advisory_xact_lock(732010);
  else
    return new;
  end if;
  select count(*) into v_manager_count from public.profiles where role = 'manager';
  if v_manager_count >= 2 then
    raise exception 'The system allows at most two managers.';
  end if;
  return new;
end;
$$;
drop trigger if exists enforce_two_managers on public.profiles;
create trigger enforce_two_managers
  before insert or update of role on public.profiles
  for each row execute function public.limit_manager_accounts();

create or replace function public.create_profile_for_new_user()
returns trigger
language plpgsql security definer set search_path = ''
as $$
begin
  insert into public.profiles (id) values (new.id)
  on conflict (id) do nothing;
  return new;
end;
$$;
revoke all on function public.create_profile_for_new_user() from public;
drop trigger if exists create_profile_after_signup on auth.users;
create trigger create_profile_after_signup
  after insert on auth.users
  for each row execute function public.create_profile_for_new_user();

-- Retained as disabled compatibility stubs; the timekeeping API is revoked below.
create or replace function public.verify_staff_login(p_username text, p_pin text)
returns jsonb
language sql security definer set search_path = ''
as $$ select jsonb_build_object('success', false); $$;

create or replace function public.register_time_punch(
  p_staff_id text, p_type text, p_location text, p_notes text default null
)
returns setof public.time_records
language plpgsql security definer set search_path = ''
as $$
begin
  raise exception 'Timekeeping has been disabled.';
end;
$$;

create or replace function public.link_staff_account(p_email text, p_staff_id text)
returns void
language plpgsql security definer set search_path = ''
as $$
declare
  v_user_id uuid;
begin
  if not public.is_manager() then
    raise exception 'MFA-verified manager access is required.';
  end if;
  select id into v_user_id from auth.users
    where lower(email) = lower(trim(p_email)) limit 1;
  if v_user_id is null then raise exception 'No account exists for this email.'; end if;
  update public.profiles set staff_id = p_staff_id
    where id = v_user_id and role = 'professor';
  if not found then raise exception 'The account is not a professor profile.'; end if;
end;
$$;
revoke all on function public.link_staff_account(text, text) from public;
grant execute on function public.link_staff_account(text, text) to authenticated;

alter table public.staff enable row level security;
alter table public.profiles enable row level security;
alter table public.staff_payroll enable row level security;
alter table public.time_records enable row level security;
alter table public.holidays enable row level security;
alter table public.app_config enable row level security;

revoke all on public.profiles from public, anon, authenticated;
grant select on public.profiles to authenticated;
drop policy if exists "Users read own profile and managers read all" on public.profiles;
create policy "Users read own profile and managers read all" on public.profiles
  for select to authenticated using (id = auth.uid() or public.is_manager());

revoke all on public.app_config from public, anon, authenticated;
grant select, insert, update on public.app_config to authenticated;
drop policy if exists "Only managers manage app config" on public.app_config;
create policy "Only managers manage app config" on public.app_config
  for all to authenticated using (public.is_manager()) with check (public.is_manager());

-- Included migration: 202611250001_share_occupancy_and_punches.sql
create table if not exists public.occupancy_counts (
  date date not null,
  time_slot text not null check (time_slot ~ '^([01][0-9]|2[0-3]):[0-5][0-9]$'),
  payload jsonb not null,
  primary key (date, time_slot)
);

create table if not exists public.staff_device_sessions (
  token_hash text primary key,
  staff_id text not null references public.staff(id) on delete cascade,
  expires_at timestamptz not null
);

alter table public.occupancy_counts enable row level security;
alter table public.staff_device_sessions enable row level security;
revoke all on public.occupancy_counts, public.staff_device_sessions from public, anon, authenticated;
grant select, insert on public.occupancy_counts to authenticated;
drop policy if exists "Managers import local counts" on public.occupancy_counts;
drop policy if exists "Managers read counts" on public.occupancy_counts;
create policy "Managers import local counts" on public.occupancy_counts
  for insert to authenticated with check (public.is_manager());
create policy "Managers read counts" on public.occupancy_counts
  for select to authenticated using (public.is_manager());

create or replace function public.start_staff_device_session(p_username text, p_pin text)
returns jsonb
language plpgsql security definer set search_path = ''
as $$
declare
  v_result jsonb := public.verify_staff_login(p_username, p_pin);
  v_token text;
begin
  if v_result->>'success' = 'true' then
    v_token := gen_random_uuid()::text || gen_random_uuid()::text;
    delete from public.staff_device_sessions where expires_at <= now();
    insert into public.staff_device_sessions (token_hash, staff_id, expires_at)
    values (encode(sha256(convert_to(v_token, 'UTF8')), 'hex'),
      v_result #>> '{staff,id}', now() + interval '12 hours');
    return v_result || jsonb_build_object('token', v_token);
  end if;
  return v_result;
end;
$$;

create or replace function public.device_staff_id(p_token text)
returns text
language sql stable security definer set search_path = ''
as $$
  select s.id from public.staff_device_sessions d
  join public.staff s on s.id = d.staff_id
  where d.token_hash = encode(sha256(convert_to(p_token, 'UTF8')), 'hex')
    and d.expires_at > now() and s.active;
$$;

create or replace function public.read_shared_occupancy(p_token text default null)
returns table (payload jsonb)
language plpgsql stable security definer set search_path = ''
as $$
begin
  if not public.is_manager() and public.device_staff_id(p_token) is null
    and not exists (select 1 from public.profiles p join public.staff s on s.id = p.staff_id
      where p.id = auth.uid() and s.active) then
    raise exception 'Acesso expirado. Entre novamente.';
  end if;
  return query select c.payload from public.occupancy_counts c order by c.date desc, c.time_slot desc;
end;
$$;

create or replace function public.save_shared_occupancy(p_count jsonb, p_token text default null)
returns jsonb
language plpgsql security definer set search_path = ''
as $$
declare
  v_staff_id text := public.device_staff_id(p_token);
  v_staff_name text;
  v_payload jsonb;
begin
  if public.is_manager() then
    v_staff_id := p_count->>'loggedByStaffId';
  elsif v_staff_id is null then
    select staff_id into v_staff_id from public.profiles where id = auth.uid();
  end if;
  select name into v_staff_name from public.staff where id = v_staff_id and active;
  if not found then
    raise exception 'Colaborador ativo não identificado. Confira o cadastro ou entre novamente.';
  end if;
  v_payload := p_count || jsonb_build_object('loggedByStaffId', v_staff_id, 'loggedByStaffName', v_staff_name);
  insert into public.occupancy_counts (date, time_slot, payload)
  values ((v_payload->>'date')::date, v_payload->>'timeSlot', v_payload)
  on conflict (date, time_slot) do update set payload = excluded.payload;
  return v_payload;
end;
$$;

create or replace function public.register_shared_punch(
  p_staff_id text, p_type text, p_location text, p_notes text, p_token text default null
)
returns setof public.time_records
language plpgsql security definer set search_path = ''
as $$
declare
  v_staff_id text := public.device_staff_id(p_token);
begin
  if public.is_manager() then
    v_staff_id := p_staff_id;
  elsif v_staff_id is null then
    select staff_id into v_staff_id from public.profiles where id = auth.uid();
  end if;
  if v_staff_id is null or v_staff_id is distinct from p_staff_id then
    raise exception 'Acesso ao ponto não autorizado. Entre novamente.';
  end if;
  return query select * from public.register_time_punch(v_staff_id, p_type, p_location, p_notes);
end;
$$;

create or replace function public.read_shared_punches(p_token text default null)
returns setof public.time_records
language sql stable security definer set search_path = ''
as $$
  select r.* from public.time_records r
  where public.is_manager() or r.staff_id = coalesce(public.device_staff_id(p_token), (
    select p.staff_id from public.profiles p join public.staff s on s.id = p.staff_id
    where p.id = auth.uid() and s.active
  ));
$$;

create or replace function public.read_manager_staff()
returns setof public.staff
language sql stable security definer set search_path = ''
as $$
  select s.* from public.staff s where public.is_manager() order by s.name;
$$;

create or replace function public.save_manager_staff(p_staff jsonb)
returns void
language plpgsql security definer set search_path = ''
as $$
begin
  if not public.is_manager() then raise exception 'Permissão de gestor necessária.'; end if;
  insert into public.staff (id, name, username, pin, role, email, phone, color, active, scheduled_shift)
  select s.id, s.name, s.username, s.pin, s.role, s.email, s.phone, s.color, s.active, s.scheduled_shift
  from jsonb_to_recordset(p_staff) as s(
    id text, name text, username text, pin text, role text, email text, phone text,
    color text, active boolean, scheduled_shift text
  )
  on conflict (id) do update set name = excluded.name, username = excluded.username,
    pin = excluded.pin, role = excluded.role, email = excluded.email, phone = excluded.phone,
    color = excluded.color, active = excluded.active, scheduled_shift = excluded.scheduled_shift;
end;
$$;

revoke select on public.staff from anon, authenticated;
grant select (id, name, username, role, email, phone, color, active, scheduled_shift)
  on public.staff to anon, authenticated;
revoke select on public.staff_payroll from anon;
drop policy if exists "Only managers read payroll" on public.staff_payroll;
create policy "Only managers read payroll" on public.staff_payroll
  for select to authenticated using (public.is_manager());
revoke select on public.time_records from anon;
drop policy if exists "Users read time records" on public.time_records;
create policy "Users read time records" on public.time_records
  for select to authenticated
  using (public.is_manager() or staff_id = (
    select p.staff_id from public.profiles p where p.id = auth.uid()
  ));

revoke execute on function public.device_staff_id(text) from public, anon, authenticated;
revoke execute on function public.verify_staff_login(text, text) from public, anon, authenticated;
revoke execute on function public.register_time_punch(text, text, text, text) from public, anon, authenticated;
revoke insert on public.time_records from anon;
revoke execute on function public.start_staff_device_session(text, text),
  public.read_shared_occupancy(text), public.save_shared_occupancy(jsonb, text),
  public.register_shared_punch(text, text, text, text, text), public.read_shared_punches(text),
  public.read_manager_staff(), public.save_manager_staff(jsonb) from public, anon;
grant execute on function public.start_staff_device_session(text, text),
  public.read_shared_occupancy(text), public.save_shared_occupancy(jsonb, text),
  public.register_shared_punch(text, text, text, text, text), public.read_shared_punches(text)
  to anon, authenticated;
grant execute on function public.read_manager_staff(), public.save_manager_staff(jsonb) to authenticated;


-- Included migration: 202611250002_harden_staff_access.sql
create schema if not exists extensions;
create extension if not exists pgcrypto with schema extensions;
revoke create on schema public from public, anon, authenticated;

alter table public.staff add column if not exists pin_hash text;

create or replace function public.hash_staff_pin()
returns trigger
language plpgsql security definer set search_path = pg_catalog, extensions, public
as $$
begin
  if new.pin is not null then
    if new.pin !~ '^[0-9]{6}$' then
      raise exception 'O PIN deve ter seis dígitos.';
    end if;
    new.pin_hash := crypt(new.pin, gen_salt('bf', 10));
    new.pin := null;
  end if;
  if tg_op = 'UPDATE' and (
    new.pin_hash is distinct from old.pin_hash or
    new.username is distinct from old.username or
    (old.active and not new.active)
  ) then
    delete from public.staff_device_sessions where staff_id = old.id;
  end if;
  return new;
end;
$$;

drop trigger if exists hash_staff_pin on public.staff;
create trigger hash_staff_pin before insert or update on public.staff
for each row execute function public.hash_staff_pin();

update public.staff set pin = trim(pin) where trim(pin) ~ '^[0-9]{6}$';
update public.staff set pin = null where pin is not null;

create or replace function public.save_manager_staff(p_staff jsonb)
returns void
language plpgsql security definer set search_path = ''
as $$
begin
  if not public.is_manager() then raise exception 'Permissão de gestor necessária.'; end if;
  insert into public.staff (id, name, username, pin, role, email, phone, color, active, scheduled_shift)
  select s.id, s.name, s.username, s.pin, s.role, s.email, s.phone, s.color, s.active, s.scheduled_shift
  from jsonb_to_recordset(p_staff) as s(
    id text, name text, username text, pin text, role text, email text, phone text,
    color text, active boolean, scheduled_shift text
  )
  on conflict (id) do update set name = excluded.name, username = excluded.username,
    pin_hash = coalesce(excluded.pin_hash, staff.pin_hash), role = excluded.role,
    email = excluded.email, phone = excluded.phone, color = excluded.color,
    active = excluded.active, scheduled_shift = excluded.scheduled_shift;
end;
$$;

create table if not exists public.staff_login_attempts (
  staff_id text primary key references public.staff(id) on delete cascade,
  failures integer not null default 0,
  reset_at timestamptz not null
);
alter table public.staff_login_attempts enable row level security;
revoke all on public.staff_login_attempts from public, anon, authenticated;

create or replace function public.start_staff_device_session(p_username text, p_pin text)
returns jsonb
language plpgsql security definer set search_path = pg_catalog, extensions, public
as $$
declare
  v_staff public.staff%rowtype;
  v_attempt public.staff_login_attempts%rowtype;
  v_token text;
  v_now timestamptz := clock_timestamp();
begin
  if p_username is null or length(p_username) > 120 or p_pin is null or p_pin !~ '^[0-9]{6}$' then
    return jsonb_build_object('success', false);
  end if;

  select * into v_staff from public.staff
  where lower(trim(username)) = lower(trim(p_username)) and active
  for share;
  if not found or v_staff.pin_hash is null then
    return jsonb_build_object('success', false);
  end if;

  insert into public.staff_login_attempts (staff_id, reset_at)
  values (v_staff.id, v_now + interval '15 minutes') on conflict do nothing;
  select * into v_attempt from public.staff_login_attempts where staff_id = v_staff.id for update;
  if v_attempt.reset_at <= v_now then
    v_attempt.failures := 0;
    v_attempt.reset_at := v_now + interval '15 minutes';
  elsif v_attempt.failures >= 5 then
    return jsonb_build_object('success', false, 'throttled', true);
  end if;

  if crypt(p_pin, v_staff.pin_hash) is distinct from v_staff.pin_hash then
    update public.staff_login_attempts
    set failures = v_attempt.failures + 1, reset_at = v_attempt.reset_at
    where staff_id = v_staff.id;
    return jsonb_build_object('success', false);
  end if;

  update public.staff_login_attempts
  set failures = 0, reset_at = v_now + interval '15 minutes'
  where staff_id = v_staff.id;
  v_token := gen_random_uuid()::text || gen_random_uuid()::text;
  delete from public.staff_device_sessions where expires_at <= v_now;
  insert into public.staff_device_sessions (token_hash, staff_id, expires_at)
  values (encode(sha256(convert_to(v_token, 'UTF8')), 'hex'),
    v_staff.id, v_now + interval '12 hours');
  return jsonb_build_object('success', true, 'token', v_token, 'staff', jsonb_build_object(
    'id', v_staff.id, 'name', v_staff.name, 'username', v_staff.username,
    'role', v_staff.role, 'color', v_staff.color,
    'scheduledShift', v_staff.scheduled_shift, 'active', true, 'hourlyRate', 0
  ));
end;
$$;

create or replace function public.end_staff_device_session(p_token text)
returns void
language sql security definer set search_path = ''
as $$
  delete from public.staff_device_sessions
  where token_hash = encode(sha256(convert_to(p_token, 'UTF8')), 'hex');
$$;

create or replace function public.read_manager_staff()
returns setof public.staff
language sql stable security definer set search_path = ''
as $$
  select jsonb_populate_record(null::public.staff, to_jsonb(s) - 'pin' - 'pin_hash')
  from public.staff s where public.is_manager() order by s.name;
$$;

create or replace function public.read_own_staff(p_token text default null)
returns setof public.staff
language sql stable security definer set search_path = ''
as $$
  select jsonb_populate_record(null::public.staff, to_jsonb(s) - 'pin' - 'pin_hash' - 'email' - 'phone')
  from public.staff s where s.active and s.id = coalesce(public.device_staff_id(p_token), (
    select p.staff_id from public.profiles p where p.id = auth.uid()
  ));
$$;

revoke select (id, name, username, role, email, phone, color, active, scheduled_shift)
  on public.staff from public, anon, authenticated;
grant select (id) on public.staff to authenticated;
revoke insert, update on public.staff from anon, authenticated;
drop policy if exists "Authenticated users read staff directory" on public.staff;
create policy "Authenticated users read staff directory" on public.staff
  for select to authenticated using (public.is_manager());

revoke delete on public.staff from public, anon, authenticated;
grant delete on public.staff to authenticated;
drop policy if exists "MFA verified managers delete staff" on public.staff;
create policy "MFA verified managers delete staff" on public.staff
  for delete to authenticated using (public.is_manager());

drop policy if exists "Authenticated users read migration status" on public.app_config;
create policy "Authenticated users read migration status" on public.app_config
  for select to anon, authenticated using (key = 'payroll_migration_complete');

create or replace function public.read_gym_settings(p_token text default null)
returns jsonb
language sql stable security definer set search_path = ''
as $$
  select value from public.app_config where key = 'gym_settings'
    and (public.is_manager() or public.device_staff_id(p_token) is not null or exists (
      select 1 from public.profiles p join public.staff s on s.id = p.staff_id
      where p.id = auth.uid() and s.active
    ));
$$;

revoke execute on function public.hash_staff_pin() from public, anon, authenticated;
revoke execute on function public.end_staff_device_session(text), public.read_own_staff(text), public.read_gym_settings(text)
  from public;
grant execute on function public.end_staff_device_session(text), public.read_own_staff(text), public.read_gym_settings(text)
  to anon, authenticated;


-- Included migration: 202611260001_require_manager_mfa.sql
create or replace function public.is_manager()
returns boolean
language sql stable security definer set search_path = ''
as $$
  select coalesce(auth.jwt() ->> 'aal' = 'aal2', false)
    and exists (
      select 1 from public.profiles
      where id = auth.uid() and role = 'manager'
    );
$$;

create table if not exists public.manager_audit_log (
  id bigint generated always as identity primary key,
  occurred_at timestamptz not null default now(),
  manager_id uuid not null,
  resource text not null,
  record_key text not null,
  action text not null check (action in ('INSERT', 'UPDATE', 'DELETE'))
);

alter table public.manager_audit_log enable row level security;
revoke all on public.manager_audit_log from public, anon, authenticated;
grant select on public.manager_audit_log to authenticated;
drop policy if exists "Verified managers read audit log" on public.manager_audit_log;
create policy "Verified managers read audit log" on public.manager_audit_log
  for select to authenticated using (public.is_manager());

create or replace function public.audit_manager_change()
returns trigger
language plpgsql security definer set search_path = ''
as $$
declare
  v_record jsonb;
begin
  if public.is_manager() then
    v_record := case when tg_op = 'DELETE' then to_jsonb(old) else to_jsonb(new) end;
    insert into public.manager_audit_log (manager_id, resource, record_key, action)
    values (auth.uid(), tg_table_name, v_record ->> tg_argv[0], tg_op);
  end if;
  return null;
end;
$$;

revoke execute on function public.audit_manager_change() from public, anon, authenticated;

drop trigger if exists audit_manager_change on public.staff;
create trigger audit_manager_change after insert or update or delete on public.staff
  for each row execute function public.audit_manager_change('id');
drop trigger if exists audit_manager_change on public.staff_payroll;
create trigger audit_manager_change after insert or update or delete on public.staff_payroll
  for each row execute function public.audit_manager_change('staff_id');
drop trigger if exists audit_manager_change on public.time_records;
create trigger audit_manager_change after insert or update or delete on public.time_records
  for each row execute function public.audit_manager_change('id');
drop trigger if exists audit_manager_change on public.holidays;
create trigger audit_manager_change after insert or update or delete on public.holidays
  for each row execute function public.audit_manager_change('date');
drop trigger if exists audit_manager_change on public.app_config;
create trigger audit_manager_change after insert or update or delete on public.app_config
  for each row execute function public.audit_manager_change('key');


-- Included migration: 202612020001_remove_timekeeping_and_payroll_access.sql
-- Disable point and payroll access through the API while preserving existing records.
revoke execute on function public.register_shared_punch(text, text, text, text, text)
  from public, anon, authenticated;
revoke execute on function public.read_shared_punches(text)
  from public, anon, authenticated;
revoke execute on function public.register_time_punch(text, text, text, text)
  from public, anon, authenticated;

revoke all on table public.time_records, public.staff_payroll, public.holidays
  from anon, authenticated;


-- Included migration: 202612020002_delete_historical_time_records.sql
-- Remove historical point entries; occupancy counts and staff accounts are untouched.
delete from public.time_records;

-- Included migration: 202612040001_restore_time_only_punches.sql
-- Restore entry/exit records only. No payroll or wage access is granted.
create or replace function public.register_time_punch(
  p_staff_id text, p_type text, p_location text, p_notes text default null
)
returns setof public.time_records
language plpgsql security definer set search_path = ''
as $$
declare
  v_staff public.staff%rowtype;
  v_last_type text;
  v_now timestamptz := clock_timestamp();
begin
  if p_type not in ('ENTRADA', 'SAIDA') then raise exception 'Tipo de ponto inválido.'; end if;
  perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtext(p_staff_id));
  select * into v_staff from public.staff where id = p_staff_id and active;
  if not found then raise exception 'Professor não encontrado ou inativo.'; end if;
  select type into v_last_type from public.time_records
    where staff_id = p_staff_id order by timestamp desc limit 1;
  if p_type = 'ENTRADA' and v_last_type = 'ENTRADA' then
    raise exception 'Já existe uma entrada sem saída registrada.';
  elsif p_type = 'SAIDA' and v_last_type is distinct from 'ENTRADA' then
    raise exception 'Registre uma entrada antes da saída.';
  end if;
  return query insert into public.time_records
    (id, staff_id, staff_name, staff_role, date, time, timestamp, type, location, notes, code)
  values (
    gen_random_uuid()::text, v_staff.id, v_staff.name, v_staff.role,
    (v_now at time zone 'America/Sao_Paulo')::date,
    to_char(v_now at time zone 'America/Sao_Paulo', 'HH24:MI:SS'),
    (extract(epoch from v_now) * 1000)::bigint, p_type,
    coalesce(nullif(p_location, ''), 'Academia'), nullif(p_notes, ''),
    upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 8))
  ) returning *;
end;
$$;

create or replace function public.register_shared_punch(
  p_staff_id text, p_type text, p_location text, p_notes text, p_token text default null
)
returns setof public.time_records
language plpgsql security definer set search_path = ''
as $$
declare
  v_staff_id text := public.device_staff_id(p_token);
begin
  if public.is_manager() then v_staff_id := p_staff_id;
  elsif v_staff_id is null then
    select staff_id into v_staff_id from public.profiles where id = auth.uid();
  end if;
  if v_staff_id is null or v_staff_id is distinct from p_staff_id then
    raise exception 'Acesso ao ponto não autorizado. Entre novamente.';
  end if;
  return query select * from public.register_time_punch(v_staff_id, p_type, p_location, p_notes);
end;
$$;

create or replace function public.read_shared_punches(p_token text default null)
returns setof public.time_records
language sql stable security definer set search_path = ''
as $$
  select r.* from public.time_records r
  where public.is_manager() or r.staff_id = coalesce(public.device_staff_id(p_token), (
    select p.staff_id from public.profiles p join public.staff s on s.id = p.staff_id
    where p.id = auth.uid() and s.active
  ))
  order by r.timestamp desc;
$$;

revoke all on function public.register_time_punch(text, text, text, text),
  public.register_shared_punch(text, text, text, text, text),
  public.read_shared_punches(text) from public, anon, authenticated;
revoke all on table public.time_records, public.staff_payroll, public.holidays from public, anon, authenticated;
grant execute on function public.register_shared_punch(text, text, text, text, text),
  public.read_shared_punches(text) to anon, authenticated;

-- Included migration: 202612040002_allow_own_punch_time_edits.sql
create or replace function public.update_shared_punch(
  p_record_id text, p_timestamp timestamptz, p_token text default null
)
returns setof public.time_records
language plpgsql security definer set search_path = ''
as $$
declare
  v_staff_id text := public.device_staff_id(p_token);
  v_record public.time_records%rowtype;
  v_previous_type text;
  v_next_type text;
begin
  if public.is_manager() then null;
  elsif v_staff_id is null then
    select p.staff_id into v_staff_id from public.profiles p
    join public.staff s on s.id = p.staff_id
    where p.id = auth.uid() and s.active;
  end if;
  if v_staff_id is null then raise exception 'Acesso ao ponto não autorizado. Entre novamente.'; end if;
  if p_timestamp is null then raise exception 'Informe uma data e horário válidos.'; end if;
  select * into v_record from public.time_records where id = p_record_id for update;
  if not found then raise exception 'Registro de ponto não encontrado.'; end if;
  if not public.is_manager() and v_record.staff_id is distinct from v_staff_id then
    raise exception 'Você só pode editar seus próprios registros de ponto.';
  end if;
  perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtext(v_record.staff_id));
  if exists (select 1 from public.time_records where staff_id = v_record.staff_id
    and id <> v_record.id and timestamp = (extract(epoch from p_timestamp) * 1000)::bigint) then
    raise exception 'Já existe outra marcação nesse horário.';
  end if;
  select type into v_previous_type from public.time_records
    where staff_id = v_record.staff_id and id <> v_record.id and timestamp < (extract(epoch from p_timestamp) * 1000)::bigint
    order by timestamp desc limit 1;
  select type into v_next_type from public.time_records
    where staff_id = v_record.staff_id and id <> v_record.id and timestamp > (extract(epoch from p_timestamp) * 1000)::bigint
    order by timestamp limit 1;
  if v_previous_type = v_record.type or v_next_type = v_record.type then
    raise exception 'Esse horário inverteria a sequência de entrada e saída. Ajuste o horário para manter a ordem.';
  end if;
  return query update public.time_records set
    date = (p_timestamp at time zone 'America/Sao_Paulo')::date,
    time = to_char(p_timestamp at time zone 'America/Sao_Paulo', 'HH24:MI:SS'),
    timestamp = (extract(epoch from p_timestamp) * 1000)::bigint
    where id = v_record.id returning *;
end;
$$;
revoke all on function public.update_shared_punch(text, timestamptz, text) from public, anon, authenticated;
grant execute on function public.update_shared_punch(text, timestamptz, text) to anon, authenticated;

-- Included migration: 202612120001_allow_manager_staff_deletion.sql
revoke delete on public.staff from public, anon, authenticated;
grant delete on public.staff to authenticated;
drop policy if exists "MFA verified managers delete staff" on public.staff;
create policy "MFA verified managers delete staff" on public.staff
  for delete to authenticated using (public.is_manager());

commit;
