begin;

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
  if public.is_manager() then
    null;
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

commit;
