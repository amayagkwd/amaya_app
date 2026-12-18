-- ============================================================================
-- Table permissions for signed-in users
-- ----------------------------------------------------------------------------
-- Run once in the Supabase SQL Editor after schema.sql.
-- Gives the 'authenticated' role (signed-in users) access to the tables.
-- Row-level security still limits each user to their own rows.
-- ============================================================================

grant usage on schema public to authenticated;

grant select, insert, update, delete on public.profiles      to authenticated;
grant select, insert, update, delete on public.accounts      to authenticated;
grant select, insert, update, delete on public.categories    to authenticated;
grant select, insert, update, delete on public.transactions  to authenticated;
grant select, insert, update, delete on public.user_settings to authenticated;
