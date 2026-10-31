-- Feature switches and a banner (spec T-042c5). Owners turn new sign-ups
-- and food sharing off, for example during a problem, and can show a short
-- message to everyone. The database enforces the switches.

insert into public.app_settings (key, value) values
  ('new sign-ups', 'true'), ('food sharing', 'true'), ('banner', '""')
on conflict (key) do nothing;

-- The sign-in screen reads these before anyone signs in.
grant select on public.app_settings to anon;
create policy "anyone reads public switches" on public.app_settings for select to anon
  using (key in ('new sign-ups', 'banner'));

create function public.switch_on(switch_key text) returns boolean
language sql stable security definer set search_path = public as $$
  select coalesce((select value = 'true'::jsonb from public.app_settings where key = switch_key), true)
$$;

-- New accounts wait while sign-ups are off. Admins can still be added by
-- the database owner.
create function public.check_sign_ups_open() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if not public.switch_on('new sign-ups') then
    raise exception 'new sign-ups are paused';
  end if;
  return new;
end
$$;

create trigger sign_ups_open before insert on auth.users
  for each row execute function public.check_sign_ups_open();

-- Sharing a food waits while food sharing is off (T-042b rules kept).
create or replace function public.custom_food_share_rules() returns trigger
language plpgsql as $$
begin
  if current_user not in ('authenticated', 'anon') then
    return new;
  end if;
  if new.reviewed_by is distinct from old.reviewed_by or new.reviewed_at is distinct from old.reviewed_at
    or new.review_note is distinct from old.review_note then
    raise exception 'only an admin can review a food';
  end if;
  if new.share is distinct from old.share then
    if not (new.share = 'waiting' and old.share in ('private', 'rejected')) and not (new.share = 'private' and old.share = 'waiting') then
      raise exception 'only an admin can review a food';
    end if;
    if new.share = 'waiting' and not public.switch_on('food sharing') then
      raise exception 'food sharing is paused';
    end if;
    new.shared_at := case when new.share = 'waiting' then now() end;
  end if;
  return new;
end
$$;

create or replace function public.admin_set_switch(switch_key text, turn_on boolean, why text) returns void
language plpgsql security definer set search_path = public as $$
begin
  perform public.need_owner();
  if switch_key not in ('coach approval', 'new sign-ups', 'food sharing') or turn_on is null then
    raise exception 'switch not valid';
  end if;
  perform public.write_admin_log('set switch', null, why, jsonb_build_object('switch', switch_key, 'on', turn_on));
  update public.app_settings set value = to_jsonb(turn_on), changed_at = now() where key = switch_key;
end
$$;

-- A short message everyone sees at the top of the app. Empty hides it.
create function public.admin_set_banner(message text, why text) returns void
language plpgsql security definer set search_path = public as $$
begin
  perform public.need_owner();
  if length(coalesce(message, '')) > 160 then
    raise exception 'banner too long';
  end if;
  perform public.write_admin_log('set banner', null, why, jsonb_build_object('banner', trim(coalesce(message, ''))));
  update public.app_settings set value = to_jsonb(trim(coalesce(message, ''))), changed_at = now() where key = 'banner';
end
$$;

revoke execute on function public.admin_set_banner(text, text) from public, anon;
grant execute on function public.admin_set_banner(text, text) to authenticated;
revoke execute on function public.check_sign_ups_open() from public, anon, authenticated;
