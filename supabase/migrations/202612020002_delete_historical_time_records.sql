begin;

-- Remove historical point entries; occupancy counts and staff accounts are untouched.
delete from public.time_records;

commit;
