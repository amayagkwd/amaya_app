-- Clears the dummy data for ONE user before importing new dummy data.
-- Run in the Supabase SQL Editor. Profiles are not deleted.
delete from public.transactions where user_id = '3b4fa3fa-516e-4171-835e-3c70cd4e7979';
delete from public.categories where user_id = '3b4fa3fa-516e-4171-835e-3c70cd4e7979';
delete from public.accounts where user_id = '3b4fa3fa-516e-4171-835e-3c70cd4e7979';
delete from public.user_settings where user_id = '3b4fa3fa-516e-4171-835e-3c70cd4e7979';
