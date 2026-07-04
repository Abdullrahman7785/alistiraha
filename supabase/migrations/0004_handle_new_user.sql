-- ============================================================================
-- New user provisioning
-- Supabase Auth creates the row in auth.users; this trigger mirrors the
-- extra fields (full name, mobile) the registration form collects via
-- options.data into our public.profiles table.
-- ============================================================================

create or replace function public.handle_new_user()
returns trigger language plpgsql security definer as $$
begin
  insert into public.profiles (id, full_name, mobile_number)
  values (
    new.id,
    coalesce(new.raw_user_meta_data->>'full_name', ''),
    coalesce(new.raw_user_meta_data->>'mobile_number', '')
  );
  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();
