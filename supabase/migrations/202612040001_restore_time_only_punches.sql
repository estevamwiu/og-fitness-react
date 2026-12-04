begin;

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
  ))
  order by r.timestamp desc;
$$;

revoke all on function public.register_time_punch(text, text, text, text),
  public.register_shared_punch(text, text, text, text, text),
  public.read_shared_punches(text) from public, anon, authenticated;
revoke all on table public.time_records, public.staff_payroll, public.holidays from public, anon, authenticated;
grant execute on function public.register_shared_punch(text, text, text, text, text),
  public.read_shared_punches(text) to anon, authenticated;

commit;
