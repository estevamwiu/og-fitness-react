begin;

-- Disable point and payroll access through the API while preserving existing records.
revoke execute on function public.register_shared_punch(text, text, text, text, text)
  from public, anon, authenticated;
revoke execute on function public.read_shared_punches(text)
  from public, anon, authenticated;
revoke execute on function public.register_time_punch(text, text, text, text)
  from public, anon, authenticated;

revoke all on table public.time_records, public.staff_payroll, public.holidays
  from anon, authenticated;

commit;
