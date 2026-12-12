begin;

-- Allow staff deletion only from an MFA-verified manager session.
revoke delete on public.staff from public, anon, authenticated;
grant delete on public.staff to authenticated;

drop policy if exists "MFA verified managers delete staff" on public.staff;
create policy "MFA verified managers delete staff" on public.staff
  for delete to authenticated
  using (public.is_manager());

commit;
